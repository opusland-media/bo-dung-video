#!/usr/bin/env python3
"""Sinh mặt bằng 3D khu nhà ở xã hội Bà Điểm từ bản đồ sử dụng đất 1/500 (đã nắn vào ảnh vệ tinh Mapbox z17).
Dùng: python3 sinh-mat-bang.py qh.png ../../public/cbds_bd/sat17.jpg H.npy ../../public/cbds_bd  (cần numpy, scipy, opencv-python-headless)
Toạ độ: x đông, z nam, mét; gốc = điểm (950, 640) của khung cắt [560,1100] trên ảnh z17."""
import sys, json, cv2, numpy as np
from scipy import ndimage as nd
Q, SAT, HF, OUT = sys.argv[1:5]
MPP = 1.17293
rng = np.random.default_rng(7)
q = cv2.imread(Q); sat = cv2.imread(SAT); H = np.load(HF)
K = 2.0                                  # điểm ảnh khung làm việc trên mỗi px z17
CW, CH = 1840, 1420
T = np.array([[K, 0, -560 * K], [0, K, -1100 * K], [0, 0, 1]], float) @ H
w = cv2.warpPerspective(q, T, (int(CW * K), int(CH * K)), flags=cv2.INTER_CUBIC)
S = lambda pts: np.int32(np.float32(pts) * K)
W = lambda x, y: ((x - 950) * MPP, (y - 640) * MPP)
LOP = {"o": (255, 192, 0), "tm": (180, 140, 0), "do": (255, 0, 0), "do2": (212, 0, 0), "x1": (110, 224, 0), "x2": (90, 184, 0), "x3": (0, 180, 0),
       "nuoc": (0, 90, 184), "xe": (165, 165, 165), "hoc": (184, 92, 92), "vh": (224, 100, 140), "yte": (255, 0, 190), "kt": (85, 55, 110), "thpt": (185, 45, 0), "duong": (95, 88, 88)}
ten = list(LOP); mau = np.array([LOP[k][::-1] for k in ten], np.float32)
d = np.linalg.norm(w[:, :, None, :].astype(np.float32) - mau[None, None], axis=3)
c = d.argmin(2); xa = d.min(2) > 42
idx = nd.distance_transform_edt(xa, return_distances=False, return_indices=True)
c = c[idx[0], idx[1]]
# bỏ ký hiệu tròn, chữ, chấm ranh: bỏ phiếu theo vùng lân cận
def phieu(c, s):
    v = np.stack([cv2.GaussianBlur((c == i).astype(np.float32), (0, 0), s) for i in range(len(ten))]); return v.argmax(0)
c = phieu(c, 3.0)
I = {k: i for i, k in enumerate(ten)}
def lap(k, pts): cv2.fillPoly(m8, [S(pts)], I[k])
m8 = c.astype(np.uint8)
ranh = [(345, 48), (1782, 268), (1583, 1248), (168, 965)]
# Kênh 8 (giữ là kênh nước), xoá chữ và chấm ranh
lap("x1", [(318, 206), (700, 268), (1735, 484), (1733, 520), (700, 312), (303, 246)]); lap("nuoc", [(300, 224), (700, 284), (1740, 497), (1737, 509), (700, 300), (300, 240)])
lap("nuoc", [(303, 244), (640, 306), (638, 334), (303, 268)]); lap("nuoc", [(712, 316), (1570, 487), (1480, 520), (1000, 400), (850, 352), (712, 345)])
# ký hiệu lớn đè lên lô
for k, x, y, r in [("thpt", 590, 213, 28), ("hoc", 1465, 255, 24), ("hoc", 1583, 292, 24), ("hoc", 1672, 306, 24), ("xe", 1207, 202, 24), ("xe", 1720, 462, 14), ("hoc", 351, 625, 26), ("hoc", 252, 776, 26), ("xe", 389, 776, 26),
                   ("hoc", 232, 876, 26), ("xe", 870, 1040, 24), ("hoc", 916, 1050, 24), ("hoc", 1014, 1070, 24), ("hoc", 1098, 1081, 24), ("hoc", 1311, 1004, 22), ("xe", 1550, 896, 20), ("hoc", 1507, 1008, 24), ("hoc", 1553, 1017, 24), ("xe", 1356, 1119, 24), ("yte", 1570, 1122, 22)]:
    cv2.circle(m8, (int(x * K), int(y * K)), int(r * K), I[k], -1)
