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
const V25 = P(VD.pts), V2 = P(VD.vd2), V3 = P(VD.vd3), AX = P(VD.axis);
const R = mkRoute(V25), R2 = mkRoute([...V2, V2[0]]), RA = mkRoute(AX);
const PT = VD.pt as unknown as Record<string, Pt>;
const WD = Object.fromEntries(Object.entries(VD.wards).map(([k, v]) => [k, P(v)])) as Record<keyof typeof VD.wards, Pt[]>;
const on = (p: Pt) => R.at(R.distOf(p)); // chiếu điểm cắt lên đúng nét tuyến
const X = { ql50: on(PT.ql50), ql1w: on(PT.ql1w), ql22: on(PT.ql22), river: on(PT.river), ql13: on(PT.ql13), ql1k: on(PT.ql1k), ql1e: PT.ql1e, pm2: PT.pm2 };
const WC = Object.fromEntries(Object.entries(WD).map(([k, v]) => [k, on(centroid(v))])) as Record<keyof typeof VD.wards, Pt>;
// mốc đầu tuyến chạy theo lời đọc [giây, quãng đường]
const DK: [number, number][] = [[21.7, 0], [23.6, R.distOf(WC.nhabe)], [24.5, R.distOf(X.ql50)], [25.5, R.distOf(WC.binhchanh)], [26.2, R.distOf(X.ql1w)],
  [28.9, R.distOf(WC.vinhloc)], [30.4, R.distOf(X.ql22)], [31.75, R.distOf(WC.thoian)], [32.8, R.distOf(X.river)], [34.15, R.distOf(X.ql13)],
  [35.75, R.distOf(WC.binhhoa)], [36.35, R.distOf(WC.dian)], [37.25, R.distOf(X.ql1k)], [39.1, R.total]];
const trace = (t: number) => interpolate(t, DK.map((d) => d[0]), DK.map((d) => d[1]), clamp);

/* ---------- máy quay [giây, cx, cy, s] (Hermite, luôn hướng Bắc) ---------- */
const box = (L: Pt[]) => { const x = L.map((p) => p[0]), y = L.map((p) => p[1]); return { c: [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2] as Pt, w: Math.max(...x) - Math.min(...x) }; };
const B25 = box(V25), OVC = B25.c, OVS = 800 / B25.w;
const B3 = box(V3), OV3S = 830 / B3.w;
const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
type K = [number, number, number, number];
const k = (t: number, c: Pt, s: number, dx = 0, dy = 0): K => [t, c[0] + dx, c[1] + dy, s];
const KEYS: K[] = [
  k(0, OVC, OVS * 1.02), k(6.2, OVC, OVS * 1.08), k(15.6, OVC, OVS * 1.0),
  k(18.6, B3.c, OV3S), k(20.2, B3.c, OV3S),
  k(22.3, X.pm2, 0.3, -500), k(23.8, WC.nhabe, 0.32), k(24.7, X.ql50, 0.32), k(26.3, X.ql1w, 0.32),
  k(28.7, WC.vinhloc, 0.27, 300, -300), k(30.6, X.ql22, 0.29, -700, -100), k(31.9, WC.thoian, 0.36), k(33.0, X.river, 0.4), k(34.2, X.ql13, 0.44),
  k(35.9, WC.binhhoa, 0.46), k(37.4, X.ql1k, 0.5, -200, 60), k(39.3, X.ql1e, 0.52, -200, -200),
  k(41.6, OVC, OVS * 1.06), k(43.6, OVC, OVS * 1.06), k(44.7, OVC, OVS * 1.07),
  k(46.6, PT.gs, 0.62, 0, 100), k(48.4, PT.gs, 0.95, 0, 60), k(49.6, PT.gs, 0.9, 0, 80), k(51.4, mid(PT.gs, PT.pvd), 0.5, 0, -100),
  k(53.2, PT.gs, 1.15, 0, 60), k(54.9, mid(PT.gs, PT.lhdh), 0.72, 0, -80), k(57.2, PT.gs, 0.8, 0, 60),
  k(59.6, OVC, OVS * 1.1), k(VD25_TIMING.total + 1.4, OVC, OVS * 1.06),
];

