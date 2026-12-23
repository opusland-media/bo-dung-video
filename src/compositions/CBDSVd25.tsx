import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { VD25_TIMING } from "./CBDSVd25Timing";
import { V25 as VD } from "./CBDSVd25Data";

/**
 * Chuyện BĐS: "Vành đai 2.5 TP.HCM → Green Skyline" (dọc 1080×1920), cùng khung và bộ hiệu ứng đã duyệt với CBDSVd2.
 * Nền Mapbox z12 (×8) + z14 toàn tuyến (×2) + z15 khu Dĩ An. Hướng tuyến: Sơ đồ định hướng phát triển giao thông đường bộ
 * (Sở QH-KT TP.HCM), QĐ 7308/QĐ-UBND 31/10/2026; Tuổi Trẻ 19/11/2026. Chi tiết: docs/reference-vanh-dai-2.5.md.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff", GREEN = "#34E3A6", ORANGE = "#FF9F43";
const FPS = 30, W = 1080, H = 1920;
const IW = 3495, IH = 3321; // Mapbox z15
const REG = { left: VD.reg[0], top: VD.reg[1], w: 2621 * 8, h: 3262 * 8 }; // Mapbox z12 (×8)
const Z14 = { left: VD.z14[0], top: VD.z14[1], w: VD.z14wh[0], h: VD.z14wh[1] }; // Mapbox z14 (×2)
const Z17 = { left: 1520, top: 590, w: 470, h: 800 }; // Mapbox z17 (÷4) quanh Green Skyline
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
const poly = (L: Pt[]) => "M" + L.map((p) => p.join(" ")).join(" L") + " Z";
const line = (L: Pt[]) => "M" + L.map((p) => p.join(" ")).join(" L");
const centroid = (L: Pt[]): Pt => { let x = 0, y = 0; L.forEach((p) => { x += p[0]; y += p[1]; }); return [x / L.length, y / L.length]; };
const midOf = (L: Pt[], q = 0.5): Pt => { const r = mkRoute(L); return r.at(r.total * q); };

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

/*CAMAT*/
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

const T = VD25_TIMING.starts;
const startOf = (k: keyof typeof T) => Math.round(T[k] * FPS);
export const CBDS_VD25_FRAMES = Math.round((VD25_TIMING.total + 1.4) * FPS);

/* ---------- hình học ---------- */
const V25 = P(VD.pts), V2 = P(VD.vd2), V3 = P(VD.vd3), AX0 = P(VD.axis);
const AX = AX0.slice(0, AX0.reduce((m, q, i) => (q[0] > AX0[m][0] ? i : m), 0) + 1); // bỏ đoạn quặt vào cổng dự án
const R = mkRoute(V25), R2 = mkRoute([...V2, V2[0]]), RA = mkRoute(AX);
const RV = mkRoute([...V25].reverse()), RAV = mkRoute([...AX].reverse()); // chạy ngược: từ Dĩ An ra cửa ngõ, vào trung tâm
const PT = VD.pt as unknown as Record<string, Pt>;
const WD = Object.fromEntries(Object.entries(VD.wards).map(([k, v]) => [k, P(v)])) as Record<keyof typeof VD.wards, Pt[]>;
const on = (p: Pt) => R.at(R.distOf(p)); // chiếu điểm cắt lên đúng nét tuyến
const X = { ql50: on(PT.ql50), ql1w: on(PT.ql1w), ql22: on(PT.ql22), river: on(PT.river), ql13: on(PT.ql13), ql1k: on(PT.ql1k), ql1e: PT.ql1e, pm2: PT.pm2 };
const WC = Object.fromEntries(Object.entries(WD).map(([k, v]) => [k, on(centroid(v))])) as Record<keyof typeof VD.wards, Pt>;
// mốc đầu tuyến chạy theo lời đọc [giây, quãng đường]
const DK: [number, number][] = [[20.85, 0], [22.81, R.distOf(WC.nhabe)], [23.67, R.distOf(X.ql50)], [24.59, R.distOf(WC.binhchanh)], [25.22, R.distOf(X.ql1w)],
  [28.08, R.distOf(WC.vinhloc)], [29.60, R.distOf(X.ql22)], [31.11, R.distOf(WC.thoian)], [32.08, R.distOf(X.river)], [33.36, R.distOf(X.ql13)],
  [35.00, R.distOf(WC.binhhoa)], [35.63, R.distOf(WC.dian)], [36.54, R.distOf(X.ql1k)], [38.34, R.total]];
const trace = (t: number) => interpolate(t, DK.map((d) => d[0]), DK.map((d) => d[1]), clamp);

/* ---------- máy quay [giây, cx, cy, s] (Hermite, luôn hướng Bắc) ---------- */
const box = (L: Pt[]) => { const x = L.map((p) => p[0]), y = L.map((p) => p[1]); return { c: [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2] as Pt, w: Math.max(...x) - Math.min(...x) }; };
const B25 = box(V25), OVC = B25.c, OVS = 800 / B25.w;
const B3 = box(V3), OV3S = 830 / B3.w;
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
type K = [number, number, number, number];
const k = (t: number, c: Pt, s: number, dx = 0, dy = 0): K => [t, c[0] + dx, c[1] + dy, s];
const KEYS: K[] = [
  k(0.00, OVC, OVS * 1.02), k(6.30, OVC, OVS * 1.08), k(15.19, OVC, OVS * 1.0),
  k(18.10, B3.c, OV3S), k(19.54, B3.c, OV3S),
  k(21.50, X.pm2, 0.3, -500), k(22.99, WC.nhabe, 0.32), k(23.88, X.ql50, 0.32), k(25.33, X.ql1w, 0.32),
  k(27.87, WC.vinhloc, 0.27, 300, -300), k(29.84, X.ql22, 0.29, -700, -100), k(31.25, WC.thoian, 0.36), k(32.26, X.river, 0.4), k(33.41, X.ql13, 0.44),
  k(35.16, WC.binhhoa, 0.46), k(36.68, X.ql1k, 0.5, -200, 60), k(38.54, X.ql1e, 0.52, -200, -200),
  k(41.4, PT.gs, 0.5, -150, 60), k(43.9, mid(PT.gs, PT.pvd), 0.42, 0, -60),
  k(46.9, OVC, OVS * 1.06), k(52.6, OVC, OVS * 1.08), k(54.8, mid(PT.gs, X.ql1k), 0.5, 0, 60), k(57.3, PT.gs, 0.95, 0, 60), k(63.6, PT.gs, 2.9, 0, -4), k(66.7, PT.gs, 3.9, 0, -4), k(69.8, PT.gs, 4.0, 0, -4),
  k(74.0, OVC, OVS * 1.04), k(77.6, OVC, OVS * 1.12), k(VD25_TIMING.total + 1.4, OVC, OVS * 1.14),
];

