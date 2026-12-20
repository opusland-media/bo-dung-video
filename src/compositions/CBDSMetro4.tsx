import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { M4_TIMING } from "./CBDSM4Timing";
import { M4 } from "./CBDSM4Data";

/**
 * Chuyện BĐS: "Metro số 4 TP.HCM: 31 nhà ga Sovico đề xuất đặt ở đâu" (dọc 1080×1920).
 * Bộ hiệu ứng bản đồ đã duyệt (docs/hieu-ung-video-ban-do.md): Mapbox z15 + nền z12, tuyến viền tối + glow,
 * khoanh vùng nơi được nhắc (giữ nguyên), thẻ chú thích nền đặc ghim vào bản đồ, hình theo giọng đọc.
 * Số liệu: Tuổi Trẻ 16/12/2026. Tuyến/ga đoạn Bến Thành – Hiệp Phước, ranh giới: © OpenStreetMap contributors.
 * Đoạn phía bắc vẽ gần đúng theo mô tả vị trí ga trong bài báo (phương án đề xuất).
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff", ORANGE = "#FF9F43", GREEN = "#7CF29A", PINK = "#FF7AB6";
const FPS = 30, W = 1080, H = 1920;
const IW = 3728, IH = 8491; // Mapbox z15
const REG = { left: -5009.9, top: -4035.6, w: 13984, h: 16600 }; // Mapbox z12 (×8)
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
const R = mkRoute(P(M4.route));
const poly = (L: Pt[]) => "M" + L.map((p) => p.join(" ")).join(" L") + " Z";
const line = (L: Pt[]) => "M" + L.map((p) => p.join(" ")).join(" L");
const centroid = (L: Pt[]): Pt => { let x = 0, y = 0; L.forEach((p) => { x += p[0]; y += p[1]; }); return [x / L.length, y / L.length]; };

const T = M4_TIMING.starts;
const GA = M4_TIMING.ga;
const startOf = (k: keyof typeof T) => Math.round(T[k] * FPS);
export const CBDS_M4_FRAMES = Math.round((M4_TIMING.total + 1.4) * FPS);

/* ---------- ga ---------- */
type St = { n: string; ty: "cao" | "ngam"; p: Pt; d: number; tm: number };
const STS: St[] = (M4.stations as unknown as { n: string; ty: "cao" | "ngam"; p: Pt }[]).map((s) => ({ ...s, d: R.distOf(s.p), tm: GA[s.n] }));
const st = (n: string) => STS.find((s) => s.n === n)!;
const D0 = st("Đông Thạnh").d, DEND = st("Hiệp Phước").d;
const D_NGAM = (st("An Lộc").d + st("An Nhơn").d) / 2; // sau ga An Lộc tuyến đi ngầm
const D_CAO = R.distOf(M4.caoStart as unknown as Pt);   // trước ga Kho B tuyến lên cao
const segColor = (d: number) => (d > D_NGAM && d < D_CAO ? CYAN : GOLD);

/* ---------- tàu chạy: dừng đúng ga lúc giọng đọc nhắc tên ---------- */
const TK: [number, number][] = [[17.9, D0], ...STS.filter((s) => s.n !== "Đông Thạnh").map((s) => [s.tm, s.d] as [number, number])];
TK.splice(1, 0, [GA["Đông Thạnh"], D0]);
TK.splice(TK.findIndex((k) => k[1] >= st("Kho B").d), 0, [51.9, D_CAO]);
const trainD = (t: number) => {
  if (t <= TK[0][0]) return TK[0][1];
  for (let i = 1; i < TK.length; i++) {
    const [t0, d0] = TK[i - 1], [t1, d1] = TK[i];
    if (t <= t1) return d0 + (d1 - d0) * inout((t - t0) / Math.max(0.01, t1 - t0));
  }
  return TK[TK.length - 1][1];
};