/* ---------- khoanh vùng ---------- */
const ZONES: Zone[] = [
  { key: "hcm", ring: WD.hcm, color: "#CFE3FF", short: "TP.HCM", wins: [{ a: 0.2, b: 5.6 }] },
  { key: "nhabe", ring: WD.nhabe, color: GOLD, short: "Xã Nhà Bè", wins: [{ a: 22.9, b: 24.3, name: "Xã Nhà Bè" }] },
  { key: "binhchanh", ring: WD.binhchanh, color: GREEN, short: "Xã Bình Chánh", wins: [{ a: 25.0, b: 26.6, name: "Xã Bình Chánh" }] },
  { key: "vinhloc", ring: WD.vinhloc, color: GOLD, short: "Xã Vĩnh Lộc", wins: [{ a: 28.2, b: 29.35, name: "Xã Vĩnh Lộc" }] },
  { key: "xts", ring: WD.xts, color: GREEN, short: "Xã Xuân Thới Sơn", wins: [{ a: 29.0, b: 30.4, name: "Xã Xuân Thới Sơn" }] },
  { key: "thoian", ring: WD.thoian, color: GOLD, short: "Phường Thới An", wins: [{ a: 31.2, b: 32.6, name: "Phường Thới An" }] },
  { key: "laithieu", ring: WD.laithieu, color: GREEN, short: "Phường Lái Thiêu", wins: [{ a: 33.0, b: 34.7, name: "Phường Lái Thiêu" }] },
  { key: "binhhoa", ring: WD.binhhoa, color: GOLD, short: "Phường Bình Hòa", wins: [{ a: 35.2, b: 36.3, name: "Phường Bình Hòa" }] },
  { key: "dian", ring: WD.dian, color: ORANGE, short: "Phường Dĩ An", wins: [{ a: 35.95, b: 37.6, name: "Phường Dĩ An" }, { a: 41.7, b: 44.4 }] },
  { key: "linhxuan", ring: WD.linhxuan, color: GOLD, short: "Phường Linh Xuân", wins: [{ a: 38.6, b: 40.4, name: "Phường Linh Xuân" }] },
  { key: "donghoa", ring: WD.donghoa, color: GREEN, short: "Phường Đông Hòa", wins: [{ a: 46.4, b: 48.2, name: "Phường Đông Hòa" }, { a: 55.5, b: 57.4 }] },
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
    cap: [[0, "TP.HCM vừa đưa thêm *vành đai mới*"], [2.2, "vào *quy hoạch*"], [3.0, "*Vành đai 2,5*"], [4.15, "Tuyến này chạy *qua đâu*?"], [5.0, "Có *gần nhà bạn* không?"]] },
  { k: "quyhoach", big: true, cards: [{ big: "31/10/2026", small: "Phê duyệt quy hoạch tổng thể", at: 8.5 }, { big: "4 vành đai", small: "2,5 · 3,5 · 4,5 và Vành đai 5", color: CYAN, at: 12.2 }],
    cap: [[6.4, "Quy hoạch tổng thể *tầm nhìn 100 năm*"], [8.5, "phê duyệt ngày *31/10/2026*"], [11.4, "nghiên cứu thêm *4 vành đai*"], [13.1, "*2,5* · *3,5* · *4,5* và *Vành đai 5*"]] },
  { k: "vong", info: { t: "Vòng trung gian", sub: "Nằm giữa Vành đai 2 và Vành đai 3", tag: "VÀNH ĐAI 2,5", color: CYAN },
    cap: [[16.4, "Vành đai 2,5 là *vòng trung gian*"], [18.2, "giữa *Vành đai 2* và *Vành đai 3*"]] },
  { k: "nam", big: true, info: { t: "Nhà Bè → Bình Chánh", sub: "Từ cầu Phú Mỹ 2, cắt Quốc lộ 50, gặp Quốc lộ 1", tag: "PHÍA NAM", color: GOLD },
    cap: [[19.95, "Theo *sơ đồ giao thông* của thành phố"], [21.6, "bắt đầu từ *cầu Phú Mỹ 2*"], [23.1, "đi qua *Nhà Bè*"], [24.05, "cắt *Quốc lộ 50*"], [25.0, "tới *Bình Chánh*, gặp *Quốc lộ 1*"]] },
  { k: "tay", info: { t: "Vĩnh Lộc → Xuân Thới Sơn", sub: "Cắt Quốc lộ 22", tag: "PHÍA TÂY", color: GOLD },
    cap: [[27.0, "Tuyến vòng lên *phía tây*"], [28.55, "qua *Vĩnh Lộc*"], [29.2, "tới *Xuân Thới Sơn*"], [30.2, "cắt *Quốc lộ 22*"]] },
  { k: "bac", info: { t: "Thới An → Lái Thiêu", sub: "Vượt sông Sài Gòn, gặp Quốc lộ 13", tag: "PHÍA BẮC", color: GOLD },
    cap: [[31.3, "Qua *Thới An*"], [32.2, "vượt *sông Sài Gòn*"], [33.15, "sang *Lái Thiêu*"], [33.85, "gặp *Quốc lộ 13*"]] },
  { k: "dong", info: { t: "Bình Hòa → Dĩ An → Linh Xuân", sub: "Cắt Quốc lộ 1K, nối vào Quốc lộ 1", tag: "PHÍA ĐÔNG BẮC", color: GOLD },
    cap: [[34.85, "Chạy tiếp qua *Bình Hòa*, *Dĩ An*"], [36.8, "cắt *Quốc lộ 1K*"], [37.95, "nối vào *Quốc lộ 1* ở *Linh Xuân*"]] },
  { k: "loiich", info: { t: "Thêm một đường vòng", sub: "Từ phía tây sang Dĩ An, không phải xuyên trung tâm", tag: "KHI HÌNH THÀNH", color: GREEN },
    cap: [[40.1, "Khi *hình thành*"], [40.9, "xe từ *phía tây* sang *Dĩ An*"], [42.15, "có thêm *một đường vòng*"], [43.3, "*không phải xuyên trung tâm*"]] },
  { k: "gsl", big: true, info: { t: "Green Skyline", sub: "Cuối trục Phạm Văn Đồng nối dài · đã xây xong", tag: "DỰ ÁN HIỆN HỮU", color: GREEN },
    cap: [[44.8, "Gần khu vực tuyến cắt *Quốc lộ 1K*"], [46.6, "ở *phường Đông Hòa*"], [47.8, "là *Green Skyline*"], [48.6, "dự án *đã xây xong*"], [50.0, "cuối trục *Phạm Văn Đồng nối dài*"], [51.75, "kế bên *GO! Dĩ An*, *BV Hoàn Mỹ*"], [54.1, "*5 phút* tới Làng Đại học"]] },
  { k: "bangiao", cards: [{ big: "Tháng 4/2027", small: "Green Skyline dự kiến bàn giao", color: GREEN, at: 55.4 }],
    cap: [[55.3, "Dự kiến *bàn giao tháng 4/2027*"]] },
  { k: "cta", big: true, head: { kicker: "MUỐN XEM CĂN & ƯU ĐÃI?", h1: "BÌNH LUẬN", h2: "GREEN SKYLINE" },
    cap: [[57.65, "Muốn xem *căn* và *ưu đãi*"], [59.45, "bình luận *\u201cGreen Skyline\u201d*"], [60.8, "mình gửi *bảng giá*"], [62.1, "Cập nhật *hạ tầng mỗi ngày*"]] },
];