# Vành đai 3
vd3 = [(697, 100), (760, 112), (592, 1048), (527, 1030)]
lap("duong", vd3)
mr = np.zeros(m8.shape, np.uint8); cv2.fillPoly(mr, [S(ranh)], 255)
c = phieu(m8, 2.0); c[cv2.dilate(mr, None) == 0] = 255
L = lambda k: (c == I[k])
xanh = L("x1") | L("x2") | L("x3"); nuoc = L("nuoc"); duong = L("duong")

# ---------- công trình ----------
nha = []   # {k, x, z, w, d, t(tầng), g(góc rad), s(thứ tự mọc)}
def them(k, x, y, w_, d_, t, g, **e): X, Z = W(x, y); nha.append(dict(k=k, x=round(X, 1), z=round(Z, 1), w=w_, d=d_, t=t, g=round(np.radians(g), 3), **e))
N = 12.0      # trục đông-tây của khu đất dốc xuống khoảng 12 độ
# tây Vành đai 3 (đơn vị ở số 1, tối đa 18 tầng)
for x, y in [(338, 318), (398, 330), (548, 362), (602, 374), (540, 462), (592, 474), (520, 566), (572, 578), (498, 676), (550, 688), (478, 738), (530, 750), (470, 818), (518, 830), (508, 868)][:14]:
    them("o18", x, y, 22, 62, 18, N)
# dải bắc (30 tầng)
for x, y in [(782, 180), (828, 189), (874, 198), (950, 226), (992, 236), (1034, 246), (1112, 262), (1152, 270), (1192, 279), (1350, 316), (1394, 326), (1438, 336), (1510, 352), (1548, 360), (1584, 368), (1652, 382), (1688, 390), (1724, 398)]:
    them("o30", x, y, 20, 58, 26 + int(rng.integers(0, 5)), N)
# bán đảo (nhà thương mại, 30 tầng)
for x, y, g in [(845, 420, 20), (838, 478, 8), (822, 550, 2), (824, 616, -6), (846, 700, -22), (880, 752, -28), (932, 850, -38), (984, 886, -48)]:
    them("tm30", x, y, 46, 30, 30, g)
# bờ đông và nam hồ
for x, y, g, t in [(1640, 556, 12, 28), (1692, 570, 12, 28), (1528, 612, 55, 26), (1562, 652, 55, 26), (1540, 736, 12, 28), (1532, 800, 12, 28), (1128, 968, -30, 24), (1160, 918, -30, 24), (1222, 916, 8, 28), (1276, 922, 12, 28),
                   (1336, 936, 14, 28), (1384, 948, 14, 28), (1450, 946, 42, 26), (1504, 890, 56, 26)]:
    them("o30", x, y, 22, 54, t, g)
# lô thấp tầng: tự rải theo hình lô
occ = np.zeros(m8.shape, np.uint8)
def chiem(b, no=0):
    p = cv2.boxPoints((((b["x"] / MPP + 950) * K, (b["z"] / MPP + 640) * K), ((b["w"] + no) / MPP * K, (b["d"] + no) / MPP * K), np.degrees(b["g"]))); return np.int32(p)