/* ---------- máy quay [giây, cx, cy, s] (Hermite, luôn hướng Bắc) ---------- */
const xs = STS.map((s) => s.p[0]), ys = STS.map((s) => s.p[1]);
const OVC: Pt = [(Math.min(...xs) + Math.max(...xs)) / 2 + 40, (Math.min(...ys) + Math.max(...ys)) / 2 + 60];
const OVS = 1060 / (Math.max(...ys) - Math.min(...ys));
const mid = (a: string, b: string, dx = 0, dy = 0): [number, number] => [(st(a).p[0] + st(b).p[0]) / 2 + dx, (st(a).p[1] + st(b).p[1]) / 2 + dy];
type K = [number, number, number, number];
const k = (t: number, c: [number, number], s: number): K => [t, c[0], c[1], s];
const GV = centroid(P(M4.zones.govap)), PN = centroid(P(M4.zones.phunhuan));
const KEYS: K[] = [
  k(0, mid("Đông Thạnh", "Tân Sơn Nhất"), OVS * 1.7), k(3.6, OVC, OVS * 1.02), k(7.4, OVC, OVS), k(17.0, OVC, OVS * 1.06),
  k(19.2, mid("Đông Thạnh", "Thạnh Xuân", 80, 60), 0.5), k(22.4, mid("Cầu Sáng", "Thạnh Xuân", 40, 90), 0.52),
  k(24.6, mid("Thạnh Xuân", "An Lộc", -60, 40), 0.56), k(26.6, st("An Lộc").p, 0.62),
  k(28.6, mid("An Nhơn", "Phan Văn Trị", -40, 40), 0.72), k(30.6, mid("Phan Văn Trị", "Tân Sơn Nhất", 40, 0), 0.62),
  k(32.0, [st("Tân Sơn Nhất").p[0] + 60, st("Tân Sơn Nhất").p[1] + 20], 0.62), k(34.2, [st("Tân Sơn Nhất").p[0] + 80, st("Tân Sơn Nhất").p[1] + 60], 0.6),
  k(36.2, mid("CV Hoàng Văn Thụ", "Huỳnh Văn Bánh", 30, 20), 0.74), k(38.0, mid("Huỳnh Văn Bánh", "CV Lê Văn Tám", 0, 20), 0.74),
  k(40.0, mid("CV Lê Văn Tám", "NVH Thanh Niên", 0, 20), 0.8), k(42.6, mid("NVH Thanh Niên", "Bến Thành", 0, 30), 0.82), k(44.6, st("Bến Thành").p, 0.8),
  k(46.6, mid("CV Khánh Hội", "Nguyễn Thị Thập", 30, 0), 0.66), k(48.8, mid("Nguyễn Văn Linh", "Rạch Đỉa", 30, 0), 0.66), k(50.8, mid("Cầu Số 1", "Vĩnh Phước", 20, 40), 0.64),
  k(52.8, mid("Vĩnh Phước", "Nhơn Đức", 20, 40), 0.52), k(54.8, mid("Bà Chiêm", "Phan Văn Bảy", 20, 0), 0.48), k(56.4, mid("CV Thể Thao", "Hiệp Phước", 10, -40), 0.5),
  k(58.4, OVC, OVS * 1.04), k(62.0, OVC, OVS * 1.08),
  k(63.6, [(GV[0] + PN[0]) / 2 + 60, (GV[1] + PN[1]) / 2 + 80], 0.36), k(65.2, mid("Tân Sơn Nhất", "Nguyễn Văn Linh", 60, 0), 0.3), k(66.8, mid("Tân Sơn Nhất", "Bến Thành", 60, 40), 0.36),
  k(68.8, OVC, OVS), k(M4_TIMING.total + 1.4, OVC, OVS * 1.04),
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
// tàu metro 3 toa, các toa bám theo đường cong của tuyến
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
// tuyến: đoạn trên cao vàng liền, đoạn ngầm xanh có gạch đứt ở lõi
const RouteLine: React.FC<{ d: string; sw: number; color: string; faint?: boolean; w?: number; dash?: boolean }> = ({ d, sw, color, faint, w = 1, dash }) => {
  if (!d) return null;
  const j = { fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  if (faint) return <>
    <path d={d} {...j} stroke="#050A08" strokeOpacity={0.45} strokeWidth={3.4 * sw * w} />
    <path d={d} {...j} stroke={color} strokeOpacity={0.5} strokeWidth={1.5 * sw * w} />
  </>;
  return <>
    <path d={d} {...j} stroke={color} strokeOpacity={0.32} strokeWidth={11 * sw * w} filter="url(#lineGlow)" />
    <path d={d} {...j} stroke="#050A08" strokeOpacity={0.7} strokeWidth={5.6 * sw * w} />
    <path d={d} {...j} stroke={color} strokeWidth={3.2 * sw * w} />
    {dash
      ? <path d={d} {...j} strokeLinecap="butt" stroke="#071016" strokeOpacity={0.85} strokeWidth={1.2 * sw * w} strokeDasharray={`${7 * sw} ${6 * sw}`} />
      : <path d={d} {...j} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={0.8 * sw * w} />}
  </>;
};
const Line2: React.FC<{ a: number; b: number; sw: number; faint?: boolean; w?: number }> = ({ a, b, sw, faint, w }) => <>
  {a < D_NGAM && <RouteLine d={R.path(a, Math.min(b, D_NGAM))} sw={sw} color={GOLD} faint={faint} w={w} />}
  {b > D_NGAM && a < D_CAO && <RouteLine d={R.path(Math.max(a, D_NGAM), Math.min(b, D_CAO))} sw={sw} color={CYAN} faint={faint} w={w} dash />}
  {b > D_CAO && <RouteLine d={R.path(Math.max(a, D_CAO), b)} sw={sw} color={GOLD} faint={faint} w={w} />}
</>;
const Tip: React.FC<{ p: Pt; sw: number; color: string }> = ({ p, sw, color }) => <>
  <circle cx={p[0]} cy={p[1]} r={9 * sw} fill={color} opacity={0.35} filter="url(#lineGlow)" />
  <circle cx={p[0]} cy={p[1]} r={3.6 * sw} fill="#fff" />
</>;
const Pin: React.FC<{ at: Pt; sw: number; lf: number; color?: string; a?: number }> = ({ at, sw, lf, color = WHITE, a = 1 }) => {
  const [x, y] = at; const pulse = (lf % 30) / 30;
  return <g opacity={a}>
    <circle cx={x} cy={y} r={(16 + 40 * pulse) * sw} fill="none" stroke={color} strokeOpacity={1 - pulse} strokeWidth={3.5 * sw} />
  </g>;
};

/* ---------- khoanh vùng: viền vẽ dần + phát sáng khi được nhắc; đã khoanh thì GIỮ NGUYÊN ---------- */
type Win = { a: number; b: number; name?: string; sub?: string };
type Zone = { key: string; ring: Pt[]; color: string; short: string; wins: Win[] };
const ZONES: Zone[] = [
  { key: "dongthanh", ring: P(M4.zones.dongthanh), color: GOLD, short: "Xã Đông Thạnh", wins: [{ a: 0.8, b: 3.4, name: "Xã Đông Thạnh", sub: "Điểm đầu tuyến" }, { a: 19.4, b: 21.0 }] },
  { key: "hiepphuoc", ring: P(M4.zones.hiepphuoc), color: GOLD, short: "Xã Hiệp Phước", wins: [{ a: 2.6, b: 5.4, name: "Xã Hiệp Phước", sub: "Điểm cuối tuyến" }, { a: 55.9, b: 57.4 }] },
  { key: "tsn", ring: P(M4.zones.tsn), color: CYAN, short: "Sân bay Tân Sơn Nhất", wins: [{ a: 30.9, b: 34.8 }, { a: 65.9, b: 67.5 }] },
  { key: "govap", ring: P(M4.zones.govap), color: GOLD, short: "Gò Vấp", wins: [{ a: 62.7, b: 64.9, name: "Phường Gò Vấp" }] },
  { key: "phunhuan", ring: P(M4.zones.phunhuan), color: GOLD, short: "Phú Nhuận", wins: [{ a: 63.3, b: 65.2, name: "Phường Phú Nhuận" }] },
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
// thẻ vẽ trong lớp bản đồ (ghim, phóng/thu cùng bản đồ). pin = 1/(tỉ lệ máy quay lúc thẻ bắt đầu hiện) → lúc hiện đúng cỡ thiết kế.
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
type Card = { big: string; small: string; color?: string };
type Cap = [number, string];
type Beat = {
  k: keyof typeof T; info?: { t: string; sub?: string; tag?: string; color?: string }; cards?: Card[]; cap: Cap[];
  head?: { kicker: string; h1: string; h2: string }; big?: boolean;
};
const BEATS: Beat[] = [
  { k: "hook", big: true, head: { kicker: "SOVICO ĐỀ XUẤT", h1: "METRO SỐ 4", h2: "31 GA ĐẶT Ở ĐÂU?" },
    cap: [[0, "*31 nhà ga*, *45 km*"], [2.1, "từ *Đông Thạnh* xuống *Hiệp Phước*"], [4.0, "Sovico đề xuất *làm sớm*"], [6.4, "ga đặt *ở đâu*?"]] },
  { k: "tong", big: true, cards: [{ big: "15", small: "ga ngầm", color: CYAN }, { big: "16", small: "ga trên cao" }],
    cap: [[7.66, "Theo *phương án nghiên cứu*"], [8.76, "*15 ga ngầm*, *16 ga trên cao*"]] },
  { k: "von", cards: [{ big: "~204.299 tỷ", small: "tổng mức đầu tư (đồng)" }],
    cap: [[11.06, "Tổng mức đầu tư"], [11.6, "*khoảng 204.000 tỷ đồng*"]] },
  { k: "nam", cards: [{ big: "~5 năm", small: "dự kiến thực hiện" }, { big: "2027–2032", small: "dự kiến", color: CYAN }],
    cap: [[13.2, "Dự kiến làm *khoảng 5 năm*"], [14.6, "từ *2027* đến *2032*"]] },
  { k: "bac", big: true, info: { t: "7 ga trên cao", sub: "Đông Thạnh → An Lộc", tag: "PHÍA BẮC", color: GOLD },
    cap: [[17.76, "Phía bắc *7 ga trên cao*"], [19.5, "*Đông Thạnh*, *Cầu Sáng*"], [21.0, "*Bùi Công Trừng*, *Vòng Cung Tây Bắc*"], [22.6, "*Thạnh Xuân*, *Ngã Tư Ga*"], [24.2, "ga *Ngã Tư Ga* trong *khu đất bến xe*"], [25.7, "rồi ga *An Lộc*"]] },
  { k: "ngam", big: true, info: { t: "Đi ngầm dưới đường Nguyễn Oanh", sub: "Ga An Nhơn, ga Phan Văn Trị", tag: "ĐOẠN NGẦM", color: CYAN },
    cap: [[26.72, "Từ đây tuyến *đi ngầm*"], [28.2, "ga *An Nhơn*, ga *Phan Văn Trị*"], [29.6, "trên đường *Nguyễn Oanh*"]] },
  { k: "tsn", info: { t: "Ga Tân Sơn Nhất", sub: "Trong bãi đỗ xe nhà ga T2", tag: "GA NGẦM", color: CYAN },
    cap: [[31.02, "Ga *Tân Sơn Nhất*"], [31.7, "trong *bãi đỗ xe nhà ga T2*"], [33.1, "trung chuyển *metro số 6*"]] },
  { k: "pn", info: { t: "Vào trung tâm", sub: "CV Hoàng Văn Thụ · Mai Văn Ngọc · Huỳnh Văn Bánh", tag: "GA NGẦM", color: CYAN },
    cap: [[34.9, "*CV Hoàng Văn Thụ*, *Mai Văn Ngọc*"], [36.6, "*Huỳnh Văn Bánh*"], [37.4, "tuyến *vào trung tâm*"]] },
  { k: "tt", info: { t: "3 ga trung chuyển trung tâm", sub: "Nối metro số 9, số 2 và ga Bến Thành", tag: "GA NGẦM", color: CYAN },
    cap: [[38.42, "*CV Lê Văn Tám*, nối *metro số 9*"], [40.6, "*NVH Thanh Niên*, nối *metro số 2*"], [42.5, "ga *Bến Thành*"], [43.4, "nút giao *Hàm Nghi – Trần Hưng Đạo*"]] },
  { k: "nht", info: { t: "Ngầm dọc đường Nguyễn Hữu Thọ", sub: "Qua công viên Khánh Hội", tag: "GA NGẦM", color: CYAN },
    cap: [[45.12, "Qua *công viên Khánh Hội*"], [46.1, "chạy ngầm dọc *Nguyễn Hữu Thọ*"], [47.9, "*Nguyễn Thị Thập*, *Nguyễn Văn Linh*"], [49.4, "*Rạch Đỉa*, *Cầu Số 1*, *Vĩnh Phước*"]] },
  { k: "nam9", big: true, info: { t: "9 ga trên cao", sub: "Kho B → Hiệp Phước", tag: "PHÍA NAM", color: GOLD },
    cap: [[51.62, "Lên cao với *9 ga phía nam*"], [53.1, "*Kho B*, *Nhơn Đức*, *Bà Chiêm*"], [55.0, "*Long Thới*… ga cuối *Hiệp Phước*"]] },
  { k: "loiich", big: true, cards: [{ big: "Hàng trăm triệu USD", small: "lợi ích mỗi năm, theo Sovico" }],
    cap: [[57.38, "Theo *Sovico*, làm sớm tuyến này"], [59.0, "lợi ích *hàng trăm triệu USD/năm*"], [61.0, "nhờ *tiết kiệm thời gian đi lại*"]] },
  { k: "ai", info: { t: "Đi thẳng ra sân bay, vào Bến Thành", sub: "Gò Vấp · Phú Nhuận · dọc Nguyễn Hữu Thọ", tag: "LỢI ÍCH", color: GOLD },
    cap: [[62.58, "Người ở *Gò Vấp*, *Phú Nhuận*"], [63.9, "hay dọc *Nguyễn Hữu Thọ*"], [65.0, "đi thẳng *ra sân bay*, *vào Bến Thành*"]] },
  { k: "cta", big: true, head: { kicker: "CHUYỆN BĐS", h1: "NHÀ BẠN GẦN", h2: "GA NÀO?" }, cap: [[67.62, "Bình luận, mình *xem giúp*"]] },
];

// thẻ chú thích lớn: [điểm, chữ, màu, từ giây, đến giây]
const NO_MID = P(M4.nguyenOanh)[Math.floor(M4.nguyenOanh.length * 0.62)], NHT_MID = P(M4.nguyenHuuTho)[Math.floor(M4.nguyenHuuTho.length * 0.42)];
const L6P = (() => { const L = P(M4.l6[0]); return L.reduce((b, p) => (Math.hypot(p[0] - st("Tân Sơn Nhất").p[0] + 330, p[1] - st("Tân Sơn Nhất").p[1] - 80) < Math.hypot(b[0] - st("Tân Sơn Nhất").p[0] + 330, b[1] - st("Tân Sơn Nhất").p[1] - 80) ? p : b), L[0]); })();
const SATMASK = "linear-gradient(180deg, transparent 0px, #000 700px, #000 calc(100% - 300px), transparent 100%), linear-gradient(90deg, transparent 0px, #000 400px, #000 calc(100% - 400px), transparent 100%)";
const LABELS: { at: Pt; t: string; c: string; a: number; b: number; k?: string }[] = [
  { at: st("Đông Thạnh").p, t: "Ga Đông Thạnh", k: "Ga đầu tuyến", c: GOLD, a: 19.6, b: 21.0 },
  { at: st("Ngã Tư Ga").p, t: "Ga Ngã Tư Ga", k: "Trong khu đất bến xe", c: GOLD, a: 23.5, b: 25.7 },
  { at: st("An Lộc").p, t: "Ga An Lộc", k: "Từ đây đi ngầm", c: GOLD, a: 25.9, b: 28.1 },
  { at: NO_MID, t: "Đường Nguyễn Oanh", k: "Đoạn đi ngầm", c: CYAN, a: 29.8, b: 31.0 },
  { at: st("Tân Sơn Nhất").p, t: "Ga Tân Sơn Nhất", k: "Bãi đỗ xe nhà ga T2", c: CYAN, a: 31.2, b: 33.2 },
  { at: L6P, t: "Metro số 6", k: "Trung chuyển", c: PINK, a: 33.3, b: 34.8 },
  { at: st("CV Lê Văn Tám").p, t: "Ga CV Lê Văn Tám", k: "Nối metro số 9", c: CYAN, a: 38.6, b: 40.5 },
  { at: st("NVH Thanh Niên").p, t: "Ga NVH Thanh Niên", k: "Nối metro số 2", c: GREEN, a: 40.7, b: 42.6 },
  { at: st("Bến Thành").p, t: "Ga Bến Thành", k: "Hàm Nghi – Trần Hưng Đạo", c: GOLD, a: 42.7, b: 45.0 },
  { at: NHT_MID, t: "Đường Nguyễn Hữu Thọ", k: "Đoạn đi ngầm", c: CYAN, a: 46.8, b: 47.9 },
  { at: R.at(D_CAO), t: "Lên cao", k: "Từ đây 9 ga trên cao", c: GOLD, a: 51.8, b: 53.2 },
  { at: st("Hiệp Phước").p, t: "Ga Hiệp Phước", k: "Ga cuối", c: GOLD, a: 56.2, b: 57.4 },
];
// đang có thẻ lớn cho ga nào thì ẩn nhãn tên nhỏ của ga đó
const bigFor = (n: string, t: number) => LABELS.some((L) => L.t === "Ga " + n && t > L.a - 0.2 && t < L.b + 0.3);

export const CBDSMetro4: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean; at?: number }> = ({ safeCheck = false, sfx = true, bare = false, noCredit = false, at }) => {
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
  const scr = (p: Pt): Pt => [p[0] * cam.s + tx, p[1] * cam.s + ty];

  // mở đầu: tuyến tự vẽ từ Đông Thạnh xuống Hiệp Phước
  const draw = D0 + (DEND - D0) * interpolate(t, [0.4, 5.2], [0, 1], { ...clamp, easing: inout });
  const td = trainD(t);
  const trainOn = t > 17.4 && t < T.loiich + 0.3;
  // nhấn đoạn ngầm / trên cao khi đọc "15 ga ngầm", "16 ga trên cao"
  const hlNgam = Math.max(win(t, 8.9, 10.0, 0.3), win(t, 26.8, 28.0, 0.4));
  const hlCao = win(t, 9.85, 11.0, 0.3);
  const hlNO = win(t, 29.7, 31.2, 0.4);
  const hlNHT = Math.max(win(t, 46.0, 51.4, 0.5), win(t, 64.0, 65.4, 0.4));
  const l6 = win(t, 33.0, 35.0, 0.4), l2 = win(t, 41.4, 43.2, 0.4);
  const seen = (s: St) => (s.tm ?? 99) - 0.15 <= t;
  const loopOn = t >= T.loiich + 0.3;

  return (
    <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <Img src={staticFile("cbds_m4/region.jpg")} style={{ position: "absolute", left: REG.left, top: REG.top, width: REG.w, height: REG.h, filter: "saturate(0.85) brightness(0.6)" }} />
        <Img src={staticFile("cbds_m4/sat.jpg")} style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, filter: "saturate(0.9) brightness(0.74)", WebkitMaskImage: SATMASK, maskImage: SATMASK, WebkitMaskComposite: "source-in", maskComposite: "intersect" } as React.CSSProperties} />
        <svg width={IW} height={IH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <Defs />
          {ZONES.map((z) => <ZoneShape key={z.key} z={z} t={t} sw={sw} />)}
          {/* tuyến khác để trung chuyển */}
          {l6 > 0 && <g opacity={l6}>{M4.l6.map((L, i) => <RouteLine key={i} d={line(P(L))} sw={sw} color={PINK} w={0.8} />)}</g>}
          {l2 > 0 && <g opacity={l2}>{M4.l2.map((L, i) => <RouteLine key={i} d={line(P(L))} sw={sw} color={GREEN} w={0.8} />)}</g>}
          {/* đường phố được nhắc */}
          {hlNO > 0 && <g opacity={hlNO}><RouteLine d={line(P(M4.nguyenOanh))} sw={sw} color={WHITE} w={1.9} faint /></g>}
          {hlNHT > 0 && <g opacity={hlNHT}><RouteLine d={line(P(M4.nguyenHuuTho))} sw={sw} color={WHITE} w={1.9} faint /></g>}
          {/* tuyến metro số 4 */}
          <Line2 a={D0} b={draw} sw={sw} />
          {draw > D0 + 1 && draw < DEND - 1 && <Tip p={R.at(draw)} sw={sw} color={segColor(draw)} />}
          {hlNgam > 0 && <g opacity={hlNgam}><RouteLine d={R.path(D_NGAM, D_CAO)} sw={sw} color={CYAN} w={1.7} dash /></g>}
          {hlCao > 0 && <g opacity={hlCao}><RouteLine d={R.path(D0, D_NGAM)} sw={sw} color={GOLD} w={1.7} /><RouteLine d={R.path(D_CAO, DEND)} sw={sw} color={GOLD} w={1.7} /></g>}
          {/* ga: chấm hiện khi tuyến vẽ qua; được nhắc tên thì sáng lên */}
          {STS.map((s) => {
            const a = interpolate(draw - s.d, [0, 40], [0, 1], clamp);
            if (a <= 0) return null;
            const on = seen(s), c = s.ty === "cao" ? GOLD : CYAN;
            const pop = on ? interpolate(t, [s.tm - 0.15, s.tm + 0.15, s.tm + 0.5], [1, 1.5, 1], clamp) : 1;
            const r0 = (on ? 7.5 : 5.5) * pop;
            return <g key={s.n} opacity={a}>
              <circle cx={s.p[0]} cy={s.p[1]} r={(r0 + 3.2) * sw} fill="#0B1410" opacity={0.9} />
              <circle cx={s.p[0]} cy={s.p[1]} r={r0 * sw} fill={on ? c : "#E8EEF0"} />
              {s.ty === "ngam" && <circle cx={s.p[0]} cy={s.p[1]} r={r0 * 0.42 * sw} fill={DARK} />}
            </g>;
          })}
          {STS.filter((s) => s.tm && t > s.tm - 0.15 && t < s.tm + 1.2).map((s) => <Pin key={"p" + s.n} at={s.p} sw={sw} lf={Math.round((t - s.tm + 0.15) * FPS)} color={s.ty === "cao" ? GOLD : CYAN} />)}
          {/* tàu */}
          {trainOn && <g opacity={interpolate(t, [17.4, 17.9, T.loiich - 0.2, T.loiich + 0.3], [0, 1, 1, 0], clamp)}>
            <Train r={R} d={td} sw={sw} ngam={td > D_NGAM && td < D_CAO} scale={0.9} />
          </g>}
          {loopOn && [0.12, 0.45, 0.78].map((q, i) => {
            const d = D0 + 160 + ((q * (DEND - D0) + (t - T.loiich) * 420) % (DEND - D0 - 160));
            return <g key={i} opacity={interpolate(t, [T.loiich + 0.3, T.loiich + 0.9], [0, 1], clamp)}><Train r={R} d={d} sw={sw} ngam={d > D_NGAM && d < D_CAO} scale={1.5} /></g>;
          })}
        </svg>
        {/* thẻ ghim trên bản đồ */}
        {!bare && <>
          {/* tên ga nhỏ: hiện từ lúc được nhắc, ẩn khi máy quay ở xa */}
          {STS.map((s) => {
            if (!s.tm || t < s.tm - 0.1 || bigFor(s.n, t)) return null;
            const ns = interpolate(cam.s, [0.3, 0.42], [0, 1], clamp);
            const [mx, my] = scr(s.p), pin = 0.95 / Math.max(0.3, cam.s);
            const right = s.p[0] < OVC[0] + 260 || s.n === "Bến Thành";
            const tw = s.n.length * 14 + 34;
            const sx = right ? mx + 14 + (tw * pin * cam.s) / 2 : mx - 14 - (tw * pin * cam.s) / 2;
            const a = interpolate(t, [s.tm - 0.1, s.tm + 0.3], [0, 1], clamp) * ns * inSafe(sx, my, (tw * pin * cam.s) / 2, 16);
            if (a <= 0.01) return null;
            const c = s.ty === "cao" ? GOLD : CYAN;
            return <div key={"n" + s.n} style={{ position: "absolute", left: s.p[0], top: s.p[1], width: 0, height: 0, transform: `scale(${pin})`, transformOrigin: "0 0", opacity: a }}>
              <div style={{ position: "absolute", top: -17, ...(right ? { left: 14 } : { right: 14 }), fontFamily: F, fontWeight: 700, fontSize: 21, color: WHITE, whiteSpace: "nowrap",
                background: "rgba(10,16,15,0.8)", border: `1px solid ${c}aa`, borderRadius: 18, padding: "4px 13px" }}>{s.n}</div>
            </div>;
          })}
          {ZONES.map((z) => {
            const w0 = z.wins[0];
            if (t < w0.b - 0.3 || zoneNamed(z, t)) return null;
            const c0 = centroid(z.ring), [mx, my] = scr(c0);
            const pin = 0.8 / Math.max(0.2, cam.s), tw = z.short.length * 13 + 40;
            const near = Math.max(0, ...LABELS.map((L) => { const [lx, ly] = scr(L.at); const d = Math.hypot(lx - mx, ly - my);
              return interpolate(t, [L.a - 0.4, L.a, L.b, L.b + 0.4], [0, 1, 1, 0], clamp) * interpolate(d, [260, 380], [1, 0], clamp); }));
            const a = interpolate(t, [w0.b - 0.3, w0.b + 0.3], [0, 1], clamp) * inSafe(mx, my, (tw * pin * cam.s) / 2, 20 * pin * cam.s) * (1 - near);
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
            const [wx, wy] = zoneAnchor(z, w.a + 0.3, zw, pin), [zx, zy] = scr([wx, wy]);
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
            const [cx, cy] = scr(L.at), sc = pin * cam.s, cw = wpx * sc, chh = hpx * sc, cl = lpx * sc;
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
        <div style={{ position: "absolute", left: 108, top: 170, width: 864, display: "flex", flexWrap: "wrap", columnGap: 28, rowGap: 6, fontFamily: F, fontWeight: 700, fontSize: 26, color: WHITE, textShadow: shadow }}>
          <span><span style={{ display: "inline-block", width: 40, height: 8, background: GOLD, verticalAlign: "middle", marginRight: 10 }} />Đoạn trên cao</span>
          <span><span style={{ display: "inline-block", width: 40, height: 8, background: `repeating-linear-gradient(90deg, ${CYAN} 0 9px, #071016 9px 14px)`, verticalAlign: "middle", marginRight: 10 }} />Đoạn đi ngầm</span>
        </div>

        {beat.head && (() => {
          const a = bi === 0 ? 1 : prog(lf, 0, 8);
          return (
            <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, textShadow: shadow }}>
              <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 2, color: GOLD }}>{beat.head.kicker}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 92 : 116, lineHeight: 1.08, letterSpacing: -2, color: WHITE, whiteSpace: "nowrap", marginTop: 10 }}>{beat.head.h1}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 96 : 64, lineHeight: 1.1, letterSpacing: -1, color: GOLD, whiteSpace: "nowrap" }}>{beat.head.h2}</div>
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
              const a = prog(lf, 4 + i * 10, 10);
              return (
                <div key={i} style={{ flex: 1, minWidth: 0, background: "rgba(10,18,14,0.78)", border: `3px solid ${c.color ?? GOLD}`, borderRadius: 22, padding: "18px 20px", opacity: a, transform: `translateY(${(1 - a) * 30}px) scale(${0.9 + 0.1 * a})` }}>
                  <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.cards!.length > 1 ? 56 : 62, lineHeight: 1.05, color: c.color ?? GOLD, whiteSpace: "nowrap" }}>{c.big}</div>
                  <div style={{ fontFamily: F, fontWeight: 600, fontSize: 27, color: WHITE, marginTop: 8 }}>{c.small}</div>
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
        Nguồn: Tuổi Trẻ
      </div>}

      {!bare && <Audio src={staticFile("cbds_m4/voice.wav")} />}
      {sfx && !bare && BEATS.map((b, i) => (
        <Sequence key={b.k} from={Math.max(0, startOf(b.k) - (i > 0 && b.big ? 6 : 0))} durationInFrames={40}>
          <Audio src={staticFile(`audio/cs_cut/${i === 0 ? "hit" : b.big ? "swoosh" : b.cards ? "snap" : "tick"}.wav`)} volume={0.6} />
        </Sequence>
      ))}
      {sfx && !bare && STS.filter((s) => s.tm).map((s, i) => (
        <Sequence key={"g" + i} from={Math.max(0, Math.round((s.tm - 0.1) * FPS))} durationInFrames={20}>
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