/* ---------- khoanh vùng ---------- */
const ZONES: Zone[] = [
  { key: "hcm", ring: WD.hcm, color: "#CFE3FF", short: "TP.HCM", wins: [{ a: 0.20, b: 5.69 }] },
  { key: "nhabe", ring: WD.nhabe, color: GOLD, short: "Xã Nhà Bè", wins: [{ a: 22.14, b: 23.47, name: "Xã Nhà Bè" }] },
  { key: "binhchanh", ring: WD.binhchanh, color: GREEN, short: "Xã Bình Chánh", wins: [{ a: 24.18, b: 25.66, name: "Xã Bình Chánh" }] },
  { key: "vinhloc", ring: WD.vinhloc, color: GOLD, short: "Xã Vĩnh Lộc", wins: [{ a: 27.35, b: 28.53, name: "Xã Vĩnh Lộc" }] },
  { key: "xts", ring: WD.xts, color: GREEN, short: "Xã Xuân Thới Sơn", wins: [{ a: 28.18, b: 29.60, name: "Xã Xuân Thới Sơn" }] },
  { key: "thoian", ring: WD.thoian, color: GOLD, short: "Phường Thới An", wins: [{ a: 30.56, b: 31.90, name: "Phường Thới An" }] },
  { key: "laithieu", ring: WD.laithieu, color: GREEN, short: "Phường Lái Thiêu", wins: [{ a: 32.26, b: 33.91, name: "Phường Lái Thiêu" }] },
  { key: "binhhoa", ring: WD.binhhoa, color: GOLD, short: "Phường Bình Hòa", wins: [{ a: 34.43, b: 35.58, name: "Phường Bình Hòa" }] },
  { key: "dian", ring: WD.dian, color: ORANGE, short: "Phường Dĩ An", wins: [{ a: 35.21, b: 36.88, name: "Phường Dĩ An" }, { a: 40.9, b: 44.6 }] },
  { key: "linhxuan", ring: WD.linhxuan, color: GOLD, short: "Phường Linh Xuân", wins: [{ a: 37.85, b: 39.62, name: "Phường Linh Xuân" }] },
  { key: "donghoa", ring: WD.donghoa, color: GREEN, short: "Phường Đông Hòa", wins: [{ a: 41.4, b: 43.4, name: "Phường Đông Hòa" }, { a: 53.6, b: 58 }] },
];