def luoi(k, loai, w_, d_, hx, hz, t, nghieng=N, le=6):
    """rải khối w×d theo lưới trong lô lớp k, chỉ giữ khối nằm trọn trong lô"""
    mk = np.isin(c, [I[a] for a in k]).astype(np.uint8); n, lb, st, ct = cv2.connectedComponentsWithStats(mk)
    g = np.radians(nghieng); u, v = np.array([np.cos(g), np.sin(g)]), np.array([-np.sin(g), np.cos(g)])
    for i in range(1, n):
        if st[i][4] < 1500 * K * K / 2: continue
        lo = cv2.erode((lb == i).astype(np.uint8), np.ones((int(le / MPP * K),) * 2, np.uint8)); cx = ct[i] / K
        best = []
        for ox in np.linspace(0, 1, 5)[:-1]:
            for oz in np.linspace(0, 1, 5)[:-1]:
                r = []
                for a in range(-12, 13):
                    for b_ in range(-14, 15):
                        p = cx + (u * (a + ox) * (w_ + hx) + v * (b_ + oz) * (d_ + hz)) / MPP
                        X, Z = W(*p); b = dict(k=loai, x=round(X, 1), z=round(Z, 1), w=w_, d=d_, t=t, g=round(g, 3)); pl = chiem(b)
                        if (pl < 0).any() or (pl[:, 0] >= lo.shape[1]).any() or (pl[:, 1] >= lo.shape[0]).any(): continue
                        if all(lo[y, x] for x, y in pl) and lo[pl[:, 1].mean().astype(int), pl[:, 0].mean().astype(int)]: r.append(b)
                if len(r) > len(best): best = r
        nha.extend(best)
luoi(["hoc", "thpt"], "truong", 64, 46, 12, 14, 4, le=4)
luoi(["do", "do2"], "pho", 52, 14, 8, 12, 4, le=4)
luoi(["vh"], "vanhoa", 44, 36, 14, 14, 3)
luoi(["xe"], "nhaxe", 52, 44, 14, 14, 4)
luoi(["kt"], "kho", 60, 30, 18, 20, 2)
for x, y, w_, d_, t in [(1500, 1120, 88, 30, 9), (1470, 1176, 34, 62, 6), (1540, 1186, 34, 62, 6), (1506, 1168, 44, 26, 3)]: them("bv", x, y, w_, d_, t, N)
for b in nha: cv2.fillPoly(occ, [chiem(b, 5)], 1)
# ---------- cây ----------
cay = []
def rai(mk, n, h0, h1):
    ys, xs = np.nonzero(mk)
    for i in rng.choice(len(xs), min(n, len(xs)), replace=False):
        X, Z = W(xs[i] / K, ys[i] / K); cay.append((round(X, 1), round(Z, 1), round(float(rng.uniform(h0, h1)), 1)))
