import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { LT_TIMING } from "./CBDSLtTiming";
import { LT } from "./CBDSLtData";

/**
 * Chuyện BĐS: "Sân bay Long Thành: đi từ trung tâm TP.HCM, Bình Dương cũ bằng đường nào" (dọc 1080×1920).
 * Phong cách CBDSVanhDai4 (2D, camera spline). Ảnh vệ tinh Mapbox z14 + nền vùng z11. Tuyến/ranh: © OpenStreetMap contributors.
 * Luật khoanh vùng (docs/hieu-ung-video-ban-do.md): nói tới sân bay, phường nào thì khoanh vùng đó.
 * Số liệu: Thanh Niên 02/12/2026, CafeF 19/11/2026, Báo Xây dựng 19/11/2026, Dân trí 23/11/2026, VnExpress 16/7/2026, Báo Xây dựng 16/12/2026.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff", ORANGE = "#FF9F43", GREEN = "#7CF29A", PINK = "#FF7AB6";
const FPS = 30, W = 1080, H = 1920;
const IW = 4893, IH = 2847; // Mapbox z14
const REG = { left: -3844.78, top: -5581.55, w: 12240, h: 13640 }; // Mapbox z11 (×8)
const SAFE = { l: 108, r: 972, t: 150, b: 1770 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1);
const inout = Easing.bezier(0.45, 0, 0.55, 1);
const prog = (f: number, a: number, d: number) => interpolate(f, [a, a + d], [0, 1], { ...clamp, easing: ease });
const win = (t: number, a: number, b: number, k = 0.5) => { k = Math.min(k, (b - a) / 2.05); return interpolate(t, [a, a + k, b - k, b], [0, 1, 1, 0], clamp); };

type Pt = [number, number];
const pt = (k: keyof typeof LT) => LT[k] as unknown as Pt;
const ring = (k: keyof typeof LT) => LT[k] as unknown as Pt[];

/* ---------- hình học tuyến ---------- */
const mkRoute = (PTS: Pt[]) => {
  const cum: number[] = [0];
  for (let i = 1; i < PTS.length; i++) cum.push(cum[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1]));
  const total = cum[cum.length - 1];
  const at = (d: number): Pt => {
    d = Math.max(0, Math.min(total, d));
    let lo = 1, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < d) lo = m + 1; else hi = m; }
    const a = PTS[lo - 1], b = PTS[lo], t = (d - cum[lo - 1]) / Math.max(1e-6, cum[lo] - cum[lo - 1]);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const distOf = (p: Pt) => {
    let best = { e: Infinity, d: 0 };
    for (let i = 1; i < PTS.length; i++) {
      const a = PTS[i - 1], b = PTS[i], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L));
      const e = Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
      if (e < best.e) best = { e, d: cum[i - 1] + t * Math.sqrt(L) };
    }
    return best.d;
  };
  const path = (a: number, b: number): string => {
    if (b <= a) return "";
    const pts: Pt[] = [at(a)];
    for (let i = 0; i < PTS.length; i++) if (cum[i] > a && cum[i] < b) pts.push(PTS[i]);
    pts.push(at(b));
    return "M" + pts.map((p) => p.join(" ")).join(" L");
  };
  const angle = (d: number) => { const a = at(d - 8), b = at(d + 8); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; };
  return { cum, total, at, distOf, path, angle };
};
type Route = ReturnType<typeof mkRoute>;
const RA = mkRoute(LT.A as unknown as Pt[]);
const RB = mkRoute(LT.B as unknown as Pt[]);
const poly = (L: Pt[]) => "M" + L.map((p) => p.join(" ")).join(" L") + " Z";
const centroid = (L: Pt[]): Pt => { let x = 0, y = 0; L.forEach((p) => { x += p[0]; y += p[1]; }); return [x / L.length, y / L.length]; };

const T = LT_TIMING.starts;
const startOf = (k: keyof typeof T) => Math.round(T[k] * FPS);
export const CBDS_LT_FRAMES = Math.round((LT_TIMING.total + 1.4) * FPS);

/* ---------- mốc trên tuyến ---------- */
const A_LT = RA.distOf(pt("nutLT")), A_SB = RA.distOf(pt("nutSB")), A_AP = RA.distOf(pt("anphu"));
const B_TV = RB.distOf(pt("tanvan")), B_HLD = RB.distOf(pt("hld")), B_NT = RB.distOf(pt("cauNT")), B_25 = RB.distOf(pt("c25a")), B_T1 = RB.distOf(pt("nut25C"));

/* ---------- xe chạy: [giây, quãng đường] ---------- */
const keyed = (K: [number, number][], total: number) => (t: number) => {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) {
    const [t0, d0] = K[i - 1], [t1, d1] = K[i];
    if (t <= t1) return d0 + (d1 - d0) * inout((t - t0) / (t1 - t0));
  }
  return Math.min(total, K[K.length - 1][1]);
};
const carA = keyed([[24.0, 0], [31.4, A_LT], [34.6, A_SB], [37.2, RA.total]], RA.total);
const carB = keyed([[40.5, 0], [42.2, B_TV], [47.7, B_HLD], [49.4, B_NT], [52.4, B_T1], [53.9, RB.total]], RB.total);