/* ---------- nhịp nội dung ---------- */
type Card = { big: string; small: string; color?: string; at?: number };
type Cap = [number, string];
type Beat = {
  k: keyof typeof T; info?: { t: string; sub?: string; tag?: string; color?: string }; cards?: Card[]; cap: Cap[];
  head?: { kicker: string; h1: string; h2: string }; big?: boolean;
};
const BEATS: Beat[] = [
  { k: "hook", big: true, head: { kicker: "QUY HOẠCH TP.HCM TẦM NHÌN 100 NĂM", h1: "VÀNH ĐAI 2,5", h2: "CHẠY QUA NHỮNG ĐÂU?" },
    cap: [[0, "TP.HCM vừa đưa thêm *vành đai mới*"], [2.23, "vào *quy hoạch*"], [3.05, "*Vành đai 2,5*"], [4.21, "Tuyến này chạy *qua đâu*?"], [5.08, "Có *gần nhà bạn* không?"]] },
  { k: "quyhoach", big: true, cards: [{ big: "31/10/2026", small: "Phê duyệt quy hoạch tổng thể", at: 8.8 }, { big: "4 vành đai", small: "2,5 · 3,5 · 4,5 và Vành đai 5", color: CYAN, at: 11.9 }],
    cap: [[6.50, "Quy hoạch *tầm nhìn 100 năm*"], [8.36, "phê duyệt ngày *31/10/2026*"], [11.34, "nghiên cứu thêm *4 vành đai*"], [12.78, "*2,5* · *3,5* · *4,5* và *Vành đai 5*"]] },
  { k: "vong", info: { t: "Vòng trung gian", sub: "Nằm giữa Vành đai 2 và Vành đai 3", tag: "VÀNH ĐAI 2,5", color: CYAN },
    cap: [[15.96, "Vành đai 2,5 là *vòng trung gian*"], [17.74, "giữa *Vành đai 2* và *Vành đai 3*"]] },
  { k: "nam", big: true, info: { t: "Nhà Bè → Bình Chánh", sub: "Từ cầu Phú Mỹ 2, cắt Quốc lộ 50, gặp Quốc lộ 1", tag: "PHÍA NAM", color: GOLD },
    cap: [[19.32, "Theo *sơ đồ giao thông* của thành phố"], [20.74, "bắt đầu từ *cầu Phú Mỹ 2*"], [22.36, "đi qua *Nhà Bè*"], [23.22, "cắt *Quốc lộ 50*"], [24.18, "tới *Bình Chánh*, gặp *Quốc lộ 1*"]] },
  { k: "tay", info: { t: "Vĩnh Lộc → Xuân Thới Sơn", sub: "Cắt Quốc lộ 22", tag: "PHÍA TÂY", color: GOLD },
    cap: [[26.10, "Tuyến vòng lên *phía tây*"], [27.72, "qua *Vĩnh Lộc*"], [28.38, "tới *Xuân Thới Sơn*"], [29.36, "cắt *Quốc lộ 22*"]] },
  { k: "bac", info: { t: "Thới An → Lái Thiêu", sub: "Vượt sông Sài Gòn, gặp Quốc lộ 13", tag: "PHÍA BẮC", color: GOLD },
    cap: [[30.68, "Qua *Thới An*"], [31.54, "vượt *sông Sài Gòn*"], [32.40, "sang *Lái Thiêu*"], [33.06, "gặp *Quốc lộ 13*"]] },
  { k: "dong", info: { t: "Bình Hòa → Dĩ An → Linh Xuân", sub: "Cắt Quốc lộ 1K, nối vào Quốc lộ 1", tag: "PHÍA ĐÔNG BẮC", color: GOLD },
    cap: [[34.06, "Chạy tiếp qua *Bình Hòa*, *Dĩ An*"], [36.10, "cắt *Quốc lộ 1K*"], [37.22, "nối vào *Quốc lộ 1* ở *Linh Xuân*"]] },
  { k: "loiich", big: true, info: { t: "Dĩ An, Đông Hòa", sub: "Đã có trục Phạm Văn Đồng chạy thẳng vào trung tâm", tag: "ĐOẠN CUỐI TUYẾN", color: GREEN },
    cap: [[39.32, "Đáng chú ý là *đoạn cuối này*"], [40.76, "Khu *Dĩ An*, *Đông Hòa*"], [42.14, "vốn đã có *trục Phạm Văn Đồng*"], [43.36, "chạy thẳng vào *trung tâm*"]] },
  { k: "ketnoi", info: { t: "Thêm một vòng kết nối", sub: "Từ Dĩ An ra các cửa ngõ, không xuyên nội đô", tag: "KHI VÀNH ĐAI 2,5 HÌNH THÀNH", color: CYAN },
    cap: [[44.88, "Khi *Vành đai 2,5* hình thành"], [46.28, "có thêm *một vòng kết nối*"], [47.78, "ra *Quốc lộ 13*"], [49.0, "qua *Quốc lộ 22*"], [50.16, "xuống *Quốc lộ 1* về *miền Tây*"], [51.58, "*không phải xuyên qua nội đô*"]] },
  { k: "haituyen", cards: [{ big: "Một trục", small: "Phạm Văn Đồng vào nội đô", color: GOLD, at: 53.4 }, { big: "Một vòng", small: "Vành đai 2,5: ra các cửa ngõ", color: CYAN, at: 54.6 }],
    cap: [[53.38, "*Một trục* vào trung tâm"], [54.62, "*một vòng* ra các cửa ngõ"], [56.02, "Gần nơi *hai tuyến gặp nhau*"]] },
  { k: "gsl", big: true, head: { kicker: "GẦN NƠI HAI TUYẾN GẶP NHAU", h1: "GREEN SKYLINE", h2: "Dự án đã xây xong" },
    cap: [[57.42, "chính là *Green Skyline*"]] },
  { k: "dichuyen", cards: [{ big: "25 phút", small: "tới sân bay Tân Sơn Nhất", color: GOLD, at: 60.4 }, { big: "5 phút", small: "tới Làng Đại học", color: GREEN, at: 62.4 }],
    cap: [[59.12, "Từ nhà ra *Phạm Văn Đồng*"], [60.38, "khoảng *25 phút* tới *Tân Sơn Nhất*"], [62.42, "*5 phút* tới *Làng Đại học*"]] },
  { k: "keben", info: { t: "Mua sắm, khám bệnh kế bên", sub: "GO! Dĩ An · Bệnh viện Quốc tế Hoàn Mỹ", tag: "TIỆN ÍCH SÁT NHÀ", color: GREEN },
    cap: [[63.8, "*GO! Dĩ An*"], [64.64, "và *BV Quốc tế Hoàn Mỹ*"], [65.6, "ở ngay *kế bên*"]] },
  { k: "xayxong", cards: [{ big: "Đã xây xong", small: "Hồ bơi, vườn cây có sẵn", color: GREEN, at: 66.8 }, { big: "4/2027", small: "Dự kiến bàn giao", color: GOLD, at: 70.8 }],
    cap: [[66.66, "Dự án *đã xây xong*"], [68.1, "*hồ bơi*"], [68.88, "*vườn cây xanh mát*"], [70.68, "dự kiến *bàn giao tháng 4/2027*"]] },
  { k: "veo", info: { t: "Về ở trước", sub: "Hạ tầng mở tới đâu, đi lại thuận tiện tới đó", tag: "GREEN SKYLINE", color: GREEN },
    cap: [[73.1, "*Về ở trước*"], [74.46, "*hạ tầng* mở tới đâu"], [75.7, "đi lại *thuận tiện* tới đó"]] },
  { k: "cta", big: true, head: { kicker: "MUỐN XEM CĂN & ƯU ĐÃI?", h1: "BÌNH LUẬN", h2: "GREEN SKYLINE" },
    cap: [[77.36, "Muốn xem *căn* và *ưu đãi*"], [80.04, "bình luận *\u201cGreen Skyline\u201d*"], [81.64, "mình gửi *bảng giá*"], [82.6, "Cập nhật *hạ tầng mỗi ngày*"]] },
];

