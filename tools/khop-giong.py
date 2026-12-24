#!/usr/bin/env python3
"""Khớp hình với giọng mới mà không phải sửa từng mốc.

Dùng: python3 tools/khop-giong.py <giọng gốc.wav> <giọng mới.wav> <file Timing.ts>
Hình dựng theo giờ của giọng gốc; công cụ nghe hai bản (whisper), bắt cặp từng chữ giống nhau,
rồi ghi bảng `moc: [[giây gốc, giây mới], ...]` và `total` vào file Timing.
"""
import difflib, re, sys, unicodedata, wave, json
from faster_whisper import WhisperModel
goc, moi, ts = sys.argv[1:4]
m = WhisperModel("small", device="cpu", compute_type="int8")
norm = lambda s: unicodedata.normalize("NFC", re.sub(r"[^\w]", "", s.lower()))
def doc(f):  # đọc bằng ffmpeg, tránh lệch phiên bản thư viện PyAV
    import subprocess, numpy as np
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout, np.int16).astype(np.float32) / 32768
def nghe(f): return [(w.start, w.end, norm(w.word)) for s in m.transcribe(doc(f), language="vi", word_timestamps=True)[0] for w in s.words]
def dai(f): w = wave.open(f); return w.getnframes() / w.getframerate()
A, B = nghe(goc), nghe(moi)
cap = []
for a, b, n in difflib.SequenceMatcher(None, [x[2] for x in A], [x[2] for x in B], autojunk=False).get_matching_blocks():
    for i in range(n):
        if n >= 2: cap.append((A[a + i][0], B[b + i][0]))
moc = [(0.0, 0.0)]
for x, y in cap:  # thưa bớt: cách nhau ít nhất 0,9 giây, tốc độ hợp lý
    if x - moc[-1][0] >= 0.9 and 0.5 < (y - moc[-1][1]) / (x - moc[-1][0]) < 2: moc.append((round(x, 2), round(y, 2)))
# bỏ mốc lẻ lệch hơn 0,2 giây so với đường nối hai mốc kề (whisper nghe sai giờ một chữ)
lech = lambda i: abs(moc[i][1] - (moc[i-1][1] + (moc[i+1][1] - moc[i-1][1]) * (moc[i][0] - moc[i-1][0]) / (moc[i+1][0] - moc[i-1][0])))
while len(moc) > 3:
    i = max(range(1, len(moc) - 1), key=lech)
    if lech(i) <= 0.2: break
    moc.pop(i)
da, db = dai(goc), dai(moi)
if da - moc[-1][0] > 0.4 and db - moc[-1][1] > 0.2: moc.append((round(da, 2), round(db, 2)))
s = open(ts).read()
s = re.sub(r"total: [\d.]+", f"total: {round(db, 2)}", s); s = re.sub(r"moc: \[\[.*\]\]", "moc: " + json.dumps(moc).replace("(", "[").replace(")", "]"), s)
open(ts, "w").write(s)
print(f"{len(cap)}/{len(A)} chữ khớp, {len(moc)} mốc, gốc {da:.1f}s → mới {db:.1f}s; khoảng cách lớn nhất giữa hai mốc {max(b[0]-a[0] for a, b in zip(moc, moc[1:])):.1f}s")
print("Nghe được:", " ".join(x[2] for x in B))
