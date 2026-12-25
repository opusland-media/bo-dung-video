#!/usr/bin/env python3
"""Sinh dữ liệu nút giao An Phú (tim các nhánh cầu, hầm, nhà cao tầng) từ OpenStreetMap.
Dùng: curl "https://api.openstreetmap.org/api/0.6/map.json?bbox=106.738,10.782,106.766,10.798" -o m.json; python3 tools/an-phu/sinh-du-lieu.py m.json
Toạ độ: px z14, gốc lon 106.66, lat 10.93 (cùng khung với cbds_ttlt)."""
import json, math, sys
d = json.load(open(sys.argv[1]))["elements"]
N = {e["id"]: (e["lon"], e["lat"]) for e in d if e["type"] == "node"}
W = {e["id"]: e for e in d if e["type"] == "way"}
G = 256 * 2 ** 14
Y = lambda la: (1 - math.log(math.tan(math.radians(la)) + 1 / math.cos(math.radians(la))) / math.pi) / 2 * G
OX, OY = (106.66 + 180) / 360 * G, Y(10.93)
q = lambda p: [round((p[0] + 180) / 360 * G - OX, 3), round(Y(p[1]) - OY, 3)]
def noi(*ids):
    L = []
    for i in ids:
        P = [q(N[n]) for n in W[i]["nodes"]]
        L += P if not L or math.dist(L[-1], P[0]) > 0.02 else P[1:]
    return L
duoi = (1279536538, 1124624505, 1279536530)
R = dict(
    n11=noi(1124624504, *duoi), n12=noi(1279536540, 1124624503, *duoi), noi=q(N[W[1124624504]["nodes"][-1]]),
    n2=noi(1279536529, 1279536532, 1124624506), n3=noi(1508068937, 1390009643), n4=noi(1390009642, 1508068938),
)
for k, v in {k: [i for i, w in W.items() if k in w.get("tags", {}).get("name", "") and "highway" in w["tags"]] for k in ("HC1-01", "HC1-02", "HC-01")}.items():
    R[k] = [dict(id=i, p=[q(N[n]) for n in W[i]["nodes"]]) for i in v]
nha = []
for w in W.values():
    t = w.get("tags", {})
    if "building" not in t: continue
    P = [q(N[n]) for n in w["nodes"]][:-1]
    if len(P) < 3: continue
    s = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1])) / 2
    h = float(t["height"].split()[0]) if "height" in t else float(t["building:levels"]) * 3.3 if "building:levels" in t else 0
    if h == 0:
        if abs(s) < 1.0: continue
        h = 9
    if s < 0: P.reverse()
    nha.append([round(h, 1), P, 0])
json.dump(nha, open("src/compositions/CBDSAnPhuNha.json", "w"))
json.dump(R, open("src/compositions/CBDSAnPhuHinh.json", "w"))
print(len(nha), {k: len(v) for k, v in R.items()})
for k in ("HC1-01", "HC1-02", "HC-01"):
    for w in R[k]: print(k, w["id"], w["p"][0], w["p"][-1])
