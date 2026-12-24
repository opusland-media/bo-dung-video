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
# sân bãi (không phải nhà): sân bóng ở đất thể dục thể thao, sân nhỏ
truoc = len(nha); luoi(["x3"], "bong", 62, 96, 12, 12, 0); luoi(["x3"], "quan", 38, 20, 8, 8, 0) if len(nha) == truoc else None
san_tt = nha[truoc:]; del nha[truoc:]
for x, y, w_, d_, t in [(1500, 1120, 88, 30, 9), (1470, 1176, 34, 62, 6), (1540, 1186, 34, 62, 6), (1506, 1168, 44, 26, 3)]: them("bv", x, y, w_, d_, t, N)
for b in nha: cv2.fillPoly(occ, [chiem(b, 5)], 1)
# ---------- cây ----------
for b in san_tt: cv2.fillPoly(occ, [chiem(b, 3)], 1)
cay = []   # x, z, cao, loại (0 tán tròn, 1 cọ, 2 cây ngoài dự án)
def ghi(ys, xs, h0, h1, l=0):
    for y, x in zip(ys, xs):
        X, Z = W(x / K, y / K); cay.append((round(X, 1), round(Z, 1), round(float(rng.uniform(h0, h1)), 1), l))
def rai(mk, n, h0, h1, l=0):
    ys, xs = np.nonzero(mk); i = rng.choice(len(xs), min(n, len(xs)), replace=False); ghi(ys[i], xs[i], h0, h1, l)