// thẻ ghim: [điểm, chữ, màu, từ giây, đến giây]
const LABELS: { at: Pt; t: string; c: string; a: number; b: number; k?: string }[] = [
  { at: R.at(R.total * 0.52), t: "Vành đai 2,5", c: CYAN, a: 3.1, b: 6.2 },
  { at: R2.at(0), t: "Vành đai 2", c: GOLD, a: 18.7, b: 20.4 },
  { at: V3.reduce((a, p) => (p[0] < a[0] ? p : a)), t: "Vành đai 3", c: ORANGE, a: 19.2, b: 20.4 },
  { at: X.pm2, t: "Cầu Phú Mỹ 2", k: "Bắt đầu", c: CYAN, a: 22.2, b: 23.4 },
  { at: X.ql50, t: "Quốc lộ 50", c: WHITE, a: 24.2, b: 25.4 },
  { at: X.ql1w, t: "Quốc lộ 1", c: WHITE, a: 25.95, b: 27.3 },
  { at: X.ql22, t: "Quốc lộ 22", c: WHITE, a: 30.3, b: 31.6 },
  { at: X.river, t: "Sông Sài Gòn", c: CYAN, a: 32.6, b: 33.8 },
  { at: X.ql13, t: "Quốc lộ 13", c: WHITE, a: 34.0, b: 35.4 },
  { at: X.ql1k, t: "Quốc lộ 1K", c: WHITE, a: 37.0, b: 38.7 },
  { at: X.ql1e, t: "Quốc lộ 1", k: "Điểm nối", c: CYAN, a: 38.4, b: 40.4 },
  { at: X.ql1k, t: "Quốc lộ 1K", c: WHITE, a: 45.8, b: 47.6 },
  { at: RA.at(RA.total * 0.45), t: "Phạm Văn Đồng", c: GOLD, a: 50.4, b: 52.2 },
  { at: PT.lhdh, t: "5 phút", k: "Làng Đại học", c: GREEN, a: 54.2, b: 56.0 },
];
const SATMASK = "linear-gradient(180deg, transparent 0px, #000 260px, #000 calc(100% - 260px), transparent 100%), linear-gradient(90deg, transparent 0px, #000 300px, #000 calc(100% - 300px), transparent 100%)";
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
  const sub = interpolate(t, [51.8, 52.2], [0, 1], clamp) * interpolate(t, [54.0, 54.4], [1, 0], clamp);
  const pulse = (t * 1.2) % 1;
  return <div style={{ position: "absolute", left: at[0], top: at[1], width: 0, height: 0, transform: `scale(${pin})`, transformOrigin: "0 0", opacity: Math.min(1, k * 1.6) }}>
    <svg width={200} height={200} viewBox="-100 -100 200 200" style={{ position: "absolute", left: -100, top: -100, overflow: "visible" }}>
      <circle r={18 + 60 * pulse} fill="none" stroke={GREEN} strokeOpacity={1 - pulse} strokeWidth={3} />
      <circle r={13} fill={GREEN} opacity={0.3} /><circle r={7} fill={GREEN} stroke="#06120D" strokeWidth={2} />
      <line x1={0} y1={-9} x2={0} y2={-70 * k} stroke={GREEN} strokeWidth={2} />
    </svg>
    <div style={{ position: "absolute", left: 0, bottom: 72, transform: `translateX(-50%) scale(${0.85 + 0.15 * k})`, transformOrigin: "50% 100%", ...GLASS, borderRadius: 16, border: `2px solid ${GREEN}`, padding: "12px 26px 14px", textAlign: "center", whiteSpace: "nowrap" }}>
      <div style={{ fontFamily: F, fontWeight: 600, fontSize: 17, letterSpacing: 3, color: GREEN }}>DỰ ÁN ĐÃ XÂY XONG</div>
      <div style={{ fontFamily: F, fontWeight: 800, fontSize: 38, letterSpacing: 2, color: WHITE }}>GREEN SKYLINE</div>
      {sub > 0 && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 21, color: WHITE, marginTop: 6, opacity: sub, maxHeight: 40 * sub, overflow: "hidden" }}>Kế bên <span style={{ color: "#FF8A8A" }}>GO! Dĩ An</span> · <span style={{ color: GREEN }}>BV Hoàn Mỹ</span></div>}
    </div>
  </div>;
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
  const ghostOp = interpolate(t, [20.2, 21.6, 39.2, 40.4], [1, 0.35, 0.35, 0], clamp);
  const d25 = trace(t);
  const ringOn = Math.max(interpolate(t, [18.6, 19.0], [0, 1], clamp) * interpolate(t, [20.4, 21.8], [1, 0.4], clamp), 0);
  const v2Draw = interpolate(t, [18.5, 19.3], [0, 1], { ...clamp, easing: inout });
  const v3Draw = interpolate(t, [19.0, 19.9], [0, 1], { ...clamp, easing: inout });
  const axDraw = interpolate(t, [49.9, 51.3], [0, 1], { ...clamp, easing: inout });
  const carOn = t > 40.3 && t < 45.2;
  const dWest = R.distOf(X.ql1w), dEast = R.distOf(X.ql1k);
  const gsK = interpolate(t, [47.8, 48.8], [0, 1], { ...clamp, easing: ease });
  const gsOn = t > 47.8;

  return (
    <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <Img src={staticFile("cbds_vd2/region.jpg")} style={{ position: "absolute", left: REG.left, top: REG.top, width: REG.w, height: REG.h, filter: "saturate(0.9) brightness(0.72)" }} />
        <Img src={staticFile("cbds_vd25/z14.jpg")} style={{ position: "absolute", left: Z14.left, top: Z14.top, width: Z14.w, height: Z14.h, maxWidth: "none", filter: "saturate(0.92) brightness(0.8)", ...mask(SATMASK) }} />
        <Img src={staticFile("cbds_vd2/sat.jpg")} style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, filter: "saturate(0.92) brightness(0.8)", ...mask(SATMASK) }} />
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
          {carOn && <g opacity={interpolate(t, [40.3, 40.7, 44.8, 45.2], [0, 1, 1, 0], clamp)}>{[0, 0.16, 0.32].map((q) => {
            const u = interpolate(t, [40.4 + q * 2, 44.6 + q * 1.5], [0, 1], { ...clamp, easing: inout });
            return <Car key={q} r={R} d={dWest + (dEast - dWest) * u} sw={sw} scale={1.4} />;
          })}</g>}
          {t > 58.6 && [0.05, 0.38, 0.72].map((q, i) => {
            const d = (q * R.total + (t - 58.6) * 700) % R.total;
            return <g key={i} opacity={interpolate(t, [58.6, 59.2], [0, 1], clamp)}><Car r={R} d={d} sw={sw} scale={1.4} /></g>;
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

        <div style={{ position: "absolute", left: 108, top: 170, width: 864, display: "flex", flexWrap: "wrap", columnGap: 20, rowGap: 6, fontFamily: F, fontWeight: 700, fontSize: 24, color: WHITE, textShadow: shadow }}>
          {([[CYAN, "Vành đai 2,5"], [GOLD, "Vành đai 2"], [ORANGE, "Vành đai 3"]] as const).map(([c, n]) => <span key={n}><span style={{ display: "inline-block", width: 32, height: 8, background: c, verticalAlign: "middle", marginRight: 9 }} />{n}</span>)}
          <span><span style={{ display: "inline-block", width: 14, height: 14, borderRadius: 7, background: GREEN, verticalAlign: "middle", marginRight: 9 }} />Green Skyline</span>
        </div>

        {beat.head && (() => {
          const a = bi === 0 ? 1 : prog(lf, 0, 8);
          const cta = beat.k === "cta";
          return (
            <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, textShadow: shadow }}>
              <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 2, color: GOLD }}>{beat.head.kicker}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: cta ? 92 : 100, lineHeight: 1.08, letterSpacing: -2, color: WHITE, whiteSpace: "nowrap", marginTop: 10 }}>{beat.head.h1}</div>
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
        {beat.k !== "cta" && <div style={{ position: "absolute", left: 108, top: 1712, width: 864, textAlign: "center", fontFamily: F, fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.8)", textShadow: shadow }}>Hướng tuyến theo sơ đồ định hướng, có thể điều chỉnh</div>}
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