// thẻ ghim: [điểm, chữ, màu, từ giây, đến giây]
const LABELS: { at: Pt; t: string; c: string; a: number; b: number; k?: string; down?: boolean }[] = [
  { at: R.at(R.total * 0.52), t: "Vành đai 2,5", c: CYAN, a: 3.15, b: 6.30 },
  { at: R2.at(0), t: "Vành đai 2", c: GOLD, a: 18.19, b: 19.71 },
  { at: V3.reduce((a, p) => (p[0] < a[0] ? p : a)), t: "Vành đai 3", c: ORANGE, a: 18.64, b: 19.71 },
  { at: X.pm2, t: "Cầu Phú Mỹ 2", k: "Bắt đầu", c: CYAN, a: 21.39, b: 22.63 },
  { at: X.ql50, t: "Quốc lộ 50", c: WHITE, a: 23.37, b: 24.50 },
  { at: X.ql1w, t: "Quốc lộ 1", c: WHITE, a: 24.95, b: 26.41 },
  { at: X.ql22, t: "Quốc lộ 22", c: WHITE, a: 29.48, b: 30.97 },
  { at: X.river, t: "Sông Sài Gòn", c: CYAN, a: 31.90, b: 33.01 },
  { at: X.ql13, t: "Quốc lộ 13", c: WHITE, a: 33.21, b: 34.64 },
  { at: X.ql1k, t: "Quốc lộ 1K", c: WHITE, a: 36.29, b: 37.95 },
  { at: X.ql1e, t: "Quốc lộ 1", k: "Điểm nối", c: CYAN, a: 37.66, b: 39.62 },
  { at: RA.at(RA.total * 0.06), t: "Phạm Văn Đồng", k: "Vào trung tâm", c: GOLD, a: 42.6, b: 45.0 },
  { at: X.ql13, t: "Quốc lộ 13", c: WHITE, a: 48.2, b: 53.2 },
  { at: X.ql22, t: "Quốc lộ 22", c: WHITE, a: 49.3, b: 53.2 },
  { at: X.ql1w, t: "Quốc lộ 1", k: "Về miền Tây", c: WHITE, a: 50.5, b: 53.2 },
  { at: PT.go, t: "GO! Dĩ An", c: "#FF8A8A", a: 63.9, b: 66.6 },
  { at: PT.hoanmy, t: "BV Quốc tế Hoàn Mỹ", c: GOLD, a: 64.7, b: 66.6, down: true },
];
const SATMASK = "linear-gradient(180deg, transparent 0px, #000 260px, #000 calc(100% - 260px), transparent 100%), linear-gradient(90deg, transparent 0px, #000 300px, #000 calc(100% - 300px), transparent 100%)";
const SATMASK17 = "linear-gradient(180deg, transparent 0px, #000 60px, #000 calc(100% - 60px), transparent 100%), linear-gradient(90deg, transparent 0px, #000 40px, #000 calc(100% - 40px), transparent 100%)";
const mask = (m: string) => ({ WebkitMaskImage: m, maskImage: m, WebkitMaskComposite: "source-in", maskComposite: "intersect" } as React.CSSProperties);

const Defs: React.FC = () => (
  <defs>
    <filter id="lineGlow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="zoneGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5" /></filter>
    <filter id="cShadow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2.5" /></filter>
    <radialGradient id="beam" cx="0" cy="0.5" r="1"><stop offset="0" stopColor="#FFF6D8" stopOpacity="0.5" /><stop offset="1" stopColor="#FFF6D8" stopOpacity="0" /></radialGradient>
  </defs>
);
// xe con: thân trắng, đèn pha, vệt sáng phía sau
const Car: React.FC<{ r: Route; d: number; sw: number; scale?: number }> = ({ r, d, sw, scale = 1 }) => {
  const q = sw * scale, L = 30 * q, Wd = 14 * q;
  const [x, y] = r.at(d), a = r.angle(d);
  return <g>
    <path d={r.path(Math.max(0, d - 260 * q), d)} fill="none" stroke={GREEN} strokeOpacity={0.55} strokeWidth={7 * q} strokeLinecap="round" filter="url(#lineGlow)" />
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <path d={`M ${L / 2} ${-3 * q} L ${L / 2 + 60 * q} ${-16 * q} L ${L / 2 + 60 * q} ${16 * q} L ${L / 2} ${3 * q} Z`} fill="url(#beam)" />
      <rect x={-L / 2 + 3 * q} y={-Wd / 2 + 4 * q} width={L} height={Wd} rx={5 * q} fill="#000" opacity={0.5} filter="url(#cShadow)" />
      <rect x={-L / 2} y={-Wd / 2} width={L} height={Wd} rx={5 * q} fill="#F5F7F8" stroke="#22303A" strokeWidth={0.8 * q} />
      <rect x={-L / 2 + 8 * q} y={-Wd / 2 + 2 * q} width={13 * q} height={Wd - 4 * q} rx={2.5 * q} fill="#1C2C38" />
      <circle cx={L / 2 - 1.5 * q} cy={-Wd / 2 + 2.5 * q} r={1.6 * q} fill="#FFF3C0" /><circle cx={L / 2 - 1.5 * q} cy={Wd / 2 - 2.5 * q} r={1.6 * q} fill="#FFF3C0" />
    </g>
  </g>;
};
// ghim dự án
const ProjectPin: React.FC<{ at: Pt; k: number; pin: number; t: number }> = ({ at, k, pin, t }) => {
  const sub = 0;
  const pulse = (t * 1.2) % 1;
  return <div style={{ position: "absolute", left: at[0], top: at[1], width: 0, height: 0, transform: `scale(${pin})`, transformOrigin: "0 0", opacity: Math.min(1, k * 1.6) }}>
    <svg width={200} height={200} viewBox="-100 -100 200 200" style={{ position: "absolute", left: -100, top: -100, overflow: "visible" }}>
      <circle r={18 + 60 * pulse} fill="none" stroke={GREEN} strokeOpacity={1 - pulse} strokeWidth={3} />
      <circle r={13} fill={GREEN} opacity={0.3} /><circle r={7} fill={GREEN} stroke="#06120D" strokeWidth={2} />
      <line x1={0} y1={-9} x2={0} y2={-70 * k} stroke={GREEN} strokeWidth={2} />
    </svg>
    <div style={{ position: "absolute", left: 0, bottom: 72, transform: `translateX(${t > 63 ? -100 : -50}%) scale(${0.85 + 0.15 * k})`, transformOrigin: "50% 100%", ...GLASS, borderRadius: 16, border: `2px solid ${GREEN}`, padding: "12px 26px 14px", textAlign: "center", whiteSpace: "nowrap" }}>
      <div style={{ fontFamily: F, fontWeight: 600, fontSize: 17, letterSpacing: 3, color: GREEN }}>DỰ ÁN ĐÃ XÂY XONG</div>
      <div style={{ fontFamily: F, fontWeight: 800, fontSize: 38, letterSpacing: 2, color: WHITE }}>GREEN SKYLINE</div>
      {sub > 0 && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 21, color: WHITE, marginTop: 6, opacity: sub, maxHeight: 40 * sub, overflow: "hidden" }}>Kế bên <span style={{ color: "#FF8A8A" }}>GO! Dĩ An</span> · <span style={{ color: GREEN }}>BV Hoàn Mỹ</span></div>}
    </div>
  </div>;
};

