import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { GD_TIMING } from "./CBDSGdTiming";
import { GD } from "./CBDSGdData";

/**
 * Chuyện BĐS: "Bồi thường metro số 2 ở phường Gia Định: cao nhất hơn 297 triệu/m²" (dọc 1080×1920).
 * Bộ hiệu ứng bản đồ đã duyệt (docs/hieu-ung-video-ban-do.md), cùng khung với CBDSMetro4:
 * Mapbox z15 + lớp chi tiết z17 quanh Gia Định + nền z12, khoanh vùng phường được nhắc (giữ nguyên),
 * đường được tính giá tự vẽ, thẻ giá ghim trên bản đồ, phụ đề theo giọng đọc.
 * Số liệu: Thanh Niên 18/12/2026. Tuyến Thủ Dầu Một – Tao Đàn, ga, đường, ranh phường: © OpenStreetMap contributors.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff", ORANGE = "#FF9F43";
const FPS = 30, W = 1080, H = 1920;
const IW = 3146, IH = 8544; // Mapbox z15
const REG = { left: -5359.4, top: -7959.9, w: 13984, h: 24920 }; // Mapbox z12 (×8)
const DET = { left: GD.d17[0], top: GD.d17[1], w: 3821 / 4, h: 3226 / 4 }; // Mapbox z17 (÷4)
const SAFE = { l: 108, r: 972, t: 150, b: 1770 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1);
const inout = Easing.bezier(0.45, 0, 0.55, 1);
const prog = (f: number, a: number, d: number) => interpolate(f, [a, a + d], [0, 1], { ...clamp, easing: ease });
const win = (t: number, a: number, b: number, k = 0.5) => { k = Math.min(k, (b - a) / 2.05); return interpolate(t, [a, a + k, b - k, b], [0, 1, 1, 0], clamp); };

type Pt = [number, number];
const P = (L: readonly (readonly number[])[]) => L as unknown as Pt[];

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
  const angle = (d: number) => { const a = at(d - 10), b = at(d + 10); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; };
  return { cum, total, at, distOf, path, angle };
};
type Route = ReturnType<typeof mkRoute>;
const R = mkRoute(P(GD.route));
const poly = (L: Pt[]) => "M" + L.map((p) => p.join(" ")).join(" L") + " Z";
const line = (L: Pt[]) => "M" + L.map((p) => p.join(" ")).join(" L");
const centroid = (L: Pt[]): Pt => { let x = 0, y = 0; L.forEach((p) => { x += p[0]; y += p[1]; }); return [x / L.length, y / L.length]; };
const midOf = (L: Pt[], q = 0.5): Pt => { const r = mkRoute(L); return r.at(r.total * q); };

const T = GD_TIMING.starts;
const startOf = (k: keyof typeof T) => Math.round(T[k] * FPS);
export const CBDS_GD_FRAMES = Math.round((GD_TIMING.total + 1.4) * FPS);

/* ---------- ga, đoạn ngầm ---------- */
const D0 = 0, DEND = R.total;
const D_NGAM = R.cum[GD.ngam]; // từ Hiệp Bình Phước trở xuống tuyến đi ngầm
type St = { n: string; p: Pt; d: number; ngam: boolean };
const STS: St[] = (GD.stations as unknown as { n: string; p: Pt }[]).map((s) => { const d = R.distOf(s.p); return { ...s, d, ngam: d > D_NGAM }; });
const st = (n: string) => STS.find((s) => s.n === n)!;
const GA_TM: Record<string, number> = { S5: 62.04, "Tao Đàn": 63.96 };

/* ---------- địa điểm ---------- */
const XA = P(GD.xA), XB = P(GD.xB), BD = P(GD.bd), NCV = P(GD.ncv);
const XA_MID = midOf(XA), XB_MID = midOf(XB), BD_MID = midOf(BD, 0.45), NCV_MID = midOf(NCV, 0.45);
const HX = GD.pt.hangxanh as unknown as Pt, TN = GD.pt.thinghe as unknown as Pt;
const GDR = P(GD.wards.giadinh), BDR = P(GD.wards.binhduong), BTR = P(GD.wards.benthanh);
const GDC = centroid(GDR);

