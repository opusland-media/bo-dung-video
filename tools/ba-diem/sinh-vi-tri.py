"""Tuyến đường, kênh, ranh xã (OSM) và nhà dân quanh dự án (dò mái nhà trên ảnh vệ tinh z18) → vi-tri.json, sat15.jpg.
Dùng: python3 sinh-vi-tri.py osm.json bd.json <thư mục z15 (sat.jpg, origin.txt)> ../../public/cbds_bd [ảnh xem thử]"""
import sys, json, math, shutil, numpy as np, cv2
MPP = 1.17293; osm, bd, k15, OUT = sys.argv[1:5]
def W(lon, lat):
    n = 2 ** 17 * 256; s = math.sin(math.radians(lat)); return [(((lon + 180) / 360 * n) - 26705972.4288 - 560 - 950) * MPP, (((.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * n) - 15757261.22169176 - 1100 - 640) * MPP]
E = json.load(open(osm))["elements"]; G = lambda w: np.array([W(p["lon"], p["lat"]) for p in w["geometry"]]); ten = lambda w: w["tags"].get("name", "")
def noi(ws, tu, hop=260):
    """nối các đoạn thành một đường, bắt đầu từ đoạn gần điểm `tu` nhất, bỏ đoạn chạy song song"""
    ws = [g for g in ws if len(g) > 1]; k = min(range(len(ws)), key=lambda i: min(np.hypot(*(ws[i][0] - tu)), np.hypot(*(ws[i][-1] - tu)))); g = ws.pop(k); g = g if np.hypot(*(g[0] - tu)) < np.hypot(*(g[-1] - tu)) else g[::-1]; R = list(g)
    while ws:
        d = R[-1] - R[max(0, len(R) - 4)]; d = d / (np.hypot(*d) + 1e-9); c = []
        for i, g in enumerate(ws):
            for h in (g, g[::-1]):
                v = h[0] - R[-1]; q = h[-1] - R[-1]
                if np.hypot(*v) < hop and q @ d > 40: c.append((np.hypot(*v) - min(200, q @ d) * .2, i, h))
        if not c: break
        _, i, h = min(c, key=lambda z: z[0]); R += list(h); ws.pop(i)
    return np.array(R)
def gon(p, e): return [[round(float(a), 1), round(float(b), 1)] for a, b in cv2.approxPolyDP(np.float32(p).reshape(-1, 1, 2), e, False)[:, 0]]
vd3 = noi([G(w) for w in E if "ành đai 3" in ten(w) and "song hành" not in ten(w).lower()], np.array([-660, 7717.]), 700)
ql22 = noi([G(w) for w in E if ten(w) in ("Lê Quang Đạo", "Phan Văn Khải")], np.array([8224, 1745.]))
kah = [G(w) for w in E if ten(w) == "Kinh An Hạ"][0]
xa = np.array([W(*p) for p in [r for r in json.load(open(bd)) if r["osm_id"] == 7638094][0]["geojson"]["coordinates"][0]])
# nhà dân: mái sáng hoặc màu, vùng loang lổ (khu dân cư), ngoài ranh dự án
d = json.load(open(OUT + "/du-lieu.json")); im = cv2.imread(OUT + "/sat18.jpg"); sx = MPP / 2; x0, z0 = d["gan"][:2]; g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32); hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
bl = lambda a, s: cv2.GaussianBlur(a, (0, 0), s); m = bl(g, 24); sd = np.sqrt(np.maximum(bl(g * g, 24) - m * m, 0)); xanh = ((hsv[:, :, 0] > 34) & (hsv[:, :, 0] < 90) & (hsv[:, :, 1] > 55)).astype(np.float32)
mai = (bl(g, 2) > 118) & (sd > 27) & (bl(xanh, 6) < .35); mai = cv2.morphologyEx(mai.astype(np.uint8), cv2.MORPH_OPEN, np.ones((9, 9)))
r = np.int32((np.float32(d["ranh"]) - [x0, z0]) / sx); cv2.fillPoly(mai, [cv2.convexHull(r)], 0); mep = np.zeros_like(mai); cv2.polylines(mep, [r], True, 1, int(24 / sx)); mai[mep > 0] = 0
n, lb, st, _ = cv2.connectedComponentsWithStats(mai); rng = np.random.default_rng(5); nha = []
for i in range(1, n):
    x, y, w, h, a = st[i]
    if a < 90: continue
    ys, xs = np.nonzero(lb[y:y + h, x:x + w] == i); (cx, cy), (rw, rh), go = cv2.minAreaRect(np.float32(np.c_[xs + x, ys + y])); W_, H_ = rw * sx, rh * sx
    if a / (rw * rh + 1) > .6 and max(W_, H_) < 90 and min(W_, H_) > 4: o = [(cx, cy, W_, H_, go)]
    else:   # mảng lớn dính nhau: rải nhà nhỏ theo lưới
        o = []; q = 11 / sx
        for yy in np.arange(y + q / 2, y + h, q):
            for xx in np.arange(x + q / 2, x + w, q):
                if lb[int(min(yy, lb.shape[0] - 1)), int(min(xx, lb.shape[1] - 1))] == i: o.append((xx, yy, 7.5 + 3 * rng.random(), 8 + 3 * rng.random(), 12))
    for cx, cy, w_, h_, go in o:
        X_, Z_ = cx * sx + x0, cy * sx + z0
        if (-720 < X_ < -280 and 440 < Z_ < 950) or (-1080 < X_ < -975 and -360 < Z_ < -60): continue      # bãi đất cát, không phải nhà
        c = im[int(min(cy, im.shape[0] - 1)), int(min(cx, im.shape[1] - 1))]; lon = w_ * h_ > 500; nha.append([round(cx * sx + x0, 1), round(cy * sx + z0, 1), round(w_, 1), round(h_, 1), round(math.radians(go), 2), round(float(rng.uniform(6, 9) if lon else rng.choice([3.6, 4.2, 7, 7.6, 10.5], p=[.3, .25, .25, .12, .08])), 1), int(c[2]) << 16 | int(c[1]) << 8 | int(c[0])])
