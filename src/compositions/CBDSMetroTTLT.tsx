import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { BanDoDem, ConDau, ToLich } from "../components/BanDoFX";
import { TTLT_TIMING } from "./CBDSMetroTTLTTiming";
import { TTLT as D } from "./CBDSMetroTTLTData";

/**
 * Chuyện BĐS: "Metro Thủ Thiêm – Long Thành: sao chưa khởi công?" (dọc 1080×1920). Kịch bản: docs/kich-ban/10-metro-thu-thiem-long-thanh.md.
 * Nền Mapbox z12 → z16 ghép lớp; toạ độ px theo ảnh z14. Tàu chạy theo hướng tuyến đang nghiên cứu (OpenStreetMap, đối chiếu bản đồ Dân trí 23/12/2026).
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff", GREEN = "#34E3A6", ORANGE = "#FF9F43", VIOLET = "#C9A2FF", RED = "#FF6B5E";
const FPS = 30, W = 1080, H = 1920;
const IW = 5359, IH = 3913; // Mapbox z14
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
  <>{t.split("*").map((p, i) => (i % 2 ? <span key={i} style={{ color: hi, whiteSpace: p.length <= 22 ? "nowrap" : undefined }}>{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>))}</>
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


const T = TTLT_TIMING.starts;
const startOf = (k: keyof typeof T) => Math.round(T[k] * FPS);
export const CBDS_TTLT_FRAMES = Math.round((TTLT_TIMING.total + 1.4) * FPS);

/* ---------- hình học ---------- */
const R = mkRoute(P(D.tl)), M2 = mkRoute(P(D.m2)), M6 = mkRoute(P(D.m6)), V3 = mkRoute(P(D.vd3)), BO = mkRoute(P(D.bo));
const KM = 106.52; // px mỗi km trên ảnh z14 ở vĩ độ 10,77
const km = (v: number) => R.at(v * KM);
const D_NGAM = 34.9 * KM, D_RANH = 11.8 * KM, D_LT = 39.8 * KM; // xuống ngầm sát ranh sân bay (Thanh Niên 5/6/2026); ranh TP.HCM – Đồng Nai trên sông Đồng Nai
const GA = (D.ga as unknown as [string, number, number][]).map(([n, x, y]) => ({ n, p: [x, y] as Pt, d: R.distOf([x, y]) }));
const ga = (n: string) => GA.find((g) => g.n === n)!;
const Z = Object.fromEntries(Object.entries(D.zones).map(([k0, v]) => [k0, P(v)])) as Record<keyof typeof D.zones, Pt[]>;
// tàu chạy theo lời đọc [giây, km]
const DK: [number, number][] = [[14.7, 0], [16.6, 2.3], [17.6, 6.8], [19.9, 7.2], [20.5, 8.1], [21.5, 10.4], [23.4, 11.4], [25.0, 13.4], [26.4, 17.2], [27.4, 20.0], [28.5, 25.0], [29.5, 32.4], [30.5, 34.9], [32.3, 39.6], [33.2, 40.3], [34.4, R.total / KM]];
const trace = (t: number) => interpolate(t, DK.map((d) => d[0]), DK.map((d) => d[1] * KM), clamp);

/* ---------- máy quay [giây, cx, cy, s] ---------- */
type K = [number, number, number, number];
const k = (t: number, c: Pt, s: number, dx = 0, dy = 0): K => [t, c[0] + dx, c[1] + dy, s];
const OV: Pt = [2980, 1960], S0 = 0.204;
const KEYS: K[] = [
  k(0, OV, S0 * 1.18), k(4.6, OV, S0), k(9.75, OV, S0 * 1.05), k(11.3, [1500, 1760], 0.36),
  k(12.9, [900, 1760], 0.72), k(14.7, [860, 1770], 0.78), k(16.5, ga("Bình Trưng").p, 0.95, 40, 40), k(17.6, ga("Phú Hữu").p, 0.62, -260, 0),
  k(19.3, [820, 1500], 0.45), k(20.4, ga("Long Trường").p, 0.7, 0, 60), k(21.8, km(10.6), 0.85, 0, 60), k(23.6, km(11.8), 1.0, 0, 40), k(25.0, km(13.6), 0.85, 0, 40),
  k(26.5, km(17.6), 0.66, 60, 40), k(28.4, km(24), 0.56), k(29.6, km(32.0), 0.62, 60, 0), k(30.9, km(35.5), 0.8, 60, 0), k(32.5, D.pt.depot as unknown as Pt, 0.86, -520, 240), k(34.3, km(44), 0.6, 0, 60),
  k(36.3, OV, S0), k(41.2, OV, S0 * 1.06), k(45.6, OV, S0 * 1.0), k(51.2, OV, S0 * 1.04), k(53.4, [2700, 1960], S0 * 1.1), k(59.6, OV, S0 * 1.12), k(64.2, OV, S0 * 1.04),
  k(69.2, [2650, 1880], 0.225), k(71.2, [2500, 1880], 0.245), k(72.9, [1500, 1956], 0.52), k(74.0, [2300, 1956], 0.5), k(75.7, [4000, 1956], 0.52), k(79.6, [4250, 1956], 0.54), k(TTLT_TIMING.total + 1.4, [4330, 1956], 0.56),
];

/* ---------- khoanh vùng ---------- */
const ZONES: (Zone & { tat?: number })[] = [
  { key: "sanbay", ring: Z.sanbay, color: ORANGE, short: "Sân bay Long Thành", wins: [{ a: 3.3, b: 5.0, name: "Sân bay Long Thành" }, { a: 31.7, b: 34.2, name: "Sân bay Long Thành" }, { a: 64.3, b: 72 }, { a: 74.9, b: 78 }] },
  { key: "binhtrung", ring: Z.binhtrung, color: GREEN, short: "P. Bình Trưng", wins: [{ a: 15.8, b: 17.4, name: "Phường Bình Trưng" }] },
  { key: "tsn", ring: Z.tsn, color: VIOLET, short: "Tân Sơn Nhất", wins: [{ a: 18.7, b: 20.5, name: "Sân bay Tân Sơn Nhất" }] },
  { key: "longtruong", ring: Z.longtruong, color: GREEN, short: "P. Long Trường", wins: [{ a: 20.1, b: 22.0, name: "Phường Long Trường" }] },
  { key: "nhontrach", ring: Z.nhontrach, color: GREEN, short: "P. Nhơn Trạch", wins: [{ a: 27.3, b: 29.5, name: "Phường Nhơn Trạch" }, { a: 73.6, b: 75 }] },
  { key: "xd", ring: Z.xd, color: GOLD, short: "Xã Xuân Đường", wins: [{ a: 33.4, b: 35.2, name: "Xã Xuân Đường" }] },
  { key: "hcm", ring: Z.hcm, color: CYAN, short: "TP.HCM", wins: [{ a: 51.6, b: 59.6 }], tat: 59.9 },
  { key: "dongnai", ring: Z.dongnai, color: GOLD, short: "TP Đồng Nai", wins: [{ a: 25.4, b: 26.9 }, { a: 52.4, b: 59.6 }], tat: 59.9 },
];

