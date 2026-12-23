#!/usr/bin/env python3
"""Tải và ghép ảnh vệ tinh cho video bản đồ.

Dùng: python3 tools/tai-ve-tinh.py <Z> <kinh_do_tay> <kinh_do_dong> <vi_do_nam> <vi_do_bac> <thư_mục_ra> [--nguon mapbox|eox]

- Mặc định nguồn Mapbox (nét, thấy từng mái nhà; anh Hoàng chọn 18/12/2026). Mã ở biến MAPBOX_TOKEN hoặc ~/.config/chuyenbds/mapbox_token.
- Lưới toạ độ giống hệt cách cũ: 256 px mỗi ô ở mức Z (toạ độ điểm ảnh = (lon+180)/360 * 2^Z * 256),
  nên các file *Data.ts tính theo origin.txt dùng lại được.
- Ra: <thư_mục_ra>/sat.jpg và origin.txt ("x0 y0" điểm ảnh toàn cầu ở mức Z của góc trên trái).
- Video dùng Mapbox phải ghi: "© Mapbox © OpenStreetMap © Maxar".
"""
import concurrent.futures as cf, math, os, subprocess, sys, time
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
a = sys.argv[1:]
nguon = "mapbox"
if "--nguon" in a:
    i = a.index("--nguon"); nguon = a[i + 1]; del a[i:i + 2]
Z = int(a[0]); LON0, LON1, LAT0, LAT1 = map(float, a[1:5]); OUT = a[5]
N = 2 ** Z
_tf = os.path.expanduser("~/.config/chuyenbds/mapbox_token")
TOKEN = ((open(_tf).read() if os.path.exists(_tf) else os.environ.get("MAPBOX_TOKEN", "")).strip()) if nguon == "mapbox" else ""
if nguon == "mapbox" and not TOKEN:
    sys.exit("Thiếu khóa Mapbox: đặt biến môi trường MAPBOX_TOKEN (hoặc file ~/.config/chuyenbds/mapbox_token).")


def xy(lon, lat):
    return (lon + 180) / 360 * N * 256, (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * N * 256


x0, y0 = xy(LON0, LAT1); x1, y1 = xy(LON1, LAT0)
tx0, ty0, tx1, ty1 = int(x0 // 256), int(y0 // 256), int(x1 // 256), int(y1 // 256)
T = os.path.join(OUT, f"tiles_{nguon}_{Z}")
os.makedirs(T, exist_ok=True)


def url(x, y):
    if nguon == "mapbox":
        return f"https://api.mapbox.com/styles/v1/mapbox/satellite-v9/tiles/256/{Z}/{x}/{y}?access_token={TOKEN}"
    return f"https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{Z}/{y}/{x}.jpg"


def ok(f):
    return os.path.exists(f) and open(f, "rb").read(2) == b"\xff\xd8"


def get(t):
    x, y = t; f = os.path.join(T, f"{y}_{x}.jpg")
    for k in range(6):
        if ok(f): return True
        subprocess.run(["curl", "-s", "-m", "30", "-o", f, url(x, y)])
        if not ok(f): time.sleep(2 * (k + 1))
    return ok(f)


jobs = [(x, y) for x in range(tx0, tx1 + 1) for y in range(ty0, ty1 + 1)]
print(len(jobs), "ô ảnh", nguon, "mức", Z)
with cf.ThreadPoolExecutor(8) as ex:
    res = list(ex.map(get, jobs))
if not all(res):
    sys.exit(f"Thiếu {res.count(False)} ô ảnh (mạng hoặc giới hạn lượt Mapbox), chạy lại lệnh để tải tiếp.")
im = Image.new("RGB", ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256))
for x, y in jobs:
    im.paste(Image.open(os.path.join(T, f"{y}_{x}.jpg")).convert("RGB").resize((256, 256)), ((x - tx0) * 256, (y - ty0) * 256))
ox, oy = x0 - tx0 * 256, y0 - ty0 * 256
crop = im.crop((round(ox), round(oy), round(ox + (x1 - x0)), round(oy + (y1 - y0))))
crop.save(os.path.join(OUT, "sat.jpg"), quality=86)
open(os.path.join(OUT, "origin.txt"), "w").write(f"{x0} {y0}")
print("sat.jpg", crop.size, os.path.getsize(os.path.join(OUT, "sat.jpg")) // 1024, "KB; origin", x0, y0)
