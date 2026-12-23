#!/usr/bin/env python3
"""Tải ảnh vệ tinh QUA CÁC NĂM (Esri World Imagery Wayback) cho hiệu ứng `VeTinhQuaNam`.

Dùng: python3 tools/anh-lich-su.py <Z> <kinh_do_tay> <kinh_do_dong> <vi_do_nam> <vi_do_bac> <thư_mục_ra> <năm> [<năm> ...]
Ví dụ: python3 tools/anh-lich-su.py 14 106.99 107.08 10.70 10.86 public/cbds_x/lichsu 2018 2021 2026

- Lưới toạ độ giống `tai-ve-tinh.py` (256 px mỗi ô ở mức Z), cùng khung thì chồng khít lên nhau.
- Ra: <năm>.jpg, origin.txt và ngay-chup.json.
- NĂM PHÁT HÀNH KHÁC NĂM CHỤP: Esri có khi phát hành ảnh chụp từ vài năm trước. Công cụ hỏi ngày chụp thật ở tâm khung;
  CHỮ TRÊN VIDEO PHẢI GHI THEO NGÀY CHỤP trong ngay-chup.json. Ảnh ghép có thể gồm nhiều ngày, nên nhìn lại ảnh trước khi dùng.
- Ghi nguồn trên hình: "Ảnh vệ tinh: Esri, Maxar".
"""
import concurrent.futures as cf, io, json, math, os, sys, time, urllib.request
from PIL import Image

CFG = "https://s3-us-west-2.amazonaws.com/config.maptiles.arcgis.com/waybackconfig.json"
Z = int(sys.argv[1]); LON0, LON1, LAT0, LAT1 = map(float, sys.argv[2:6]); OUT = sys.argv[6]; NAM = sys.argv[7:]
if not NAM: sys.exit(__doc__)
N = 2 ** Z
os.makedirs(OUT, exist_ok=True)


def tai(u, lan=4):
    for k in range(lan):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "bdv-map/1.0"}), timeout=15).read()
        except Exception:
            if k == lan - 1: raise
            time.sleep(1 + k)


def xy(lon, lat):
    return (lon + 180) / 360 * N * 256, (1 - math.log(math.tan(math.radians(lat)) + 1 / math.cos(math.radians(lat))) / math.pi) / 2 * N * 256


def ngay_chup(ban):
    """Ngày chụp thật ở tâm khung; None nếu Esri không trả lời."""
    lon, lat = (LON0 + LON1) / 2, (LAT0 + LAT1) / 2
    X = lon * 20037508.342789244 / 180
    Y = math.log(math.tan((90 + lat) * math.pi / 360)) * 6378137
    lop = max(0, 23 - Z)  # lớp dữ liệu ngày chụp xếp từ mức 23 trở xuống
    try:
        d = json.loads(tai(f"{ban['metadataLayerUrl']}/{lop}/query?f=json&where=1%3D1&outFields=SRC_DATE2,SRC_RES,NICE_NAME"
                           f"&geometry={X},{Y}&geometryType=esriGeometryPoint&inSR=102100&spatialRel=esriSpatialRelIntersects&returnGeometry=false", 2))
        a = d["features"][0]["attributes"]
        return time.strftime("%Y-%m-%d", time.gmtime(a["SRC_DATE2"] / 1000))
    except Exception:
        return None


bans = sorted(({**v, "ngay": v["itemTitle"].split("Wayback ")[1].rstrip(")")} for v in json.loads(tai(CFG)).values()), key=lambda v: v["ngay"])
x0, y0 = xy(LON0, LAT1); x1, y1 = xy(LON1, LAT0)
tx0, ty0, tx1, ty1 = int(x0 // 256), int(y0 // 256), int(x1 // 256), int(y1 // 256)
o = [(x, y) for x in range(tx0, tx1 + 1) for y in range(ty0, ty1 + 1)]


def mot_nam(nam):
    chon = [b for b in bans if b["ngay"].startswith(nam)]
    if not chon: return nam, None
    b = chon[-1]
    im = Image.new("RGB", ((tx1 - tx0 + 1) * 256, (ty1 - ty0 + 1) * 256))
    with cf.ThreadPoolExecutor(6) as ex:
        for (x, y), d in zip(o, ex.map(lambda t: tai(b["itemURL"].format(level=Z, row=t[1], col=t[0])), o)):
            im.paste(Image.open(io.BytesIO(d)).convert("RGB"), ((x - tx0) * 256, (y - ty0) * 256))
    ox, oy = x0 - tx0 * 256, y0 - ty0 * 256
    im = im.crop((round(ox), round(oy), round(ox + x1 - x0), round(oy + y1 - y0)))
    im.save(os.path.join(OUT, f"{nam}.jpg"), quality=84)
    return nam, {"phat_hanh": b["ngay"], "chup": ngay_chup(b), "co": im.size}


ket = {}
with cf.ThreadPoolExecutor(4) as ex:  # các năm tải song song
    for nam, k in ex.map(mot_nam, NAM):
        print(nam, k or "không có bản phát hành")
        if k: ket[nam] = k
open(os.path.join(OUT, "origin.txt"), "w").write(f"{x0} {y0}")
json.dump(ket, open(os.path.join(OUT, "ngay-chup.json"), "w"), ensure_ascii=False, indent=1)