/* ---------- máy quay [giây, cx, cy, s] (Hermite, luôn hướng Bắc) ---------- */
const allY = [...BDR.map((p) => p[1]), ...BTR.map((p) => p[1])];
const allX = R.cum.map((_, i) => GD.route[i][0]);
const OVC: Pt = [(Math.min(...allX) + Math.max(...allX)) / 2 + 30, (Math.min(...allY) + Math.max(...allY)) / 2 + 90];
const OVS = 1000 / (Math.max(...allY) - Math.min(...allY));
type K = [number, number, number, number];
const k = (t: number, c: Pt, s: number, dx = 0, dy = 0): K => [t, c[0] + dx, c[1] + dy, s];
const KEYS: K[] = [
  k(0, XA_MID, 2.1, 0, 20), k(4.4, GDC, 1.35, 10, 40), k(13.8, GDC, 1.28, 10, 40), k(19.6, GDC, 1.32, 30, 40),
  k(22.4, XA_MID, 2.3, -30, 10), k(26.2, XA_MID, 2.25, -40, 0), k(30.0, XA_MID, 2.6, 0, 30), k(36.0, XA_MID, 2.6, 0, 20),
  k(38.4, BD_MID, 2.2, 20, 30), k(40.4, [(BD_MID[0] + HX[0]) / 2, HX[1]], 2.4, 30, 30), k(42.6, XB_MID, 3.4, 0, 30), k(48.4, XB_MID, 3.3, 0, 30),
  k(50.6, GDC, 1.35, 10, 40), k(55.2, GDC, 1.28, 10, 40), k(58.4, [GDC[0], GDC[1] - 600], 0.42), k(60.6, OVC, OVS * 1.04), k(69.6, OVC, OVS),
  k(72.4, GDC, 0.7, 0, -40), k(GD_TIMING.total + 1.4, GDC, 0.64, 0, -40),
];
const camAt = (t: number) => {
  const n = KEYS.length;
  if (t <= KEYS[0][0]) return { cx: KEYS[0][1], cy: KEYS[0][2], s: KEYS[0][3] };
  if (t >= KEYS[n - 1][0]) return { cx: KEYS[n - 1][1], cy: KEYS[n - 1][2], s: KEYS[n - 1][3] };
  let i = 0; while (KEYS[i + 1][0] < t) i++;
  const v = (q: K) => [q[1], q[2], Math.log(q[3])];
  const k0 = KEYS[Math.max(0, i - 1)], k1 = KEYS[i], k2 = KEYS[i + 1], k3 = KEYS[Math.min(n - 1, i + 2)];
  const h = k2[0] - k1[0], u = (t - k1[0]) / h;
  const p1 = v(k1), p2 = v(k2), p0 = v(k0), p3 = v(k3);
  const m1 = p1.map((_, j) => (i === 0 ? 0 : ((p2[j] - p0[j]) / (k2[0] - k0[0])) * h * 0.8));
  const m2 = p1.map((_, j) => (i + 2 >= n ? 0 : ((p3[j] - p1[j]) / (k3[0] - k1[0])) * h * 0.8));
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const r = p1.map((_, j) => h00 * p1[j] + h10 * m1[j] + h01 * p2[j] + h11 * m2[j]);
  return { cx: r[0], cy: r[1], s: Math.exp(r[2]) };
};

/* ---------- tàu chạy: S5 → Tao Đàn trong nhịp "tuyến" ---------- */
const TK: [number, number][] = [[60.8, st("S5").d], [GA_TM.S5, st("S5").d], [GA_TM["Tao Đàn"] + 1.2, st("Tao Đàn").d]];
const trainD = (t: number) => {
  if (t <= TK[0][0]) return TK[0][1];
  for (let i = 1; i < TK.length; i++) {
    const [t0, d0] = TK[i - 1], [t1, d1] = TK[i];
    if (t <= t1) return d0 + (d1 - d0) * inout((t - t0) / Math.max(0.01, t1 - t0));
  }
  return TK[TK.length - 1][1];
};

