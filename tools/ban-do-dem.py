#!/usr/bin/env python3
"""Tạo ảnh BAN ĐÊM SÁNG ĐÈN từ ảnh vệ tinh ban ngày, cho hiệu ứng `BanDoDem`.

Dùng: python3 tools/ban-do-dem.py <ảnh_ngày.jpg> <origin.txt> <Z> <ảnh_đêm_ra.jpg> [đường_osm.json]
- origin.txt: "x0 y0" điểm ảnh toàn cầu ở mức Z (tai-ve-tinh.py, anh-lich-su.py đều ghi sẵn). Ảnh ra chồng khít ảnh ngày.
- Đèn rải theo đường thật trên OpenStreetMap: đường lớn thành dải sáng, đường khu dân cư thành đốm đèn.
- ĐÂY LÀ MINH HỌA, không phải ảnh chụp đêm thật: trên hình ghi "Minh họa".
"""
import concurrent.futures as cf, json, math, os, random, sys, time, urllib.error, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

Image.MAX_IMAGE_PIXELS = None
if len(sys.argv) < 5: sys.exit(__doc__)
NGAY, ORI, Z, RA = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
CACHE = sys.argv[5] if len(sys.argv) > 5 else None
im = Image.open(NGAY).convert("RGB"); W, H = im.size
x0, y0 = map(float, open(ORI).read().split()); N = 2 ** Z * 256
lon = lambda x: x / N * 360 - 180
lat = lambda y: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / N))))
px = lambda p: ((p["lon"] + 180) / 360 * N - x0, (1 - math.asinh(math.tan(math.radians(p["lat"]))) / math.pi) / 2 * N - y0)

if CACHE and os.path.exists(CACHE):
    d = json.load(open(CACHE))
else:
    # OSM API chính thức, chia ô nhỏ (mỗi ô tối đa 50.000 điểm; ô nào quá dày thì tự chia tư)
    W0, E0, S0, N0 = lon(x0), lon(x0 + W), lat(y0 + H), lat(y0)
    LOAI = {"motorway", "trunk", "primary", "secondary", "tertiary", "residential", "unclassified", "living_street"}

    def o(b, sau=0):
        u = "https://api.openstreetmap.org/api/0.6/map.json?bbox=" + ",".join(f"{v:.6f}" for v in b)
        for k in range(3):
            try:
                e = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "bdv-map/1.0"}), timeout=40))["elements"]; break
            except urllib.error.HTTPError as err:
                if err.code == 400 and sau < 3:
                    mx, my = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2
                    return [w for c in ((b[0], b[1], mx, my), (mx, b[1], b[2], my), (b[0], my, mx, b[3]), (mx, my, b[2], b[3])) for w in o(c, sau + 1)]
                if k == 2: raise
                time.sleep(3)
            except OSError:
                if k == 2: raise
                time.sleep(3)
        nut = {n["id"]: {"lon": n["lon"], "lat": n["lat"]} for n in e if n["type"] == "node"}
        return [{"id": w["id"], "tags": {"highway": w["tags"]["highway"]}, "geometry": [nut[i] for i in w["nodes"] if i in nut]}
                for w in e if w["type"] == "way" and w.get("tags", {}).get("highway", "").replace("_link", "") in LOAI]

    B = 0.05; nx, ny = math.ceil((E0 - W0) / B), math.ceil((N0 - S0) / B)
    cac_o = [(W0 + (E0 - W0) * i / nx, S0 + (N0 - S0) * j / ny, W0 + (E0 - W0) * (i + 1) / nx, S0 + (N0 - S0) * (j + 1) / ny) for i in range(nx) for j in range(ny)]
    with cf.ThreadPoolExecutor(3) as ex:
        d = {"elements": list({w["id"]: w for L in ex.map(o, cac_o) for w in L}.values())}
    if CACHE: json.dump(d, open(CACHE, "w"))

random.seed(7)
LON = {"motorway": (3, 255), "trunk": (3, 255), "primary": (3, 235), "secondary": (2, 190), "tertiary": (2, 130)}
dai, dom = Image.new("L", (W, H)), Image.new("L", (W, H)); gd, gm = ImageDraw.Draw(dai), ImageDraw.Draw(dom)
for w in d["elements"]:
    P = [px(p) for p in w.get("geometry", [])]
    if len(P) < 2: continue
    k = w["tags"]["highway"].replace("_link", "")
    if k in LON: gd.line(P, fill=LON[k][1], width=LON[k][0], joint="curve")
    for a, b in zip(P, P[1:]):  # đèn hai bên đường
        n = math.hypot(b[0] - a[0], b[1] - a[1]) / (5 if k in LON else 4)
        for _ in range(int(n) + (random.random() < n % 1)):
            t = random.random(); r = random.choice((0, 0, 1)) + (k in LON and random.random() < .15)
            x, y = a[0] + (b[0] - a[0]) * t + random.gauss(0, 1.6), a[1] + (b[1] - a[1]) * t + random.gauss(0, 1.6)
            gm.ellipse((x - r, y - r, x + r, y + r), fill=random.randint(110, 255))
F = lambda i, r=0: np.asarray(i.filter(ImageFilter.GaussianBlur(r)) if r else i, np.float32)[..., None] / 255
nen = np.asarray(im, np.float32) / 255
xam = nen.mean(2, keepdims=True)
out = (nen * .35 + xam * .65) * np.array([.13, .17, .26]) + np.array([.008, .012, .024])       # nền đêm xanh lạnh
AM, CAM = np.array([1, .80, .48]), np.array([1, .55, .20])
out += F(dai) * .60 * AM + F(dai, 5) * .75 * CAM + F(dom) * .75 * AM + F(dom, 6) * 1.1 * CAM + F(dom, 26) * .8 * CAM
out = 1 - np.exp(-1.25 * out)
Image.fromarray((out.clip(0, 1) * 255).astype(np.uint8)).save(RA, quality=86)
print(RA, (W, H), len(d["elements"]), "đường")