ox, oy = map(float, open(k15 + "/origin.txt").read().split()); s15 = cv2.imread(k15 + "/sat.jpg"); X0, Z0 = (ox * 4 - 26705972.4288 - 1510) * MPP, (oy * 4 - 15757261.22169176 - 1740) * MPP
cv2.imwrite(OUT + "/sat15.jpg", s15, [cv2.IMWRITE_JPEG_QUALITY, 82])
json.dump(dict(vd3=gon(vd3, 12), ql22=gon(ql22, 12), kah=gon(kah, 8), xa=gon(xa, 14), ansuong=[8006.1, 1667.9], s15=[round(v, 1) for v in (X0, Z0, X0 + s15.shape[1] * 4 * MPP, Z0 + s15.shape[0] * 4 * MPP)], nha=nha), open(OUT + "/vi-tri.json", "w"), separators=(",", ":"))
print("nhà dân", len(nha), "vd3", vd3[0], vd3[-1], len(vd3), "ql22", ql22[0], ql22[-1], "kênh", [p for p in kah if abs(p[1]) < 900][:3], "s15", X0, Z0)
if len(sys.argv) > 5:
    v = cv2.resize(s15, None, fx=.5, fy=.5); T = lambda p: np.int32((np.array(p) - [X0, Z0]) / (8 * MPP))
    for p, c in ((vd3, (0, 140, 255)), (ql22, (255, 255, 255)), (kah, (255, 220, 0)), (xa, (0, 230, 120)), (d["ranh"], (0, 0, 255))): cv2.polylines(v, [T(p)], False, c, 3)
    cv2.circle(v, tuple(T([8006, 1668]).tolist()), 9, (0, 0, 255), -1); u = im.copy()
    for a in nha: cv2.drawContours(u, [np.int32(cv2.boxPoints((((a[0] - x0) / sx, (a[1] - z0) / sx), (a[2] / sx, a[3] / sx), math.degrees(a[4]))))], 0, (0, 0, 255), 2)
    u = cv2.resize(u, (int(u.shape[1] * v.shape[0] / u.shape[0]), v.shape[0])); cv2.imwrite(sys.argv[5], np.hstack([v, u]))