/* ---------- giấy tờ, báo chí: trang giấy thật, máy quay lia tới dòng được đọc, tô bút dạ ---------- */
// focus [giây, x, y, bề rộng vùng nhìn] và mark [x0, y0, x1, y1, giây] tính theo tỉ lệ bề rộng trang
type Doc = { src: string; ar: number; a: number; b: number; rot: number; cam: [number, number, number, number][]; marks: [number, number, number, number, number][]; tag: string };
const u = (v: number) => v / 595.32;
const DOCS: Doc[] = [
  { src: "tt2.jpg", ar: 1700 / 1520, a: 6.35, b: 8.35, rot: -1.2, tag: "Báo Tuổi Trẻ, 17/11/2026", cam: [[6.35, 0.5, 0.5, 1.0], [8.35, 0.5, 0.4, 0.98]],
    marks: [[0.075, 0.232, 0.915, 0.285, 6.9], [0.075, 0.292, 0.17, 0.345, 7.5]] },
  { src: "qd1.jpg", ar: 1.4142, a: 8.2, b: 11.3, rot: 0.8, tag: "Quyết định 7308/QĐ-UBND", cam: [[8.2, 0.5, 0.42, 0.98], [9.0, 0.5, 0.3, 0.9], [9.9, 0.6, 0.25, 0.68], [11.3, 0.61, 0.25, 0.66]],
    marks: [[u(143), u(169.5), u(480), u(185.5), 8.45], [u(315), u(188), u(429), u(204), 8.8], [u(424), u(104), u(545), u(119.5), 9.3]] },
  { src: "qd54.jpg", ar: 1.4142, a: 11.15, b: 15.6, rot: -0.6, tag: "Quyết định 7308/QĐ-UBND, trang 54", cam: [[11.15, 0.5, 0.6, 1.0], [12.4, 0.4, 0.59, 0.62], [15.6, 0.385, 0.595, 0.55]],
    marks: [[u(414), u(332), u(540), u(347), 11.5], [u(84), u(348.5), u(194), u(363.5), 12.0], [u(195), u(348.5), u(217), u(363.5), 12.78], [u(220), u(348.5), u(242), u(363.5), 13.36], [u(244.5), u(348.5), u(263.5), u(363.5), 14.1], [u(282), u(348.5), u(345), u(363.5), 14.74]] },
  { src: "tt1.jpg", ar: 1700 / 1520, a: 15.45, b: 17.75, rot: 1, tag: "Báo Tuổi Trẻ, 19/11/2026", cam: [[15.45, 0.5, 0.5, 1.0], [17.75, 0.5, 0.43, 0.98]],
    marks: [[0.075, 0.232, 0.875, 0.285, 15.9]] },
];
const DW = 972, DH = 880, DT = 480;
const DocCard: React.FC<{ d: Doc; t: number; last: boolean }> = ({ d, t, last }) => {
  if (t < d.a || t > d.b) return null;
  const k = interpolate(t, [d.a, d.a + 0.4], [0, 1], { ...clamp, easing: ease });
  const out = last ? interpolate(t, [d.b - 0.35, d.b], [0, 1], { ...clamp, easing: inout }) : 0;
  const T0 = d.cam.map((c) => c[0]), g = (j: 1 | 2 | 3) => interpolate(t, T0, d.cam.map((c) => c[j]), { ...clamp, easing: inout });
  const pw = DW / g(3), x = DW / 2 - g(1) * pw, y = DH / 2 - g(2) * pw;
  return <div style={{ position: "absolute", left: (W - DW) / 2, top: DT, width: DW, height: DH, borderRadius: 10, overflow: "hidden", background: "#fff", boxShadow: "0 30px 80px rgba(0,0,0,0.7)",
    opacity: 1 - out, transform: `translateY(${(1 - k) * 1300 - out * 160}px) rotate(${d.rot * (2 - k)}deg)` }}>
    <div style={{ position: "absolute", left: x, top: y, width: pw, height: pw * d.ar }}>
      <Img src={staticFile("cbds_vd25/doc/" + d.src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", maxWidth: "none" }} />
      {d.marks.map((m, i) => {
        const mk = interpolate(t, [m[4], m[4] + 0.4], [0, 1], { ...clamp, easing: inout });
        return <div key={i} style={{ position: "absolute", left: m[0] * pw, top: m[1] * pw, width: (m[2] - m[0]) * pw * mk, height: (m[3] - m[1]) * pw, background: "#FFE14D", mixBlendMode: "multiply", borderRadius: 4 }} />;
      })}
    </div>
    <div data-nosafe style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "12px 64px 14px", background: "rgba(10,16,15,0.88)", fontFamily: F, fontWeight: 600, fontSize: 24, color: WHITE }}>Nguồn: {d.tag}</div>
  </div>;
};