/* ---------- vật thể ---------- */
const Defs: React.FC = () => (
  <defs>
    <linearGradient id="tBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#8E979B" /><stop offset="0.22" stopColor="#E4E7E8" /><stop offset="0.5" stopColor="#FBFCFC" /><stop offset="0.78" stopColor="#D3D8DA" /><stop offset="1" stopColor="#859094" />
    </linearGradient>
    <linearGradient id="tGlass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#0C151B" /><stop offset="0.5" stopColor="#2E4654" /><stop offset="1" stopColor="#0C151B" />
    </linearGradient>
    <radialGradient id="tBeam" cx="0" cy="0.5" r="1">
      <stop offset="0" stopColor="#FFF6D8" stopOpacity="0.4" /><stop offset="1" stopColor="#FFF6D8" stopOpacity="0" />
    </radialGradient>
    <filter id="cShadow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2.5" /></filter>
    <filter id="lineGlow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="zoneGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5" /></filter>
  </defs>
);
const Train: React.FC<{ r: Route; d: number; sw: number; ngam: boolean; scale?: number }> = ({ r, d, sw, ngam, scale = 1 }) => {
  const q = sw * scale, CAR = 44 * q, GAP = 4 * q, Wd = 13 * q;
  const cars = [0, 1, 2].map((i) => d - i * (CAR + GAP));
  return <g opacity={ngam ? 0.9 : 1}>
    {ngam && <circle cx={r.at(d - CAR)[0]} cy={r.at(d - CAR)[1]} r={70 * q} fill={CYAN} opacity={0.16} filter="url(#lineGlow)" />}
    {cars.map((c, i) => {
      const [x, y] = r.at(c - CAR / 2), a = r.angle(c - CAR / 2);
      return <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
        {!ngam && <rect x={-CAR / 2 + 4 * q} y={-Wd / 2 + 5 * q} width={CAR} height={Wd} rx={4 * q} fill="#000" opacity={0.5} filter="url(#cShadow)" />}
        {i === 0 && <path d={`M ${CAR / 2} ${-4 * q} L ${CAR / 2 + 52 * q} ${-14 * q} L ${CAR / 2 + 52 * q} ${14 * q} L ${CAR / 2} ${4 * q} Z`} fill="url(#tBeam)" />}
        <rect x={-CAR / 2} y={-Wd / 2} width={CAR} height={Wd} rx={(i === 0 ? 6 : 3) * q} fill="url(#tBody)" stroke="#2F383C" strokeWidth={0.7 * q} />
        <rect x={-CAR / 2 + 3 * q} y={-Wd / 2 + 2.2 * q} width={CAR - 6 * q} height={2 * q} fill={ngam ? CYAN : GOLD} opacity={0.9} />
        <rect x={-CAR / 2 + 3 * q} y={Wd / 2 - 4.2 * q} width={CAR - 6 * q} height={2 * q} fill={ngam ? CYAN : GOLD} opacity={0.9} />
        {i === 0 && <path d={`M ${CAR / 2 - 7 * q} ${-Wd / 2 + 2 * q} L ${CAR / 2 - 1.5 * q} ${-Wd / 2 + 3.5 * q} L ${CAR / 2 - 1.5 * q} ${Wd / 2 - 3.5 * q} L ${CAR / 2 - 7 * q} ${Wd / 2 - 2 * q} Z`} fill="url(#tGlass)" />}
      </g>;
    })}
  </g>;
};
const RouteLine: React.FC<{ d: string; sw: number; color: string; w?: number; dash?: boolean; draw?: number }> = ({ d, sw, color, w = 1, dash, draw }) => {
  if (!d) return null;
  const j = { fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const dr = draw === undefined ? {} : { pathLength: 1, strokeDasharray: "1 1", strokeDashoffset: 1 - draw };
  return <>
    <path d={d} {...j} {...dr} stroke={color} strokeOpacity={0.32} strokeWidth={11 * sw * w} filter="url(#lineGlow)" />
    <path d={d} {...j} {...dr} stroke="#050A08" strokeOpacity={0.7} strokeWidth={5.6 * sw * w} />
    <path d={d} {...j} {...dr} stroke={color} strokeWidth={3.2 * sw * w} />
    {dash
      ? <path d={d} {...j} strokeLinecap="butt" stroke="#071016" strokeOpacity={0.85} strokeWidth={1.2 * sw * w} strokeDasharray={`${7 * sw} ${6 * sw}`} />
      : <path d={d} {...j} {...dr} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={0.8 * sw * w} />}
  </>;
};
const Line2: React.FC<{ a: number; b: number; sw: number; w?: number }> = ({ a, b, sw, w }) => <>
  {a < D_NGAM && <RouteLine d={R.path(a, Math.min(b, D_NGAM))} sw={sw} color={GOLD} w={w} />}
  {b > D_NGAM && <RouteLine d={R.path(Math.max(a, D_NGAM), b)} sw={sw} color={CYAN} w={w} dash />}
</>;
const Tip: React.FC<{ p: Pt; sw: number; color: string }> = ({ p, sw, color }) => <>
  <circle cx={p[0]} cy={p[1]} r={9 * sw} fill={color} opacity={0.35} filter="url(#lineGlow)" />
  <circle cx={p[0]} cy={p[1]} r={3.6 * sw} fill="#fff" />
</>;
const Pin: React.FC<{ at: Pt; sw: number; lf: number; color?: string }> = ({ at, sw, lf, color = WHITE }) => {
  const [x, y] = at; const pulse = (lf % 30) / 30;
  return <circle cx={x} cy={y} r={(16 + 40 * pulse) * sw} fill="none" stroke={color} strokeOpacity={1 - pulse} strokeWidth={3.5 * sw} />;
};

/* ---------- khoanh vùng: viền vẽ dần + phát sáng khi được nhắc; đã khoanh thì GIỮ NGUYÊN ---------- */
type Win = { a: number; b: number; name?: string; sub?: string };
type Zone = { key: string; ring: Pt[]; color: string; short: string; wins: Win[] };
const ZONES: Zone[] = [
  { key: "giadinh", ring: GDR, color: GOLD, short: "Phường Gia Định", wins: [{ a: 5.2, b: 10.4, name: "Phường Gia Định", sub: "Dự thảo bồi thường metro số 2" }, { a: 50.6, b: 55.4 }] },
  { key: "binhduong", ring: BDR, color: GOLD, short: "Phường Bình Dương", wins: [{ a: 62.8, b: 65.6, name: "Phường Bình Dương", sub: "Ga S5 · điểm đầu" }] },
  { key: "benthanh", ring: BTR, color: CYAN, short: "Phường Bến Thành", wins: [{ a: 64.5, b: 67.4, name: "Phường Bến Thành", sub: "Ga Tao Đàn · điểm cuối" }] },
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

/* ---------- thẻ ghim trên bản đồ ---------- */
const GLASS = { background: "linear-gradient(135deg, rgba(18,28,26,0.92), rgba(9,15,14,0.84))", border: "1px solid rgba(255,255,255,0.14)", boxShadow: "0 10px 28px rgba(0,0,0,0.5)" } as const;
const lblW = (title: string, kicker?: string) => Math.max(title.length * 16.5, (kicker ?? "").length * 12.5) + 44;
const Callout: React.FC<{ at: Pt; title: string; kicker?: string; color: string; a: number; k: number; right: boolean; upward: boolean; pin: number }> = ({ at, title, kicker, color, a, k, right, upward, pin }) => {
  const lead = 58;
  const grow = Math.min(1, k * 2.2);
  const ck = interpolate(k, [0.4, 1], [0, 1], clamp);
  const ly = upward ? -8 - (lead - 8) * grow : 8 + (lead - 8) * grow;
  return <div style={{ position: "absolute", left: at[0], top: at[1], width: 0, height: 0, transform: `scale(${pin})`, transformOrigin: "0 0", opacity: a }}>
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
const camScr = (p: Pt, t: number): Pt => { const c = camAt(t); return [(p[0] - c.cx) * c.s + W / 2, (p[1] - c.cy) * c.s + H / 2]; };
const inSafe = (sx: number, sy: number, hw: number, h: number) => Math.max(0, Math.min(1,
  (sx - hw - SAFE.l) / 24, (SAFE.r - sx - hw) / 24, (sy - h - 560) / 24, (1400 - sy - h) / 24));
const zoneAnchor = (z: { ring: Pt[] }, t: number, wPx: number, pin: number): Pt => {
  const c = centroid(z.ring), cam = camAt(t), [sx, sy] = camScr(c, t), hw = (wPx * pin * cam.s) / 2;
  const nx = Math.max(SAFE.l + 10 + hw, Math.min(SAFE.r - 10 - hw, sx));
  const ny = Math.max(640, Math.min(1320, sy));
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

/* ---------- nhịp nội dung (phụ đề có mốc giây theo giọng đọc) ---------- */
type Card = { big: string; small: string; color?: string; at?: number };
type Cap = [number, string];
type Beat = {
  k: keyof typeof T; info?: { t: string; sub?: string; tag?: string; color?: string }; cards?: Card[]; cap: Cap[];
  head?: { kicker: string; h1: string; h2: string }; big?: boolean;
};
const BEATS: Beat[] = [
  { k: "hook", big: true, head: { kicker: "BỒI THƯỜNG CAO NHẤT HƠN", h1: "297 TRIỆU/m²", h2: "METRO SỐ 2 · GIA ĐỊNH" },
    cap: [[0, "Hơn *297 triệu đồng/m²*"], [2.2, "giá bồi thường *đất ở cao nhất*"], [4.34, "làm *metro số 2* qua *phường Gia Định*"]] },
  { k: "phuong", info: { t: "Công khai dự thảo bồi thường", sub: "Metro Thủ Dầu Một – TP.HCM", tag: "PHƯỜNG GIA ĐỊNH", color: GOLD },
    cap: [[6.38, "Phường *Gia Định* công khai *dự thảo*"], [7.98, "bồi thường *metro Thủ Dầu Một – TP.HCM*"], [10.7, "thu hồi *hơn 2.000 m²* đất"], [12.8, "liên quan *48 trường hợp*"]] },
  { k: "khung", cards: [{ big: "Hơn 93", small: "triệu đồng/m² (thấp nhất)", color: CYAN, at: 16.0 }, { big: "Hơn 297", small: "triệu đồng/m² (cao nhất)", at: 17.2 }],
    cap: [[14.48, "Giá *đất ở* tính bồi thường"], [15.76, "từ *hơn 93* đến *hơn 297 triệu/m²*"], [19.08, "*tùy vị trí*"]] },
  { k: "caonhat", info: { t: "Hơn 297 triệu/m²", sub: "Đất ở vị trí 1, hai mặt tiền Xô Viết Nghệ Tĩnh và Nguyễn Cửu Vân", tag: "CAO NHẤT", color: GOLD },
    cap: [[20.14, "*Cao nhất*: đất ở vị trí 1"], [21.9, "*2 mặt tiền* đường *Xô Viết Nghệ Tĩnh*"], [23.82, "từ *cầu Thị Nghè* đến *vòng xoay Hàng Xanh*"], [25.9, "và đường *Nguyễn Cửu Vân*"]] },
  { k: "cungdoan", info: { t: "Cùng đoạn Thị Nghè → Hàng Xanh", sub: "Giá đất dự kiến theo vị trí", tag: "XÔ VIẾT NGHỆ TĨNH", color: GOLD },
    cap: [[27.56, "Cùng đoạn này"], [28.38, "*1 mặt tiền, 1 mặt hẻm*: *hơn 280 triệu*"], [31.3, "đất ở vị trí 1: *hơn 273 triệu*"], [33.72, "*thương mại, dịch vụ*: *gần 200 triệu/m²*"]] },
  { k: "bachdang", info: { t: "Gần 246 triệu/m²", sub: "Đất ở vị trí 1 trên đường Bạch Đằng", tag: "ĐƯỜNG BẠCH ĐẰNG", color: GOLD },
    cap: [[36.98, "Trên đường *Bạch Đằng*"], [37.8, "đất ở vị trí 1: *gần 246 triệu*"]] },
  { k: "hxbd", info: { t: "3 mức giá đặc thù", sub: "Xô Viết Nghệ Tĩnh: vòng xoay Hàng Xanh → Bạch Đằng", tag: "ĐOẠN NGẮN", color: GOLD },
    cap: [[40.38, "*Hàng Xanh* → *Bạch Đằng*"], [42.66, "có *3 mức*"], [43.66, "*hơn 211* và *hơn 204 triệu/m²*"], [45.96, "*hơn 93 triệu*: hẻm *dưới 3 m*"]] },
  { k: "chitra", cards: [{ big: "30 ngày", small: "chi trả từ khi phương án có hiệu lực", at: 50.3 }, { big: "Căn hộ", small: "tái định cư, có sẵn", color: CYAN, at: 52.9 }],
    cap: [[49.06, "Chi trả *trong 30 ngày*"], [51.16, "từ khi phương án *có hiệu lực*"], [52.8, "tái định cư: *căn hộ có sẵn*"]] },
  { k: "bangiao", cards: [{ big: "Tháng 3/2027", small: "dự kiến bàn giao toàn bộ mặt bằng", at: 56.0 }],
    cap: [[55.62, "Dự kiến *bàn giao mặt bằng*"], [57.26, "*tháng 3/2027*"]] },
  { k: "tuyen", big: true, cards: [{ big: "~33,2 km", small: "qua 16 phường", at: 60.2 }, { big: "~36.600 tỉ", small: "tổng mức đầu tư (đồng)", color: CYAN, at: 67.4 }],
    cap: [[59.68, "Tuyến dài *khoảng 33,2 km*"], [61.48, "từ ga *S5*, phường *Bình Dương*"], [63.68, "về ga *Tao Đàn*, phường *Bến Thành*"], [65.62, "qua *16 phường*"], [67.2, "vốn *gần 36.600 tỉ đồng*"]] },
  { k: "cta", big: true, head: { kicker: "CHUYỆN BĐS", h1: "NHÀ BẠN GẦN", h2: "GA NÀO?" }, cap: [[70.26, "Nhà bạn *gần ga nào*?"], [72.0, "Bình luận, mình *xem giúp*"]] },
];

// thẻ ghim trên bản đồ: [điểm, chữ, màu, từ giây, đến giây]
const LABELS: { at: Pt; t: string; c: string; a: number; b: number; k?: string }[] = [
  { at: XA_MID, t: "Hơn 297 triệu/m²", k: "Xô Viết Nghệ Tĩnh", c: GOLD, a: 0.6, b: 4.6 },
  { at: XA_MID, t: "Hơn 297 triệu/m²", k: "2 mặt tiền · cao nhất", c: GOLD, a: 21.9, b: 23.9 },
  { at: TN, t: "Cầu Thị Nghè", c: WHITE, a: 24.1, b: 27.5 },
  { at: HX, t: "Vòng xoay Hàng Xanh", c: WHITE, a: 25.1, b: 27.5 },
  { at: NCV_MID, t: "Đường Nguyễn Cửu Vân", c: ORANGE, a: 26.0, b: 27.5 },
  { at: XA_MID, t: "Hơn 280 triệu/m²", k: "1 mặt tiền + 1 mặt hẻm", c: GOLD, a: 28.4, b: 31.2 },
  { at: XA_MID, t: "Hơn 273 triệu/m²", k: "Đất ở vị trí 1", c: GOLD, a: 31.3, b: 33.6 },
  { at: XA_MID, t: "Gần 200 triệu/m²", k: "Thương mại, dịch vụ", c: GOLD, a: 33.7, b: 36.7 },
  { at: BD_MID, t: "Gần 246 triệu/m²", k: "Bạch Đằng · vị trí 1", c: GOLD, a: 37.8, b: 40.2 },
  { at: XB_MID, t: "Hơn 211 triệu/m²", k: "Mặt tiền + giáp hẻm", c: GOLD, a: 43.66, b: 44.8 },
  { at: XB_MID, t: "Hơn 204 triệu/m²", k: "Mặt tiền đường", c: GOLD, a: 44.88, b: 46.1 },
  { at: XB_MID, t: "Hơn 93 triệu/m²", k: "Hẻm dưới 3 m", c: CYAN, a: 46.18, b: 48.9 },
];
const SATMASK = "linear-gradient(180deg, transparent 0px, #000 500px, #000 calc(100% - 300px), transparent 100%), linear-gradient(90deg, transparent 0px, #000 400px, #000 calc(100% - 400px), transparent 100%)";
const DETMASK = "linear-gradient(180deg, transparent 0px, #000 80px, #000 calc(100% - 80px), transparent 100%), linear-gradient(90deg, transparent 0px, #000 80px, #000 calc(100% - 80px), transparent 100%)";
const mask = (m: string) => ({ WebkitMaskImage: m, maskImage: m, WebkitMaskComposite: "source-in", maskComposite: "intersect" } as React.CSSProperties);

export const CBDSGiaDinh: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean; at?: number }> = ({ safeCheck = false, sfx = true, bare = false, noCredit = false, at }) => {
  const f0 = useCurrentFrame();
  const f = at ?? f0;
  useSafeCheck(safeCheck, f);
  const t = f / FPS;
  let bi = 0; BEATS.forEach((b, i) => { if (f >= startOf(b.k)) bi = i; });
  const beat = BEATS[bi];
  const bs = startOf(beat.k);
  const lf = Math.max(0, f - bs);

  const cam = camAt(t);
  const tx = W / 2 - cam.cx * cam.s, ty = H / 2 - cam.cy * cam.s;
  const sw = 1 / cam.s;

  // mở đầu: tuyến tự vẽ từ S5 xuống Tao Đàn
  const draw = D0 + (DEND - D0) * interpolate(t, [0.3, 3.4], [0, 1], { ...clamp, easing: inout });
  const td = trainD(t);
  const trainOn = t > 60.6 && t < T.cta + 0.4;
  // đường được tính giá: tự vẽ đúng lúc giọng nhắc, rồi giữ
  const xaDraw = interpolate(t, [23.8, 25.4], [0, 1], { ...clamp, easing: inout }), xaOn = Math.max(win(t, 21.9, 36.8, 0.4), win(t, 40.3, 49.0, 0.4) * 0.5);
  const xaPre = Math.max(win(t, 0.5, 4.6, 0.4), win(t, 21.9, 23.9, 0.3));
  const ncvDraw = interpolate(t, [25.95, 26.8], [0, 1], { ...clamp, easing: inout }), ncvOn = win(t, 25.9, 36.8, 0.4);
  const bdDraw = interpolate(t, [37.2, 38.4], [0, 1], { ...clamp, easing: inout }), bdOn = win(t, 37.0, 49.0, 0.4);
  const xbDraw = interpolate(t, [40.6, 41.4], [0, 1], { ...clamp, easing: inout }), xbOn = win(t, 40.4, 49.0, 0.4);
  const loopOn = t >= T.cta + 0.2;

  return (
    <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <Img src={staticFile("cbds_gd/region.jpg")} style={{ position: "absolute", left: REG.left, top: REG.top, width: REG.w, height: REG.h, filter: "saturate(0.85) brightness(0.6)" }} />
        <Img src={staticFile("cbds_gd/sat.jpg")} style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, filter: "saturate(0.9) brightness(0.74)", ...mask(SATMASK) }} />
        <Img src={staticFile("cbds_gd/detail.jpg")} style={{ position: "absolute", left: DET.left, top: DET.top, width: DET.w, height: DET.h, filter: "saturate(0.9) brightness(0.74)", ...mask(DETMASK) }} />
        <svg width={IW} height={IH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <Defs />
          {ZONES.map((z) => <ZoneShape key={z.key} z={z} t={t} sw={sw} />)}
          {/* đường được tính giá */}
          {xaPre > 0 && xaDraw <= 0 && <g opacity={xaPre * 0.8}><RouteLine d={line(XA)} sw={sw} color={ORANGE} w={2.3} /></g>}
          {xaOn > 0 && xaDraw > 0 && <g opacity={xaOn}><RouteLine d={line(XA)} sw={sw} color={ORANGE} w={2.6} draw={xaDraw} /></g>}
          {ncvOn > 0 && <g opacity={ncvOn}><RouteLine d={line(NCV)} sw={sw} color={ORANGE} w={2.3} draw={ncvDraw} /></g>}
          {bdOn > 0 && <g opacity={bdOn}><RouteLine d={line(BD)} sw={sw} color={ORANGE} w={2.4} draw={bdDraw} /></g>}
          {xbOn > 0 && <g opacity={xbOn}><RouteLine d={line(XB)} sw={sw} color={ORANGE} w={2.8} draw={xbDraw} /></g>}
          {/* tuyến metro Thủ Dầu Một – Tao Đàn */}
          <Line2 a={D0} b={draw} sw={sw} w={0.8} />
          {draw > D0 + 1 && draw < DEND - 1 && <Tip p={R.at(draw)} sw={sw} color={draw > D_NGAM ? CYAN : GOLD} />}
          {STS.map((s) => {
            const a = interpolate(draw - s.d, [0, 40], [0, 1], clamp);
            if (a <= 0) return null;
            const tm = GA_TM[s.n], on = tm !== undefined && t > tm - 0.15, c = s.ngam ? CYAN : GOLD;
            const pop = on ? interpolate(t, [tm - 0.15, tm + 0.15, tm + 0.5], [1, 1.5, 1], clamp) : 1;
            const r0 = (on ? 7.5 : 5) * pop;
            return <g key={s.n} opacity={a}>
              <circle cx={s.p[0]} cy={s.p[1]} r={(r0 + 3.2) * sw} fill="#0B1410" opacity={0.9} />
              <circle cx={s.p[0]} cy={s.p[1]} r={r0 * sw} fill={on ? c : "#E8EEF0"} />
              {s.ngam && <circle cx={s.p[0]} cy={s.p[1]} r={r0 * 0.42 * sw} fill={DARK} />}
            </g>;
          })}
          {Object.entries(GA_TM).filter(([, tm]) => t > tm - 0.15 && t < tm + 1.4).map(([n, tm]) => <Pin key={"p" + n} at={st(n).p} sw={sw} lf={Math.round((t - tm + 0.15) * FPS)} color={st(n).ngam ? CYAN : GOLD} />)}
          {trainOn && <g opacity={interpolate(t, [60.6, 61.1, T.cta, T.cta + 0.4], [0, 1, 1, 0], clamp)}>
            <Train r={R} d={td} sw={sw} ngam={td > D_NGAM} scale={1.05} />
          </g>}
          {loopOn && [0.1, 0.55].map((q, i) => {
            const d = 160 + ((q * DEND + (t - T.cta) * 380) % (DEND - 160));
            return <g key={i} opacity={interpolate(t, [T.cta + 0.2, T.cta + 0.8], [0, 1], clamp)}><Train r={R} d={d} sw={sw} ngam={d > D_NGAM} scale={1.1} /></g>;
          })}
        </svg>
        {!bare && <>
          {ZONES.map((z) => {
            const w0 = z.wins[0];
            if (t < w0.b - 0.3 || zoneNamed(z, t) || (z.key === "giadinh" && t > 20 && t < 50)) return null;
            const c0 = centroid(z.ring), mx = c0[0] * cam.s + tx, my = c0[1] * cam.s + ty;
            const pin = 0.8 / Math.max(0.2, cam.s), tw = z.short.length * 13 + 40;
            const a = interpolate(t, [w0.b - 0.3, w0.b + 0.3], [0, 1], clamp) * inSafe(mx, my, (tw * pin * cam.s) / 2, 20 * pin * cam.s);
            if (a <= 0.01) return null;
            return <div key={"m" + z.key} style={{ position: "absolute", left: c0[0], top: c0[1], width: 0, height: 0, transform: `scale(${pin})`, transformOrigin: "0 0", opacity: a }}>
              <div style={{ position: "absolute", left: 0, top: -16, transform: "translateX(-50%)", fontFamily: F, fontWeight: 600, fontSize: 17, letterSpacing: 2.5, color: WHITE, textTransform: "uppercase", whiteSpace: "nowrap",
                background: "rgba(10,16,15,0.72)", border: `1px solid ${z.color}99`, borderRadius: 20, padding: "5px 14px" }}>{z.short}</div>
            </div>;
          })}
          {ZONES.flatMap((z) => z.wins.filter((w) => w.name && t > w.a && t < w.b).map((w) => ({ z, w }))).map(({ z, w }, i) => {
            const a = win(t, w.a + 0.3, w.b, 0.4);
            if (a <= 0) return null;
            const kk = interpolate(t, [w.a + 0.3, w.a + 1.1], [0, 1], { ...clamp, easing: ease });
            const pin = 1 / camAt(w.a + 0.3).s;
            const zw = Math.max(w.name!.length * 22, (w.sub ?? "").length * 11) + 56;
            const [wx, wy] = zoneAnchor(z, w.a + 0.3, zw, pin), zx = wx * cam.s + tx, zy = wy * cam.s + ty;
            const fa = a * inSafe(zx, zy, (zw * pin * cam.s) / 2, 60 * pin * cam.s);
            if (fa <= 0.01) return null;
            return <div key={"z" + i} style={{ position: "absolute", left: wx, top: wy, width: 0, height: 0, transform: `scale(${pin})`, transformOrigin: "0 0", opacity: fa }}>
              <div style={{ position: "absolute", left: 0, top: -30, transform: `translateX(-50%) translateY(${(1 - kk) * 10}px) scale(${0.94 + 0.06 * kk})`,
                ...GLASS, borderRadius: 14, borderTop: `2px solid ${z.color}`, padding: "10px 24px 12px", display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ fontFamily: F, fontWeight: 700, fontSize: 26, letterSpacing: 2 + 3 * kk, color: WHITE, textTransform: "uppercase", whiteSpace: "nowrap" }}>{w.name}</div>
                {w.sub && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 19, letterSpacing: 0.8, color: z.color, marginTop: 4, whiteSpace: "nowrap", opacity: interpolate(kk, [0.4, 1], [0, 1], clamp) }}>{w.sub}</div>}
              </div>
            </div>;
          })}
          {LABELS.map((L, i) => {
            const a = interpolate(t, [L.a, L.a + 0.25, L.b - 0.35, L.b], [0, 1, 1, 0], clamp);
            if (a <= 0) return null;
            const kk = interpolate(t, [L.a, L.a + 0.9], [0, 1], { ...clamp, easing: ease });
            const s0 = camAt(L.a + 0.4).s, pin = 1 / s0;
            const [sx, sy] = camScr(L.at, L.a + 0.4);
            const wpx = lblW(L.t, L.k), hpx = L.k ? 84 : 62, lpx = 58;
            const right = sx + wpx < SAFE.r - 8 ? true : sx - wpx > SAFE.l + 8 ? false : sx < W / 2;
            const upward = sy - lpx - hpx > 620;
            const cx = L.at[0] * cam.s + tx, cy = L.at[1] * cam.s + ty, sc = pin * cam.s, cw = wpx * sc, chh = hpx * sc, cl = lpx * sc;
            const bx = right ? cx + cw / 2 : cx - cw / 2, by = upward ? cy - cl - chh / 2 : cy + cl + chh / 2;
            const fa = a * inSafe(bx, by + chh / 2, cw / 2 + 6, chh);
            if (fa <= 0.01) return null;
            return <Callout key={i} at={L.at} title={L.t} kicker={L.k} color={L.c} a={fa} k={kk} right={right} upward={upward} pin={pin} />;
          })}
        </>}
      </div>

      {!bare && <>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.15) 28%, rgba(0,0,0,0) 45%, rgba(0,0,0,0) 56%, rgba(0,0,0,0.05) 62%, rgba(0,0,0,0.14) 69%, rgba(0,0,0,0.26) 77%, rgba(0,0,0,0.38) 86%, rgba(0,0,0,0.48) 100%)" }} />

        {/* chú giải */}
        <div style={{ position: "absolute", left: 108, top: 170, width: 864, display: "flex", flexWrap: "wrap", columnGap: 26, rowGap: 6, fontFamily: F, fontWeight: 700, fontSize: 24, color: WHITE, textShadow: shadow }}>
          <span><span style={{ display: "inline-block", width: 36, height: 8, background: GOLD, verticalAlign: "middle", marginRight: 9 }} />Trên cao</span>
          <span><span style={{ display: "inline-block", width: 36, height: 8, background: `repeating-linear-gradient(90deg, ${CYAN} 0 9px, #071016 9px 14px)`, verticalAlign: "middle", marginRight: 9 }} />Đi ngầm</span>
          <span><span style={{ display: "inline-block", width: 36, height: 8, background: ORANGE, verticalAlign: "middle", marginRight: 9 }} />Đường tính giá</span>
        </div>

        {beat.head && (() => {
          const a = bi === 0 ? 1 : prog(lf, 0, 8);
          const cta = beat.k === "cta";
          return (
            <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, textShadow: shadow }}>
              <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 2, color: GOLD }}>{beat.head.kicker}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: cta ? 92 : 100, lineHeight: 1.08, letterSpacing: -2, color: WHITE, whiteSpace: "nowrap", marginTop: 10 }}>{beat.head.h1}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: cta ? 96 : 54, lineHeight: 1.12, letterSpacing: -1, color: GOLD, whiteSpace: "nowrap" }}>{beat.head.h2}</div>
            </div>
          );
        })()}

        {beat.info && (() => {
          const a = prog(lf, 4, 10);
          const col = beat.info.color ?? WHITE;
          return (
            <div style={{ position: "absolute", left: 108, top: 250, width: 864, opacity: a, transform: `translateY(${(1 - a) * 24}px)` }}>
              {beat.info.tag && <div style={{ display: "inline-block", fontFamily: F, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: DARK, background: col === WHITE ? GOLD : col, borderRadius: 10, padding: "6px 16px" }}>{beat.info.tag}</div>}
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: 56, lineHeight: 1.12, color: WHITE, marginTop: 16, textShadow: shadow }}>{beat.info.t}</div>
              {beat.info.sub && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 32, lineHeight: 1.25, color: "rgba(255,255,255,0.92)", marginTop: 8, textShadow: shadow }}>{beat.info.sub}</div>}
            </div>
          );
        })()}

        {beat.cards && (
          <div style={{ position: "absolute", left: 108, top: 250, width: 864, display: "flex", gap: 20 }}>
            {beat.cards.map((c, i) => {
              const a = c.at !== undefined ? prog(f, Math.round(c.at * FPS), 10) : prog(lf, 4 + i * 10, 10);
              return (
                <div key={i} style={{ flex: 1, minWidth: 0, background: "rgba(10,18,14,0.78)", border: `3px solid ${c.color ?? GOLD}`, borderRadius: 22, padding: "18px 20px", opacity: a, transform: `translateY(${(1 - a) * 30}px) scale(${0.9 + 0.1 * a})` }}>
                  <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.cards!.length > 1 ? 54 : 62, lineHeight: 1.05, color: c.color ?? GOLD, whiteSpace: "nowrap" }}>{c.big}</div>
                  <div style={{ fontFamily: F, fontWeight: 600, fontSize: 26, lineHeight: 1.2, color: WHITE, marginTop: 8 }}>{c.small}</div>
                </div>
              );
            })}
          </div>
        )}

        {(() => {
          let ci = 0; beat.cap.forEach((c, i) => { if (t >= c[0]) ci = i; });
          const k0 = bi === 0 && ci === 0 ? 1 : prog(f - Math.round(beat.cap[ci][0] * FPS), 0, 5);
          return (
            <div style={{ position: "absolute", left: 108, top: 1440, width: 864, display: "flex", justifyContent: "center" }}>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: 50, lineHeight: 1.22, color: WHITE, textAlign: "center", textShadow: shadow, opacity: k0, transform: `translateY(${(1 - k0) * 12}px)` }}>
                <Rich t={beat.cap[ci][1]} />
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
      {!noCredit && <div data-nosafe style={{ position: "absolute", left: 0, top: 1884, width: W, textAlign: "center", fontFamily: F, fontWeight: 500, fontSize: 17, color: "rgba(255,255,255,0.7)" }}>
        Nguồn: Thanh Niên
      </div>}

      {!bare && <Audio src={staticFile("cbds_gd/voice.wav")} />}
      {sfx && !bare && BEATS.map((b, i) => (
        <Sequence key={b.k} from={Math.max(0, startOf(b.k) - (i > 0 && b.big ? 6 : 0))} durationInFrames={40}>
          <Audio src={staticFile(`audio/cs_cut/${i === 0 ? "hit" : b.big ? "swoosh" : b.cards ? "snap" : "tick"}.wav`)} volume={0.6} />
        </Sequence>
      ))}
      {sfx && !bare && LABELS.map((L, i) => (
        <Sequence key={"l" + i} from={Math.max(0, Math.round(L.a * FPS))} durationInFrames={20}>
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