/* ---------- nhịp nội dung ---------- */
type Card = { big: string; small: string; color?: string; at?: number };
type Cap = [number, string];
type Beat = { k: keyof typeof T; info?: { t: string; sub?: string; tag?: string; color?: string }; cards?: Card[]; cap: Cap[]; head?: { kicker: string; h1: string; h2: string }; big?: boolean };
const BEATS: Beat[] = [
  { k: "hook", big: true, head: { kicker: "THỦ THIÊM → SÂN BAY LONG THÀNH", h1: "46 KM METRO", h2: "SAO CHƯA KHỞI CÔNG?" },
    cap: [[0, "*Hơn 46 km*, *18 nhà ga*"], [2.55, "nối *Thủ Thiêm*"], [3.05, "ra thẳng *sân bay Long Thành*"]] },
  { k: "lich", head: { kicker: "THỦ THIÊM → SÂN BAY LONG THÀNH", h1: "46 KM METRO", h2: "SAO CHƯA KHỞI CÔNG?" },
    cap: [[4.55, "Từng đặt mục tiêu *khởi công*"], [5.6, "trước ngày *30/6*"], [7.15, "vậy mà tới giờ"], [7.8, "vẫn *chưa khởi công*"]] },
  { k: "visao", big: true, head: { kicker: "THỦ THIÊM → SÂN BAY LONG THÀNH", h1: "VÌ SAO?", h2: "TUYẾN CHẠY QUA ĐÂU?" },
    cap: [[9.75, "*Vì sao*?"], [10.55, "Và tuyến sẽ chạy *qua đâu*?"]] },
  { k: "thuthiem", info: { t: "Ga Thủ Thiêm", sub: "Gặp metro số 2 từ Bến Thành", tag: "ĐIỂM ĐẦU", color: GREEN },
    cap: [[11.9, "Bắt đầu từ *ga Thủ Thiêm*"], [13.25, "nơi gặp *metro số 2*"], [14.2, "từ *Bến Thành*"]] },
  { k: "binhtrung", info: { t: "Bình Trưng → Phú Hữu", sub: "Tàu chạy trên cao", tag: "ĐOẠN TP.HCM", color: GOLD },
    cap: [[15.05, "Tàu chạy *trên cao*"], [15.85, "qua phường *Bình Trưng*"]] },
  { k: "phuhuu", info: { t: "Gặp metro số 6", sub: "Hướng đi sân bay Tân Sơn Nhất", tag: "GA PHÚ HỮU", color: VIOLET },
    cap: [[17.1, "tới *Phú Hữu*"], [18.0, "gặp *metro số 6*"], [18.85, "đi *sân bay Tân Sơn Nhất*"]] },
  { k: "re", info: { t: "Rẽ xuống phía nam", sub: "Qua ga Long Trường, ga Vườn Dừa", tag: "PHƯỜNG LONG TRƯỜNG", color: GREEN },
    cap: [[20.15, "Qua *Long Trường*"], [21.05, "tuyến *rẽ xuống phía nam*"]] },
  { k: "vd3", info: { t: "Vượt sông Đồng Nai", sub: "Ngay cạnh cầu Nhơn Trạch, bám theo Vành đai 3", tag: "SONG SONG VÀNH ĐAI 3", color: ORANGE },
    cap: [[22.25, "bám theo *Vành đai 3*"], [23.45, "vượt *sông Đồng Nai*"], [24.1, "ngay cạnh *cầu Nhơn Trạch*"]] },
  { k: "dongnai", big: true, info: { t: "Chạy giữa đường 25B", sub: "Băng qua Nhơn Trạch, vượt Quốc lộ 51", tag: "SANG ĐỒNG NAI", color: GOLD },
    cap: [[25.2, "Sang *Đồng Nai*"], [26.4, "tàu chạy giữa *đường 25B*"], [28.0, "băng qua *Nhơn Trạch*"], [29.05, "vượt *Quốc lộ 51*"]] },
  { k: "sanbay", big: true, info: { t: "Chui xuống lòng đất", sub: "Ga ngầm ngay trong sân bay Long Thành", tag: "ĐOẠN NGẦM", color: CYAN },
    cap: [[30.1, "rồi *chui xuống lòng đất*"], [31.25, "vào *ga ngầm*"], [31.8, "ngay trong *sân bay Long Thành*"]] },
  { k: "depot", info: { t: "Depot Cẩm Đường", sub: "Xã Xuân Đường, TP Đồng Nai", tag: "ĐIỂM CUỐI", color: GOLD },
    cap: [[33.05, "Điểm cuối là *depot Cẩm Đường*"]] },
  { k: "ga", big: true, cards: [{ big: "18 ga", small: "Toàn tuyến, chưa tính ga Thủ Thiêm", at: 34.9 }, { big: "14 ga", small: "Giai đoạn 1 làm trước", color: GREEN, at: 36.5 }],
    cap: [[34.85, "Trong *18 ga*"], [35.85, "giai đoạn 1 làm trước *14 ga*"]] },
  { k: "von", cards: [{ big: "~134.000 tỷ", small: "Vốn giai đoạn 1 (dự kiến)", at: 38.0 }, { big: "Chưa gồm", small: "Giải phóng mặt bằng", color: ORANGE, at: 39.6 }],
    cap: [[37.6, "Vốn khoảng *134.000 tỷ đồng*"], [39.55, "chưa tính *giải phóng mặt bằng*"]] },
  { k: "vuong", big: true, head: { kicker: "THEO BÁO CÁO CỦA SỞ XÂY DỰNG TP.HCM", h1: "VƯỚNG Ở ĐÂU?", h2: "" },
    cap: [[40.8, "Vậy đang *vướng ở đâu*?"], [42.25, "Theo *báo cáo mới nhất* của Sở Xây dựng"], [43.95, "nút thắt đầu tiên là *quỹ đất*"]] },
  { k: "quydat", info: { t: "Trả bằng đất nào?", sub: "Dự án theo hợp đồng BT (xây dựng – chuyển giao)", tag: "NÚT THẮT 1: QUỸ ĐẤT", color: ORANGE },
    cap: [[45.55, "Nhà đầu tư *tự bỏ vốn* xây dựng"], [47.3, "được trả bằng *quỹ đất* và *ngân sách*"], [49.1, "nhưng trả bằng *đất nào*"], [50.35, "thì *chưa chốt*"]] },
  { k: "hai", big: true, info: { t: "Một tuyến, hai địa phương", sub: "Ranh giới nằm trên sông Đồng Nai", tag: "NÚT THẮT 2: CƠ CHẾ", color: ORANGE },
    cap: [[51.3, "*Nút thắt thứ hai*"], [52.4, "tuyến đi qua *hai địa phương*"]] },
  { k: "haidp", cards: [{ big: "Hơn 11 km", small: "Qua TP.HCM", color: CYAN, at: 54.3 }, { big: "Hơn 35 km", small: "Qua TP Đồng Nai", at: 56.1 }],
    cap: [[53.7, "TP.HCM *hơn 11 km*"], [55.75, "Đồng Nai *hơn 35 km*"]] },
  { k: "coche", info: { t: "Chưa thống nhất cách làm", sub: "Một tuyến metro, hai địa phương cùng thực hiện", tag: "NÚT THẮT 2: CƠ CHẾ", color: ORANGE },
    cap: [[57.55, "*Cơ chế làm chung*"], [58.3, "vẫn *chưa thống nhất*"]] },
  { k: "muctieu", big: true, info: { t: "Khởi công quý I/2027", sub: "Hoàn thành năm 2030", tag: "MỤC TIÊU MỚI", color: GREEN },
    cap: [[59.55, "Mục tiêu mới: *khởi công quý I/2027*"], [62.5, "*hoàn thành năm 2030*"]] },
  { k: "lui", big: true, head: { kicker: "CÒN SÂN BAY LONG THÀNH", h1: "LÙI TỚI 10/2027?", h2: "Bộ Xây dựng vừa đề xuất" },
    cap: [[64.2, "Còn *sân bay Long Thành*"], [65.4, "Bộ Xây dựng vừa *đề xuất lùi*"], [66.7, "khai thác sang *tháng 10/2027*"]] },
  { k: "duongbo", info: { t: "Vẫn đi đường bộ", sub: "Metro dự kiến xong năm 2030", tag: "MẤY NĂM ĐẦU", color: ORANGE },
    cap: [[69.2, "Nghĩa là *mấy năm đầu*"], [70.2, "khách ra sân bay vẫn đi *đường bộ*"]] },
  { k: "dem", big: true, info: { t: "Lên tàu là tới nhà ga", sub: "Từ Thủ Thiêm hay Nhơn Trạch", tag: "KHI CÓ METRO", color: CYAN },
    cap: [[72.15, "*Khi có metro*"], [73.05, "từ *Thủ Thiêm* hay *Nhơn Trạch*"], [74.35, "lên tàu là tới *thẳng nhà ga*"]] },
  { k: "chon", big: true, head: { kicker: "SAU NÀY RA LONG THÀNH", h1: "METRO HAY XE?", h2: "Bạn chọn đi gì?" },
    cap: [[75.85, "Còn *bạn*?"], [76.85, "Sau này ra *Long Thành*"], [77.9, "bạn chọn đi *metro* hay đi *xe*?"]] },
  { k: "cta", big: true, head: { kicker: "SAU NÀY RA LONG THÀNH", h1: "METRO HAY XE?", h2: "Bình luận nhé!" },
    cap: [[79.6, "*Bình luận* nhé"], [80.6, "Theo dõi *Chuyện Bất Động Sản*"], [81.7, "cập nhật *hạ tầng mỗi ngày*"]] },
];

