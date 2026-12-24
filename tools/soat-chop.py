#!/usr/bin/env python3
"""Tìm khung bị chớp (sáng/tối vọt lên rồi về ngay): python3 tools/soat-chop.py <video.mp4> [ngưỡng=2]"""
import re, subprocess, sys
f, ng = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 2
r = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-vf", "scale=108:-2,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-", "-an", "-f", "null", "-"], capture_output=True, text=True)
y = [float(x) for x in re.findall(r"YAVG=([\d.]+)", r.stdout)]
d = [b - a for a, b in zip(y, y[1:])]
c = [(i + 1, round(a, 1), round(b, 1)) for i, (a, b) in enumerate(zip(d, d[1:])) if a * b < 0 and min(abs(a), abs(b)) > ng]
print(len(y), "khung;", "KHÔNG chớp" if y and not c else f"nghi chớp (khung, vọt, về): {c}")
sys.exit(0 if y and not c else 1)
