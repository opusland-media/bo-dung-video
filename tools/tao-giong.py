#!/usr/bin/env python3
"""Tạo giọng đọc chuẩn kênh Chuyện BĐS (giọng mẫu: video Vành đai 3, 15/12/2026).

Cách làm giống hệt bản anh Hoàng chọn: Gemini TTS `gemini-3.8-flash-tts`, giọng `Orus`,
đọc CẢ BÀI trong một lượt, có câu dặn giọng đặt trước lời.
Mô hình đôi khi đọc luôn câu dặn → công cụ tự tìm chữ đầu tiên của kịch bản bằng whisper và cắt bỏ phần trước.
Sau đó so cao độ (F0) và tốc độ đọc với giọng mẫu; lệch quá ngưỡng thì tạo lại (tối đa 3 lần).

Dùng:  python3 tools/tao-giong.py kichban.txt public/<thu-muc>/voice.wav
Kịch bản: viết số và chữ viết tắt thành chữ ("bảy mươi sáu ki lô mét", "Thành phố Hồ Chí Minh").
Cần GEMINI_API_KEY, ffmpeg, faster-whisper (model small).
"""
import base64, time, json, os, re, subprocess, sys, unicodedata, urllib.request, wave
import numpy as np

STYLE = "Đọc bằng tiếng Việt, giọng nam miền Nam, tự tin, nhịp hơi nhanh như kênh tin tức hạ tầng trên TikTok: "
MODEL, VOICE = "gemini-3.8-flash-tts", "Orus"
REF = os.path.join(os.path.dirname(__file__), "giong-mau.json")  # cao độ và tốc độ của giọng mẫu
SR = 24000


def tts(text: str) -> np.ndarray:
    body = {"contents": [{"parts": [{"text": STYLE + text}]}],
            "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOICE}}}}}
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{MODEL}:generateContent",
                                 data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": os.environ["GEMINI_API_KEY"]})
    d = json.load(urllib.request.urlopen(req, timeout=300))
    return np.frombuffer(base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]), np.int16)


def words(pcm: np.ndarray):
    from faster_whisper import WhisperModel
    a = pcm.astype(np.float32) / 32768
    a16 = np.interp(np.arange(0, len(a), SR / 16000), np.arange(len(a)), a).astype(np.float32)
    m = WhisperModel("small", device="cpu", compute_type="int8")
    segs, _ = m.transcribe(a16, language="vi", word_timestamps=True)
    return [(w.start, w.end, w.word.strip()) for s in segs for w in s.words]


norm = lambda s: unicodedata.normalize("NFC", re.sub(r"[^\w\s]", "", s.lower())).strip()


STYLE_WORDS = {"đọc", "bằng", "tiếng", "việt", "giọng", "dọng", "nam", "miền", "tự", "tin", "nhịp", "hơi", "nhanh", "như", "kênh", "tin", "tức", "hạ", "tầng"}


def trim_style(pcm: np.ndarray, ws, script: str) -> np.ndarray:
    """Cắt phần câu dặn bị đọc lẫn ở đầu.
    Nhận diện: trong 15 chữ đầu có từ 5 chữ của câu dặn trở lên (whisper hay nghe sai "TikTok", nên không dựa vào chữ đó).
    Chỗ cắt: khoảng lặng dài nhất (≥ 0,4 giây) trong 12 giây đầu, nằm sau chữ cuối cùng thuộc câu dặn."""
    toks = [norm(w[2]) for w in ws]
    first = [norm(x) for x in script.split()[:12]]
    hits = [i for i, t in enumerate(toks[:15]) if t in STYLE_WORDS and t not in first[:3]]
    if len(hits) < 5:
        return pcm  # không đọc câu dặn
    gaps = [(ws[i + 1][0] - ws[i][1], i + 1) for i in range(hits[-1], len(ws) - 1) if ws[i + 1][0] < 12]
    gaps = [g for g in gaps if g[0] >= 0.4]
    if gaps:
        i = max(gaps)[1]
        if True:
            start = ws[i][0]
            # lùi về chỗ lặng gần nhất (không cắt cụt chữ đầu)
            env = [np.sqrt(np.mean(pcm[int(t * SR):int((t + 0.02) * SR)].astype(float) ** 2)) for t in np.arange(max(0, start - 0.8), start, 0.02)]
            quiet = [k for k, v in enumerate(env) if v < 120]
            cut = max(0, start - 0.8) + (quiet[-1] * 0.02 if quiet else 0.6) - 0.05
            print(f"Cắt câu dặn bị đọc lẫn: bỏ {cut:.2f} giây đầu")
            out = pcm[int(cut * SR):].copy()
            ramp = min(len(out), int(0.08 * SR)); out[:ramp] = (out[:ramp] * np.linspace(0, 1, ramp)).astype(np.int16)
            return out
    print("Cảnh báo: có vẻ đọc lẫn câu dặn nhưng không tìm thấy chữ đầu kịch bản, giữ nguyên")
    return pcm