const LABELS: { at: Pt; t: string; c: string; a: number; b: number; k?: string; down?: boolean }[] = [
  { at: R.at(0), t: "Thủ Thiêm", c: GREEN, a: 2.6, b: 5.0, k: "TP.HCM" },
  { at: R.at(0), t: "Ga Thủ Thiêm", c: GOLD, a: 12.4, b: 15.6, k: "Điểm đầu" },
  { at: M2.at(0), t: "Bến Thành", c: GREEN, a: 14.0, b: 15.9, k: "Metro số 2", down: true },
  { at: ga("Phú Hữu").p, t: "Ga Phú Hữu", c: GOLD, a: 17.3, b: 20.3, down: true },
  { at: V3.at(V3.distOf(km(10.9))), t: "Vành đai 3", c: ORANGE, a: 22.4, b: 24.0 },
  { at: V3.at(V3.distOf(km(12.4))), t: "Cầu Nhơn Trạch", c: ORANGE, a: 24.3, b: 26.0, down: true },
  { at: km(19.6), t: "Đường 25B", c: WHITE, a: 26.8, b: 28.5, down: true },
  { at: km(32.4), t: "Quốc lộ 51", c: WHITE, a: 29.15, b: 30.9 },
  { at: R.at(D_LT), t: "Ga Long Thành 1", c: CYAN, a: 31.35, b: 33.5, k: "Ga ngầm", down: true },
  { at: R.at(R.total), t: "Depot Cẩm Đường", c: GOLD, a: 33.7, b: 35.3, k: "Điểm cuối" },
  { at: R.at(D_LT), t: "Nhà ga sân bay", c: CYAN, a: 75.0, b: 78.0, k: "Tới thẳng", down: true },
];

/* ---------- báo chí ---------- */
type Doc = { src: string; ar: number; a: number; b: number; rot: number; cam: [number, number, number, number][]; marks: [number, number, number, number, number][]; tag: string };

const DOCS: Doc[] = [
  { src: "dt.jpg", ar: 3000 / 1446, a: 41.75, b: 45.65, rot: -0.8, tag: "Báo Dân trí, 23/12/2026", cam: [[41.75, 0.5, 0.45, 1.0], [43.9, 0.5, 0.42, 1.0], [45.6, 0.5, 0.36, 0.97]],
    marks: [[0.33, 0.186, 0.75, 0.214, 42.5], [0.785, 0.085, 0.918, 0.147, 43.3], [0.033, 0.152, 0.267, 0.213, 43.6], [0.334, 0.152, 0.97, 0.213, 44.35]].filter((_, i) => i > 0) as Doc["marks"] },
  { src: "dt.jpg", ar: 3000 / 1446, a: 57.45, b: 59.75, rot: 0.8, tag: "Báo Dân trí, 23/12/2026", cam: [[57.45, 0.5, 0.86, 1.0], [59.7, 0.49, 0.87, 0.95]],
    marks: [[0.129, 0.892, 0.713, 0.92, 57.8]] },
  { src: "tn.jpg", ar: 2200 / 1434, a: 65.2, b: 69.3, rot: -0.8, tag: "Báo Thanh Niên, 21/12/2026", cam: [[65.2, 0.5, 0.45, 1.0], [67.0, 0.5, 0.42, 1.0], [69.3, 0.5, 1.05, 1.0]],
    marks: [[0.033, 0.085, 0.609, 0.155, 66.1], [0.39, 0.158, 0.804, 0.227, 66.5], [0.75, 0.495, 0.962, 0.527, 66.75], [0.033, 0.535, 0.289, 0.568, 67.2]] },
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
      <Img src={staticFile("cbds_ttlt/doc/" + d.src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", maxWidth: "none" }} />
      {d.marks.map((m, i) => {
        const mk = interpolate(t, [m[4], m[4] + 0.4], [0, 1], { ...clamp, easing: inout });
        return <div key={i} style={{ position: "absolute", left: m[0] * pw, top: m[1] * pw, width: (m[2] - m[0]) * pw * mk, height: (m[3] - m[1]) * pw, background: "#FFE14D", mixBlendMode: "multiply", borderRadius: 4 }} />;
      })}
    </div>
    <div data-nosafe style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "12px 64px 14px", background: "rgba(10,16,15,0.88)", fontFamily: F, fontWeight: 600, fontSize: 24, color: WHITE }}>Nguồn: {d.tag}</div>
  </div>;
};


