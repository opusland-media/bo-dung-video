#!/usr/bin/env python3
"""Đăng video lên kênh YouTube Minh Hoàng BĐS.
Dùng: python3 tools/dang-youtube.py outputs/hang-ngay/<ngày>   [--hen 2026-12-19T12:00:00Z]   (đọc video_*.mp4, noi_dung_dang_bai.txt, bìa DỌC bia_doc_youtube_shorts.jpg)
      python3 tools/dang-youtube.py --bia <videoId> <ảnh.jpg>   (đổi ảnh bìa video đã đăng)
      python3 tools/dang-youtube.py --kiem-tra                  (chỉ kiểm tra quyền + tên kênh)
Quyền: ~/.config/chuyenbds/yt_minhhoang.json hoặc biến YT_MINHHOANG_REFRESH_TOKEN (refresh token, chmod 600, không lên git) + YT_CLIENT_ID/YT_CLIENT_SECRET.
Chỉ chạy SAU KHI anh Hoàng duyệt. Không in token.
"""
import time, glob, json, os, sys, urllib.error, urllib.parse, urllib.request

KENH_ID = "UCtKn6wWf9PsCxxQ4aEIUBmA"
CRED = os.path.expanduser("~/.config/chuyenbds/yt_minhhoang.json")


def access_token():
    # Ưu tiên file trong máy; phiên mới thì đọc biến môi trường YT_MINHHOANG_REFRESH_TOKEN
    # (KHÔNG dùng YT_REFRESH_TOKEN: đó là quyền của kênh khác).
    if os.path.exists(CRED):
        rt = json.load(open(CRED))["refresh_token"]
    elif os.environ.get("YT_MINHHOANG_REFRESH_TOKEN"):
        rt = os.environ["YT_MINHHOANG_REFRESH_TOKEN"].strip()
    else:
        sys.exit("Chưa có quyền YouTube kênh Minh Hoàng BĐS (thiếu " + CRED + " và biến YT_MINHHOANG_REFRESH_TOKEN). Nhờ anh Hoàng cấp lại qua link OAuth.")
    d = urllib.parse.urlencode({"client_id": os.environ["YT_CLIENT_ID"], "client_secret": os.environ["YT_CLIENT_SECRET"],
                                "refresh_token": rt, "grant_type": "refresh_token"}).encode()
    try:
        return json.load(urllib.request.urlopen("https://oauth2.googleapis.com/token", data=d, timeout=30))["access_token"]
    except urllib.error.HTTPError as e:
        sys.exit("Quyền YouTube hết hạn hoặc bị thu hồi, cần anh Hoàng cấp lại: " + e.read().decode()[:200])


def api(url, at, data=None, headers=None, method=None):
    h = {"Authorization": "Bearer " + at, **(headers or {})}
    return urllib.request.urlopen(urllib.request.Request(url, data=data, headers=h, method=method), timeout=300)


def kiem_tra_kenh(at):
    c = json.load(api("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", at))
    ids = [(i["id"], i["snippet"]["title"]) for i in c.get("items", [])]
    if not any(i == KENH_ID for i, _ in ids):
        sys.exit(f"Quyền đang gắn với kênh khác: {ids}. KHÔNG đăng.")
    return ids[0][1]


def main():
    at = access_token()
    ten = kiem_tra_kenh(at)
    print("Kênh:", ten)
    if sys.argv[1:] == ["--kiem-tra"]:
        return
    if sys.argv[1] == "--bia":
        api(f"https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId={sys.argv[2]}", at, open(sys.argv[3], "rb").read(), {"Content-Type": "image/jpeg"})
        print("Đã đổi bìa:", sys.argv[2]); return
    D = sys.argv[1]
    hen = sys.argv[3] if len(sys.argv) > 3 and sys.argv[2] == "--hen" else None  # giờ RFC3339, vd 2026-12-19T12:00:00Z
    F = sorted(glob.glob(os.path.join(D, "video_*.mp4")))[0]
    s = open(os.path.join(D, "noi_dung_dang_bai.txt"), encoding="utf8").read().split("==================== YOUTUBE SHORTS ====================")[1]
    title = s.split("Tiêu đề (dưới 100 ký tự):")[1].split("Mô tả:")[0].strip()[:100]
    desc = s.split("Mô tả:")[1].split("Thẻ (tags):")[0].strip()
    tags = [t.strip() for t in s.split("Thẻ (tags):")[1].strip().split(",") if t.strip()]
    meta = {"snippet": {"title": title, "description": desc, "tags": tags, "categoryId": "22", "defaultLanguage": "vi", "defaultAudioLanguage": "vi"},
            "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False}}
    if hen:  # hẹn giờ: YouTube để riêng tư rồi tự công khai đúng giờ
        meta["status"].update({"privacyStatus": "private", "publishAt": hen})
    size = os.path.getsize(F)
    url = api("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", at, json.dumps(meta).encode(),
              {"Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)}).headers["Location"]
    CH, off, f = 2 * 1024 * 1024, 0, open(F, "rb")  # phần nhỏ để qua proxy
    while True:
        f.seek(off); b = f.read(CH)
        try:
            v = json.load(api(url, at, b, {"Content-Range": f"bytes {off}-{off + len(b) - 1}/{size}"}, "PUT"))
            break
        except urllib.error.HTTPError as e:
            if e.code != 308:
                sys.exit(f"Lỗi tải lên {e.code}: {e.read().decode()[:300]}")
            rg = e.headers.get("Range"); off = int(rg.split("-")[1]) + 1 if rg else 0
    vid = v["id"]
    bia = os.path.join(D, "bia_doc_youtube_shorts.jpg")  # anh Hoàng muốn bìa dọc (18/12/2026)
    if os.path.exists(bia):
        # Gắn bìa ngay lúc vừa tải lên thì YouTube chỉ làm bản 16:9, ô Shorts vẫn hiện khung hình.
        # Đợi xử lý xong rồi mới gắn để có bìa khung Shorts dọc (shortsAspectRatio) — kiểm 19/12/2026.
        for _ in range(60):
            st = json.load(api(f"https://www.googleapis.com/youtube/v3/videos?part=processingDetails&id={vid}", at))
            pd = (st.get("items") or [{}])[0].get("processingDetails", {})
            if pd.get("processingStatus") in ("succeeded", "failed", "terminated"):
                break
            time.sleep(20)
        try:
            api(f"https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId={vid}", at, open(bia, "rb").read(), {"Content-Type": "image/jpeg"})
        except urllib.error.HTTPError as e:
            print("Gắn bìa lỗi (video vẫn đăng):", e.code)
    link = f"https://youtube.com/shorts/{vid}"
    print("Đã đăng:", link, v["status"]["privacyStatus"], ("hẹn công khai " + v["status"].get("publishAt", "")) if hen else "")
    p = os.path.join(D, "ket-qua.json")
    if os.path.exists(p):
        k = json.load(open(p)); k["youtube"] = link + (f" (hẹn {hen})" if hen else "")
        json.dump(k, open(p, "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