/* ---------- máy quay [giây, cx, cy, s] (Hermite, luôn hướng Bắc) ---------- */
const OV: [number, number] = [2300, 1350];
const AIR: [number, number] = [4060, 1990];
type K = [number, number, number, number];
const follow = (r: Route, car: (t: number) => number, t0: number, t1: number, s: number, lead = 0.6, dt = 0.9): K[] => {
  const out: K[] = [];
  for (let t = t0; t <= t1 + 1e-6; t += dt) { const p = r.at(car(t + lead)); out.push([t, p[0], p[1], s]); }
  return out;
};
const KEYS: K[] = [
  [0, AIR[0], AIR[1], 0.62], [3.6, 3950, 1900, 0.5], [5.6, OV[0], OV[1], 0.235], [7.6, OV[0], OV[1], 0.235],
  [9.6, AIR[0], AIR[1], 0.5], [13.4, AIR[0], AIR[1], 0.56], [20.6, AIR[0] - 30, AIR[1], 0.6],
  [22.6, 300, 1880, 0.72], [23.8, 300, 1880, 0.76],
  ...follow(RA, carA, 24.8, 30.6, 0.52),
  ...follow(RA, carA, 31.4, 36.6, 0.5),
  [38.6, 1060, 330, 0.66], [40.0, 1080, 330, 0.7],
  ...follow(RB, carB, 41.0, 46.8, 0.46, 0.7),
  ...follow(RB, carB, 47.7, 53.0, 0.44, 0.7),
  [55.2, 2000, 1500, 0.27], [56.4, 2000, 1500, 0.28],
  [58.4, 3150, 2250, 0.5], [61.0, 3200, 2200, 0.48],
  [62.8, OV[0], OV[1], 0.235], [66.2, OV[0], OV[1], 0.24],
  [68.0, 1550, 1450, 0.25], [72.4, 1560, 1450, 0.262],
  [74.2, OV[0], OV[1], 0.232], [LT_TIMING.total + 1.4, OV[0], OV[1], 0.24],
];
const camAt = (t: number) => {
  const n = KEYS.length;
  if (t <= KEYS[0][0]) return { cx: KEYS[0][1], cy: KEYS[0][2], s: KEYS[0][3] };
  if (t >= KEYS[n - 1][0]) return { cx: KEYS[n - 1][1], cy: KEYS[n - 1][2], s: KEYS[n - 1][3] };
  let i = 0; while (KEYS[i + 1][0] < t) i++;
  const v = (k: K) => [k[1], k[2], Math.log(k[3])];
  const k0 = KEYS[Math.max(0, i - 1)], k1 = KEYS[i], k2 = KEYS[i + 1], k3 = KEYS[Math.min(n - 1, i + 2)];
  const h = k2[0] - k1[0], u = (t - k1[0]) / h;
  const p1 = v(k1), p2 = v(k2), p0 = v(k0), p3 = v(k3);
  const m1 = p1.map((_, j) => (i === 0 ? 0 : ((p2[j] - p0[j]) / (k2[0] - k0[0])) * h * 0.8));
  const m2 = p1.map((_, j) => (i + 2 >= n ? 0 : ((p3[j] - p1[j]) / (k3[0] - k1[0])) * h * 0.8));
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const r = p1.map((_, j) => h00 * p1[j] + h10 * m1[j] + h01 * p2[j] + h11 * m2[j]);
  return { cx: r[0], cy: r[1], s: Math.exp(r[2]) };
};

