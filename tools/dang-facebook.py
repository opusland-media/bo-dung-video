#!/usr/bin/env python3
"""Đăng video dọc lên trang Facebook "Chuyện BĐS" (hiện dạng reel), có thể hẹn giờ.

Cách dùng:
  python3 tools/dang-facebook.py outputs/hang-ngay/<ngày>                         # đăng ngay
  python3 tools/dang-facebook.py outputs/hang-ngay/<ngày> --hen 2026-12-19T03:00:00Z  # hẹn giờ (UTC)

- Mã trang lấy từ biến môi trường FB_PAGE_TOKEN (không in ra).
- Tải từng phần ≤ 2 MB (proxy phiên đám mây chặn request lớn).
- Mô tả: phần FACEBOOK trong noi_dung_dang_bai.txt. Ảnh bìa: bia_doc_youtube_shorts.jpg (bìa dọc).
- Ghi kết quả vào ket-qua.json (khoá "facebook").
"""
import glob, json, os, sys, time, datetime, re
import requests

PAGE = "154488524414527"
G = "https://graph-video.facebook.com/v21.0"
GG = "https://graph.facebook.com/v21.0"
CHUNK = 2 * 1024 * 1024


def fb_desc(d):
    t = open(os.path.join(d, "noi_dung_dang_bai.txt"), encoding="utf-8").read()
    s = t.split("==================== FACEBOOK ====================", 1)[1].split("====================", 1)[0]
    s = s.split("Mô tả:", 1)[1]
    return s.strip()


def main():
    a = sys.argv[1:]
    if not a:
        print(__doc__); sys.exit(1)
    D = a[0]
    hen = a[a.index("--hen") + 1] if "--hen" in a else None
    tok = os.environ.get("FB_PAGE_TOKEN")
    if not tok:
        sys.exit("Thiếu FB_PAGE_TOKEN")
    F = sorted(glob.glob(os.path.join(D, "video_*.mp4")))[0]
    size = os.path.getsize(F)
    desc = fb_desc(D)
    title = desc.splitlines()[0].strip()[:250]
    r = requests.post(f"{G}/{PAGE}/videos", data={"upload_phase": "start", "file_size": size, "access_token": tok}).json()
    if "upload_session_id" not in r:
        sys.exit(f"Lỗi start: {r.get('error', r)}")
    sid, vid = r["upload_session_id"], r["video_id"]
    st, en = int(r["start_offset"]), int(r["end_offset"])
    with open(F, "rb") as fh:
        while st < size:
            n = min(CHUNK, (en - st) if en > st else CHUNK)
            fh.seek(st); chunk = fh.read(n)
            for k in range(5):
                try:
                    rr = requests.post(f"{G}/{PAGE}/videos", data={"upload_phase": "transfer", "upload_session_id": sid, "start_offset": st, "access_token": tok},
                                       files={"video_file_chunk": ("c", chunk)}, timeout=120).json()
                    if "start_offset" in rr: break
                    print("thử lại:", rr.get("error", {}).get("message", rr)); time.sleep(3 * (k + 1))
                except Exception as e:
                    print("thử lại:", e); time.sleep(3 * (k + 1))
            else:
                sys.exit("Tải phần thất bại")
            st, en = int(rr["start_offset"]), int(rr["end_offset"])
            print(f"\r{st * 100 // size}%", end="", flush=True)
    print()
    fin = {"upload_phase": "finish", "upload_session_id": sid, "access_token": tok, "title": title, "description": desc}
    if hen:
        ts = int(datetime.datetime.fromisoformat(hen.replace("Z", "+00:00")).timestamp())
        fin.update({"published": "false", "scheduled_publish_time": ts})
    r = requests.post(f"{G}/{PAGE}/videos", data=fin).json()
    if not r.get("success"):
        sys.exit(f"Lỗi finish: {r.get('error', r)}")
    # ảnh bìa dọc
    bia = os.path.join(D, "bia_doc_youtube_shorts.jpg")
    for k in range(10):
        st_ = requests.get(f"{GG}/{vid}", params={"fields": "status", "access_token": tok}).json().get("status", {})
        if st_.get("processing_phase", {}).get("status") == "complete": break
        time.sleep(15)
    if os.path.exists(bia):
        with open(bia, "rb") as fh:
            rb = requests.post(f"{GG}/{vid}/thumbnails", data={"is_preferred": "true", "access_token": tok}, files={"source": fh}).json()
        print("Ảnh bìa:", "ok" if rb.get("success") else rb.get("error", rb))
    link = f"https://www.facebook.com/{PAGE}/videos/{vid}"
    print("Video id:", vid, "|", link, "| hẹn:", hen or "đăng ngay")
    kq = os.path.join(D, "ket-qua.json")
    j = json.load(open(kq, encoding="utf-8")) if os.path.exists(kq) else {}
    j["facebook"] = link + (f" (hẹn {hen})" if hen else "")
    json.dump(j, open(kq, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