/* ---------- ảnh thật dự án, tràn khung ---------- */
type Photo = { src: string; iw: number; ih: number; a: number; b: number; fx: [number, number]; z: [number, number]; reveal?: boolean; dim?: number };
const PHOTOS: Photo[] = [
  { src: "q01", iw: 810, ih: 1080, a: 58.0, b: 60.35, fx: [0.5, 0.5], z: [1.14, 1.02], reveal: true },
  { src: "q03", iw: 1280, ih: 960, a: 60.2, b: 63.85, fx: [0.72, 0.62], z: [1.02, 1.06] },
  { src: "p23", iw: 2560, ih: 1706, a: 66.5, b: 68.15, fx: [0.62, 0.55], z: [1.02, 1.05] },
  { src: "p25", iw: 2560, ih: 1706, a: 68.0, b: 69.0, fx: [0.5, 0.54], z: [1.06, 1.02] },
  { src: "p28", iw: 2560, ih: 1706, a: 68.85, b: 70.7, fx: [0.5, 0.56], z: [1.02, 1.07] },
  { src: "p07", iw: 2560, ih: 1707, a: 70.55, b: 73.15, fx: [0.42, 0.52], z: [1.02, 1.05] },
  { src: "q06", iw: 1107, ih: 1476, a: 73.0, b: 74.55, fx: [0.5, 0.5], z: [1.02, 1.08] },
  { src: "q02", iw: 810, ih: 1080, a: 77.2, b: 99, fx: [0.5, 0.5], z: [1.02, 1.1], dim: 0.35 },
];
const PhotoLayer: React.FC<{ p: Photo; t: number; next?: Photo }> = ({ p, t, next }) => {
  if (t < p.a || t > p.b) return null;
  const q = interpolate(t, [p.a, Math.min(p.b, p.a + 9)], [0, 1], clamp);
  const s = Math.max(W / p.iw, H / p.ih) * (p.z[0] + (p.z[1] - p.z[0]) * q), w = p.iw * s, h = p.ih * s, fx = p.fx[0] + (p.fx[1] - p.fx[0]) * q;
  const x = Math.max(W - w, Math.min(0, W / 2 - fx * w)), y = (H - h) / 2;
  const chain = next && next.a < p.b;
  const op = interpolate(t, [p.a, p.a + 0.15], [p.reveal ? 1 : 0, 1], clamp) * (chain ? 1 : interpolate(t, [p.b - 0.2, p.b], [1, 0], clamp));
  let clip: string | undefined;
  if (p.reveal && t < p.a + 0.8) { const [cx, cy] = camScr(PT.gs, t); clip = `circle(${interpolate(t, [p.a, p.a + 0.75], [0, 1700], { ...clamp, easing: inout })}px at ${cx}px ${cy}px)`; }
  return <AbsoluteFill style={{ opacity: op, clipPath: clip, overflow: "hidden" }}>
    <Img src={staticFile(`images/gslcs/${p.src}.jpg`)} style={{ position: "absolute", left: x, top: y, width: w, height: h, maxWidth: "none" }} />
    <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.45) 22%, rgba(0,0,0,0) 36%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.55) 76%, rgba(0,0,0,0.6) 100%)` }} />
    {p.dim && <AbsoluteFill style={{ background: `rgba(0,0,0,${p.dim})` }} />}
  </AbsoluteFill>;
};

export const CBDSVd25: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean; at?: number }> = ({ safeCheck = false, sfx = true, bare = false, noCredit = false, at }) => {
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

  // vòng 2,5 vẽ một lượt ở câu mở, giữ mờ; rồi vẽ lại từng đoạn theo lời đọc
  const ghost = interpolate(t, [0.3, 3.6], [0, 1], { ...clamp, easing: inout });
  const ghostOp = interpolate(t, [19.54, 20.74, 38.44, 39.62], [1, 0.35, 0.35, 0], clamp);
  const d25 = trace(t);
  const ringOn = Math.max(interpolate(t, [18.10, 18.46], [0, 1], clamp) * interpolate(t, [19.71, 20.96], [1, 0.4], clamp), 0);
  const v2Draw = interpolate(t, [18.01, 18.73], [0, 1], { ...clamp, easing: inout });
  const v3Draw = interpolate(t, [18.46, 19.27], [0, 1], { ...clamp, easing: inout });
  const axDraw = interpolate(t, [42.2, 43.5], [0, 1], { ...clamp, easing: inout });
  const swIn = interpolate(t, [47.0, 51.2], [0, 1], { ...clamp, easing: inout }), swOp = interpolate(t, [47.0, 47.3, 53.4, 54.2], [0, 1, 1, 0], clamp);
  const eD = RV.distOf(X.ql1k), wD = RV.distOf(X.ql1w), swD = eD + (wD - eD) * swIn;
  const gsK = interpolate(t, [56.9, 57.8], [0, 1], { ...clamp, easing: ease });
  const gsOn = t > 56.9;
  const full = !bare && PHOTOS.some((p) => t > p.a + 0.1 && t < p.b - 0.1);
  const docOn = !bare && t > DOCS[0].a && t < DOCS[DOCS.length - 1].b;

  return (
    <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <Img src={staticFile("cbds_vd2/region.jpg")} style={{ position: "absolute", left: REG.left, top: REG.top, width: REG.w, height: REG.h, filter: "saturate(0.9) brightness(0.72)" }} />
        <Img src={staticFile("cbds_vd25/z14.jpg")} style={{ position: "absolute", left: Z14.left, top: Z14.top, width: Z14.w, height: Z14.h, maxWidth: "none", filter: "saturate(0.92) brightness(0.8)", ...mask(SATMASK) }} />
        <Img src={staticFile("cbds_vd2/sat.jpg")} style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, filter: "saturate(0.92) brightness(0.8)", ...mask(SATMASK) }} />
        {cam.s > 1 && <Img src={staticFile("cbds_vd25/z17.jpg")} style={{ position: "absolute", left: Z17.left, top: Z17.top, width: Z17.w, height: Z17.h, maxWidth: "none", opacity: interpolate(cam.s, [1, 1.6], [0, 1], clamp), filter: "saturate(0.95) brightness(0.8)", ...mask(SATMASK17) }} />}
        <svg width={IW} height={IH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <Defs />
          {ZONES.map((z) => <ZoneShape key={z.key} z={z} t={t} sw={sw} />)}
          {ringOn > 0 && <g opacity={ringOn}>
            <RouteLine d={line(V3)} sw={sw} color={ORANGE} w={0.9} draw={v3Draw} />
            <RouteLine d={R2.path(0, R2.total)} sw={sw} color={GOLD} w={0.9} draw={v2Draw} />
          </g>}
          {axDraw > 0 && <RouteLine d={line(AX)} sw={sw} color={GOLD} w={1.6} draw={axDraw} />}
          {ghost > 0 && ghostOp > 0 && <g opacity={ghostOp}><RouteLine d={line(V25)} sw={sw} color={CYAN} w={1.5} draw={ghost} /></g>}
          {ghost > 0 && ghost < 1 && <Tip p={R.at(R.total * ghost)} sw={sw} color={CYAN} />}
          {d25 > 0 && <RouteLine d={R.path(0, d25)} sw={sw} color={CYAN} w={1.9} />}
          {d25 > 0 && d25 < R.total && <Car r={R} d={d25} sw={sw} scale={1.4} />}
          {([["ql50", 24.2], ["ql1w", 25.95], ["ql22", 30.3], ["ql13", 34.0], ["ql1k", 37.0], ["ql1e", 38.6]] as const).map(([q, a]) =>
            t > a && <g key={q}>{t < a + 1.6 && <Pin at={X[q]} sw={sw} lf={Math.round((t - a) * FPS)} color={WHITE} />}<circle cx={X[q][0]} cy={X[q][1]} r={5 * sw} fill="#fff" stroke="#071016" strokeWidth={1.6 * sw} /></g>)}
          {swOp > 0 && <g opacity={swOp}><RouteLine d={RV.path(eD, swD)} sw={sw} color={GREEN} w={2.3} />
            {[0, 420, 840].map((q) => swD - eD > q && <Car key={q} r={RV} d={swD - q} sw={sw} scale={1.4} />)}</g>}
          {t > 43.0 && t < 58.2 && !(t > 46 && t < 53.4) && [0, 0.33, 0.66].map((q) => <Car key={"x" + q} r={RAV} d={(q * RAV.total + (t - 43) * 330) % RAV.total} sw={sw} scale={1.1} />)}
          {t > 74 && [0.05, 0.38, 0.72].map((q, i) => {
            const d = (q * R.total + (t - 74) * 700) % R.total;
            return <g key={i} opacity={interpolate(t, [74, 74.4], [0, 1], clamp)}><Car r={R} d={d} sw={sw} scale={1.4} /></g>;
          })}
        </svg>
        {!bare && <>
          {ZONES.map((z) => {
            const w0 = z.wins[0];
            if (t < w0.b - 0.3 || zoneNamed(z, t)) return null;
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
          {gsOn && (() => {
            const pin = 1 / cam.s, [sx, sy] = [PT.gs[0] * cam.s + tx, PT.gs[1] * cam.s + ty];
            const a = Math.max(0, Math.min(1, (sx - 190 - SAFE.l) / 24, (SAFE.r - sx - 190) / 24, (sy - 230 - 540) / 24, (1420 - sy) / 24));
            return <div style={{ opacity: a }}><ProjectPin at={PT.gs} k={gsK} pin={pin} t={t} /></div>;
          })()}
          {LABELS.map((L, i) => {
            const a = interpolate(t, [L.a, L.a + 0.25, L.b - 0.35, L.b], [0, 1, 1, 0], clamp);
            if (a <= 0) return null;
            const kk = interpolate(t, [L.a, L.a + 0.9], [0, 1], { ...clamp, easing: ease });
            const s0 = camAt(L.a + 0.4).s, pin = 1 / s0;
            const [sx, sy] = camScr(L.at, L.a + 0.4);
            const wpx = lblW(L.t, L.k), hpx = L.k ? 84 : 62, lpx = 58;
            const right = sx + wpx < SAFE.r - 8 ? true : sx - wpx > SAFE.l + 8 ? false : sx < W / 2;
            const upward = !L.down && sy - lpx - hpx > 620;
            const cx = L.at[0] * cam.s + tx, cy = L.at[1] * cam.s + ty, sc = pin * cam.s, cw = wpx * sc, chh = hpx * sc, cl = lpx * sc;
            const bx = right ? cx + cw / 2 : cx - cw / 2, by = upward ? cy - cl - chh / 2 : cy + cl + chh / 2;
            const fa = a * inSafe(bx, by + chh / 2, cw / 2 + 6, chh);
            if (fa <= 0.01) return null;
            return <Callout key={i} at={L.at} title={L.t} kicker={L.k} color={L.c} a={fa} k={kk} right={right} upward={upward} pin={pin} />;
          })}
        </>}
      </div>

      {!bare && PHOTOS.map((p, i) => <PhotoLayer key={p.src} p={p} t={t} next={PHOTOS[i + 1]} />)}
      {docOn && <AbsoluteFill style={{ background: "#05080A", opacity: 0.55 * interpolate(t, [DOCS[0].a, DOCS[0].a + 0.4, 17.4, 17.75], [0, 1, 1, 0], clamp) }} />}
      {docOn && DOCS.map((d, i) => <DocCard key={d.src} d={d} t={t} last={i === DOCS.length - 1} />)}

      {!bare && <>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.15) 28%, rgba(0,0,0,0) 45%, rgba(0,0,0,0) 56%, rgba(0,0,0,0.05) 62%, rgba(0,0,0,0.14) 69%, rgba(0,0,0,0.26) 77%, rgba(0,0,0,0.38) 86%, rgba(0,0,0,0.48) 100%)" }} />

        {full && <div style={{ position: "absolute", left: 108, top: 170, fontFamily: F, fontWeight: 600, fontSize: 24, color: WHITE, textShadow: shadow }}>Ảnh thực tế dự án Green Skyline</div>}
        {!full && <div style={{ position: "absolute", left: 108, top: 170, width: 864, display: "flex", flexWrap: "wrap", columnGap: 20, rowGap: 6, fontFamily: F, fontWeight: 700, fontSize: 24, color: WHITE, textShadow: shadow }}>
          {([[CYAN, "Vành đai 2,5"], [GOLD, "Vành đai 2"], [ORANGE, "Vành đai 3"]] as const).map(([c, n]) => <span key={n}><span style={{ display: "inline-block", width: 32, height: 8, background: c, verticalAlign: "middle", marginRight: 9 }} />{n}</span>)}
          <span><span style={{ display: "inline-block", width: 14, height: 14, borderRadius: 7, background: GREEN, verticalAlign: "middle", marginRight: 9 }} />Green Skyline</span>
        </div>}

        {beat.head && (() => {
          const a = bi === 0 ? 1 : prog(lf, 0, 8);
          const cta = beat.k === "cta";
          return (
            <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, textShadow: shadow }}>
              <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 2, color: GOLD }}>{beat.head.kicker}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: cta || beat.k === "gsl" ? 92 : 100, lineHeight: 1.08, letterSpacing: -2, color: WHITE, whiteSpace: "nowrap", marginTop: 10 }}>{beat.head.h1}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: cta ? 84 : 58, lineHeight: 1.12, letterSpacing: -1, color: cta ? GREEN : GOLD, whiteSpace: "nowrap" }}>{beat.head.h2}</div>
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
          <div style={{ position: "absolute", left: 108, top: 250, width: 864, display: "flex", gap: 16 }}>
            {beat.cards.map((c, i) => {
              const a = c.at !== undefined ? prog(f, Math.round(c.at * FPS), 10) : prog(lf, 4 + i * 10, 10);
              const n = beat.cards!.length;
              return (
                <div key={i} style={{ flex: 1, minWidth: 0, background: "rgba(10,18,14,0.78)", border: `3px solid ${c.color ?? GOLD}`, borderRadius: 22, padding: n > 2 ? "16px 14px" : "18px 20px", opacity: a, transform: `translateY(${(1 - a) * 30}px) scale(${0.9 + 0.1 * a})` }}>
                  <div style={{ fontFamily: F, fontWeight: 800, fontSize: n > 2 ? 46 : n > 1 ? 52 : 62, lineHeight: 1.05, color: c.color ?? GOLD, whiteSpace: "nowrap" }}>{c.big}</div>
                  <div style={{ fontFamily: F, fontWeight: 600, fontSize: n > 2 ? 22 : 25, lineHeight: 1.2, color: WHITE, marginTop: 8 }}>{c.small}</div>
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
        {!full && <div style={{ position: "absolute", left: 108, top: 1712, width: 864, textAlign: "center", fontFamily: F, fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.8)", textShadow: shadow }}>Hướng tuyến theo sơ đồ định hướng, có thể điều chỉnh</div>}
      </>}
      {!noCredit && <div data-nosafe style={{ position: "absolute", left: 0, top: 1884, width: W, textAlign: "center", fontFamily: F, fontWeight: 500, fontSize: 17, color: "rgba(255,255,255,0.7)" }}>
        Nguồn: Quyết định 7308/QĐ-UBND, Sở Quy hoạch – Kiến trúc TP.HCM, Tuổi Trẻ
      </div>}

      {!bare && <Audio src={staticFile("cbds_vd25/voice.wav")} />}
      {sfx && !bare && BEATS.map((b, i) => (
        <Sequence key={b.k} from={Math.max(0, startOf(b.k) - (i > 0 && b.big ? 6 : 0))} durationInFrames={40}>
          <Audio src={staticFile(`audio/cs_cut/${i === 0 ? "hit" : b.big ? "swoosh" : b.cards ? "snap" : "tick"}.wav`)} volume={0.6} />
        </Sequence>
      ))}
      {sfx && !bare && DOCS.map((d) => <Sequence key={d.src} from={Math.round(d.a * FPS)} durationInFrames={40}><Audio src={staticFile("audio/cs_foley/paper_slide.wav")} volume={0.7} /></Sequence>)}
      {sfx && !bare && DOCS.flatMap((d) => d.marks).map((m) => <Sequence key={"m" + m[4]} from={Math.round(m[4] * FPS)} durationInFrames={14}><Audio src={staticFile("audio/cs_foley/pencil.wav")} volume={0.45} /></Sequence>)}
      {sfx && !bare && PHOTOS.slice(1).map((p) => <Sequence key={"p" + p.src} from={Math.round(p.a * FPS)} durationInFrames={20}><Audio src={staticFile("audio/cs_foley/shutter.wav")} volume={0.35} /></Sequence>)}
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