def pitch(pcm: np.ndarray) -> float:
    a = pcm.astype(float); n = int(0.04 * SR); f0 = []
    for i in range(0, len(a) - n, n):
        x = a[i:i + n]
        if np.sqrt(np.mean(x ** 2)) < 1500: continue
        x = x - x.mean(); c = np.correlate(x, x, "full")[n - 1:]
        lo, hi = SR // 300, SR // 70
        k = lo + int(np.argmax(c[lo:hi]))
        if c[k] > 0.3 * c[0]: f0.append(SR / k)
    return float(np.median(f0)) if f0 else 0.0


def main():
    script_path, out = sys.argv[1], sys.argv[2]
    script = open(script_path, encoding="utf-8").read().strip()
    ref = json.load(open(REF)) if os.path.exists(REF) else None
    best = None
    for attempt in range(1, 4):
        try:
            pcm = tts(script)
        except Exception as e:  # 503 hay hết lượt: giữ bản tốt nhất đã có, không mất lượt trước
            print(f"Lần {attempt} lỗi: {e}")
            if best is not None: break
            if attempt < 3: time.sleep(45); continue
            raise
        ws = words(pcm)
        pcm = trim_style(pcm, ws, script)
        f0 = pitch(pcm); dur = len(pcm) / SR; rate = len(script.split()) / dur
        msg = f"Lần {attempt}: dài {dur:.1f}s, cao độ {f0:.0f} Hz, tốc độ {rate:.2f} chữ/giây"
        if ref:
            df, dr = abs(f0 / ref["f0"] - 1), abs(rate / ref["rate"] - 1)
            msg += f" (lệch giọng mẫu: cao độ {df:.0%}, tốc độ {dr:.0%})"
            score = df + dr
        else:
            score = 0
        print(msg)
        if best is None or score < best[0]: best = (score, pcm)
        if not ref or score <= 0.12: break
    w = wave.open(out, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(best[1].tobytes()); w.close()
    print("Đã ghi", out)


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "--cat-lai":  # chỉ cắt câu dặn trên file giọng có sẵn (không gọi TTS)
        w = wave.open(sys.argv[2]); pcm = np.frombuffer(w.readframes(w.getnframes()), np.int16); w.close()
        out = trim_style(pcm, words(pcm), open(sys.argv[3], encoding="utf-8").read().strip())
        w = wave.open(sys.argv[2], "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes()); w.close()
        print(f"Còn {len(out) / SR:.1f}s")
    elif len(sys.argv) == 4 and sys.argv[1] == "--lam-mau":  # tạo giong-mau.json từ một file giọng đã duyệt
        w = wave.open(sys.argv[2]); pcm = np.frombuffer(w.readframes(w.getnframes()), np.int16)
        n = len(open(sys.argv[3], encoding="utf-8").read().split())
        ref = {"f0": round(pitch(pcm), 1), "rate": round(n / (len(pcm) / SR), 3), "nguon": sys.argv[2]}
        json.dump(ref, open(REF, "w"), ensure_ascii=False, indent=1); print(ref)
    else:
        main()