/* ---------- vật thể ---------- */
const Defs: React.FC = () => (
  <defs>
    <linearGradient id="cBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#9AA2A6" /><stop offset="0.2" stopColor="#E3E6E7" /><stop offset="0.5" stopColor="#FAFBFB" /><stop offset="0.8" stopColor="#D6DADC" /><stop offset="1" stopColor="#8B9498" />
    </linearGradient>
    <linearGradient id="cGlass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#0C151B" /><stop offset="0.5" stopColor="#2E4654" /><stop offset="1" stopColor="#0C151B" />
    </linearGradient>
    <radialGradient id="cBeam" cx="0" cy="0.5" r="1">
      <stop offset="0" stopColor="#FFF6D8" stopOpacity="0.35" /><stop offset="1" stopColor="#FFF6D8" stopOpacity="0" />
    </radialGradient>
    <filter id="cShadow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2.5" /></filter>
    <filter id="lineGlow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="zoneGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5" /></filter>
  </defs>
);
const Car: React.FC<{ r: Route; d: number; sw: number; lane?: number }> = ({ r, d, sw, lane = 0 }) => {
  const [x, y] = r.at(d), a = r.angle(d), k = (n: number) => n * sw;
  const L = k(30), Wd = k(14);
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) translate(0 ${k(lane)})`}>
      <rect x={-L / 2 + k(4)} y={-Wd / 2 + k(5)} width={L} height={Wd} rx={k(4)} fill="#000" opacity={0.55} filter="url(#cShadow)" />
      <path d={`M ${L / 2} ${-k(4)} L ${L / 2 + k(50)} ${-k(14)} L ${L / 2 + k(50)} ${k(14)} L ${L / 2} ${k(4)} Z`} fill="url(#cBeam)" />
      <rect x={-L / 2} y={-Wd / 2} width={L} height={Wd} rx={k(4.5)} fill="url(#cBody)" stroke="#3A4246" strokeWidth={k(0.7)} />
      <path d={`M ${k(3)} ${-Wd / 2 + k(1.6)} L ${k(8)} ${-Wd / 2 + k(2.6)} L ${k(8)} ${Wd / 2 - k(2.6)} L ${k(3)} ${Wd / 2 - k(1.6)} Z`} fill="url(#cGlass)" />
      <rect x={-k(9)} y={-Wd / 2 + k(2.2)} width={k(11)} height={Wd - k(4.4)} rx={k(1.5)} fill="#E9ECED" stroke="#B5BCBF" strokeWidth={k(0.5)} />
      <rect x={L / 2 - k(2)} y={-Wd / 2 + k(1.5)} width={k(1.6)} height={k(3)} rx={k(0.6)} fill="#FFF3C4" />
      <rect x={L / 2 - k(2)} y={Wd / 2 - k(4.5)} width={k(1.6)} height={k(3)} rx={k(0.6)} fill="#FFF3C4" />
    </g>
  );
};
const RouteLine: React.FC<{ d: string; sw: number; color: string; faint?: boolean; w?: number }> = ({ d, sw, color, faint, w = 1 }) => {
  if (!d) return null;
  const j = { fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  if (faint) return <>
    <path d={d} {...j} stroke="#050A08" strokeOpacity={0.45} strokeWidth={3.4 * sw * w} />
    <path d={d} {...j} stroke={color} strokeOpacity={0.5} strokeWidth={1.5 * sw * w} />
  </>;
  return <>
    <path d={d} {...j} stroke={color} strokeOpacity={0.32} strokeWidth={11 * sw * w} filter="url(#lineGlow)" />
    <path d={d} {...j} stroke="#050A08" strokeOpacity={0.7} strokeWidth={5.4 * sw * w} />
    <path d={d} {...j} stroke={color} strokeWidth={3 * sw * w} />
    <path d={d} {...j} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={0.8 * sw * w} />
  </>;
};
// đầu tuyến đang vẽ: chấm sáng nhỏ
const Tip: React.FC<{ p: Pt; sw: number; color: string }> = ({ p, sw, color }) => <>
  <circle cx={p[0]} cy={p[1]} r={9 * sw} fill={color} opacity={0.35} filter="url(#lineGlow)" />
  <circle cx={p[0]} cy={p[1]} r={3.6 * sw} fill="#fff" />
</>;
const Pin: React.FC<{ at: Pt; sw: number; lf: number; color?: string; a?: number }> = ({ at, sw, lf, color = WHITE, a = 1 }) => {
  const [x, y] = at; const pulse = (lf % 30) / 30;
  return <g opacity={a}>
    <circle cx={x} cy={y} r={(20 + 46 * pulse) * sw} fill="none" stroke={color} strokeOpacity={1 - pulse} strokeWidth={4 * sw} />
    <circle cx={x} cy={y} r={17 * sw} fill={color} stroke={DARK} strokeWidth={5 * sw} />
    <circle cx={x} cy={y} r={6 * sw} fill={DARK} />
  </g>;
};

/* ---------- khoanh vùng: viền vẽ dần + phát sáng khi được nhắc; đã khoanh thì GIỮ NGUYÊN trên bản đồ ---------- */
type Win = { a: number; b: number; name?: string; sub?: string; dim?: boolean };
type Zone = { key: string; ring: Pt[]; color: string; short: string; wins: Win[] };
const AP = "Sân bay Long Thành";
const ZONES: Zone[] = [
  { key: "airport", ring: ring("airport"), color: GOLD, short: AP, wins: [
    { a: 1.9, b: 3.9, name: AP, sub: "Dự kiến đón khách từ 0h 24/12" }, { a: 3.9, b: 8.0 }, { a: 8.3, b: 13.7, name: AP, sub: "Khoảng 5.000 ha", dim: true },
    { a: 13.9, b: 21.2 }, { a: 35.8, b: 37.6 }, { a: 52.9, b: 54.2 }, { a: 60.7, b: 61.9 }, { a: 63.0, b: 64.2 }, { a: 66.9, b: 68.0 },
    { a: 73.7, b: 75.8, name: AP }] },
  { key: "saigon", ring: ring("saigon"), color: CYAN, short: "Phường Sài Gòn", wins: [
    { a: 5.1, b: 8.2, name: "Phường Sài Gòn", sub: "Trung tâm thành phố" }, { a: 22.2, b: 24.2, name: "Phường Sài Gòn", sub: "Lối 1 bắt đầu", dim: true }] },
  { key: "dian", ring: ring("dian"), color: GOLD, short: "Phường Dĩ An", wins: [
    { a: 6.0, b: 8.2, name: "Phường Dĩ An", sub: "Bình Dương cũ" }, { a: 38.4, b: 40.9, name: "Phường Dĩ An", sub: "Lối 2 bắt đầu", dim: true },
    { a: 68.6, b: 73.0, name: "Dĩ An" }] },
  { key: "nhontrach", ring: ring("nhontrach"), color: GOLD, short: "Nhơn Trạch", wins: [
    { a: 49.2, b: 50.5, name: "Nhơn Trạch" }, { a: 69.6, b: 73.0, name: "Nhơn Trạch" }] },
  { key: "thuduc", ring: ring("thuduc"), color: GOLD, short: "Thủ Đức", wins: [{ a: 69.2, b: 73.0, name: "Thủ Đức" }] },
];
const zoneActive = (z: Zone, t: number) => Math.max(0, ...z.wins.map((w) => win(t, w.a, w.b, 0.5)));
const zoneNamed = (z: Zone, t: number) => z.wins.some((w) => w.name && t > w.a - 0.2 && t < w.b + 0.2);
const ZoneShape: React.FC<{ z: Zone; t: number; sw: number }> = ({ z, t, sw }) => {
  const w0 = z.wins[0];
  if (t <= w0.a) return null;
  const act = zoneActive(z, t);
  const c = z.color, d = poly(z.ring), draw = interpolate(t, [w0.a, w0.a + 1.6], [0, 1], { ...clamp, easing: inout });
  const ln = { fill: "none", pathLength: 1, strokeDasharray: "1 1", strokeDashoffset: 1 - draw };
  return <g>
    <path d={d} fill={c} fillOpacity={(0.06 + act * (0.05 + 0.04 * Math.sin((t - w0.a) * 3.2))) * draw} stroke="none" />
    {act > 0 && <path d={d} {...ln} stroke={c} strokeWidth={4 * sw} strokeOpacity={0.6 * act} filter="url(#zoneGlow)" />}
    <path d={d} {...ln} stroke={c} strokeWidth={1.8 * sw} />
    <path d={d} {...ln} stroke="#FFF7D6" strokeOpacity={0.8} strokeWidth={0.7 * sw} />
  </g>;
};

/* ---------- máy bay cất / hạ cánh trên đường băng (ảnh vệ tinh z14) ---------- */
const RW0: Pt = [3927, 1890], RW1: Pt = [4475, 1518];
const RWL = Math.hypot(RW1[0] - RW0[0], RW1[1] - RW0[1]);
const RWD: Pt = [(RW1[0] - RW0[0]) / RWL, (RW1[1] - RW0[1]) / RWL];
const RWA = Math.atan2(RWD[1], RWD[0]) * 180 / Math.PI;
type Fl = { t: number; land: boolean };
const FLIGHTS: Fl[] = [
  { t: 2.4, land: true }, { t: 9.0, land: false }, { t: 11.2, land: true },
  { t: 14.4, land: true }, { t: 15.9, land: false }, { t: 17.2, land: true }, { t: 18.6, land: false }, { t: 19.6, land: true },
  { t: 35.2, land: true }, { t: 52.4, land: true }, { t: 60.4, land: false }, { t: 62.8, land: true }, { t: 66.8, land: false }, { t: 73.4, land: true },
];
const FLD = { land: 3.4, up: 3.6 };
const flight = (f: Fl, t: number) => {
  const D = f.land ? FLD.land : FLD.up, u = (t - f.t) / D;
  if (u < 0 || u > 1) return null;
  let s: number, h: number, a: number;
  if (f.land) {
    if (u < 0.6) { const v = u / 0.6; s = -1100 + 1180 * v; h = 1 - v; }
    else { const v = (u - 0.6) / 0.4; s = 80 + 340 * (1 - (1 - v) ** 2); h = 0; }
    a = interpolate(u, [0, 0.12, 0.85, 1], [0, 1, 1, 0], clamp);
  } else {
    if (u < 0.38) { const v = u / 0.38; s = 120 + 280 * v * v; h = 0; }
    else { const v = (u - 0.38) / 0.62; s = 400 + 1300 * v * (0.7 + 0.3 * v); h = v ** 1.4; }
    a = interpolate(u, [0, 0.1, 0.8, 1], [0, 1, 1, 0], clamp);
  }
  return { p: [RW0[0] + RWD[0] * s, RW0[1] + RWD[1] * s] as Pt, h, a };
};
const PLANE = "M26 0 C25 -2 22 -3 18 -3 L4 -3 L-7 -24 L-12 -24 L-5 -3 L-17 -3 L-22 -10 L-25.5 -10 L-22.5 -1.6 L-26 0 L-22.5 1.6 L-25.5 10 L-22 10 L-17 3 L-5 3 L-12 24 L-7 24 L4 3 L18 3 C22 3 25 2 26 0 Z";
const Plane: React.FC<{ f: Fl; t: number; sw: number }> = ({ f, t, sw }) => {
  const q = flight(f, t);
  if (!q) return null;
  const { p, h, a } = q, k = sw * (1.05 + 0.75 * h), off = 46 * h * sw;
  return <g opacity={a}>
    <g transform={`translate(${p[0] + off} ${p[1] + off}) rotate(${RWA}) scale(${sw * 0.95})`}><path d={PLANE} fill="#000" opacity={0.5 - 0.25 * h} filter="url(#cShadow)" /></g>
    <g transform={`translate(${p[0]} ${p[1]}) rotate(${RWA}) scale(${k})`}>
      <circle r={30} fill="#fff" opacity={0.10} filter="url(#lineGlow)" />
      <path d={PLANE} fill="url(#cBody)" stroke="#2A3236" strokeWidth={0.8} />
      <circle cx={-6} cy={-12} r={1.2} fill="#FF5A5A" /><circle cx={-6} cy={12} r={1.2} fill="#5AFF8A" />
    </g>
  </g>;
};

/* ---------- nhãn tinh tế: chấm + đường dẫn mảnh + chữ quét ra, gạch chân mảnh ---------- */
const GLASS = { background: "linear-gradient(135deg, rgba(18,28,26,0.90), rgba(9,15,14,0.80))", backdropFilter: "blur(8px)", border: "1px solid rgba(255,255,255,0.14)", boxShadow: "0 10px 28px rgba(0,0,0,0.5)" } as const;
// Thẻ GHIM vào bản đồ: vẽ trong lớp bản đồ nên di chuyển + phóng to/thu nhỏ cùng bản đồ (không rung).
// PIN: kích thước thẻ tính theo đơn vị ảnh; ở tỉ lệ máy quay 0,5 thẻ hiện bằng cỡ chữ thiết kế.
const PIN = 2, ZPIN = 2.8; // ZPIN: tên vùng (thường hiện lúc máy quay ở xa)
const lblW = (title: string, kicker?: string) => Math.max(title.length * 16.5, (kicker ?? "").length * 12.5) + 44;
const Callout: React.FC<{ at: Pt; title: string; kicker?: string; color: string; a: number; k: number; right: boolean; upward: boolean }> = ({ at, title, kicker, color, a, k, right, upward }) => {
  const lead = 58;
  const grow = Math.min(1, k * 2.2);
  const ck = interpolate(k, [0.4, 1], [0, 1], clamp);
  const ly = upward ? -8 - (lead - 8) * grow : 8 + (lead - 8) * grow;
  return <div style={{ position: "absolute", left: at[0], top: at[1], width: 0, height: 0, transform: `scale(${PIN})`, transformOrigin: "0 0", opacity: a }}>
    <svg width={40} height={160} viewBox="-20 -80 40 160" style={{ position: "absolute", left: -20, top: -80, overflow: "visible" }}>
      <circle r={11} fill={color} opacity={0.22} /><circle r={4.5} fill={color} stroke="#0B1410" strokeWidth={1.5} />
      <line x1={0} y1={upward ? -8 : 8} x2={0} y2={ly} stroke={color} strokeWidth={1.5} />
    </svg>
    <div style={{ position: "absolute", ...(right ? { left: -1.5 } : { right: -1.5 }), ...(upward ? { bottom: lead } : { top: lead }),
      ...GLASS, [right ? "borderLeft" : "borderRight"]: `3px solid ${color}`, borderRadius: 12, padding: "9px 18px 11px",
      whiteSpace: "nowrap", textAlign: right ? "left" : "right", opacity: ck, transform: `scale(${0.94 + 0.06 * ck})`,
      transformOrigin: `${right ? "left" : "right"} ${upward ? "bottom" : "top"}`,
      clipPath: right ? `inset(0 ${100 - ck * 100}% 0 0 round 12px)` : `inset(0 0 0 ${100 - ck * 100}% round 12px)` }}>
      {kicker && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 16, letterSpacing: 2.5, color, textTransform: "uppercase", marginBottom: 3 }}>{kicker}</div>}
      <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, color: WHITE, lineHeight: 1.15 }}>{title}</div>
    </div>
  </div>;
};
// chọn phía đặt thẻ theo vị trí trên màn hình lúc thẻ bắt đầu hiện (cố định suốt thời gian hiện)
const camScr = (p: Pt, t: number): Pt => { const c = camAt(t); return [(p[0] - c.cx) * c.s + W / 2, (p[1] - c.cy) * c.s + H / 2]; };
// thẻ ghim trôi ra mép màn hình thì mờ dần (không cho chữ ra ngoài vùng an toàn)
const inSafe = (sx: number, sy: number, hw: number, h: number) => Math.max(0, Math.min(1,
  (sx - hw - SAFE.l) / 24, (SAFE.r - sx - hw) / 24, (sy - h - 560) / 24, (1380 - sy - h) / 24));
// dời điểm neo tên vùng (đơn vị ảnh) để thẻ nằm trong vùng an toàn, tính 1 lần theo máy quay lúc bắt đầu
const zoneAnchor = (z: { ring: Pt[]; key: string }, t: number, wPx: number): Pt => {
  const c = centroid(z.ring), cam = camAt(t), [sx, sy] = camScr(c, t), hw = (wPx * ZPIN * cam.s) / 2;
  const nx = Math.max(SAFE.l + 10 + hw, Math.min(SAFE.r - 10 - hw, sx));
  const ny = Math.max(620, Math.min(1320, sy + (z.key === "airport" ? 70 : 0)));
  return [c[0] + (nx - sx) / cam.s, c[1] + (ny - sy) / cam.s];
};

const useSafeCheck = (on: boolean, f: number) => {
  React.useEffect(() => {
    if (!on) return;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const bad: string[] = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const txt = (n.textContent ?? "").trim();
      if (!txt) continue;
      const el = n.parentElement as HTMLElement;
      if (!el || el.closest("[data-nosafe]")) continue;
      let hidden = false;
      for (let e: HTMLElement | null = el; e; e = e.parentElement) if (parseFloat(getComputedStyle(e).opacity) < 0.05) { hidden = true; break; }
      if (hidden) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const r = rg.getBoundingClientRect();
      if (r.width < 1 || r.top < -5000) continue;
      if (r.left < SAFE.l - 0.5 || r.right > SAFE.r + 0.5 || r.top < SAFE.t || r.bottom > SAFE.b)
        bad.push(`"${txt.slice(0, 40)}" [${Math.round(r.left)},${Math.round(r.top)} → ${Math.round(r.right)},${Math.round(r.bottom)}]`);
    }
    if (bad.length) console.log(`SAFE_FAIL f=${f} :: ` + bad.join(" | "));
  });
};
const Rich: React.FC<{ t: string; hi?: string }> = ({ t, hi = GOLD }) => (
  <>{t.split("*").map((p, i) => (i % 2 ? <span key={i} style={{ color: hi }}>{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>))}</>
);
const shadow = "0 2px 4px rgba(0,0,0,0.8), 0 4px 22px rgba(0,0,0,0.6)";

/* ---------- nhịp nội dung ---------- */
type Card = { big: string; small: string; color?: string };
type Beat = {
  k: keyof typeof T; info?: { t: string; sub?: string; tag?: string; color?: string }; cards?: Card[]; cap: string[];
  head?: { kicker: string; h1: string; h2: string }; big?: boolean;
};
const BEATS: Beat[] = [
  { k: "hook", big: true, head: { kicker: "0H NGÀY 24/12 (DỰ KIẾN)", h1: "SÂN BAY", h2: "LONG THÀNH ĐÓN KHÁCH" },
    cap: ["Sân bay Long Thành *dự kiến đón khách*", "từ *trung tâm* hay *Bình Dương cũ*", "đi *đường nào* ra sân bay?"] },
  { k: "tong", big: true, cards: [{ big: "~5.000 ha", small: "diện tích" }, { big: "~16 tỷ USD", small: "vốn đầu tư" }, { big: "25 triệu", small: "khách/năm (GĐ1)", color: CYAN }],
    cap: ["Rộng *khoảng 5.000 ha*", "vốn *gần 16 tỷ USD*", "giai đoạn 1: *25 triệu khách/năm*"] },
  { k: "ga", cards: [{ big: "T1", small: "nhà ga mở trước" }, { big: "20–30", small: "chuyến bay/ngày", color: CYAN }],
    cap: ["Giai đoạn đầu mở *nhà ga T1*", "khoảng *20–30 chuyến bay/ngày*"] },
  { k: "tet", cards: [{ big: "Tết 2027", small: "dự kiến" }, { big: "30–40", small: "chuyến bay/ngày", color: CYAN }],
    cap: ["*Tết 2027* dự kiến", "*30–40 chuyến/ngày*"] },
  { k: "lo1", big: true, info: { t: "Từ phường Sài Gòn", sub: "Trung tâm thành phố", tag: "LỐI 1", color: CYAN },
    cap: ["*Lối 1*: từ *phường Sài Gòn*", "trung tâm thành phố"] },
  { k: "caotoc", info: { t: "Lên cao tốc TP.HCM – Long Thành – Dầu Giây", sub: "Qua hầm sông Sài Gòn, đường Mai Chí Thọ", tag: "LỐI 1", color: CYAN },
    cap: ["Qua *hầm sông Sài Gòn*", "theo *Mai Chí Thọ*", "lên *cao tốc TP.HCM – Long Thành*"] },
  { k: "morong", cards: [{ big: "8–10 làn", small: "đang mở rộng", color: CYAN }],
    cap: ["Cao tốc đang *mở rộng*", "lên *8–10 làn xe*"] },
  { k: "nutlt", info: { t: "Nút giao Long Thành", sub: "Chuyển sang cao tốc Biên Hòa – Vũng Tàu", tag: "LỐI 1", color: CYAN },
    cap: ["Tới *nút giao Long Thành*", "sang *cao tốc Biên Hòa – Vũng Tàu*"] },
  { k: "resb", info: { t: "Nút giao sân bay", sub: "Rẽ trái qua cầu vượt, vào thẳng nhà ga", tag: "LỐI 1", color: CYAN },
    cap: ["Tới *nút giao sân bay*", "rẽ trái qua *cầu vượt*", "vào thẳng *nhà ga*"] },
  { k: "lo2", big: true, info: { t: "Từ phường Dĩ An", sub: "Bình Dương cũ", tag: "LỐI 2", color: GOLD },
    cap: ["*Lối 2*: từ *phường Dĩ An*", "*Bình Dương cũ*"] },
  { k: "vd3", info: { t: "17 km Vành đai 3 trên cao", sub: "Dự kiến thông xe giữa tháng 12/2026", tag: "LỐI 2", color: GOLD },
    cap: ["Đường *Mỹ Phước – Tân Vạn*", "lên *nút Tân Vạn*", "*17 km Vành đai 3 trên cao*", "tới *cao tốc Long Thành – Dầu Giây*"] },
  { k: "nt", info: { t: "Cầu Nhơn Trạch → đường 25C", sub: "8 làn xe, tới nút giao T1 vào sân bay", tag: "LỐI 2", color: GOLD },
    cap: ["Qua *cầu Nhơn Trạch*", "rẽ vào *đường 25C*, *8 làn*", "tới *nút giao T1* vào sân bay"] },
  { k: "anphu", info: { t: "Đi vòng, khỏi qua An Phú", sub: "Không phải qua cửa ngõ An Phú", tag: "LỐI 2", color: GOLD },
    cap: ["Lối này *đi vòng*", "không phải qua *cửa ngõ An Phú*"] },
  { k: "duong25", cards: [{ big: "25C", small: "8 làn xe" }, { big: "25B", small: "10 làn xe" }, { big: "12/2026", small: "đồng bộ sân bay", color: CYAN }],
    cap: ["*Đường 25C* và *25B 10 làn*", "đang *về đích*", "khai thác *đồng bộ với sân bay*"] },
  { k: "buyt", big: true, cards: [{ big: "Xe buýt", small: "nối thẳng sân bay" }, { big: "~2030", small: "đi tàu ra Long Thành", color: CYAN }],
    cap: ["Sắp có *xe buýt* nối thẳng sân bay", "khoảng *năm 2030*", "có thể *đi tàu* ra Long Thành"] },
  { k: "loiich", big: true, info: { t: "Ai hưởng lợi trước?", sub: "Nhà đất dọc Vành đai 3", tag: "LỢI ÍCH", color: GOLD },
    cap: ["Khi sân bay hoạt động", "*Dĩ An*, *Thủ Đức*, *Nhơn Trạch*", "hưởng lợi *kết nối trước tiên*"] },
  { k: "cta", big: true, head: { kicker: "CHUYỆN BĐS", h1: "BẠN RA SÂN BAY", h2: "TỪ ĐÂU?" }, cap: ["Bình luận, mình *chỉ đường giúp*"] },
];

// nhãn địa danh trên bản đồ: [điểm, chữ, màu, từ giây, đến giây]
const P_CT = RA.at(carA(26.6)), P_MPTV = RB.at(B_TV * 0.45);
const LABELS: { at: Pt; t: string; c: string; a: number; b: number; k?: string }[] = [
  { at: pt("term"), t: "Nhà ga T1", k: "Mở giai đoạn đầu", c: WHITE, a: 14.6, b: 21.2 },
  { at: pt("ham"), t: "Hầm sông Sài Gòn", k: "Lối 1", c: CYAN, a: 24.2, b: 26.4 },
  { at: pt("anphu"), t: "Đường Mai Chí Thọ", k: "Lối 1", c: CYAN, a: 25.1, b: 26.5 },
  { at: P_CT, t: "Cao tốc TP.HCM – Long Thành", k: "Lối 1", c: CYAN, a: 26.0, b: 27.8 },
  { at: pt("nutLT"), t: "Nút giao Long Thành", k: "Sang CT Biên Hòa – Vũng Tàu", c: CYAN, a: 31.5, b: 34.0 },
  { at: pt("nutSB"), t: "Nút giao sân bay", k: "Rẽ trái qua cầu vượt", c: CYAN, a: 34.1, b: 36.0 },
  { at: pt("term"), t: "Nhà ga T1", k: "Vào thẳng", c: WHITE, a: 36.1, b: 37.6 },
  { at: P_MPTV, t: "Đường Mỹ Phước – Tân Vạn", k: "Lối 2", c: GOLD, a: 40.4, b: 41.7 },
  { at: pt("tanvan"), t: "Nút Tân Vạn", k: "Lên Vành đai 3", c: GOLD, a: 41.6, b: 44.0 },
  { at: pt("hld"), t: "CT Long Thành – Dầu Giây", k: "Hết đoạn trên cao", c: PINK, a: 45.9, b: 47.9 },
  { at: pt("cauNT"), t: "Cầu Nhơn Trạch", k: "Vành đai 3", c: GOLD, a: 48.9, b: 50.4 },
  { at: pt("c25a"), t: "Đường 25C", k: "8 làn xe", c: GOLD, a: 50.4, b: 52.0 },
  { at: pt("nut25C"), t: "Nút giao T1", k: "Vào sân bay", c: GOLD, a: 51.9, b: 53.9 },
  { at: pt("anphu"), t: "Cửa ngõ An Phú", k: "Lối 2 không đi qua", c: ORANGE, a: 55.1, b: 56.7 },
];

export const CBDSLongThanh: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean; at?: number }> = ({ safeCheck = false, sfx = true, bare = false, noCredit = false, at }) => {
  const f0 = useCurrentFrame();
  const f = at ?? f0;
  useSafeCheck(safeCheck, f);
  const t = f / FPS;
  let bi = 0; BEATS.forEach((b, i) => { if (f >= startOf(b.k)) bi = i; });
  const beat = BEATS[bi];
  const bs = startOf(beat.k);
  const be = bi + 1 < BEATS.length ? startOf(BEATS[bi + 1].k) : CBDS_LT_FRAMES;
  const lf = Math.max(0, f - bs);

  const cam = camAt(t);
  const tx = W / 2 - cam.cx * cam.s, ty = H / 2 - cam.cy * cam.s;
  const sw = 1 / cam.s;
  const scr = (p: Pt): Pt => [p[0] * cam.s + tx, p[1] * cam.s + ty];

  const dA = carA(t), dB = carB(t);
  // mở đầu: 2 lối tự vẽ (0,6 → 6 giây); sau đó mờ, rồi sáng lần lượt theo lời đọc
  const intro = interpolate(t, [6.5, 8.2], [0, 1], { ...clamp, easing: inout });
  const aOn = t < T.tong ? 1 : t >= T.caotoc - 0.2 && t < T.lo2 + 0.5 ? 1 : t >= T.anphu ? 1 : 0;
  const bOn = t < T.tong ? 1 : t >= T.vd3 - 0.2 && t < T.buyt + 4 ? 1 : t >= T.loiich ? 1 : 0;
  const aDraw = t < T.tong ? RA.total * intro : t < T.anphu ? dA : RA.total;
  const bDraw = t < T.tong ? RB.total * intro : t < T.anphu ? dB : RB.total;
  const vd3Hl = Math.max(win(t, 43.0, T.nt, 0.4), win(t, 70.6, T.cta, 0.5));
  const c25Hl = Math.max(win(t, 50.1, T.anphu, 0.4), win(t, T.duong25, T.buyt, 0.5));
  const anPhu = win(t, 55.1, T.duong25, 0.4);
  const actW = ZONES.flatMap((z) => z.wins.filter((w) => t > w.a && t < w.b).map((w) => ({ z, w })));
  const dimW = actW.filter((o) => o.w.dim);
  const dimA = Math.max(0, ...dimW.map((o) => win(t, o.w.a, o.w.b, 0.6))) * 0.4;

  return (
    <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <Img src={staticFile("cbds_lt/region.jpg")} style={{ position: "absolute", left: REG.left, top: REG.top, width: REG.w, height: REG.h, filter: "saturate(0.85) brightness(0.62)" }} />
        <Img src={staticFile("cbds_lt/sat.jpg")} style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, filter: "saturate(0.9) brightness(0.74)" }} />
        <svg width={IW} height={IH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <Defs />
          {/* ngoài vùng được khoanh tối đi */}
          {dimA > 0 && <path fillRule="evenodd" fill="#000" opacity={dimA}
            d={`M${REG.left} ${REG.top} h${REG.w} v${REG.h} h${-REG.w} Z ` + dimW.map((o) => poly(o.z.ring)).join(" ")} />}
          {ZONES.map((z) => <ZoneShape key={z.key} z={z} t={t} sw={sw} />)}
          {/* tuyến nền (mờ) */}
          <RouteLine d={RA.path(0, RA.total)} sw={sw} color={CYAN} faint />
          <RouteLine d={RB.path(0, RB.total)} sw={sw} color={GOLD} faint />
          {aOn > 0 && <RouteLine d={RA.path(0, aDraw)} sw={sw} color={CYAN} />}
          {bOn > 0 && <RouteLine d={RB.path(0, bDraw)} sw={sw} color={GOLD} />}
          {aOn > 0 && aDraw > 1 && aDraw < RA.total - 1 && <Tip p={RA.at(aDraw)} sw={sw} color={CYAN} />}
          {bOn > 0 && bDraw > 1 && bDraw < RB.total - 1 && <Tip p={RB.at(bDraw)} sw={sw} color={GOLD} />}
          {vd3Hl > 0 && <g opacity={vd3Hl}><RouteLine d={RB.path(B_TV, Math.min(B_HLD, bDraw))} sw={sw} color={GREEN} w={1.35} /></g>}
          {c25Hl > 0 && <g opacity={c25Hl}><RouteLine d={RB.path(B_25, Math.min(B_T1, bDraw))} sw={sw} color={ORANGE} w={1.35} /></g>}
          {anPhu > 0 && <g opacity={anPhu}><circle cx={pt("anphu")[0]} cy={pt("anphu")[1]} r={170} fill={ORANGE} fillOpacity={0.12} stroke={ORANGE} strokeWidth={1.6 * sw} strokeDasharray={`${10 * sw} ${8 * sw}`} /></g>}
          {/* điểm mốc */}
          {[pt("start_sg"), pt("start_da"), pt("term")].map((p, i) => <g key={i} opacity={interpolate(t, [[5.1, 6.0, 2.0][i], [5.6, 6.5, 2.5][i]], [0, 1], clamp)}>
            <circle cx={p[0]} cy={p[1]} r={12 * sw} fill="#0B1410" opacity={0.85} /><circle cx={p[0]} cy={p[1]} r={8 * sw} fill={i === 2 ? WHITE : i ? GOLD : CYAN} /><circle cx={p[0]} cy={p[1]} r={3.8 * sw} fill={DARK} />
          </g>)}
          {beat.k === "nutlt" && <Pin at={pt("nutLT")} sw={sw} lf={lf} color={CYAN} />}
          {beat.k === "resb" && <><Pin at={pt("nutSB")} sw={sw} lf={lf} color={CYAN} /><Pin at={pt("term")} sw={sw} lf={lf} color={WHITE} a={prog(lf, 30, 10)} /></>}
          {beat.k === "vd3" && <><Pin at={pt("tanvan")} sw={sw} lf={lf} color={GOLD} a={prog(lf, 30, 10)} /><Pin at={pt("hld")} sw={sw} lf={lf} color={PINK} a={prog(lf, 170, 10)} /></>}
          {beat.k === "nt" && <><Pin at={pt("cauNT")} sw={sw} lf={lf} color={GOLD} a={prog(lf, 25, 10)} /><Pin at={pt("nut25C")} sw={sw} lf={lf} color={GOLD} a={prog(lf, 120, 10)} /></>}
          {(beat.k === "ga" || beat.k === "tet") && <Pin at={pt("term")} sw={sw} lf={lf} color={WHITE} />}
          {/* máy bay */}
          {FLIGHTS.map((fl, i) => <Plane key={"p" + i} f={fl} t={t} sw={sw} />)}
          {/* xe chạy */}
          {t >= T.caotoc - 0.3 && t < T.lo2 + 0.6 && <Car r={RA} d={dA} sw={sw} lane={0} />}
          {t >= T.vd3 - 0.3 && t < T.anphu + 0.4 && <Car r={RB} d={dB} sw={sw} lane={0} />}
          {t >= T.anphu + 0.4 && [0.15, 0.5, 0.85].map((q, i) => <React.Fragment key={i}>
            <Car r={RA} d={(q * RA.total + (t - T.anphu) * 160) % RA.total} sw={sw} />
            <Car r={RB} d={(q * RB.total + (t - T.anphu) * 160) % RB.total} sw={sw} />
          </React.Fragment>)}
        </svg>
        {/* thẻ ghim trên bản đồ */}
        {!bare && <>
          {ZONES.map((z) => {
            const w0 = z.wins[0];
            if (t < w0.b - 0.3 || zoneNamed(z, t)) return null;
            const c0 = centroid(z.ring), wx = c0[0], wy = c0[1] + (z.key === "airport" ? 130 : 0);
            const tw = z.short.length * 13 + 40, [mx, my] = scr([wx, wy]);
            const a = interpolate(t, [w0.b - 0.3, w0.b + 0.3], [0, 1], clamp) * inSafe(mx, my, (tw * ZPIN * cam.s) / 2, 20 * ZPIN * cam.s);
            // nhường chỗ cho thẻ chú thích đang hiện gần đó
            const near = Math.max(0, ...LABELS.map((L) => { const [lx, ly] = scr(L.at); const d = Math.hypot(lx - mx, ly - my);
              return interpolate(t, [L.a - 0.4, L.a, L.b, L.b + 0.4], [0, 1, 1, 0], clamp) * interpolate(d, [260, 380], [1, 0], clamp); }));
            const am = a * (1 - near);
            if (am <= 0.01) return null;
            return <div key={"m" + z.key} style={{ position: "absolute", left: wx, top: wy, width: 0, height: 0, transform: `scale(${ZPIN})`, transformOrigin: "0 0", opacity: am }}>
              <div style={{ position: "absolute", left: 0, top: -16, transform: "translateX(-50%)", fontFamily: F, fontWeight: 600, fontSize: 17, letterSpacing: 2.5, color: WHITE, textTransform: "uppercase", whiteSpace: "nowrap",
                background: "rgba(10,16,15,0.72)", border: `1px solid ${z.color}99`, borderRadius: 20, padding: "5px 14px" }}>{z.short}</div>
            </div>;
          })}
          {actW.filter((o) => o.w.name).map(({ z, w }, i) => {
            const a = win(t, w.a + 0.3, w.b, 0.4);
            if (a <= 0) return null;
            const k = interpolate(t, [w.a + 0.3, w.a + 1.1], [0, 1], { ...clamp, easing: ease });
            const zw = Math.max(w.name!.length * 22, (w.sub ?? "").length * 11) + 56;
            const [wx, wy] = zoneAnchor(z, w.a + 0.3, zw), [zx, zy] = scr([wx, wy]);
            const fa = a * inSafe(zx, zy, (zw * ZPIN * cam.s) / 2, 60 * ZPIN * cam.s);
            if (fa <= 0.01) return null;
            return <div key={"z" + i} style={{ position: "absolute", left: wx, top: wy, width: 0, height: 0, transform: `scale(${ZPIN})`, transformOrigin: "0 0", opacity: fa }}>
              <div style={{ position: "absolute", left: 0, top: -30, transform: `translateX(-50%) translateY(${(1 - k) * 10}px) scale(${0.94 + 0.06 * k})`,
                ...GLASS, borderRadius: 14, borderTop: `2px solid ${z.color}`, padding: "10px 24px 12px", display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ fontFamily: F, fontWeight: 700, fontSize: 26, letterSpacing: 2 + 3 * k, color: WHITE, textTransform: "uppercase", whiteSpace: "nowrap" }}>{w.name}</div>
                {w.sub && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 19, letterSpacing: 0.8, color: z.color, marginTop: 4, whiteSpace: "nowrap", opacity: interpolate(k, [0.4, 1], [0, 1], clamp) }}>{w.sub}</div>}
              </div>
            </div>;
          })}
          {LABELS.map((L, i) => {
            const a = interpolate(t, [L.a, L.a + 0.25, L.b - 0.35, L.b], [0, 1, 1, 0], clamp);
            if (a <= 0) return null;
            const k = interpolate(t, [L.a, L.a + 0.9], [0, 1], { ...clamp, easing: ease });
            const [sx, sy] = camScr(L.at, L.a + 0.4), s0 = camAt(L.a + 0.4).s;
            const wpx = lblW(L.t, L.k) * PIN * s0, hpx = (L.k ? 84 : 62) * PIN * s0, lpx = 58 * PIN * s0;
            const right = sx + wpx < SAFE.r - 8 ? true : sx - wpx > SAFE.l + 8 ? false : sx < W / 2;
            const upward = sy - lpx - hpx > 600;
            // vị trí thẻ hiện tại trên màn hình (thẻ ghim theo bản đồ) → mờ dần khi sắp ra mép
            const [cx, cy] = scr(L.at), sc = PIN * cam.s, cw = lblW(L.t, L.k) * sc, chh = (L.k ? 84 : 62) * sc, cl = 58 * sc;
            const bx = right ? cx + cw / 2 : cx - cw / 2, by = upward ? cy - cl - chh / 2 : cy + cl + chh / 2;
            const fa = a * inSafe(bx, by + chh / 2, cw / 2 + 6, chh);
            if (fa <= 0.01) return null;
            return <Callout key={i} at={L.at} title={L.t} kicker={L.k} color={L.c === WHITE ? GOLD : L.c} a={fa} k={k} right={right} upward={upward} />;
          })}
        </>}
      </div>

      {!bare && <>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.15) 28%, rgba(0,0,0,0) 45%, rgba(0,0,0,0) 66%, rgba(0,0,0,0.3) 76%, rgba(0,0,0,0.72) 100%)" }} />

        {/* chú giải */}
        <div style={{ position: "absolute", left: 108, top: 170, width: 864, display: "flex", flexWrap: "wrap", columnGap: 24, rowGap: 6, fontFamily: F, fontWeight: 700, fontSize: 26, color: WHITE, textShadow: shadow }}>
          <span><span style={{ display: "inline-block", width: 40, height: 8, background: CYAN, verticalAlign: "middle", marginRight: 10 }} />Lối 1 · trung tâm</span>
          <span><span style={{ display: "inline-block", width: 40, height: 8, background: GOLD, verticalAlign: "middle", marginRight: 10 }} />Lối 2 · Bình Dương cũ</span>
        </div>

        {beat.head && (() => {
          const a = bi === 0 ? 1 : prog(lf, 0, 8);
          return (
            <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, textShadow: shadow }}>
              <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 2, color: GOLD }}>{beat.head.kicker}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 92 : 116, lineHeight: 1.08, letterSpacing: -2, color: WHITE, whiteSpace: "nowrap", marginTop: 10 }}>{beat.head.h1}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 96 : 60, lineHeight: 1.1, letterSpacing: -1, color: GOLD, whiteSpace: "nowrap" }}>{beat.head.h2}</div>
            </div>
          );
        })()}

        {beat.info && (() => {
          const a = prog(lf, 4, 10);
          const col = beat.info.color ?? WHITE;
          return (
            <div style={{ position: "absolute", left: 108, top: 250, width: 864, opacity: a, transform: `translateY(${(1 - a) * 24}px)` }}>
              {beat.info.tag && <div style={{ display: "inline-block", fontFamily: F, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: DARK, background: col === WHITE ? GOLD : col, borderRadius: 10, padding: "6px 16px" }}>{beat.info.tag}</div>}
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: 58, lineHeight: 1.12, color: WHITE, marginTop: 16, textShadow: shadow }}>{beat.info.t}</div>
              {beat.info.sub && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 34, lineHeight: 1.25, color: "rgba(255,255,255,0.92)", marginTop: 8, textShadow: shadow }}>{beat.info.sub}</div>}
            </div>
          );
        })()}

        {beat.cards && (
          <div style={{ position: "absolute", left: 108, top: 250, width: 864, display: "flex", gap: 20 }}>
            {beat.cards.map((c, i) => {
              const a = prog(lf, 4 + i * 10, 10);
              return (
                <div key={i} style={{ flex: 1, minWidth: 0, background: "rgba(10,18,14,0.78)", border: `3px solid ${c.color ?? GOLD}`, borderRadius: 22, padding: "18px 16px", opacity: a, transform: `translateY(${(1 - a) * 30}px) scale(${0.9 + 0.1 * a})` }}>
                  <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.cards!.length > 2 ? 44 : 56, lineHeight: 1.05, color: c.color ?? GOLD, whiteSpace: "nowrap" }}>{c.big}</div>
                  <div style={{ fontFamily: F, fontWeight: 600, fontSize: 27, color: WHITE, marginTop: 8 }}>{c.small}</div>
                </div>
              );
            })}
          </div>
        )}

        {(() => {
          const n = beat.cap.length;
          const half = Math.floor((be - bs) / n);
          const ci = Math.max(0, Math.min(n - 1, Math.floor(lf / Math.max(1, half))));
          const k = bi === 0 && ci === 0 ? 1 : prog(lf - ci * half, 0, 5);
          return (
            <div style={{ position: "absolute", left: 108, top: 1440, width: 864, display: "flex", justifyContent: "center" }}>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: 52, lineHeight: 1.22, color: WHITE, textAlign: "center", textShadow: shadow, opacity: k, transform: `translateY(${(1 - k) * 12}px)` }}>
                <Rich t={beat.cap[ci]} />
              </div>
            </div>
          );
        })()}
        {beat.k === "cta" && (
          <div style={{ position: "absolute", left: 108, top: 1600, width: 864, display: "flex", justifyContent: "center", opacity: prog(lf, 20, 10) }}>
            <div style={{ fontFamily: F, fontWeight: 800, fontSize: 42, color: DARK, background: GOLD, borderRadius: 60, padding: "16px 36px" }}>Theo dõi @chuyen..bds</div>
          </div>
        )}
      </>}
      {!noCredit && <div style={{ position: "absolute", left: 108, top: bare ? 1726 : 1712, width: 864, fontFamily: F, fontWeight: 500, fontSize: bare ? 15 : 18, lineHeight: 1.35, color: "rgba(255,255,255,0.75)" }}>
        Ảnh vệ tinh: © Mapbox © OpenStreetMap © Maxar · Tuyến minh hoạ theo Thanh Niên 02/12/2026 · Mốc khai thác theo ACV, có thể điều chỉnh
      </div>}

      {!bare && <Audio src={staticFile("cbds_lt/voice.wav")} />}
      {sfx && !bare && BEATS.map((b, i) => (
        <Sequence key={b.k} from={Math.max(0, startOf(b.k) - (i > 0 && b.big ? 6 : 0))} durationInFrames={40}>
          <Audio src={staticFile(`audio/cs_cut/${i === 0 ? "hit" : b.big ? "swoosh" : b.cards ? "snap" : "tick"}.wav`)} volume={0.6} />
        </Sequence>
      ))}
      {sfx && !bare && LABELS.map((L, i) => (
        <Sequence key={"l" + i} from={Math.round(L.a * FPS)} durationInFrames={20}>
          <Audio src={staticFile("audio/cs_cut/tick.wav")} volume={0.35} />
        </Sequence>
      ))}
      {sfx && !bare && ZONES.flatMap((z) => z.wins.filter((w) => w.name)).map((w, i) => (
        <Sequence key={"z" + i} from={Math.round(w.a * FPS)} durationInFrames={20}>
          <Audio src={staticFile("audio/cs_cut/tick.wav")} volume={0.4} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
