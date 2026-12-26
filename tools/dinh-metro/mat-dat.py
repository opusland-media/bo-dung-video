#!/usr/bin/env python3
"""Vẽ mặt đất cho cảnh "năm thửa đất" (hình minh họa, không phải nơi có thật): python3 tools/dinh-metro/mat-dat.py public/cbds_dinh/dat.jpg
Khung 160 x 160 m, tâm (0, 0), 16 px mỗi mét. Đường lớn chạy ngang từ y = 3 tới y = 23, dãy nhà của ta nằm phía trên (y < 0)."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
K, N = 16, 2560
r = np.random.default_rng(7)
def nhieu(mau, do, mo):
    a = np.array(Image.fromarray((r.random((N // mo, N // mo)) * 255).astype(np.uint8)).resize((N, N), 3), float) / 255 - .5
    b = r.random((N, N)) - .5
    return np.clip(np.array(mau)[None, None] + (a * do + b * do * .7)[..., None], 0, 255)
def o(a, b, c, d): return [(a + 80) * K, (b + 80) * K, (c + 80) * K, (d + 80) * K]
nen = nhieu((104, 112, 84), 34, 24)
def phu(vung, anh):
    m = Image.new("L", (N, N), 0); d = ImageDraw.Draw(m); [d.rectangle(o(*v), fill=255) for v in vung]
    m = np.array(m, float)[..., None] / 255; return nen * (1 - m) + anh * m
nen = phu([(-80, -80, 80, 80)], nhieu((128, 124, 114), 26, 40))           # sân bê tông khu dân cư
nen = phu([(-80, 0, 80, 3), (-80, 23, 80, 26)], nhieu((168, 158, 146), 14, 60))  # vỉa hè
nen = phu([(-80, 3, 80, 23)], nhieu((62, 65, 69), 14, 50))                 # nhựa đường
nen = phu([(-80, 12.1, 80, 13.9)], nhieu((74, 108, 58), 40, 12))           # dải phân cách cây xanh
nen = phu([(-80, -26, 80, -22.4), (-80, 48, 80, 51.6)], nhieu((92, 94, 95), 14, 40))  # hẻm sau
im = Image.fromarray(nen.astype(np.uint8)); d = ImageDraw.Draw(im)
for y in (3.5, 11.8, 14.2, 22.5): d.rectangle(o(-80, y - .09, 80, y + .09), fill=(226, 226, 220))
for y in (6.25, 9.05, 16.95, 19.75):
    for x in range(-80, 80, 8): d.rectangle(o(x, y - .08, x + 3.4, y + .08), fill=(224, 224, 218))
for x in np.arange(-80, 80, 1.2):  # gạch vỉa hè
    for a, b in ((0, 3), (23, 26)): d.line(o(x, a, x, b), fill=(140, 131, 121), width=1)
im.filter(ImageFilter.GaussianBlur(.7)).save(sys.argv[1], quality=90)