def cach(mk, m, lech=0.0):
    """chọn điểm trong mặt nạ sao cho cách nhau ít nhất m mét (hàng cây, cột đèn)"""
    ys, xs = np.nonzero(mk); q = m / MPP * K; o = {}; r = []
    for i in np.lexsort((ys * 0.2 + xs, xs * 0.2 - ys)) if False else range(len(xs)):
        y, x = ys[i], xs[i]; a, b = int(y // q), int(x // q)
        if all((y - v[0]) ** 2 + (x - v[1]) ** 2 >= q * q for da in (-1, 0, 1) for db in (-1, 0, 1) for v in o.get((a + da, b + db), [])): o.setdefault((a, b), []).append((y, x)); r.append((y, x))
    return np.array(r).T if r else (np.array([], int), np.array([], int))
tr = (occ == 0); trong = cv2.erode(mr, np.ones((9, 9))) > 0
xa_duong = nd.distance_transform_edt(~duong) / K * MPP; xa_nuoc = nd.distance_transform_edt(~nuoc) / K * MPP
kho = ~nuoc & (c != 255)
xa_bien = nd.distance_transform_edt(xanh) / K * MPP                      # mét vào sâu trong công viên
loi = xanh & (((xa_bien > 13) & (xa_bien < 15.6)) | ((xa_bien > 40) & (xa_bien < 42.4))) & tr      # lối dạo
dao_ho = kho & (xa_nuoc > 5) & (xa_nuoc < 8.2) & ~duong & tr                                       # đường dạo ven hồ
cum = cv2.GaussianBlur(rng.normal(0, 1, c.shape).astype(np.float32), (0, 0), 22); cum = cum > np.quantile(cum, .42)       # cây mọc thành cụm, chừa bãi cỏ
rai(xanh & tr & ~L("x3") & cum & ~loi & ~dao_ho & (xa_nuoc > 9) & (xa_duong > 5) & trong, 4300, 6, 12)
hang = kho & (xa_duong > 2.6) & (xa_duong < 3.6) & tr & (xa_nuoc > 4); ghi(*cach(hang, 10), 7, 9)
ven = kho & (xa_nuoc > 9) & (xa_nuoc < 10) & tr & (xa_duong > 5); ghi(*cach(ven, 11), 8, 11, 1)
rai(np.isin(c, [I[k] for k in ("o", "tm")]) & tr & (xa_duong > 5), 1100, 4, 8); rai(np.isin(c, [I[k] for k in ("hoc", "thpt", "vh", "yte")]) & tr & (xa_duong > 5), 500, 5, 8)
mep = (mr > 0) & (cv2.erode(mr, np.ones((7, 7))) == 0) & ~nuoc; vm0 = np.zeros(c.shape, np.uint8); cv2.fillPoly(vm0, [S(vd3)], 1); vm0 = cv2.dilate(vm0, np.ones((15, 15))); ghi(*cach(mep & (vm0 == 0), 8), 6, 9)
# cây ngoài dự án: chấm lên chỗ ảnh vệ tinh đang là cây (xanh, sẫm), dày ở phía nam và sát ranh
hsv = cv2.cvtColor(cv2.GaussianBlur(sat, (0, 0), 1.2), cv2.COLOR_BGR2HSV).astype(int); la = (hsv[:, :, 0] > 38) & (hsv[:, :, 0] < 88) & (hsv[:, :, 1] > 70) & (hsv[:, :, 2] < 84)
ms = np.zeros(sat.shape[:2], np.uint8); cv2.fillPoly(ms, [np.int32(np.float32(ranh) + [560, 1100])], 1); xa_r = nd.distance_transform_edt(1 - ms) * MPP; la &= (xa_r > 14)
P_ = np.where(la, np.exp(-xa_r / 420.0), 0); P_ /= P_.sum(); ii = rng.choice(P_.size, 5200, replace=False, p=P_.ravel())
for i in ii: X, Z = W(i % P_.shape[1] - 560, i // P_.shape[1] - 1100); cay.append((round(X, 1), round(Z, 1), round(float(rng.uniform(3.5, 7.5)), 1), 2))
# cột đèn: hai bên đường và ven hồ
den = np.concatenate([np.array(cach(kho & (xa_duong > 1.2) & (xa_duong < 2.2) & trong, 27)).T, np.array(cach(dao_ho & (xa_nuoc > 5) & (xa_nuoc < 5.9), 24)).T])
den = [[round(v, 1) for v in W(x / K, y / K)] for y, x in den]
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
R = 3
hh, ww = c.shape; cc = cv2.resize(c.astype(np.uint8), (ww * R // 2 * 1, hh * R // 2 * 1), interpolation=cv2.INTER_NEAREST); cc = phieu(cc, 1.6); cc[cv2.resize((cv2.dilate(mr, None) == 0).astype(np.uint8), cc.shape[::-1], interpolation=cv2.INTER_NEAREST) > 0] = 255; TL = cc.shape[1] / CW   # px ảnh trên px z17
no = lambda s, a: cv2.GaussianBlur(rng.normal(0, 1, cc.shape).astype(np.float32), (0, 0), s) * a * s * 3
co = {"o": (178, 170, 156), "tm": (182, 172, 156), "do": (172, 165, 153), "do2": (172, 165, 153), "x1": (96, 118, 56), "x2": (88, 111, 50), "x3": (100, 122, 58), "nuoc": (60, 110, 116), "xe": (92, 93, 95), "hoc": (182, 164, 138), "vh": (206, 196, 180),
      "yte": (208, 206, 200), "kt": (176, 176, 172), "thpt": (196, 178, 150), "duong": (70, 71, 74)}
g = np.zeros((*cc.shape, 3), np.float32)
for k in ten: g[cc == I[k]] = co[k][::-1]
isx = np.isin(cc, [I["x1"], I["x2"], I["x3"]])
n1, n2 = no(1.0, 6), no(14, 5)
vang = cv2.GaussianBlur(cv2.resize(rng.normal(0, 1, (cc.shape[0] // 8, cc.shape[1] // 8)).astype(np.float32), cc.shape[::-1]), (0, 0), 20); vang = np.clip(vang / vang.std(), -2, 2)      # cỏ chỗ vàng chỗ xanh
g += (n1 + n2)[:, :, None] * np.where(isx, 1.5, 0.7)[:, :, None]
# sân cỏ trong lô nhà
lo_nha = np.isin(cc, [I[k] for k in ("o", "tm", "hoc", "thpt", "vh", "yte")])
nm = np.zeros(cc.shape, np.uint8)
for b in nha: cv2.fillPoly(nm, [np.int32(chiem(b) * (TL / K))], 1)
xa_nha = nd.distance_transform_edt(1 - nm) / TL * MPP          # mét tới nhà gần nhất
san = (xa_nha > 9) & ~((xa_nha > 21) & (xa_nha < 24))           # sân lát quanh nhà, vòng cỏ, lối dạo
g[lo_nha & san] = np.array(co["x2"][::-1], np.float32) + n1[lo_nha & san][:, None] * 1.4
dd = (cc == I["duong"]).astype(np.uint8); co_mask = isx | (lo_nha & san)
g += (np.array([-1, 3, 6], np.float32) * vang[:, :, None]) * co_mask[:, :, None]
do_ = np.isin(cc, [I["do"], I["do2"]]); ngo = do_ & (xa_nha > 7.5); g[ngo] = np.array(co["duong"][::-1], np.float32) * 1.22 + n1[ngo][:, None] * .6
yy, xx = np.mgrid[0:cc.shape[0], 0:cc.shape[1]].astype(np.float32); gn = np.radians(N); uu, vv = (xx * np.cos(gn) + yy * np.sin(gn)) / TL * MPP, (-xx * np.sin(gn) + yy * np.cos(gn)) / TL * MPP
gach = ~co_mask & ~ngo & np.isin(cc, [I[k] for k in ("o", "tm", "do", "do2", "hoc", "vh", "yte", "thpt")]) & (((uu % 4) < .45) | ((vv % 4) < .45)); g[gach] *= .9
xeb = (cc == I["xe"]) & ((vv % 17) < 10.5) & ((uu % 2.7) < .35); g[xeb] = (205, 208, 210)
rs = lambda m: cv2.resize(m.astype(np.uint8), cc.shape[::-1], interpolation=cv2.INTER_LINEAR) > 0
g[rs(loi)] = (150, 172, 188); g[rs(dao_ho)] = (146, 166, 186)
via = (cv2.dilate(dd, np.ones((13, 13))) > 0) & (dd == 0) & (cc != 255) & (cc != I["nuoc"]); g[via] = np.array((158, 164, 168), np.float32) + n1[via][:, None]
bv = (cv2.dilate(dd, np.ones((3, 3))) > 0) & (dd == 0) & via; g[bv] = (200, 204, 206)
dn = (cc == I["nuoc"]).astype(np.uint8); cat = (cv2.dilate(dn, np.ones((11, 11))) > 0) & (dn == 0) & (cc != I["duong"]) & (cc != 255); g[cat] = (128, 150, 164)
g = cv2.GaussianBlur(g, (0, 0), 0.8)
# tim đường nội khu
sk = nd.distance_transform_edt(dd); PT = lambda p: tuple(int(v * TL) for v in p)
vm = np.zeros(cc.shape, np.uint8); cv2.fillPoly(vm, [np.int32(np.float32(vd3) * TL)], 1)
tim = (sk > 4) & (sk == nd.maximum_filter(sk, 5)) & (vm == 0); net = tim & (((uu + vv) % 9) < 4.2); g[cv2.dilate(net.astype(np.uint8), np.ones((2, 1))) > 0] = (178, 186, 190)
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
# sân thể thao, hồ bơi
def hcn(b, w_, d_, du=0, dv=0):
    q = b["g"]; ox, oz = b["x"] + du * np.cos(q) - dv * np.sin(q), b["z"] + du * np.sin(q) + dv * np.cos(q); return np.int32(cv2.boxPoints((((ox / MPP + 950) * TL, (oz / MPP + 640) * TL), (w_ / MPP * TL, d_ / MPP * TL), np.degrees(q))))
tr_ = (225, 232, 235)
for b in san_tt:
    if b["k"] == "bong":
        for i in range(12): cv2.fillPoly(g, [hcn(b, 58, 92 / 12 + .4, 0, (i - 5.5) * 92 / 12)], (52, 126, 82) if i % 2 else (60, 138, 94))
        for w_, d_, dv in ((56, 88, 0), (32, 14, -37), (32, 14, 37), (14, 5, -41.5), (14, 5, 41.5)): cv2.polylines(g, [hcn(b, w_, d_, 0, dv)], True, tr_, 1, cv2.LINE_AA)
        cv2.polylines(g, [hcn(b, 56, .1)], True, tr_, 1, cv2.LINE_AA); cv2.circle(g, tuple(hcn(b, .1, .1)[0].tolist()), int(9 / MPP * TL), tr_, 1, cv2.LINE_AA)
    else: cv2.fillPoly(g, [hcn(b, 36, 18)], (70, 110, 60)); cv2.fillPoly(g, [hcn(b, 24, 11)], (150, 96, 52)); cv2.polylines(g, [hcn(b, 24, 11)], True, tr_, 1); cv2.polylines(g, [hcn(b, .1, 11)], True, tr_, 1)
for b in nha:
    if b["k"] == "truong": cv2.fillPoly(g, [hcn(b, 26, 15, 0, 9)], (72, 112, 66)); cv2.polylines(g, [hcn(b, 24, 13, 0, 9)], True, tr_, 1); cv2.polylines(g, [hcn(b, .1, 13, 0, 9)], True, tr_, 1)
tho = cv2.resize(np.isin(c, [I["o"], I["tm"]]).astype(np.uint8), cc.shape[::-1], interpolation=cv2.INTER_NEAREST); n_, lb_, st_, _ = cv2.connectedComponentsWithStats(tho); boi = []
for i in range(1, n_):
    if st_[i][4] < 9000 * TL * TL / 4: continue
    dt = np.minimum(nd.distance_transform_edt(lb_ == i) / TL * MPP, xa_nha); y, x = np.unravel_index(dt.argmax(), dt.shape); rr = min(dt[y, x], 26)
    if rr < 11: continue
    a_, b_ = rr * .62 / MPP * TL, rr * .34 / MPP * TL
    cv2.ellipse(g, (int(x), int(y)), (int(a_ + 7), int(b_ + 7)), N + 8, 0, 360, (150, 178, 196), -1, cv2.LINE_AA)
    cv2.ellipse(g, (int(x), int(y)), (int(a_), int(b_)), N + 8, 0, 360, (206, 172, 62), -1, cv2.LINE_AA); boi.append((x, y, a_))
    X, Z = W(x / TL, y / TL); cay[:] = [t for t in cay if (t[0] - X) ** 2 + (t[1] - Z) ** 2 > (rr * .62 + 5) ** 2]
# bóng tiếp xúc quanh chân nhà
ao = np.zeros(cc.shape, np.float32)
for b in nha: cv2.fillPoly(ao, [np.int32(chiem(b, 3) * (TL / K))], 1.0)
ao = cv2.GaussianBlur(ao, (0, 0), 6); g *= (1 - .38 * ao)[:, :, None]
A = np.zeros(cc.shape, np.uint8); cv2.fillPoly(A, [np.int32(np.float32(ranh) * TL)], 255); A = cv2.GaussianBlur(A, (0, 0), 1.5)
# sửa màu ngoài lớp trong viền
mrT = np.zeros(cc.shape, np.uint8); cv2.fillPoly(mrT, [np.int32(np.float32(ranh) * TL)], 1); xa_mep = nd.distance_transform_edt(mrT) / TL * MPP
bo_ = ((xa_mep < 5) | (cc == 255)) & (cv2.dilate(vm, np.ones((9, 9))) == 0) & (dn == 0); g[bo_] = np.array(co["x2"][::-1], np.float32) * .92 + n1[bo_][:, None] * 1.4
# ánh đèn hắt xuống đất buổi tối
q4 = 3; dm = np.zeros((cc.shape[0] // q4, cc.shape[1] // q4), np.float32); toa = lambda x, z: (int((x / MPP + 950) * TL / q4), int((z / MPP + 640) * TL / q4))
for x, z in den: cv2.circle(dm, toa(x, z), 3, 1.0, -1)
f1 = cv2.GaussianBlur(dm, (0, 0), 5); f2 = cv2.GaussianBlur(dm, (0, 0), 14); sang = f1 / f1.max() * .9 + f2 / f2.max() * .35
hn = np.zeros(dm.shape, np.float32); [cv2.fillPoly(hn, [np.int32(chiem(b, 8) * (TL / K / q4))], 1.0) for b in nha if b["k"] != "kho"]; hn = cv2.GaussianBlur(hn, (0, 0), 7) * .5
em = np.dstack([(sang * .42 + hn * .42), (sang * .74 + hn * .72), (sang * 1.0 + hn * 1.0)])
for x, y, a_ in boi: cv2.ellipse(em, (int(x / q4), int(y / q4)), (int(a_ / q4), int(a_ * .55 / q4)), N + 8, 0, 360, (.95, .75, .15), -1)
em = cv2.GaussianBlur(em, (0, 0), .8) * (cv2.resize(1 - dn, dm.shape[::-1])[:, :, None]); cv2.imwrite(OUT + "/den-dat.jpg", np.clip(em * 255, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 85])
cv2.imwrite(OUT + "/mat-dat.jpg", np.clip(g, 0, 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 88]); print("mặt đất", g.shape)
RX = [list(map(lambda v: round(v, 1), W(*p))) for p in ranh]; V = [list(map(lambda v: round(v, 1), W(*p))) for p in vd3]
x0, z0 = W(0, 0); x1, z1 = W(CW, CH)
sx0, sz0 = W(-560, -1100); sx1, sz1 = W(sat.shape[1] - 560, sat.shape[0] - 1100)
# sat17.jpg là ảnh đầu vào, không ghi đè
# ảnh nền rộng sat13.jpg (z13: 106.38 106.70 10.74 11.02) và sat16.jpg (z16: 106.500 106.578 10.822 10.902), tải bằng tools/tai-ve-tinh.py
RONG = [-17513.924270306637, -17964.208944346727, 17486.306929693365, 13207.578735653273]; VUA = [-4394.924295054748, -4824.140081226032, 4132.2768049452525, 4080.7444787739682]
GAN = [((53412597.3048889 / 2 - 26705972.4288) - 560 - 950) * MPP, ((31515186.82272319 / 2 - 15757261.22169176) - 1100 - 640) * MPP]; GAN += [GAN[0] + 4101 / 2 * MPP, GAN[1] + 4366 / 2 * MPP]      # sat18.jpg (z18: 106.5275 106.5495 10.8505 10.8735)
json.dump(dict(rong=RONG, vua=VUA, khung=[x0, z0, x1, z1], sat=[sx0, sz0, sx1, sz1], gan=GAN, den=[v for t in den for v in t], ranh=RX, vd3=V, nha=nha, cay=[v for t in cay for v in t], ho=ho), open(OUT + "/du-lieu.json", "w"), separators=(",", ":"))
from collections import Counter
print(Counter(b["k"] for b in nha), "cây", len(cay), "đèn", len(den), "sân", len(san_tt), "hồ bơi", len(boi), "hồ", [(len(h["ngoai"]), len(h["trong"])) for h in ho], "ha nước", round(nuoc.sum() / K / K * MPP ** 2 / 1e4, 1))

import os
if os.environ.get("XEM"): cv2.imwrite(os.environ["XEM"], cv2.resize(np.clip(g, 0, 255).astype(np.uint8), None, fx=.36, fy=.36, interpolation=cv2.INTER_AREA)); cv2.imwrite(os.environ["XEM"] + ".can.jpg", np.clip(g, 0, 255).astype(np.uint8)[2400:3500, 2600:4400])