const SATMASK = "linear-gradient(180deg, transparent 0px, #000 260px, #000 calc(100% - 260px), transparent 100%), linear-gradient(90deg, transparent 0px, #000 300px, #000 calc(100% - 300px), transparent 100%)";
const MASKN = (e: number) => `linear-gradient(180deg, transparent 0px, #000 ${e}px, #000 calc(100% - ${e}px), transparent 100%), linear-gradient(90deg, transparent 0px, #000 ${e}px, #000 calc(100% - ${e}px), transparent 100%)`;
const mask = (m: string) => ({ WebkitMaskImage: m, maskImage: m, WebkitMaskComposite: "source-in", maskComposite: "intersect" } as React.CSSProperties);


const Lop: React.FC<{ n: keyof typeof D.lop; e: number; op?: number }> = ({ n, e, op = 1 }) => {
  const [left, top, w, h] = D.lop[n];
  return op <= 0 ? null : <Img src={staticFile(`cbds_ttlt/${n}.jpg`)} style={{ position: "absolute", left, top, width: w, height: h, maxWidth: "none", opacity: op, filter: "saturate(0.92) brightness(1.02)", ...(e ? mask(MASKN(e)) : {}) }} />;
};
const Defs: React.FC = () => (
  <defs>
    <filter id="lineGlow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="zoneGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5" /></filter>
    <filter id="cShadow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2.5" /></filter>
    <radialGradient id="beam" cx="0" cy="0.5" r="1"><stop offset="0" stopColor="#FFF6D8" stopOpacity="0.5" /><stop offset="1" stopColor="#FFF6D8" stopOpacity="0" /></radialGradient>
    <linearGradient id="tBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#8E979B" /><stop offset="0.22" stopColor="#E4E7E8" /><stop offset="0.5" stopColor="#FBFCFC" /><stop offset="0.78" stopColor="#D3D8DA" /><stop offset="1" stopColor="#859094" />
    </linearGradient>
    <linearGradient id="tGlass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#0C151B" /><stop offset="0.5" stopColor="#2E4654" /><stop offset="1" stopColor="#0C151B" />
    </linearGradient>
    <radialGradient id="tBeam" cx="0" cy="0.5" r="1">
      <stop offset="0" stopColor="#FFF6D8" stopOpacity="0.4" /><stop offset="1" stopColor="#FFF6D8" stopOpacity="0" />
    </radialGradient>
  </defs>
);
// xe con: thân trắng, đèn pha, vệt sáng phía sau
const Car: React.FC<{ r: Route; d: number; sw: number; scale?: number; color?: string }> = ({ r, d, sw, scale = 1, color = GREEN }) => {
  const q = sw * scale, L = 30 * q, Wd = 14 * q;
  const [x, y] = r.at(d), a = r.angle(d);
  return <g>
    <path d={r.path(Math.max(0, d - 260 * q), d)} fill="none" stroke={color} strokeOpacity={0.55} strokeWidth={7 * q} strokeLinecap="round" filter="url(#lineGlow)" />
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <path d={`M ${L / 2} ${-3 * q} L ${L / 2 + 60 * q} ${-16 * q} L ${L / 2 + 60 * q} ${16 * q} L ${L / 2} ${3 * q} Z`} fill="url(#beam)" />
      <rect x={-L / 2 + 3 * q} y={-Wd / 2 + 4 * q} width={L} height={Wd} rx={5 * q} fill="#000" opacity={0.5} filter="url(#cShadow)" />
      <rect x={-L / 2} y={-Wd / 2} width={L} height={Wd} rx={5 * q} fill="#F5F7F8" stroke="#22303A" strokeWidth={0.8 * q} />
      <rect x={-L / 2 + 8 * q} y={-Wd / 2 + 2 * q} width={13 * q} height={Wd - 4 * q} rx={2.5 * q} fill="#1C2C38" />
      <circle cx={L / 2 - 1.5 * q} cy={-Wd / 2 + 2.5 * q} r={1.6 * q} fill="#FFF3C0" /><circle cx={L / 2 - 1.5 * q} cy={Wd / 2 - 2.5 * q} r={1.6 * q} fill="#FFF3C0" />
    </g>
  </g>;
};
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
const PLANE = "M26 0 C25 -2 22 -3 18 -3 L4 -3 L-7 -24 L-12 -24 L-5 -3 L-17 -3 L-22 -10 L-25.5 -10 L-22.5 -1.6 L-26 0 L-22.5 1.6 L-25.5 10 L-22 10 L-17 3 L-5 3 L-12 24 L-7 24 L4 3 L18 3 C22 3 25 2 26 0 Z";

// máy bay hạ cánh theo trục đường băng thật (đoạn kết ban đêm)
const RW0: Pt = [4160, 1890], RW1: Pt = [4708, 1518];
const RWL = Math.hypot(RW1[0] - RW0[0], RW1[1] - RW0[1]), RWD: Pt = [(RW1[0] - RW0[0]) / RWL, (RW1[1] - RW0[1]) / RWL], RWA = (Math.atan2(RWD[1], RWD[0]) * 180) / Math.PI;
const Plane: React.FC<{ t0: number; t: number; sw: number }> = ({ t0, t, sw }) => {
  const q = (t - t0) / 3.4;
  if (q < 0 || q > 1) return null;
  const v = Math.min(1, q / 0.6), h = 1 - v, w = Math.max(0, (q - 0.6) / 0.4), s = q < 0.6 ? -1100 + 1180 * v : 80 + 340 * (1 - (1 - w) ** 2);
  const x = RW0[0] + RWD[0] * s, y = RW0[1] + RWD[1] * s, off = 46 * h * sw;
  return <g opacity={interpolate(q, [0, 0.12, 0.85, 1], [0, 1, 1, 0], clamp)}>
    <g transform={`translate(${x + off} ${y + off}) rotate(${RWA}) scale(${sw * 0.95})`}><path d={PLANE} fill="#000" opacity={0.5 - 0.25 * h} filter="url(#cShadow)" /></g>
    <g transform={`translate(${x} ${y}) rotate(${RWA}) scale(${sw * (1.05 + 0.75 * h)})`}>
      <circle r={30} fill="#fff" opacity={0.14} filter="url(#lineGlow)" /><path d={PLANE} fill="#F2F5F6" stroke="#2A3236" strokeWidth={0.8} />
      <circle cx={-6} cy={-12} r={1.6} fill="#FF5A5A" /><circle cx={-6} cy={12} r={1.6} fill="#5AFF8A" />
    </g>
  </g>;
};
// tuyến metro: trên cao vàng liền, đoạn ngầm xanh có gạch đứt
const Metro: React.FC<{ a?: number; b: number; sw: number; w?: number }> = ({ a = 0, b, sw, w = 1.7 }) => <>
  <RouteLine d={R.path(a, Math.min(b, D_NGAM))} sw={sw} color={GOLD} w={w} />
  {b > D_NGAM && <RouteLine d={R.path(Math.max(a, D_NGAM), b)} sw={sw} color={CYAN} w={w} dash />}
