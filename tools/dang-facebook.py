#!/usr/bin/env python3
"""Đăng THƯỚC PHIM (Reels API video_reels) lên trang Facebook "Chuyện BĐS", có thể hẹn giờ.\nỨng dụng "đăng bài" đã chuyển Live ngày 19/12/2026 (trước đó ở chế độ thử nghiệm nên bài không ai xem).

Cách dùng:
  python3 tools/dang-facebook.py outputs/hang-ngay/<ngày>                         # đăng ngay
  python3 tools/dang-facebook.py outputs/hang-ngay/<ngày> --hen 2026-12-19T03:00:00Z  # hẹn giờ (UTC)
  python3 tools/dang-facebook.py outputs/hang-ngay/<ngày> --nhap   # chỉ lưu nháp (thử)

- Mã trang lấy từ biến môi trường FB_PAGE_TOKEN (không in ra).
- Tải từng phần ≤ 2 MB lên rupload.facebook.com (proxy phiên đám mây chặn request lớn).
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
    # Cổng Reels (video_reels): đăng đúng dạng Thước phim
    r = requests.post(f"{GG}/{PAGE}/video_reels", data={"upload_phase": "start", "access_token": tok}).json()
    if "video_id" not in r:
        sys.exit(f"Lỗi start: {r.get('error', r)}")
    vid = r["video_id"]
    up = f"https://rupload.facebook.com/video-upload/v21.0/{vid}"
    off = 0
    with open(F, "rb") as fh:
        while off < size:
            fh.seek(off); chunk = fh.read()  # rupload nhận cả phần còn lại trong 1 lần (offset chỉ để nối lại khi đứt)
            for k in range(5):
                try:
                    rr = requests.post(up, headers={"Authorization": f"OAuth {tok}", "offset": str(off), "file_size": str(size)}, data=chunk, timeout=180)
                    if rr.ok: break
                    print("thử lại:", rr.status_code, rr.text[:200]); time.sleep(3 * (k + 1))
                    try:  # hỏi máy chủ đã nhận tới đâu để nối tiếp
                        st = requests.get(f"{GG}/{vid}", params={"fields": "status", "access_token": tok}).json()
                        got = int(st.get("status", {}).get("uploading_phase", {}).get("bytes_transferred", off))
                        if got != off: off = got; fh.seek(off); chunk = fh.read()
                    except Exception: pass
                except Exception as e:
                    print("thử lại:", e); time.sleep(3 * (k + 1))
            else:
                sys.exit("Tải phần thất bại")
            off += len(chunk)
            print(f"\r{off * 100 // size}%", end="", flush=True)
    print()
    fin = {"upload_phase": "finish", "video_id": vid, "access_token": tok, "description": desc, "title": title}
    if "--nhap" in a:
        fin["video_state"] = "DRAFT"
    elif hen:
        fin.update({"video_state": "SCHEDULED", "scheduled_publish_time": int(datetime.datetime.fromisoformat(hen.replace("Z", "+00:00")).timestamp())})
    else:
        fin["video_state"] = "PUBLISHED"
    r = requests.post(f"{GG}/{PAGE}/video_reels", data=fin).json()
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
    print("Video id:", vid, "|", link, "| chế độ:", "nháp" if "--nhap" in a else (hen or "đăng ngay"))
    kq = os.path.join(D, "ket-qua.json")
    j = json.load(open(kq, encoding="utf-8")) if os.path.exists(kq) else {}
    if "--nhap" not in a: j["facebook"] = link + (f" (hẹn {hen})" if hen else "")
    json.dump(j, open(kq, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
