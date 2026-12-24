#!/usr/bin/env python3
"""Tải ảnh Mapbox thành các ô lớn 1024 px dọc một tuyến, cho video bản đồ 3D (three.js).

Dùng: python3 tools/tai-o-3d.py public/cbds_ttlt/tuyen.json public/cbds_ttlt/o3d
- tuyen.json: {"lon0":..,"lat1":..,"pts":[[x,y],...],"muc":[[16, 260],[17, 75]],"them":[[17,x,y,r],...]}
  pts là px trên khung z14 (góc trên trái = lon0, lat1); mỗi mức kèm nửa bề rộng hành lang (px z14).
- Ra: <thư mục>/<z>_<x>_<y>.jpg và o.json [[z, trái, trên, cạnh]...] theo px z14.
Thư mục ô ảnh không đưa lên git, chạy lại lệnh này là có.
"""
import concurrent.futures as cf, io, json, math, os, subprocess, sys, time
from PIL import Image
J = json.load(open(sys.argv[1])); OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
TOKEN = os.environ["MAPBOX_TOKEN"].strip()
G = 256 * 2 ** 14
OX = (J["lon0"] + 180) / 360 * G
la = math.radians(J["lat1"]); OY = (1 - math.log(math.tan(la) + 1 / math.cos(la)) / math.pi) / 2 * G
DS = [J["pts"]] + J.get("nhanh", [])  # tuyến chính + các đường phụ cần quay gần
P = [p for q in DS for p in q]


def kc(cx, cy):
    b = 1e9
    for (ax, ay), (bx, by) in [c for q in DS for c in zip(q, q[1:])]:
        dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy or 1
        t = max(0, min(1, ((cx - ax) * dx + (cy - ay) * dy) / L)); b = min(b, math.hypot(cx - ax - t * dx, cy - ay - t * dy))
    return b


def lay(z, x, y):
    for k in range(6):
        r = subprocess.run(["curl", "-s", "-m", "30", f"https://api.mapbox.com/styles/v1/mapbox/satellite-v9/tiles/256/{z}/{x}/{y}?access_token={TOKEN}"], capture_output=True).stdout
        if r[:2] == b"\xff\xd8": return Image.open(io.BytesIO(r)).convert("RGB").resize((256, 256))
        time.sleep(1 + k)
    raise SystemExit(f"Thiếu ô {z}/{x}/{y}")


jobs, muc = [], [(z, w) for z, w in J["muc"]]
for z, w in muc:
    c = 1024 / 2 ** (z - 14); d = c * 0.7071  # cạnh ô lớn theo px z14
    xs = [p[0] for p in P]; ys = [p[1] for p in P]
    for i in range(int((OX + min(xs) - w) // c), int((OX + max(xs) + w) // c) + 1):
        for j in range(int((OY + min(ys) - w) // c), int((OY + max(ys) + w) // c) + 1):
            l, t = i * c - OX, j * c - OY; mx, my = l + c / 2, t + c / 2
            gan = kc(mx, my) < w + d or any(z == q[0] and abs(mx - q[1]) < q[3] + c / 2 and abs(my - q[2]) < q[3] + c / 2 for q in J.get("them", []))
            if gan: jobs.append((z, i, j, l, t, c))
print(len(jobs), "ô lớn")
ex = cf.ThreadPoolExecutor(24)


def lam(o):
    z, i, j, *_ = o; f = f"{OUT}/{z}_{i}_{j}.jpg"
    if os.path.exists(f): return
    im = Image.new("RGB", (1024, 1024))
    ds = [(a, b, ex.submit(lay, z, i * 4 + a, j * 4 + b)) for a in range(4) for b in range(4)]
    for a, b, q in ds: im.paste(q.result(), (a * 256, b * 256))
    im.save(f + ".tmp", "JPEG", quality=84); os.replace(f + ".tmp", f)


with cf.ThreadPoolExecutor(6) as e2: list(e2.map(lam, jobs))
json.dump([[f"{z}_{i}_{j}", z, round(l, 2), round(t, 2), c] for z, i, j, l, t, c in jobs], open(f"{OUT}/o.json", "w"))