</>;

/* ---------- sơ đồ hợp đồng BT ---------- */
const BIEU = { von: "M12 2v20M17 6.5C17 4.6 14.8 3.5 12 3.5S7 4.8 7 7.2 9.2 10.8 12 11.5s5 1.9 5 4.5-2.2 4.5-5 4.5-5-1.2-5-3.2", tau: "M6 3h12a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM4 11h16M8 18l-2 3M16 18l2 3M8 14.5h.01M16 14.5h.01", dat: "M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3zM9 4v13M15 7v13", tien: "M2 6h20v12H2zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M5 9v.01M19 15v.01" };
const OBt: React.FC<{ x: number; y: number; w: number; icon: keyof typeof BIEU; t1: string; t2: string; c: string; k0: number; hoi?: number }> = ({ x, y, w, icon, t1, t2, c, k0, hoi = 0 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: 190, ...GLASS, borderRadius: 22, border: `3px solid ${hoi > 0 ? RED : c}`, opacity: k0, transform: `translateY(${(1 - k0) * 30}px) scale(${0.92 + 0.08 * k0})`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
    <svg width={62} height={62} viewBox="0 0 24 24" fill="none" stroke={hoi > 0 ? RED : c} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={BIEU[icon]} /></svg>
    <div style={{ fontFamily: F, fontWeight: 800, fontSize: 34, color: WHITE, lineHeight: 1.1, whiteSpace: "nowrap" }}>{t1}</div>
    <div style={{ fontFamily: F, fontWeight: 600, fontSize: 24, color: hoi > 0 ? RED : c, whiteSpace: "nowrap" }}>{hoi > 0 ? "Chưa chốt" : t2}</div>
  </div>
);
const SoDoBT: React.FC<{ t: number }> = ({ t }) => {
  if (t < 45.4 || t > 51.4) return null;
  const e = (a: number) => interpolate(t, [a, a + 0.4], [0, 1], { ...clamp, easing: ease }), ra = interpolate(t, [51.0, 51.35], [1, 0], clamp);
  const hoi = e(50.35), lac = t > 50.35 && t < 50.9 ? Math.sin((t - 50.35) * 46) * 7 * (1 - (t - 50.35) / 0.55) : 0;
  const mt = (d: string, a: number, c: string) => { const q = interpolate(t, [a, a + 0.5], [0, 1], { ...clamp, easing: inout }); return q > 0 && <g><path d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - q} fill="none" stroke={c} strokeWidth={6} strokeLinecap="round" markerEnd={q > 0.95 ? "url(#muiten)" : undefined} /></g>; };
  return <div style={{ position: "absolute", inset: 0, opacity: ra }}>
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      <defs><marker id="muiten" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke" /></marker></defs>
      {mt("M478 755 L588 755", 46.4, GOLD)}{mt("M290 995 C284 955 284 920 290 870", 48.2, GREEN)}{mt("M690 995 C660 930 540 925 420 872", 48.95, GREEN)}
    </svg>
    <OBt x={108} y={660} w={364} icon="von" t1="Nhà đầu tư" t2="Tự bỏ 100% vốn" c={GOLD} k0={e(45.7)} />
    <OBt x={608} y={660} w={364} icon="tau" t1="Xây metro" t2="Rồi bàn giao" c={GOLD} k0={e(46.75)} />
    <div style={{ transform: `translateX(${lac}px)` }}><OBt x={108} y={1000} w={406} icon="dat" t1="Quỹ đất" t2="Trả cho nhà đầu tư" c={GREEN} k0={e(48.0)} hoi={hoi} /></div>
    <OBt x={566} y={1000} w={406} icon="tien" t1="Ngân sách" t2="Trả kết hợp" c={GREEN} k0={e(48.75)} />
    {hoi > 0 && <div style={{ position: "absolute", left: 440, top: 1105, width: 96, height: 96, borderRadius: 48, background: RED, color: WHITE, fontFamily: F, fontWeight: 800, fontSize: 70, lineHeight: "92px", textAlign: "center", transform: `scale(${hoi})` }}>?</div>}
  </div>;
};
/* ---------- trục thời gian ---------- */
const MOC = [{ x: 0, t: "30/6/2026", s: "Mục tiêu cũ", c: RED, a: 59.7 }, { x: 0.5, t: "Quý I/2027", s: "Khởi công", c: GOLD, a: 60.5 }, { x: 1, t: "2030", s: "Hoàn thành", c: GREEN, a: 62.5 }];
const TrucTG: React.FC<{ t: number }> = ({ t }) => {
  if (t < 59.5 || t > 64.5) return null;
  const chay = interpolate(t, [59.8, 61.2, 62.4, 63.3], [0, 0.5, 0.5, 1], { ...clamp, easing: inout }), op = win(t, 59.5, 64.4, 0.3), L = 250, WW = 580;
  return <div style={{ position: "absolute", left: 0, top: 1180, width: W, height: 220, opacity: op }}>
    <div style={{ position: "absolute", left: 108, top: -40, width: 864, height: 230, ...GLASS, borderRadius: 24 }} />
    <div style={{ position: "absolute", left: L, top: 38, width: WW, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.22)" }} />
    <div style={{ position: "absolute", left: L, top: 38, width: WW * chay, height: 8, borderRadius: 4, background: `linear-gradient(90deg, ${RED}, ${GOLD} 60%, ${GREEN})` }} />
    {MOC.map((m) => { const q = interpolate(t, [m.a, m.a + 0.35], [0, 1], { ...clamp, easing: ease }); return <div key={m.t} style={{ position: "absolute", left: L + WW * m.x, top: 42, width: 0, opacity: q }}>
      <div style={{ position: "absolute", left: -17, top: -17, width: 34, height: 34, borderRadius: 17, background: m.c, border: "5px solid #0B1410", boxShadow: `0 0 0 3px ${m.c}` }} />
      <div style={{ position: "absolute", left: -110, width: 220, top: 30, textAlign: "center", fontFamily: F }}>
        <div style={{ position: "relative", display: "inline-block", fontWeight: 800, fontSize: 34, color: WHITE, whiteSpace: "nowrap" }}>{m.t}{m.x === 0 && <div style={{ position: "absolute", left: -4, right: -4, top: 24, height: 4, background: RED, transform: `scaleX(${interpolate(t, [60.0, 60.4], [0, 1], clamp)})` }} />}</div>
        <div style={{ fontWeight: 600, fontSize: 24, color: m.c }}>{m.s}</div>
      </div></div>; })}
  </div>;
};

export const CBDSMetroTTLT: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean; at?: number }> = ({ safeCheck = false, sfx = true, bare = false, noCredit = false, at }) => {
  const f0 = useCurrentFrame();
  const f = at ?? f0;
  useSafeCheck(safeCheck, f);
  const t = f / FPS;
  let bi = 0; BEATS.forEach((b, i) => { if (f >= startOf(b.k)) bi = i; });
  const beat = BEATS[bi];
  const lf = Math.max(0, f - startOf(beat.k));
  const cam = camAt(t);
  const tx = W / 2 - cam.cx * cam.s, ty = H / 2 - cam.cy * cam.s, sw = 1 / cam.s;

  const ve = interpolate(t, [0.0, 3.6], [0.12, 1], { ...clamp, easing: inout }) * R.total; // câu mở: tuyến tự vẽ
  const mo = interpolate(t, [10.6, 12, 34.3, 35.2, 53.3, 54.0, 59.6, 60.0], [1, 0.32, 0.32, 1, 1, 0.3, 0.3, 1], clamp);
  const d = trace(t), chay = t > 14.6 && t < 35.4;
  const m2 = interpolate(t, [13.3, 14.7], [0, 1], { ...clamp, easing: inout }), m2o = interpolate(t, [18.6, 20], [1, 0.45], clamp);
  const m6 = interpolate(t, [18.1, 19.3], [0, 1], { ...clamp, easing: inout }), m6o = interpolate(t, [20.4, 21.6], [1, 0.45], clamp);
  const v3 = interpolate(t, [21.9, 23.4], [0, 1], { ...clamp, easing: inout }) , v3o = interpolate(t, [25.6, 27], [1, 0.35], clamp);
  const phu = interpolate(t, [35.0, 36.0], [1, 0], clamp); // các tuyến phụ tắt khi về toàn cảnh
  const kmA = interpolate(t, [53.7, 55.0], [0, 1], { ...clamp, easing: inout }) * D_RANH, kmB = D_RANH + interpolate(t, [55.75, 57.2], [0, 1], { ...clamp, easing: inout }) * (R.total - D_RANH);
  const chia = interpolate(t, [53.5, 53.9, 59.6, 60.0], [0, 1, 1, 0], clamp);
  const bo = interpolate(t, [69.4, 70.6], [0, 1], { ...clamp, easing: inout }), boO = interpolate(t, [72.0, 72.6], [1, 0], clamp);
  const demOn = t > 72.0;
  const gaK = (i: number) => (t < 12 ? interpolate(t, [0.9 + i * 0.13, 1.2 + i * 0.13], [0, 1], clamp) : t < 34.6 ? 1 : interpolate(t, [35.5 + i * 0.12, 35.8 + i * 0.12], [0.35, 1], clamp));
  const docCur = DOCS.filter((q) => t > q.a && t < q.b);
  const docDim = Math.max(0, ...DOCS.map((q) => win(t, q.a, q.b, 0.35)));
  const lichDim = win(t, 4.6, 10.0, 0.4), btDim = win(t, 45.4, 51.4, 0.35);

  return (
    <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <Lop n="z12" e={0} />
        <Img src={staticFile("cbds_ttlt/z14.jpg")} style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, maxWidth: "none", filter: "saturate(0.92) brightness(1.02)", ...mask(SATMASK) }} />
        {cam.s > 0.5 && !demOn && <><Lop n="z15a" e={120} op={interpolate(cam.s, [0.5, 0.65], [0, 1], clamp)} /><Lop n="z15b" e={120} op={interpolate(cam.s, [0.5, 0.65], [0, 1], clamp)} /></>}
        {cam.s > 0.75 && !demOn && <>{(["z16a", "z16b", "z16c"] as const).map((n) => <Lop key={n} n={n} e={45} op={interpolate(cam.s, [0.75, 0.9], [0, 1], clamp)} />)}</>}
        {t > 71.7 && <div style={{ position: "absolute", left: D.lop.z12[0], top: D.lop.z12[1], width: D.lop.z12[2], height: D.lop.z12[3], background: "#0A0F1A", opacity: 0.88 * interpolate(t, [71.7, 72.4], [0, 1], clamp) }} />}
        <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, ...(demOn ? mask(MASKN(420)) : {}) }}><BanDoDem t={t} src="cbds_ttlt/dem.jpg" w={IW} h={IH} a={71.7} tam={R.at(0)} dai={1.6} /></div>
        <svg width={IW} height={IH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <Defs />
          {ZONES.map((z) => { const o = z.tat ? interpolate(t, [z.tat, z.tat + 0.6], [1, 0], clamp) : 1; return o > 0 && <g key={z.key} opacity={o}><ZoneShape z={z} t={t} sw={sw} /></g>; })}
          {phu > 0 && <g opacity={phu}>
            {m2 > 0 && <g opacity={m2o}><RouteLine d={M2.path(0, M2.total * m2)} sw={sw} color={GREEN} w={1.3} />{m2 < 1 && <Tip p={M2.at(M2.total * m2)} sw={sw} color={GREEN} />}</g>}
            {m6 > 0 && <g opacity={m6o}><RouteLine d={M6.path(M6.total * (1 - m6), M6.total)} sw={sw} color={VIOLET} w={1.3} />{m6 < 1 && <Tip p={M6.at(M6.total * (1 - m6))} sw={sw} color={VIOLET} />}</g>}
            {v3 > 0 && <g opacity={v3o}><RouteLine d={V3.path(0, V3.total * v3)} sw={sw} color={ORANGE} w={1.1} />{v3 < 1 && <Tip p={V3.at(V3.total * v3)} sw={sw} color={ORANGE} />}</g>}
          </g>}
          {mo > 0 && !demOn && <g opacity={mo}><Metro b={t < 4 ? ve : R.total} sw={sw} w={t > 11.5 && t < 34.6 ? 1.2 : 1.7} /></g>}
          {t < 3.6 && <Tip p={R.at(ve)} sw={sw} color={GOLD} />}
          {chay && <g opacity={interpolate(t, [34.7, 35.4], [1, 0], clamp)}><Metro b={d} sw={sw} w={2} /></g>}
          {chia > 0 && <g opacity={chia}><RouteLine d={R.path(0, kmA)} sw={sw} color={CYAN} w={2.4} /><RouteLine d={R.path(D_RANH, kmB)} sw={sw} color={GOLD} w={2.4} />
            {kmA < D_RANH && kmA > 0 && <Tip p={R.at(kmA)} sw={sw} color={CYAN} />}{kmB > D_RANH && kmB < R.total && <Tip p={R.at(kmB)} sw={sw} color={GOLD} />}</g>}
          {bo > 0 && boO > 0 && <g opacity={boO}><RouteLine d={BO.path(0, BO.total * bo)} sw={sw} color={ORANGE} w={1.7} />
            {[0, 0.17, 0.34, 0.51, 0.68, 0.85].map((q) => { const x = (q * BO.total + (t - 69.4) * 420) % BO.total; return x < BO.total * bo && <Car key={q} r={BO} d={x} sw={sw} scale={1.25} color={ORANGE} />; })}</g>}
          {demOn && <g opacity={interpolate(t, [72.0, 72.6], [0, 1], clamp)}><Metro b={R.total} sw={sw} w={2} /></g>}
          {/* ga giai đoạn 1 */}
          {!(t > 40.8 && t < 51.2) && GA.map((g, i) => { const q = gaK(i), pop = t > 34.6 && t < 38 ? 1 + 0.9 * Math.max(0, 1 - Math.abs(t - (35.75 + i * 0.12)) / 0.22) : 1, r = (t > 12 && t < 34.6 ? 6.5 : 5.2) * sw * pop; return q > 0 && <g key={g.n} opacity={q}><circle cx={g.p[0]} cy={g.p[1]} r={r} fill="#fff" stroke={g.d > D_NGAM ? "#0E6C86" : "#5B4300"} strokeWidth={2.2 * sw} /></g>; })}
          {t > 12.0 && t < 14.6 && <Pin at={R.at(0)} sw={sw} lf={f} color={GOLD} />}
          {t > 52.4 && t < 54.4 && <Pin at={R.at(D_RANH)} sw={sw} lf={f} color={ORANGE} />}
          {t > 31.4 && t < 33.6 && <Pin at={R.at(D_LT)} sw={sw} lf={f} color={CYAN} />}
          {chay && <g opacity={interpolate(t, [14.6, 14.9, 34.6, 35.2], [0, 1, 1, 0], clamp)}><Train r={R} d={Math.max(150 * sw, d)} sw={sw} ngam={d > D_NGAM} scale={1.35} /></g>}
          {/* tàu chạy hai đầu ở toàn cảnh */}
          {((t > 36 && t < 40.8) || (t > 60.2 && t < 64.3)) && [0.1, 0.45, 0.8].map((q) => { const x = (q * R.total + Math.max(0, t - (t > 50 ? 60.2 : 36)) * 260) % R.total; return <Train key={q} r={R} d={x} sw={sw} ngam={x > D_NGAM} scale={0.8} />; })}
          {demOn && [0, 0.24, 0.48, 0.72].map((q) => { const x = (q * R.total + (t - 72) * 430) % R.total; return <Train key={q} r={R} d={x} sw={sw} ngam={x > D_NGAM} scale={1.2} />; })}
          {demOn && [74.3, 77.4, 80.6].map((q) => <Plane key={q} t0={q} t={t} sw={sw} />)}
        </svg>
        {!bare && <>
          {ZONES.flatMap((z) => z.wins.filter((w) => w.name && t > w.a && t < w.b).map((w) => ({ z, w }))).map(({ z, w }, i) => {
            const a = win(t, w.a + 0.3, w.b, 0.4);
            if (a <= 0) return null;
            const kk = interpolate(t, [w.a + 0.3, w.a + 1.1], [0, 1], { ...clamp, easing: ease }), pin = 1 / cam.s;
            const zw = w.name!.length * 22 + 56, [wx, wy] = zoneAnchor(z, t, zw, pin);
            return <div key={"z" + i} style={{ position: "absolute", left: wx, top: wy, width: 0, height: 0, transform: `scale(${pin})`, transformOrigin: "0 0", opacity: a }}>
              <div style={{ position: "absolute", left: 0, top: z.key === "sanbay" ? -150 : z.key === "nhontrach" ? 60 : -30, transform: `translateX(-50%) translateY(${(1 - kk) * 10}px) scale(${0.94 + 0.06 * kk})`, ...GLASS, borderRadius: 14, borderTop: `2px solid ${z.color}`, padding: "10px 24px 12px" }}>
                <div style={{ fontFamily: F, fontWeight: 700, fontSize: 26, letterSpacing: 2 + 2 * kk, color: WHITE, textTransform: "uppercase", whiteSpace: "nowrap" }}>{w.name}</div>
              </div>
            </div>;
          })}
          {LABELS.map((L, i) => {
            const a = interpolate(t, [L.a, L.a + 0.25, L.b - 0.35, L.b], [0, 1, 1, 0], clamp);
            if (a <= 0) return null;
            const kk = interpolate(t, [L.a, L.a + 0.9], [0, 1], { ...clamp, easing: ease }), pin = 1 / cam.s;
            const [sx, sy] = camScr(L.at, L.a + 0.4), wpx = lblW(L.t, L.k), hpx = L.k ? 84 : 62, lpx = 58;
            const right = sx + wpx < SAFE.r - 8 ? true : sx - wpx > SAFE.l + 8 ? false : sx < W / 2, upward = !L.down && sy - lpx - hpx > 600;
            const cx = L.at[0] * cam.s + tx, cy = L.at[1] * cam.s + ty, bx = right ? cx + wpx / 2 : cx - wpx / 2, by = upward ? cy - lpx - hpx / 2 : cy + lpx + hpx / 2;
            const fa = a * inSafe(bx, by + hpx / 2, wpx / 2 + 6, hpx);
            return fa <= 0.01 ? null : <Callout key={i} at={L.at} title={L.t} kicker={L.k} color={L.c} a={fa} k={kk} right={right} upward={upward} pin={pin} />;
          })}
        </>}
      </div>

      {!bare && <>
        <AbsoluteFill style={{ background: "#05080A", opacity: 0.62 * Math.max(docDim, lichDim, btDim) }} />
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,10,12,0.8) 0%, rgba(4,10,12,0.62) 20%, rgba(4,10,12,0) 36%, rgba(4,10,12,0) 66%, rgba(4,10,12,0.5) 77%, rgba(4,10,12,0.62) 100%)" }} />
        <ToLich t={t} a={5.35} b={9.7} ngay="30" thang="Tháng 6/2026" at={[540, 975]} rong={600} />
        <ConDau t={t} a={8.95} b={9.7} chu="CHƯA KHỞI CÔNG" at={[540, 1246]} co={58} />
        <SoDoBT t={t} />
        <TrucTG t={t} />
        {docCur.map((q) => <DocCard key={q.a} d={q} t={t} last />)}
        {t > 51.9 && t < 57.6 && [{ z: "TP.HCM", c: CYAN, a: 52.0, r: false }, { z: "TP Đồng Nai", c: GOLD, a: 52.75, r: true }].map((q) => {
          const o = interpolate(t, [q.a, q.a + 0.35, 57.2, 57.5], [0, 1, 1, 0], clamp);
          return <div key={q.z} style={{ position: "absolute", top: q.r ? 690 : 1180, ...(q.r ? { right: W - SAFE.r } : { left: SAFE.l }), ...GLASS, borderRadius: 14, borderTop: `3px solid ${q.c}`, padding: "10px 24px 12px", opacity: o, transform: `translateY(${(1 - o) * 14}px)`, fontFamily: F, fontWeight: 800, fontSize: 32, color: q.c }}>{q.z}</div>;
        })}

        {!docCur.length && !beat.head && <div style={{ position: "absolute", left: 108, top: 170, width: 864, display: "flex", columnGap: 26, fontFamily: F, fontWeight: 700, fontSize: 24, color: WHITE, textShadow: shadow }}>
          {([[GOLD, "Trên cao"], [CYAN, "Đi ngầm"], ...(t > 13.3 && t < 35 ? [[GREEN, "Metro số 2"]] : []), ...(t > 18 && t < 35 ? [[VIOLET, "Metro số 6"]] : [])] as [string, string][]).map(([c, n]) => <span key={n}><span style={{ display: "inline-block", width: 32, height: 8, background: c, verticalAlign: "middle", marginRight: 9 }} />{n}</span>)}
        </div>}

        {beat.head && (() => {
          const a = bi <= 1 || beat.k === "cta" ? 1 : prog(lf, 0, 8);
          return <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, textShadow: shadow }}>
            <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 2, color: GOLD, whiteSpace: "nowrap" }}>{beat.head.kicker}</div>
            <div style={{ fontFamily: F, fontWeight: 800, fontSize: 98, lineHeight: 1.08, letterSpacing: -2, color: WHITE, whiteSpace: "nowrap", marginTop: 10 }}>{beat.head.h1}</div>
            <div style={{ fontFamily: F, fontWeight: 800, fontSize: 62, lineHeight: 1.15, letterSpacing: -1, color: GOLD, whiteSpace: "nowrap" }}>{beat.head.h2}</div>
          </div>;
        })()}
        {beat.info && (() => {
          const a = prog(lf, 2, 9), col = beat.info.color ?? WHITE;
          return <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 24}px)` }}>
            {beat.info.tag && <div style={{ display: "inline-block", fontFamily: F, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: DARK, background: col, borderRadius: 10, padding: "6px 16px" }}>{beat.info.tag}</div>}
            <div style={{ fontFamily: F, fontWeight: 800, fontSize: 64, lineHeight: 1.12, letterSpacing: -1, color: WHITE, marginTop: 14, textShadow: shadow }}>{beat.info.t}</div>
            {beat.info.sub && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 33, lineHeight: 1.25, color: "rgba(255,255,255,0.94)", marginTop: 6, textShadow: shadow }}>{beat.info.sub}</div>}
          </div>;
        })()}
        {beat.cards && <div style={{ position: "absolute", left: 108, top: 240, width: 864, display: "flex", gap: 16 }}>
          {beat.cards.map((c, i) => {
            const a = c.at !== undefined ? prog(f, Math.round(c.at * FPS), 9) : prog(lf, 4 + i * 10, 10);
            return <div key={i} style={{ flex: 1, minWidth: 0, background: "rgba(10,18,14,0.8)", border: `3px solid ${c.color ?? GOLD}`, borderRadius: 22, padding: "18px 22px", opacity: a, transform: `translateY(${(1 - a) * 30}px) scale(${0.9 + 0.1 * a})` }}>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: 60, lineHeight: 1.05, letterSpacing: -1, color: c.color ?? GOLD, whiteSpace: "nowrap" }}>{c.big}</div>
              <div style={{ fontFamily: F, fontWeight: 600, fontSize: 27, lineHeight: 1.2, color: WHITE, marginTop: 8 }}>{c.small}</div>
            </div>;
          })}
        </div>}
        {(() => {
          let ci = 0; beat.cap.forEach((c, i) => { if (t >= c[0]) ci = i; });
          const k0 = bi === 0 && ci === 0 ? 1 : prog(f - Math.round(beat.cap[ci][0] * FPS), 0, 5);
          return <div style={{ position: "absolute", left: 108, top: 1440, width: 864, display: "flex", justifyContent: "center" }}>
            <div style={{ fontFamily: F, fontWeight: 800, fontSize: 52, lineHeight: 1.22, color: WHITE, textAlign: "center", textWrap: "balance", textShadow: shadow, opacity: k0, transform: `translateY(${(1 - k0) * 12}px)` }}><Rich t={beat.cap[ci][1]} /></div>
          </div>;
        })()}
        {beat.k === "cta" && <div style={{ position: "absolute", left: 108, top: 1595, width: 864, display: "flex", justifyContent: "center", opacity: prog(lf, 20, 10) }}>
          <div style={{ fontFamily: F, fontWeight: 800, fontSize: 42, color: DARK, background: GOLD, borderRadius: 60, padding: "16px 36px" }}>Theo dõi @chuyen..bds</div>
        </div>}
        <div style={{ position: "absolute", left: 108, top: 1712, width: 864, textAlign: "center", fontFamily: F, fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.82)", textShadow: shadow }}>{demOn ? "Minh họa. Hướng tuyến theo phương án nghiên cứu" : "Hướng tuyến, vị trí ga theo phương án nghiên cứu, có thể điều chỉnh"}</div>
      </>}
      {!noCredit && <div data-nosafe style={{ position: "absolute", left: 0, top: 1884, width: W, textAlign: "center", fontFamily: F, fontWeight: 500, fontSize: 17, color: "rgba(255,255,255,0.7)" }}>Nguồn: Dân trí, Thanh Niên</div>}

      {!bare && <Audio src={staticFile("cbds_ttlt/voice.wav")} />}
      {sfx && !bare && <>
        {BEATS.map((b, i) => <Sequence key={b.k} from={Math.max(0, startOf(b.k) - (i > 0 && b.big ? 6 : 0))} durationInFrames={40}><Audio src={staticFile(`audio/cs_cut/${i === 0 ? "hit" : b.big ? "swoosh" : b.cards ? "snap" : "tick"}.wav`)} volume={0.6} /></Sequence>)}
        {[...DOCS.map((q) => q.a), 5.35].map((q) => <Sequence key={"d" + q} from={Math.round(q * FPS)} durationInFrames={40}><Audio src={staticFile("audio/cs_foley/paper_slide.wav")} volume={0.7} /></Sequence>)}
        <Sequence from={Math.round(8.95 * FPS)} durationInFrames={40}><Audio src={staticFile("audio/cs_foley/desk_thock.wav")} volume={1} /></Sequence>
        {DOCS.flatMap((q) => q.marks).map((m) => <Sequence key={"m" + m[4]} from={Math.round(m[4] * FPS)} durationInFrames={14}><Audio src={staticFile("audio/cs_foley/pencil.wav")} volume={0.45} /></Sequence>)}
        {[45.7, 46.75, 48.0, 48.75, 52.0, 52.75, 60.5, 62.5].map((q) => <Sequence key={"s" + q} from={Math.round(q * FPS)} durationInFrames={20}><Audio src={staticFile("audio/cs_cut/snap.wav")} volume={0.45} /></Sequence>)}
        <Sequence from={Math.round(50.35 * FPS)} durationInFrames={40}><Audio src={staticFile("audio/cs_cut/low_hit.wav")} volume={0.6} /></Sequence>
        {[...LABELS.map((L) => L.a), ...ZONES.flatMap((z) => z.wins.filter((w) => w.name).map((w) => w.a))].map((q, i) => <Sequence key={"l" + i} from={Math.round(q * FPS)} durationInFrames={20}><Audio src={staticFile("audio/cs_cut/tick.wav")} volume={0.35} /></Sequence>)}
      </>}
    </AbsoluteFill>
  );
};