tr = (occ == 0)
bo = cv2.erode(nuoc.astype(np.uint8), np.ones((5, 5))) == 0
vien = (cv2.dilate(duong.astype(np.uint8), np.ones((9, 9))) > 0) & ~(cv2.dilate(duong.astype(np.uint8), np.ones((3, 3))) > 0) & ~nuoc & tr & (c != 255)
rai(xanh & tr & ~(cv2.dilate(nuoc.astype(np.uint8), np.ones((9, 9))) > 0), 4300, 5, 11); rai(vien, 1700, 6, 9)
rai(np.isin(c, [I[k] for k in ("o", "tm")]) & tr, 900, 4, 8); rai(np.isin(c, [I[k] for k in ("hoc", "thpt", "vh", "yte", "do")]) & tr, 700, 4, 8)
# ---------- mặt nước ----------
def vong(mk, mn):
    r = []; cs, _ = cv2.findContours(mk.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    for a in cs:
        if cv2.contourArea(a) < mn * K * K: continue
        p = a[:, 0].astype(float); n = 5; p = np.stack([nd.uniform_filter1d(p[:, i], 2 * n + 1, mode="wrap") for i in (0, 1)], 1)
        p = cv2.approxPolyDP(p.astype(np.float32).reshape(-1, 1, 2), 0.7, True)[:, 0]; r.append([[round(float(v), 1) for v in W(x / K, y / K)] for x, y in p])
    return r
lo_nuoc = nuoc.astype(np.uint8); cs, hi = cv2.findContours(lo_nuoc, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
def tron(a):
    p = a[:, 0].astype(float); p = np.stack([nd.uniform_filter1d(p[:, i], 9, mode="wrap") for i in (0, 1)], 1); p = cv2.approxPolyDP(p.astype(np.float32).reshape(-1, 1, 2), 0.7, True)[:, 0]
    return [[round(float(v), 1) for v in W(x / K, y / K)] for x, y in p]
ho = []
for i, a in enumerate(cs):
    if hi[0][i][3] >= 0 or cv2.contourArea(a) < 900 * K * K / 4: continue
    ho.append(dict(ngoai=tron(a), trong=[tron(cs[j]) for j in range(len(cs)) if hi[0][j][3] == i and cv2.contourArea(cs[j]) > 300]))
# ---------- ảnh mặt đất ----------
R = 2
hh, ww = c.shape; cc = cv2.resize(c.astype(np.uint8), (ww * R // 2 * 1, hh * R // 2 * 1), interpolation=cv2.INTER_NEAREST); TL = cc.shape[1] / CW   # px ảnh trên px z17
no = lambda s, a: cv2.GaussianBlur(rng.normal(0, 1, cc.shape).astype(np.float32), (0, 0), s) * a * s * 3
co = {"o": (206, 201, 190), "tm": (212, 204, 190), "do": (204, 198, 188), "do2": (204, 198, 188), "x1": (112, 142, 62), "x2": (98, 130, 54), "x3": (120, 150, 72), "nuoc": (60, 110, 116), "xe": (170, 170, 168), "hoc": (196, 178, 150), "vh": (206, 196, 180),
      "yte": (208, 206, 200), "kt": (176, 176, 172), "thpt": (196, 178, 150), "duong": (74, 76, 80)}
g = np.zeros((*cc.shape, 3), np.float32)
for k in ten: g[cc == I[k]] = co[k][::-1]
isx = np.isin(cc, [I["x1"], I["x2"], I["x3"]])
n1, n2 = no(1.0, 5), no(9, 4)
g += (n1 + n2)[:, :, None] * np.where(isx, 1.5, 0.45)[:, :, None]
# sân cỏ trong lô nhà
lo_nha = np.isin(cc, [I[k] for k in ("o", "tm", "hoc", "thpt", "vh", "yte")])
nm = np.zeros(cc.shape, np.uint8)
for b in nha: cv2.fillPoly(nm, [np.int32(chiem(b) * (TL / K))], 1)
xa_nha = nd.distance_transform_edt(1 - nm) / TL * MPP          # mét tới nhà gần nhất
san = (xa_nha > 9) & ~((xa_nha > 21) & (xa_nha < 24))           # sân lát quanh nhà, vòng cỏ, lối dạo
g[lo_nha & san] = np.array(co["x2"][::-1], np.float32) + n1[lo_nha & san][:, None] * 1.4
dd = (cc == I["duong"]).astype(np.uint8); via = (cv2.dilate(dd, np.ones((9, 9))) > 0) & (dd == 0) & (cc != 255) & (cc != I["nuoc"]); g[via] = (196, 200, 202)
dn = (cc == I["nuoc"]).astype(np.uint8); cat = (cv2.dilate(dn, np.ones((13, 13))) > 0) & (dn == 0) & (cc != I["duong"]) & (cc != 255); g[cat] = (168, 196, 212)
g = cv2.GaussianBlur(g, (0, 0), 0.8)
# tim đường nội khu
sk = nd.distance_transform_edt(dd); PT = lambda p: tuple(int(v * TL) for v in p)
vm = np.zeros(cc.shape, np.uint8); cv2.fillPoly(vm, [np.int32(np.float32(vd3) * TL)], 1)
tim = (sk > 4) & (sk == nd.maximum_filter(sk, 5)) & (vm == 0); g[cv2.dilate(tim.astype(np.uint8), np.ones((2, 2))) > 0] = (190, 200, 205)
# Vành đai 3: 2 đường song hành, cao tốc giữa, dải cây
a0, a1, b1, b0 = [np.array(p, float) for p in vd3]
def dai(u0, u1, col):
    cv2.fillPoly(g, [np.int32(np.array([a0 + (a1 - a0) * u0, a0 + (a1 - a0) * u1, b0 + (b1 - b0) * u1, b0 + (b1 - b0) * u0]) * TL)], col)
dai(0, 1, (80, 77, 74)); dai(.20, .27, (58, 128, 100)); dai(.73, .80, (58, 128, 100)); dai(.485, .515, (62, 134, 104))
def vach(u, dut, mau_, day=1):
    p, r = a0 + (a1 - a0) * u, b0 + (b1 - b0) * u; n = 170 if dut else 1
    for i in range(n):
        s, e = (i / n, (i + .45) / n) if dut else (0, 1); cv2.line(g, PT(p + (r - p) * s), PT(p + (r - p) * e), mau_, day, cv2.LINE_AA)
for u in (.02, .19, .28, .478, .522, .72, .81, .98): vach(u, False, (225, 228, 230))
for u in (.105, .345, .41, .59, .655, .895): vach(u, True, (225, 228, 230))
# bóng tiếp xúc quanh chân nhà
ao = np.zeros(cc.shape, np.float32)
for b in nha: cv2.fillPoly(ao, [np.int32(chiem(b, 3) * (TL / K))], 1.0)
ao = cv2.GaussianBlur(ao, (0, 0), 6); g *= (1 - .38 * ao)[:, :, None]
A = np.zeros(cc.shape, np.uint8); cv2.fillPoly(A, [np.int32(np.float32(ranh) * TL)], 255); A = cv2.GaussianBlur(A, (0, 0), 1.5)
# sửa màu ngoài lớp trong viền
g[cc == 255] = (70, 110, 90)
cv2.imwrite(OUT + "/mat-dat.jpg", np.clip(g, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88]); print("mặt đất", g.shape)
RX = [list(map(lambda v: round(v, 1), W(*p))) for p in ranh]; V = [list(map(lambda v: round(v, 1), W(*p))) for p in vd3]
x0, z0 = W(0, 0); x1, z1 = W(CW, CH)
sx0, sz0 = W(-560, -1100); sx1, sz1 = W(sat.shape[1] - 560, sat.shape[0] - 1100)
cv2.imwrite(OUT + "/sat17.jpg", sat, [cv2.IMWRITE_JPEG_QUALITY, 88])
# ảnh nền rộng sat13.jpg (z13: 106.38 106.70 10.74 11.02) và sat16.jpg (z16: 106.500 106.578 10.822 10.902), tải bằng tools/tai-ve-tinh.py
RONG = [-17513.924270306637, -17964.208944346727, 17486.306929693365, 13207.578735653273]; VUA = [-4394.924295054748, -4824.140081226032, 4132.2768049452525, 4080.7444787739682]
json.dump(dict(rong=RONG, vua=VUA, khung=[x0, z0, x1, z1], sat=[sx0, sz0, sx1, sz1], ranh=RX, vd3=V, nha=nha, cay=[v for t in cay for v in t], ho=ho), open(OUT + "/du-lieu.json", "w"), separators=(",", ":"))
from collections import Counter
print(Counter(b["k"] for b in nha), "cây", len(cay), "hồ", [(len(h["ngoai"]), len(h["trong"])) for h in ho], "ha nước", round(nuoc.sum() / K / K * MPP ** 2 / 1e4, 1))
