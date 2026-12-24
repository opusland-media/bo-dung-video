import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { CumChu, DayThe, MAU, useChuSan } from "../components/CumChu";
import { ConDau, ToLich } from "../components/BanDoFX";
import { BanDo3D, But3D, Cam3, ORieng, chieu, mayBay, nhaGa, oTo, toaTau, xeLon } from "../components/BanDo3D";
import { TTLT_TIMING } from "./CBDSMetroTTLTTiming";
import { TTLT as D } from "./CBDSMetroTTLTData";
import NHA from "./CBDSMetroTTLTNha.json";
import O3D from "./CBDSMetroTTLTO3D.json";

/**
 * Chuyện BĐS: "Metro Thủ Thiêm – Long Thành: sao chưa khởi công?" (dọc 1080×1920). Kịch bản: docs/kich-ban/10-metro-thu-thiem-long-thanh.md.
 * Bản 2 (24/12/2026): bản đồ 3D thật (BanDo3D), máy quay nghiêng, bám tàu; xuất phải có --gl=swangle, ô ảnh tải bằng tools/tai-o-3d.py.
 * Nền Mapbox z12 → z17; toạ độ px theo ảnh z14. Tàu chạy theo hướng tuyến đang nghiên cứu (OpenStreetMap, đối chiếu bản đồ Dân trí 23/12/2026).
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff", GREEN = "#34E3A6", ORANGE = "#FF9F43", VIOLET = "#C9A2FF", RED = "#FF6B5E";
const FPS = 30, W = 1080, H = 1920;
const IW = 5359, IH = 3913; // Mapbox z14
const SAFE = { l: 108, r: 972, t: 150, b: 1770 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1);
const inout = Easing.bezier(0.45, 0, 0.55, 1);
export const prog = (f: number, a: number, d: number) => interpolate(f, [a, a + d], [0, 1], { ...clamp, easing: ease });
export const win = (t: number, a: number, b: number, k = 0.5) => { k = Math.min(k, (b - a) / 2.05); return interpolate(t, [a, a + k, b - k, b], [0, 1, 1, 0], clamp); };

export type Pt = [number, number];
export const P = (L: readonly (readonly number[])[]) => L as unknown as Pt[];

/* ---------- hình học tuyến ---------- */
export const mkRoute = (PTS: Pt[]) => {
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
export const centroid = (L: Pt[]): Pt => { let x = 0, y = 0; L.forEach((p) => { x += p[0]; y += p[1]; }); return [x / L.length, y / L.length]; };
/* ---------- khoanh vùng: viền vẽ dần + sáng khi được nhắc; đã khoanh thì GIỮ NGUYÊN ---------- */
export type Win = { a: number; b: number; name?: string; sub?: string };
export type Zone = { key: string; ring: Pt[]; color: string; short: string; wins: Win[] };
const zoneActive = (z: Zone, t: number) => Math.max(0, ...z.wins.map((w) => win(t, w.a, w.b, 0.5)));

/* ---------- thẻ ghim trên bản đồ ---------- */
export const GLASS = { background: MAU.bac.the, border: `2px solid ${MAU.bac.vien}`, boxShadow: "0 10px 28px rgba(0,0,0,0.5)" } as const;
export const lblW = (title: string, kicker?: string) => Math.max(title.length * 16.5, (kicker ?? "").length * 12.5) + 44;
export const Callout: React.FC<{ at: Pt; title: string; kicker?: string; color: string; a: number; k: number; right: boolean; upward: boolean; pin: number }> = ({ at, title, kicker, color, a, k, right, upward, pin }) => {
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
      ...GLASS, [right ? "borderLeft" : "borderRight"]: `3px solid ${color}`, padding: "9px 18px 11px",
      whiteSpace: "nowrap", textAlign: right ? "left" : "right", opacity: ck, transform: `scale(${0.94 + 0.06 * ck})`,
      transformOrigin: `${right ? "left" : "right"} ${upward ? "bottom" : "top"}`,
      clipPath: right ? `inset(0 ${100 - ck * 100}% 0 0)` : `inset(0 0 0 ${100 - ck * 100}%)` }}>
      {kicker && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 16, letterSpacing: 2.5, color, textTransform: "uppercase", marginBottom: 3 }}>{kicker}</div>}
      <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, color: WHITE, lineHeight: 1.15 }}>{title}</div>
    </div>
  </div>;
};
export const inSafe = (sx: number, sy: number, hw: number, h: number) => Math.max(0, Math.min(1,
  (sx - hw - SAFE.l) / 24, (SAFE.r - sx - hw) / 24, (sy - h - 470) / 24, (1425 - sy) / 24));

export const useSafeCheck = (on: boolean, f: number) => {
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
export const shadow = "0 0 3px rgba(0,0,0,.75), 0 0 12px rgba(0,0,0,.6), 0 2px 24px rgba(0,0,0,.55)";

/* ---------- nhịp thời gian: toàn bộ mốc trong file tính theo giọng bản 1 ("giờ gốc"); moc đổi sang giọng thật ---------- */
const MOC_GIONG = TTLT_TIMING.moc as unknown as [number, number][];
export const don = (M: number[][], v: number, a: 0 | 1) => { // nội suy bậc ba đơn điệu cho máy quay không giật khi đổi giọng
  const n = M.length, X = M.map((m) => m[a]), Y = M.map((m) => m[1 - a]);
  if (v <= X[0]) return Y[0] + v - X[0]; if (v >= X[n - 1]) return Y[n - 1] + v - X[n - 1];
  const dl = (j: number) => (Y[j + 1] - Y[j]) / (X[j + 1] - X[j]), m = (j: number) => { if (j === 0) return dl(0); if (j === n - 1) return dl(n - 2); const p = dl(j - 1), q = dl(j); return p * q <= 0 ? 0 : (2 * p * q) / (p + q); };
  let i = 0; while (X[i + 1] < v) i++;
  const h = X[i + 1] - X[i], u = (v - X[i]) / h;
  return (2 * u ** 3 - 3 * u ** 2 + 1) * Y[i] + (u ** 3 - 2 * u ** 2 + u) * h * m(i) + (-2 * u ** 3 + 3 * u ** 2) * Y[i + 1] + (u ** 3 - u ** 2) * h * m(i + 1);
};
const gocTu = (that: number) => don(MOC_GIONG, that, 1);
const thatTu = (g: number) => { let lo = 0, hi = TTLT_TIMING.total + 2; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (gocTu(m) < g) lo = m; else hi = m; } return Math.max(0, (lo + hi) / 2); };
export const herm = (K: number[][], t: number) => {
  const n = K.length; if (t <= K[0][0]) return K[0].slice(1); if (t >= K[n - 1][0]) return K[n - 1].slice(1);
  let i = 0; while (K[i + 1][0] < t) i++;
  const k0 = K[Math.max(0, i - 1)], k1 = K[i], k2 = K[i + 1], k3 = K[Math.min(n - 1, i + 2)], h = k2[0] - k1[0], u = (t - k1[0]) / h;
  return k1.slice(1).map((_, a) => { const j = a + 1, m1 = i === 0 ? 0 : ((k2[j] - k0[j]) / (k2[0] - k0[0])) * h * 0.85, m2 = i + 2 >= n ? 0 : ((k3[j] - k1[j]) / (k3[0] - k1[0])) * h * 0.85; return (2 * u ** 3 - 3 * u ** 2 + 1) * k1[j] + (u ** 3 - 2 * u ** 2 + u) * m1 + (-2 * u ** 3 + 3 * u ** 2) * k2[j] + (u ** 3 - u ** 2) * m2; });
};

const T = TTLT_TIMING.starts;
const END = 84.4; // hết video theo giờ gốc
export const CBDS_TTLT_FRAMES = Math.round((TTLT_TIMING.total + 1.4) * FPS);

/* ---------- hình học ---------- */
// bo tròn khúc cua (cắt góc tối đa 34 px mỗi lần)
export const bo3 = (L: Pt[], n = 3): Pt[] => { for (let v = 0; v < n; v++) { const o: Pt[] = [L[0]]; for (let i = 1; i < L.length - 1; i++) { const p = L[i], c = (q: Pt): Pt => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = Math.min(0.3, 34 / 2 ** v / l); return [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]; }; o.push(c(L[i - 1]), c(L[i + 1])); } o.push(L[L.length - 1]); L = o; } return L; };
// làm mềm đường cao tốc: trung bình trượt để mặt đường rộng không bị gãy ở khúc cua
const muot = (L: Pt[], r: number): Pt[] => { const m = mkRoute(L), n = Math.ceil(m.total / 10); return Array.from({ length: n + 1 }, (_, i): Pt => { const d = (i / n) * m.total, e = Math.min(r, d, m.total - d); let x = 0, y = 0; for (let k0 = -6; k0 <= 6; k0++) { const p = m.at(d + (k0 / 6) * e); x += p[0]; y += p[1]; } return [x / 13, y / 13]; }); };
const R = mkRoute(bo3(P(D.tl))), M2 = mkRoute(P(D.m2)), M6 = mkRoute(P(D.m6)), V3 = mkRoute(P(D.vd3)), BO = mkRoute(muot(P(D.bo), 55));
const KM = 106.52; // px mỗi km trên ảnh z14 ở vĩ độ 10,77
const km = (v: number) => R.at(v * KM);
const D_NGAM = 34.9 * KM, D_RANH = 11.8 * KM, D_LT = 39.8 * KM; // xuống ngầm sát ranh sân bay (Thanh Niên 5/6/2026); ranh TP.HCM – Đồng Nai trên sông Đồng Nai
const GA = (D.ga as unknown as [string, number, number][]).map(([n, x, y]) => ({ n, p: [x, y] as Pt, d: R.distOf([x, y]) }));
const ga = (n: string) => GA.find((g) => g.n === n)!;
const Z = Object.fromEntries(Object.entries(D.zones).map(([k0, v]) => [k0, P(v)])) as Record<keyof typeof D.zones, Pt[]>;
// tàu chạy theo lời đọc [giây, km]
const DK: [number, number][] = [[14.5, 0.45], [15.2, 0.8], [16.6, 2.4], [17.7, 6.5], [18.4, 6.95], [19.7, 7.2], [20.5, 8.1], [21.6, 10.0], [23.4, 11.4], [25.0, 13.4], [26.4, 17.0], [27.5, 20.6], [28.6, 26.5], [29.5, 32.0], [30.6, 34.9], [32.2, 39.4], [33.0, 40.4], [34.6, R.total / KM - 0.3]];
const trace = (t: number) => don(DK, Math.max(14.5, Math.min(34.6, t)), 0) * KM;

/* ---------- chủ thể máy quay bám theo ở từng đoạn ---------- */
const dMo = (t: number) => interpolate(t, [0.0, 3.7], [0.1, 1], { ...clamp, easing: Easing.bezier(0.35, 0, 0.6, 1) }) * R.total; // câu mở: tuyến tự mọc
const kmA = (t: number) => interpolate(t, [53.6, 55.2], [0, 1], { ...clamp, easing: inout }) * D_RANH;
const kmB = (t: number) => D_RANH + interpolate(t, [55.75, 57.5], [0, 1], { ...clamp, easing: inout }) * (R.total - D_RANH);
const dXay = (t: number) => interpolate(t, [59.6, 64.4], [8.6, 15.6]) * KM; // cầu cạn xây tới đâu
const dXe = (t: number) => 2660 + (t - 69.2) * 168;
const dBay = (t: number) => interpolate(t, [72.3, 75.6], [0, 39.8], { ...clamp, easing: Easing.bezier(0.4, 0, 0.5, 1) }) * KM;
const chuThe = (t: number): Pt => (t < 7 ? R.at(dMo(t)) : t < 45 ? R.at(trace(t)) : t < 58.4 ? R.at(t < 55.5 ? kmA(t) : kmB(t)) : t < 67 ? R.at(dXay(t)) : t < 72.2 ? BO.at(dXe(t)) : R.at(dBay(t)));

/* ---------- máy quay [giây, điểm nhìn, tỉ lệ (px màn hình / px z14), độ nghiêng, hướng nhìn (0 = bắc, 90 = đông), bám chủ thể 0–1] ---------- */
type K = number[];
const k = (t: number, c: Pt, s: number, tilt: number, head: number, bam = 0): K => [t, c[0], c[1], Math.log(s), tilt, head, bam];
const SB: Pt = [4440, 1860];
const KEYS: K[] = [
  k(0, km(4.6), 1.5, 62, 64, 1), k(1.9, km(22), 0.72, 61, 82, 1), k(3.5, km(42), 0.8, 58, 62, 0.6), k(4.7, SB, 0.62, 53, 52),
  k(9.5, SB, 0.8, 58, 20), k(10.6, [2850, 1900], 0.27, 42, 40), k(11.8, [560, 1850], 2.5, 63, 44), k(13.4, [735, 1790], 2.3, 63, 58), k(14.6, km(0.3), 1.9, 61, 60, 0.7),
  k(15.6, km(1.2), 1.9, 61, 54, 1), k(17.1, km(4.5), 1.55, 60, 60, 1), k(17.9, km(6.7), 1.7, 58, 54, 1), k(19.2, [400, 1440], 0.42, 47, 30), k(20.4, km(8), 1.35, 56, 72, 1),
  k(21.5, km(9.9), 1.6, 59, 102, 1), k(23.2, km(11.2), 1.6, 60, 128, 1), k(24.6, km(12.9), 1.65, 60, 130, 1), k(26.2, km(16.4), 1.3, 58, 114, 1), k(27.7, km(21), 0.9, 54, 96, 1), k(29.2, km(30), 1.35, 58, 90, 1),
  k(30.6, km(34.9), 1.9, 60, 70, 1), k(32.0, SB, 0.95, 56, 54, 0.4), k(33.2, km(41), 1.45, 58, 40, 1), k(34.6, km(45), 1.4, 57, 34, 1),
  k(36.4, [3000, 1980], 0.36, 57, 42), k(37.7, [2760, 2110], 0.5, 59, 54), k(40.7, [3380, 2265], 1.3, 62, 72), k(42.3, [1190, 1640], 0.9, 58, 60), k(45.5, [1080, 1680], 1.4, 58, 40), k(51.1, [1010, 1700], 1.9, 60, 4),
  k(52.5, km(11.8), 0.8, 48, 36), k(53.7, [1560, 1720], 0.72, 52, 66, 0.2), k(55.2, km(11.2), 0.95, 57, 104, 0.8), k(56.6, km(26), 0.62, 58, 84, 0.8), k(57.7, SB, 0.7, 56, 60, 0.3),
  k(59.5, km(8.8), 1.3, 60, 92, 0.8), k(61.0, km(10.4), 1.8, 60, 108, 1), k(64.1, km(15), 1.65, 60, 130, 1), k(65.5, SB, 0.75, 55, 72), k(69.1, SB, 1.0, 58, 34),
  k(70.2, BO.at(2830), 3.6, 61, 84, 1), k(71.8, BO.at(3090), 3.2, 62, 98, 1), k(72.8, km(0.8), 0.95, 60, 70, 1), k(74.2, km(17), 0.66, 60, 92, 1), k(75.7, SB, 0.95, 60, 56, 0.4),
  k(79.6, SB, 1.35, 60, 30), k(END, SB, 1.75, 61, 4),
];
const camAt = (t: number): Cam3 => { const [x, y, ls, tilt, head, b] = herm(KEYS, t), q = chuThe(t), m = Math.max(0, Math.min(1, b)); return { cx: x + (q[0] - x) * m, cy: y + (q[1] - y) * m, s: Math.exp(ls), tilt: Math.max(30, Math.min(64, tilt)), head }; };

/* ---------- khoanh vùng ---------- */
const ZONES: (Zone & { tat?: number })[] = [
  { key: "sanbay", ring: Z.sanbay, color: ORANGE, short: "Sân bay Long Thành", wins: [{ a: 3.3, b: 5.0, name: "Sân bay Long Thành" }, { a: 31.7, b: 34.2, name: "Sân bay Long Thành" }, { a: 64.3, b: 72 }, { a: 74.9, b: 78 }] },
  { key: "binhtrung", ring: Z.binhtrung, color: GREEN, short: "P. Bình Trưng", wins: [{ a: 15.8, b: 17.4, name: "Phường Bình Trưng" }] },
  { key: "tsn", ring: Z.tsn, color: VIOLET, short: "Tân Sơn Nhất", wins: [{ a: 18.4, b: 19.9, name: "Sân bay Tân Sơn Nhất" }] },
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

const LABELS: { at: Pt; t: string; c: string; a: number; b: number; k?: string; down?: boolean; cao?: boolean }[] = [
  { at: R.at(0), cao: true, t: "Thủ Thiêm", c: GREEN, a: 2.6, b: 5.0, k: "TP.HCM" },
  { at: R.at(0), cao: true, t: "Ga Thủ Thiêm", c: GOLD, a: 12.4, b: 15.0, k: "Điểm đầu" },
  { at: M2.at(0), t: "Bến Thành", c: GREEN, a: 14.0, b: 15.9, k: "Metro số 2", down: true },
  { at: ga("Phú Hữu").p, cao: true, t: "Ga Phú Hữu", c: GOLD, a: 17.3, b: 20.3 },
  { at: V3.at(V3.distOf(km(10.9))), t: "Vành đai 3", c: ORANGE, a: 22.4, b: 24.0 },
  { at: V3.at(V3.distOf(km(12.4))), t: "Cầu Nhơn Trạch", c: ORANGE, a: 24.3, b: 26.0, down: true },
  { at: km(19.6), t: "Đường 25B", c: WHITE, a: 26.8, b: 28.5, down: true },
  { at: km(32.4), t: "Quốc lộ 51", c: WHITE, a: 29.15, b: 30.9 },
  { at: R.at(D_LT), t: "Ga Long Thành 1", c: CYAN, a: 31.35, b: 33.5, k: "Ga ngầm", down: true },
  { at: R.at(R.total), t: "Depot Cẩm Đường", c: GOLD, a: 33.7, b: 35.3, k: "Điểm cuối", down: true },
  { at: R.at(D_LT), t: "Nhà ga sân bay", c: CYAN, a: 75.0, b: 78.0, k: "Tới thẳng", down: true },
];

/* ---------- cụm chữ bạc 3D (giờ gốc): [dòng trên], chữ khối, dòng dưới; gon = nhường chỗ cho ảnh báo ---------- */
export type Cum = { tren: [string, number][]; khoi: string; tk: number; manh?: string; tm?: number; tay?: string; tt?: number; gon?: boolean };
const CUM: Cum[] = [
  { tren: [["Thủ Thiêm", -2], ["ra Long Thành hơn", -2]], khoi: "46 KM METRO", tk: -1.2, manh: "qua", tm: 0.9, tay: "18 nhà ga", tt: 1.2 },
  { tren: [["Từng đặt", 4.55], ["mục tiêu", 4.8]], khoi: "KHỞI CÔNG", tk: 5.0, manh: "trước ngày", tm: 5.6, tay: "30/6", tt: 5.95 },
  { tren: [["Vì sao?", 9.75], ["Và tuyến chạy", 10.55]], khoi: "QUA ĐÂU?", tk: 10.9 },
  { tren: [["Bắt đầu", 11.9], ["từ ga", 12.2]], khoi: "THỦ THIÊM", tk: 12.45, manh: "nơi gặp", tm: 13.25, tay: "metro số 2", tt: 13.5 },
  { tren: [["Đoạn TP.HCM", 15.05], ["tàu chạy", 15.15]], khoi: "TRÊN CAO", tk: 15.35, manh: "qua phường", tm: 15.85, tay: "Bình Trưng", tt: 16.0 },
  { tren: [["Tới ga Phú Hữu", 17.1], ["gặp", 17.8]], khoi: "METRO SỐ 6", tk: 18.0, manh: "đi sân bay", tm: 18.75, tay: "Tân Sơn Nhất", tt: 18.95 },
  { tren: [["Qua Long Trường", 20.15], ["tuyến rẽ", 21.0]], khoi: "XUỐNG PHÍA NAM", tk: 21.15 },
  { tren: [["Bám Vành đai 3", 22.25], ["vượt", 23.3]], khoi: "SÔNG ĐỒNG NAI", tk: 23.4, manh: "cạnh cầu", tm: 24.0, tay: "Nhơn Trạch", tt: 24.15 },
  { tren: [["Sang Đồng Nai", 25.2], ["chạy giữa", 26.3]], khoi: "ĐƯỜNG 25B", tk: 26.6, manh: "băng qua", tm: 27.9, tay: "Nhơn Trạch", tt: 28.1 },
  { tren: [["Tàu chui xuống", 30.1]], khoi: "LÒNG ĐẤT", tk: 30.5, manh: "vào ga ngầm", tm: 31.2, tay: "sân bay", tt: 31.75 },
  { tren: [["Điểm cuối", 33.05], ["là depot", 33.3]], khoi: "CẨM ĐƯỜNG", tk: 33.6, manh: "xã", tm: 34.0, tay: "Xuân Đường", tt: 34.05 },
  { tren: [["Trong 18 ga", 34.9], ["làm trước", 35.95]], khoi: "14 GA", tk: 36.4, manh: "ở", tm: 36.75, tay: "giai đoạn 1", tt: 36.8 },
  { tren: [["Vốn giai đoạn 1", 37.6], ["khoảng", 37.85]], khoi: "134.000 TỶ", tk: 38.1, manh: "chưa gồm", tm: 39.55, tay: "mặt bằng", tt: 39.8 },
  { tren: [["Vậy đang", 40.8], ["vướng", 41.05]], khoi: "Ở ĐÂU?", tk: 41.25, manh: "nút thắt 1:", tm: 43.95, tay: "quỹ đất", tt: 44.35, gon: true },
  { tren: [["Nhà đầu tư", 45.55], ["tự bỏ vốn", 45.9]], khoi: "TRẢ BẰNG ĐẤT", tk: 47.3, manh: "nhưng đất nào", tm: 49.1, tay: "chưa chốt", tt: 50.35 },
  { tren: [["Nút thắt 2", 51.3], ["tuyến đi qua", 52.3]], khoi: "HAI ĐỊA PHƯƠNG", tk: 52.5, manh: "ranh trên", tm: 53.2, tay: "sông Đồng Nai", tt: 53.35 },
  { tren: [["Cơ chế", 57.55], ["làm chung", 57.8]], khoi: "CHƯA THỐNG NHẤT", tk: 58.3, gon: true },
  { tren: [["Mục tiêu mới", 59.55], ["khởi công", 60.3]], khoi: "QUÝ I/2027", tk: 60.6, manh: "hoàn thành", tm: 62.5, tay: "năm 2030", tt: 62.75 },
  { tren: [["Sân bay Long Thành", 64.2], ["đề xuất lùi", 65.4]], khoi: "THÁNG 10/2027", tk: 66.7, gon: true },
  { tren: [["Mấy năm đầu", 69.2], ["khách vẫn đi", 70.2]], khoi: "ĐƯỜNG BỘ", tk: 70.7 },
  { tren: [["Khi có metro", 72.15], ["lên tàu tới", 73.05]], khoi: "THẲNG NHÀ GA", tk: 73.3, manh: "từ", tm: 73.6, tay: "Thủ Thiêm, Nhơn Trạch", tt: 73.7 },
  { tren: [["Ra Long Thành", 75.85], ["bạn chọn", 76.9]], khoi: "METRO HAY XE?", tk: 77.7, manh: "mời bạn", tm: 79.6, tay: "bình luận", tt: 79.75 },
];

/* ---------- báo chí ---------- */
export type Doc = { src: string; ar: number; a: number; b: number; rot: number; cam: [number, number, number, number][]; marks: [number, number, number, number, number][]; tag: string };

const DOCS: Doc[] = [
  { src: "dt.jpg", ar: 3000 / 1446, a: 41.75, b: 45.65, rot: -0.8, tag: "Báo Dân trí, 23/12/2026", cam: [[41.75, 0.5, 0.45, 1.0], [43.9, 0.5, 0.42, 1.0], [45.6, 0.5, 0.36, 0.97]],
    marks: [[0.33, 0.186, 0.75, 0.214, 42.5], [0.785, 0.085, 0.918, 0.147, 43.3], [0.033, 0.152, 0.267, 0.213, 43.6], [0.334, 0.152, 0.97, 0.213, 44.35]].filter((_, i) => i > 0) as Doc["marks"] },
  { src: "dt.jpg", ar: 3000 / 1446, a: 57.45, b: 59.75, rot: 0.8, tag: "Báo Dân trí, 23/12/2026", cam: [[57.45, 0.5, 0.86, 1.0], [59.7, 0.49, 0.87, 0.95]],
    marks: [[0.129, 0.892, 0.713, 0.92, 57.8]] },
  { src: "tn.jpg", ar: 2200 / 1434, a: 65.2, b: 69.3, rot: -0.8, tag: "Báo Thanh Niên, 21/12/2026", cam: [[65.2, 0.5, 0.45, 1.0], [67.0, 0.5, 0.42, 1.0], [69.3, 0.5, 1.05, 1.0]],
    marks: [[0.033, 0.085, 0.609, 0.155, 66.1], [0.39, 0.158, 0.804, 0.227, 66.5], [0.75, 0.495, 0.962, 0.527, 66.75], [0.033, 0.535, 0.289, 0.568, 67.2]] },
];
const DW = 972, DH = 880, DT = 480;
export const DocCard: React.FC<{ d: Doc; t: number; last: boolean }> = ({ d, t, last }) => {
  if (t < d.a || t > d.b) return null;
  const k = interpolate(t, [d.a, d.a + 0.4], [0, 1], { ...clamp, easing: ease });
  const out = last ? interpolate(t, [d.b - 0.35, d.b], [0, 1], { ...clamp, easing: inout }) : 0;
  const T0 = d.cam.map((c) => c[0]), g = (j: 1 | 2 | 3) => interpolate(t, T0, d.cam.map((c) => c[j]), { ...clamp, easing: inout });
  const pw = DW / g(3), x = DW / 2 - g(1) * pw, y = DH / 2 - g(2) * pw;
  return <div style={{ position: "absolute", left: (W - DW) / 2, top: DT, width: DW, height: DH, overflow: "hidden", background: "#fff", boxShadow: "0 30px 80px rgba(0,0,0,0.7)",
    opacity: 1 - out, transform: `translateY(${(1 - k) * 1300 - out * 160}px) rotate(${d.rot * (2 - k)}deg)` }}>
    <div style={{ position: "absolute", left: x, top: y, width: pw, height: pw * d.ar }}>
      <Img src={staticFile(d.src.includes("/") ? d.src : "cbds_ttlt/doc/" + d.src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", maxWidth: "none" }} />
      {d.marks.map((m, i) => {
        const mk = interpolate(t, [m[4], m[4] + 0.4], [0, 1], { ...clamp, easing: inout });
        return <div key={i} style={{ position: "absolute", left: m[0] * pw, top: m[1] * pw, width: (m[2] - m[0]) * pw * mk, height: (m[3] - m[1]) * pw, background: "#FFE14D", mixBlendMode: "multiply", borderRadius: 4 }} />;
      })}
    </div>
    <div data-nosafe style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "12px 64px 14px", background: "rgba(10,16,15,0.88)", fontFamily: F, fontWeight: 600, fontSize: 24, color: WHITE }}>Nguồn: {d.tag}</div>
  </div>;
};


/*VE3D*/
/* ---------- vẽ khối 3D ---------- */
export const doan = (r: Route, a: number, b: number, buoc: number): Pt[] => { if (b - a < 0.5) return []; const n = Math.max(1, Math.ceil((b - a) / buoc)); return Array.from({ length: n + 1 }, (_, i) => r.at(a + ((b - a) * i) / n)); };
export const huong = (r: Route, d: number, e = 6) => { const a = r.at(d - e), b = r.at(d + e); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
const CAU_PX = 27, CAO_PX = 32;
const caoTai = (b: But3D, d: number) => CAO_PX * b.w(R.at(d)) * interpolate(b.cam.s, [0.3, 1], [0.3, 1], clamp) * interpolate(d, [D_NGAM - 190, D_NGAM], [1, 0], { ...clamp, easing: inout });
const veMetro = (b: But3D, a: number, c: number, o: { op?: number; mau?: string; sang?: number; dem?: number; t: number }) => {
  const st = Math.max(3.5, 9 / b.cam.s), e = Math.min(c, D_NGAM), op = o.op ?? 1;
  if (e > a) {
    const n = Math.max(1, Math.ceil((e - a) / st)), hs = Array.from({ length: n + 1 }, (_, i) => caoTai(b, a + ((e - a) * i) / n)), P = doan(R, a, e, st);
    if (P.length === hs.length) {
      b.dai(P, { px: 120, color: o.mau ?? GOLD, op: 0.3 * op * (o.sang ?? 1), cong: true, z: 16 });
      b.cau(P, hs, { px: CAU_PX, color: o.mau ?? GOLD, op, nhip: 15, dem: o.dem, that: (o.mau ?? GOLD) === GOLD ? interpolate(b.cam.s, [0.6, 1.3], [0, 1], clamp) : 0 });
    }
  }
  const g = Math.max(a, D_NGAM);
  if (c > g) {
    const P = doan(R, g, c, Math.min(st, 5));
    b.dai(P, { px: 130, color: CYAN, op: 0.34 * op * (o.sang ?? 1), cong: true, z: 16 });
    b.dai(P, { px: 40, color: "#04121A", op: 0.62 * op, z: 17 });
    b.dai(P, { px: 24, color: CYAN, op: 0.3 * op, z: 18 });
    const u = 26 / b.cam.s; b.dai(doan(R, g, c, u / 6), { px: 12, color: CYAN, op, z: 19, dash: [u * 0.62, u * 0.38, -o.t * 70 / b.cam.s] });
  }
};
const veDuong = (b: But3D, P: Pt[], color: string, px: number, op = 1) => { b.dai(P, { px: px * 5, color, op: 0.3 * op, cong: true, z: 20 }); b.dai(P, { px: px * 1.7, color: "#05090B", op: 0.6 * op, z: 21 }); b.dai(P, { px, color, op, z: 22 }); b.dai(P, { px: px * 0.24, color: "#fff", op: 0.75 * op, z: 23 }); };
const veDau = (b: But3D, p: Pt, color: string, h = 0) => { const w = b.w(p); b.quang(p, 60 * w, color, 0.8, h, false, 41); b.quang(p, 16 * w, "#ffffff", 1, h, false, 42); };
const veTau = (b: But3D, d: number, t: number, o: { dem?: number; k?: number; op?: number } = {}) => {
  const L = 78 * (o.k ?? 1) * b.w(R.at(d)), ngam = d > D_NGAM + L * 0.5, dem = o.dem ?? 0;
  const vet = doan(R, Math.max(0, d - L * 9), d - L * 2.6, Math.max(3, L / 5));
  if (vet.length > 1) { const hs = vet.map((_, i) => caoTai(b, Math.max(0, d - L * 9) + ((d - L * 2.6 - Math.max(0, d - L * 9)) * i) / (vet.length - 1)) + 0.12 * L); b.dai(vet, { px: 34, color: ngam ? CYAN : "#FFE7A0", op: 0.5, cong: true, h: (i) => hs[i], z: 33, mo: (i) => i / vet.length }); }
  if (ngam) b.quang(R.at(d - L * 1.5), L * 3.2, CYAN, 0.5, 0, false, 24);
  for (let i = 0; i < 3; i++) { const c = d - L * (i + 0.5) * 1.02; if (c < 0) break; b.dat(toaTau(i !== 1, ngam, dem, i === 2), R.at(c), caoTai(b, c) + (ngam ? 0 : 0.012 * L), huong(R, c, L * 0.4) + (i === 2 ? Math.PI : 0), L); }
  // đèn pha
  const p = R.at(d + L * 0.9), h = caoTai(b, d) + 0.03 * L; b.quang(p, L * 0.8, "#FFF3C8", dem > 0.5 ? 0.6 : 0.35, h, false, 35);
};
const veGa = (b: But3D, g: { p: Pt; d: number }, q: number, no: number, dem: number) => {
  if (q <= 0) return;
  const w = b.w(g.p), h = caoTai(b, g.d), ng = g.d > D_NGAM, c = ng ? CYAN : "#FFE08A";
  b.cot(g.p, h, (150 + 190 * no) * w * q, (30 + 34 * no) * w, c, (0.75 + 0.25 * no) * q);
  b.quang(g.p, (44 + 50 * no) * w, c, 0.55 * q, 0, false, 18);
  const s = interpolate(b.cam.s, [0.75, 1.3], [0, 1], clamp); if (s > 0) b.dat(nhaGa(ng, dem), g.p, h, huong(R, g.d, 12), 104 * w * s * Math.min(1, q));
};
// cao tốc: nhựa đường, dải phân cách cây xanh, vạch sơn; mọi kích thước tính bằng px tại giữa khung, xe dùng chung thước đo nên luôn nằm gọn trong làn
const LAN = 25, GIUA = 7, RONG = 2 * (GIUA + 2 * LAN + 9);
const veCaoToc = (b: But3D, a: number, c: number, op: number) => {
  const Q = doan(BO, Math.max(0, a), Math.min(BO.total, c), Math.max(2.5, 7 / b.cam.s)), w1 = 1 / b.cam.s, v = (ngang: number, px: number, color: string, o = 1, dash?: [number, number, number]) => b.dai(dash ? doan(BO, Math.max(0, a), Math.min(BO.total, c), 4 * w1) : Q, { px, color, op: o * op, ngang, z: 23, dash });
  b.dai(Q, { px: RONG + 46, color: "#000000", op: 0.28 * op, z: 20 }); b.dai(Q, { px: RONG + 26, color: "#5E6B3C", op: 0.9 * op, z: 21 }); b.dai(Q, { px: RONG + 8, color: "#A9A79F", op, z: 21 });
  b.dai(Q, { px: RONG, color: "#3A3D40", op, z: 22 });
  [-1, 1].forEach((u) => { v(u * (GIUA + LAN), 21, "#33363A", 0.6); v(u * (GIUA + 2 * LAN + 1), 2.4, "#F2F2EC"); v(u * (GIUA + 1.5), 2.2, "#F4C542"); v(u * (GIUA + LAN), 2.2, "#F2F2EC", 0.95, [26 * w1, 30 * w1, 0]); });
  v(0, 2 * GIUA, "#B9B6AC"); v(0, 2 * GIUA - 4, "#3E6B2E"); v(0, 5, "#5C8F3E", 1, [7 * w1, 6 * w1, 0]);
};
// làn: 1, 2 = chiều ra sân bay (bên phải); -1, -2 = chiều ngược lại
const veXe = (b: But3D, d: number, lan: number, kieu: number, color: string) => {
  if (d < 40 || d > BO.total - 40) return;
  const w = b.w(BO.at(d)), xuoi = lan > 0, A = huong(BO, d, 6), a = xuoi ? A : A + Math.PI, g = Math.sign(lan) * (GIUA + LAN * (Math.abs(lan) - 0.5)) * w, p = BO.at(d), q: Pt = [p[0] - Math.sin(A) * g, p[1] + Math.cos(A) * g];
  const L = (kieu === 0 ? 34 : 62) * w, c = Math.cos(a), s = Math.sin(a), B: Pt[] = [[q[0] - c * L * 0.54 + 0.05 * L, q[1] - s * L * 0.54 + 0.05 * L], [q[0] + c * L * 0.54 + 0.05 * L, q[1] + s * L * 0.54 + 0.05 * L]];
  b.dai(B, { px: 17.5, color: "#000000", op: 0.45, z: 25 }); b.quang([q[0] + c * L * 0.8, q[1] + s * L * 0.8], 13 * w, "#FFF3C8", 0.35, 0, false, 26);
  b.dat(kieu === 0 ? oTo(color) : xeLon(color, kieu === 2), q, 0, a, L);
};
const RW0: Pt = [4160, 1890], RW1: Pt = [4708, 1518]; // trục đường băng thật
const RWL = Math.hypot(RW1[0] - RW0[0], RW1[1] - RW0[1]), RWD: Pt = [(RW1[0] - RW0[0]) / RWL, (RW1[1] - RW0[1]) / RWL], RWA = Math.atan2(RWD[1], RWD[0]);
const veBay = (b: But3D, t0: number, t: number) => {
  const q = (t - t0) / 3.6; if (q < 0 || q > 1) return;
  const v = Math.min(1, q / 0.62), w = Math.max(0, (q - 0.62) / 0.38), s = q < 0.62 ? -760 + 830 * v : 70 + 330 * (1 - (1 - w) ** 2), h = 230 * (1 - v) ** 1.25;
  const p: Pt = [RW0[0] + RWD[0] * s, RW0[1] + RWD[1] * s], L = 74 * b.w(p, 0.4) * interpolate(q, [0, 0.08, 0.92, 1], [0, 1, 1, 0], clamp);
  if (L > 0) { b.quang(p, L * 0.9, "#9FC8FF", 0.16, 0, false, 24); const o = mayBay(); o.rotation.order = "YZX"; o.rotation.z = 0.05 * (1 - w); b.dat(o, p, h, RWA, L, 36); b.quang([p[0] + RWD[0] * L * 0.5, p[1] + RWD[1] * L * 0.5], L * 0.4, "#FFF6D8", 0.9, h, false, 43); }
};
const veVung = (b: But3D, z: Zone & { tat?: number }, t: number) => {
  const w0 = z.wins[0]; if (t <= w0.a || (z.tat && t > z.tat + 0.6)) return;
  const tat = z.tat ? interpolate(t, [z.tat, z.tat + 0.6], [1, 0], clamp) : 1, act = zoneActive(z, t), ve = interpolate(t, [w0.a, w0.a + 1.5], [0, 1], { ...clamp, easing: inout });
  const r = RING[z.key], n = Math.max(2, Math.ceil(r.length * ve)), P = r.slice(0, n), to = z.key === "hcm" || z.key === "dongnai";
  b.vung(z.ring, z.color, (0.05 + act * (0.09 + 0.05 * Math.sin((t - w0.a) * 3.2))) * ve * tat);
  if (act > 0) b.dai(P, { px: 26, color: z.color, op: 0.6 * act * tat, cong: true, phang: 0.9, z: 13 });
  b.dai(P, { px: to ? 4.2 : 3.2, color: z.color, op: tat * (0.55 + 0.45 * act), phang: 0.9, z: 13 });
  b.dai(P, { px: 1.2, color: "#FFF7D6", op: 0.8 * tat * (0.4 + 0.6 * act), phang: 0.9, z: 13 });
};
const RING: Record<string, Pt[]> = Object.fromEntries(ZONES.map((z) => [z.key, [...z.ring, z.ring[0]]]));

/* ---------- sơ đồ hợp đồng BT ---------- */
const BIEU = { von: "M12 2v20M17 6.5C17 4.6 14.8 3.5 12 3.5S7 4.8 7 7.2 9.2 10.8 12 11.5s5 1.9 5 4.5-2.2 4.5-5 4.5-5-1.2-5-3.2", tau: "M6 3h12a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V5a2 2 0 0 1 2-2zM4 11h16M8 18l-2 3M16 18l2 3M8 14.5h.01M16 14.5h.01", dat: "M3 7l6-3 6 3 6-3v13l-6 3-6-3-6 3zM9 4v13M15 7v13", tien: "M2 6h20v12H2zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M5 9v.01M19 15v.01" };
const OBt: React.FC<{ x: number; y: number; w: number; icon: keyof typeof BIEU; t1: string; t2: string; c: string; k0: number; hoi?: number }> = ({ x, y, w, icon, t1, t2, c, k0, hoi = 0 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: 190, ...GLASS, border: `3px solid ${hoi > 0 ? RED : c}`, opacity: k0, transform: `translateY(${(1 - k0) * 30}px) scale(${0.92 + 0.08 * k0})`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 8 }}>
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
    <div style={{ position: "absolute", left: 108, top: -40, width: 864, height: 230, ...GLASS }} />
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

const NEN = (t: number) => [
  { src: "cbds_ttlt/z12.jpg", rect: D.lop.z12, lop: 0 },
  { src: "cbds_ttlt/z14.jpg", rect: D.lop.z14, lop: 1, mep: 260 },
  ...(t > 71.9 ? [{ src: "cbds_ttlt/dem.jpg", rect: D.lop.z14, lop: 8, mep: 420, dem: 0, op: 0.78 * interpolate(t, [71.9, 72.4], [0, 1], clamp), lan: [994, 1699, 300 + 7600 * interpolate(t, [72.1, 74.6], [0, 1], { ...clamp, easing: inout })] as [number, number, number] }] : []),
];
const kcTuyen = (x: number, y: number) => { let b = 1e9; for (const [a, c] of DOAN) { const dx = c[0] - a[0], dy = c[1] - a[1], L = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)); b = Math.min(b, Math.hypot(x - a[0] - u * dx, y - a[1] - u * dy)); } return b; };
const CORR: Pt[] = [[431, 1886], [730, 1860], ...P(D.tl)];
const NHANH = P(D.bo).filter((p) => p[0] > 2300 && p[0] < 3700); // khớp mục nhanh trong tuyen.json
const DOAN: [Pt, Pt][] = [CORR, NHANH].flatMap((L) => L.slice(1).map((p, i): [Pt, Pt] => [L[i], p]));
const nho = new Map<string, number>();
const moO = (x: number, y: number, z: number) => { const key = `${z}_${x}_${y}`; let v = nho.get(key); if (v === undefined) { const [w, e] = z >= 17 ? [60, 30] : [230, 90]; v = Math.max(0, Math.min(1, (w + (z >= 17 ? 0 : 20) - kcTuyen(x, y)) / e)); nho.set(key, v); } return v; };

/** Toàn bộ tiếng của video. NHO: hiệu ứng rất nhỏ dưới giọng đọc (góp ý anh Hoàng 24/12) */
const NHO = 0.3;
export const TiengTTLT: React.FC<{ sfx?: boolean }> = ({ sfx = true }) => <>
    <Audio src={staticFile("cbds_ttlt/voice.wav")} />
      {sfx && <>
        {BEATS.map((b, i) => <Sequence key={b.k} from={Math.max(0, Math.round(thatTu(T[b.k]) * FPS) - (i > 0 && b.big ? 6 : 0))} durationInFrames={40}><Audio src={staticFile(`audio/cs_cut/${i === 0 ? "hit" : b.big ? "swoosh" : b.cards ? "snap" : "tick"}.wav`)} volume={0.6 * NHO} /></Sequence>)}
        {CUM.filter((c) => c.tk > 0).map((c) => <Sequence key={"k" + c.tk} from={Math.round(thatTu(c.tk) * FPS)} durationInFrames={20}><Audio src={staticFile("audio/cs_cut/snap.wav")} volume={0.5 * NHO} /></Sequence>)}
        {[...DOCS.map((q) => q.a), 5.35].map((q) => <Sequence key={"d" + q} from={Math.round(thatTu(q) * FPS)} durationInFrames={40}><Audio src={staticFile("audio/cs_foley/paper_slide.wav")} volume={0.7 * NHO} /></Sequence>)}
        <Sequence from={Math.round(thatTu(8.95) * FPS)} durationInFrames={40}><Audio src={staticFile("audio/cs_foley/desk_thock.wav")} volume={1 * NHO} /></Sequence>
        {DOCS.flatMap((q) => q.marks).map((m) => <Sequence key={"m" + m[4]} from={Math.round(thatTu(m[4]) * FPS)} durationInFrames={14}><Audio src={staticFile("audio/cs_foley/pencil.wav")} volume={0.45 * NHO} /></Sequence>)}
        {[45.7, 46.75, 48.0, 48.75, 52.0, 52.75, 60.5, 62.5].map((q) => <Sequence key={"s" + q} from={Math.round(thatTu(q) * FPS)} durationInFrames={20}><Audio src={staticFile("audio/cs_cut/snap.wav")} volume={0.45 * NHO} /></Sequence>)}
        <Sequence from={Math.round(thatTu(50.35) * FPS)} durationInFrames={40}><Audio src={staticFile("audio/cs_cut/low_hit.wav")} volume={0.6 * NHO} /></Sequence>
        {[...LABELS.map((L) => L.a), ...ZONES.flatMap((z) => z.wins.filter((w) => w.name).map((w) => w.a))].map((q, i) => <Sequence key={"l" + i} from={Math.round(thatTu(q) * FPS)} durationInFrames={20}><Audio src={staticFile("audio/cs_cut/tick.wav")} volume={0.35 * NHO} /></Sequence>)}
      </>}
</>;

export const CBDSMetroTTLT: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean; at?: number; quay?: (c: Cam3) => Cam3; net?: number }> = ({ safeCheck = false, sfx = true, bare = false, noCredit = false, at, quay, net }) => {
  const f0 = useCurrentFrame();
  useSafeCheck(safeCheck, f0);
  const chuSan = useChuSan();
  const t = at !== undefined ? at / FPS : gocTu(f0 / FPS), f = t * FPS; // giờ gốc
  let bi = 0; BEATS.forEach((b, i) => { if (t >= T[b.k] - 1e-6) bi = i; });
  const beat = BEATS[bi];
  const lf = Math.max(0, (t - T[beat.k]) * FPS);
  const cam = quay ? quay(camAt(t)) : camAt(t);
  const dem = interpolate(t, [71.7, 72.4], [0, 1], clamp), demOn = t > 72.0;
  const docCur = DOCS.filter((q) => t > q.a && t < q.b);
  const docDim = Math.max(0, ...DOCS.map((q) => win(t, q.a, q.b, 0.35)));
  const lichDim = win(t, 4.6, 10.0, 0.4), btDim = win(t, 45.4, 51.4, 0.35);
  const chay = t > 14.4 && t < 35.2;
  // ga: bật sáng khi tuyến mọc tới, khi máy lùi khỏi sân bay (35,5 → 37 giây) và khi vào đêm
  const gaQ = (g: { d: number }, i: number): [number, number] => {
    if (t < 7) { const q = (dMo(t) - g.d) / 260; return [Math.max(0, Math.min(1, q)), Math.max(0, 1 - Math.abs(q - 1) / 1.4) * 0.7]; }
    if (t > 59.4 && t < 64.8) return [dXay(t) > g.d ? 1 : 0, 0];
    if (t > 34.9 && t < 41) { const a = 35.75 + (13 - i) * 0.1, q = interpolate(t, [a, a + 0.2], [0.35, 1], clamp); return [q, Math.max(0, 1 - Math.abs(t - a - 0.2) / 0.45)]; }
    return [1, 0];
  };
  const ve = (b: But3D) => {
    ZONES.forEach((z) => veVung(b, z, t));
    const st = Math.max(4, 10 / cam.s), mo = (a: number, c: number) => interpolate(t, [a, c], [0, 1], { ...clamp, easing: inout }), phu = interpolate(t, [35.0, 35.8], [1, 0], clamp);
    if (t < 36 && phu > 0) {
      const m2 = mo(13.2, 14.6), m6 = mo(18.0, 19.2), v3 = mo(21.9, 23.2);
      if (m2 > 0) { veDuong(b, doan(M2, 0, M2.total * m2, st), GREEN, 11, phu); if (m2 < 1) veDau(b, M2.at(M2.total * m2), GREEN); }
      if (m6 > 0) { veDuong(b, doan(M6, M6.total * (1 - m6), M6.total, st), VIOLET, 11, phu); if (m6 < 1) veDau(b, M6.at(M6.total * (1 - m6)), VIOLET); }
      if (v3 > 0) { veDuong(b, doan(V3, 0, V3.total * v3, st), ORANGE, 9, phu * interpolate(t, [25.8, 27], [1, 0.4], clamp)); if (v3 < 1) veDau(b, V3.at(V3.total * v3), ORANGE); }
    }
    const xay = t > 59.0 && t < 64.8, chia = interpolate(t, [53.3, 53.7, 59.0, 59.1], [0, 1, 1, 0], clamp);
    if (t < 4) { veMetro(b, 0, dMo(t), { t }); if (t < 3.7) veDau(b, R.at(dMo(t)), dMo(t) > D_NGAM ? CYAN : GOLD, caoTai(b, dMo(t))); }
    else if (xay) { // cầu cạn mọc dần tới đầu xây
      const d = dXay(t), u = 24 / cam.s; b.dai(doan(R, d, Math.min(D_NGAM, d + 3000), u / 5), { px: 7, color: GOLD, op: 0.9, z: 19, dash: [u * 0.55, u * 0.45, 0] });
      veMetro(b, 0, d, { t, mau: GOLD }); veDau(b, R.at(d), GREEN, caoTai(b, d));
    } else if (chia > 0) {
      const A = kmA(t), B = kmB(t); veMetro(b, 0, R.total, { t, mau: "#6E7B80", sang: 0.2 });
      const hs = (P: Pt[]) => (i: number) => caoTai(b, R.distOf(P[i])) + 3 * b.w(P[i]);
      [[0, A, CYAN], [D_RANH, B, GOLD]].forEach(([a, c, m]) => { const Q = doan(R, a as number, c as number, st * 1.4); if (Q.length > 1) { b.dai(Q, { px: 60, color: m as string, op: 0.7 * chia, cong: true, h: hs(Q), z: 36 }); b.dai(Q, { px: 17, color: m as string, op: chia, h: hs(Q), z: 37 }); } });
      if (A > 0 && A < D_RANH) veDau(b, R.at(A), CYAN, caoTai(b, A)); if (B > D_RANH && B < R.total) veDau(b, R.at(B), GOLD, caoTai(b, B));
    } else veMetro(b, 0, R.total, { t, dem, sang: demOn ? 1.8 : 1 });
    GA.forEach((g, i) => { const [q, no] = gaQ(g, i); veGa(b, g, q, no, dem); });
    // nhà cao tầng quận 1, Thủ Thiêm, Bình Thạnh mọc lên khi máy tới gần (chiều cao theo OpenStreetMap, dựng cao gấp 1,7 lần cho dễ thấy)
    const lenNha = (a: number, c: number) => (x: number, y: number) => { const d = Math.hypot(x - 995, y - 1699) / 900; return interpolate(t, [a + d * 0.9, a + d * 0.9 + 0.7], [0, 1], { ...clamp, easing: Easing.bezier(0.2, 0.9, 0.3, 1.12) }) * interpolate(t, [c, c + 0.5], [1, 0], clamp); };
    const nhaL = NHA as unknown as [number, Pt[], number][];
    if (t < 3) b.nha(nhaL, KM / 1000 * 1.7, () => interpolate(t, [2.4, 3], [1, 0], clamp));
    else if (t > 11 && t < 20) b.nha(nhaL, KM / 1000 * 1.7, lenNha(11.1, 19.3));
    else if (t > 41 && t < 57) b.nha(nhaL, KM / 1000 * 1.7, lenNha(41.2, 56.2));
    else if (t > 71.9 && t < 75.5) b.nha(nhaL, KM / 1000 * 1.7, lenNha(71.6, 74.8), dem);
    if (chay) veTau(b, trace(t), t);
    if (t > 36.6 && t < 46) [20.5, 28.5].forEach((q) => veTau(b, ((q * KM + (t - 36.6) * 95) % R.total), t, { k: 0.85 }));
    if (t > 41 && t < 54) [1.6, 5].forEach((q) => veTau(b, (q * KM + ((t - 41) * 60) % 700) , t, { k: 0.8 }));
    if (demOn) { veTau(b, Math.max(60, dBay(t) + (t > 75.6 ? (t - 75.6) * 45 : 0)), t, { dem }); [6, 18, 30, 43].forEach((q) => veTau(b, (q * KM + (t - 72) * 90) % R.total, t, { dem, k: 0.8 })); }
    if (t > 69.0 && t < 72.6) {
      veCaoToc(b, dXe(t) - 900, dXe(t) + 1100, interpolate(t, [69.0, 69.3, 72.0, 72.5], [0, 1, 1, 0], clamp));
      const M = ["#F2F4F5", "#C9CED1", "#1F2327", "#F2F4F5", "#8E1B1F", "#2B4C7E", "#A8AEB2", "#F2F4F5"], o = t - 69.2, x0 = 2620; // mỗi làn một tốc độ, khoảng cách không đổi nên xe không chồng nhau
      if (t < 72.4) ([[1, 168, 0], [2, 128, 17], [-1, -168, 31], [-2, -128, 8]] as const).forEach(([lan, v, le], j) => { for (let i = -9; i < 18; i++) { const n = ((i * 5 + j * 3) % 11 + 11) % 11, kieu = Math.abs(lan) === 2 && n % 4 === 0 ? 1 + ((n >> 2) & 1) : 0; veXe(b, x0 + i * 60 + le + Math.sin(i * 7.3 + j) * 7 + o * v, lan, kieu, kieu === 1 ? "#F4F6F7" : kieu === 2 ? ["#2B6CB0", "#D9DDDF"][n & 1] : M[(n + j) % 8]); } });
    }
    [2.2, 5.4, 8.3, 31.2, 65.6, 67.6, 74.4, 77.0, 79.6, 82.0].forEach((q) => veBay(b, q, t));
  };
  const chi = (p: Pt, h = 0) => chieu(cam, p, h);
  const vong = (p: Pt, c: string) => { const q = chi(p), r = (f % 30) / 30; return q.k > 0 && <ellipse cx={q.x} cy={q.y} rx={18 + 70 * r} ry={(18 + 70 * r) * Math.cos((cam.tilt * Math.PI) / 180)} fill="none" stroke={c} strokeOpacity={1 - r} strokeWidth={4} />; };

  return (
    <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
      <BanDo3D muMo={[0.96, 3]} cam={cam} khung={f0} nen={NEN(t)} o={O3D as unknown as ORieng[]} thuMucO="cbds_ttlt/o3d" moO={moO} dem={dem} ve={ve} net={net} />
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        {t > 12.0 && t < 14.4 && vong(R.at(0), GOLD)}
        {t > 52.0 && t < 53.8 && vong(R.at(D_RANH), ORANGE)}
        {t > 31.4 && t < 33.2 && vong(R.at(D_LT), CYAN)}
      </svg>
      {!bare && <>
        {ZONES.flatMap((z) => z.wins.filter((w) => w.name && t > w.a && t < w.b).map((w) => ({ z, w }))).map(({ z, w }, i) => {
          const a = win(t, w.a + 0.2, w.b, 0.35), q = chi(centroid(z.ring)), hw = (w.name!.length * 22 + 56) / 2;
          if (a <= 0 || q.k <= 0) return null;
          const kk = interpolate(t, [w.a + 0.2, w.a + 1.0], [0, 1], { ...clamp, easing: ease });
          const x = Math.max(SAFE.l + 8 + hw, Math.min(SAFE.r - 8 - hw, q.x)), y = Math.max(600, Math.min(1330, q.y + (z.key === "sanbay" ? -150 : 0)));
          return <div key={"z" + i} style={{ position: "absolute", left: 0, top: 0, transform: `translate(${x}px, ${y}px)`, opacity: a }}>
            <div style={{ position: "absolute", left: 0, top: 0, transform: `translateX(-50%) translateY(${(1 - kk) * 10}px) scale(${0.94 + 0.06 * kk})`, ...GLASS, borderTop: `4px solid ${z.color}`, padding: "10px 24px 12px" }}>
              <div style={{ fontFamily: F, fontWeight: 700, fontSize: 26, letterSpacing: 2 + 2 * kk, color: WHITE, textTransform: "uppercase", whiteSpace: "nowrap" }}>{w.name}</div>
            </div>
          </div>;
        })}
        {LABELS.map((L, i) => {
          const a = interpolate(t, [L.a, L.a + 0.25, L.b - 0.35, L.b], [0, 1, 1, 0], clamp);
          if (a <= 0) return null;
          const kk = interpolate(t, [L.a, L.a + 0.9], [0, 1], { ...clamp, easing: ease }), cao = (c: Cam3) => (L.cao ? CAO_PX * interpolate(c.s, [0.3, 1], [0.3, 1], clamp) / c.s : 0);
          const c1 = camAt((L.a + L.b) / 2), q1 = chieu(c1, L.at, cao(c1)), q = chi(L.at, cao(cam)), wpx = lblW(L.t, L.k), hpx = L.k ? 84 : 62, lpx = 58;
          if (q.k <= 0) return null;
          const right = q1.x + wpx < SAFE.r - 8 ? true : q1.x - wpx > SAFE.l + 8 ? false : q1.x < W / 2, upward = !L.down;
          const bx = right ? q.x + wpx / 2 : q.x - wpx / 2, by = upward ? q.y - lpx - hpx / 2 : q.y + lpx + hpx / 2;
          const fa = a * inSafe(bx, by + hpx / 2, wpx / 2 + 6, hpx);
          return fa <= 0.01 ? null : <Callout key={i} at={[q.x, q.y]} title={L.t} kicker={L.k} color={L.c} a={fa} k={kk} right={right} upward={upward} pin={1} />;
        })}
      </>}

      {!bare && <>
        <AbsoluteFill style={{ background: "#05080A", opacity: Math.max(0.42 * docDim, 0.38 * lichDim, 0.42 * btDim) }} />
        <ToLich t={t} a={5.35} b={9.7} ngay="30" thang="Tháng 6/2026" at={[540, 975]} rong={600} />
        <ConDau t={t} a={8.95} b={9.7} chu="CHƯA KHỞI CÔNG" at={[540, 1246]} co={58} />
        <SoDoBT t={t} />
        <TrucTG t={t} />
        {docCur.map((q) => <DocCard key={q.a} d={q} t={t} last />)}
        {t > 51.9 && t < 57.6 && [{ z: "TP.HCM", c: CYAN, a: 52.0, r: false }, { z: "TP Đồng Nai", c: GOLD, a: 52.75, r: true }].map((q) => {
          const o = interpolate(t, [q.a, q.a + 0.35, 57.2, 57.5], [0, 1, 1, 0], clamp);
          return <div key={q.z} style={{ position: "absolute", top: q.r ? 690 : 1180, ...(q.r ? { right: W - SAFE.r } : { left: SAFE.l }), ...GLASS, borderTop: `4px solid ${q.c}`, padding: "10px 24px 12px", opacity: o, transform: `translateY(${(1 - o) * 14}px)`, fontFamily: F, fontWeight: 800, fontSize: 32, color: q.c }}>{q.z}</div>;
        })}

        {t > 11.9 && t < 40.7 && <div style={{ position: "absolute", left: 108, top: 1660, width: 864, justifyContent: "center", display: "flex", columnGap: 26, fontFamily: F, fontWeight: 700, fontSize: 24, color: WHITE, textShadow: shadow }}>
          {([[GOLD, "Trên cao"], [CYAN, "Đi ngầm"], ...(t > 13.3 && t < 35 ? [[GREEN, "Metro số 2"]] : []), ...(t > 18 && t < 35 ? [[VIOLET, "Metro số 6"]] : [])] as [string, string][]).map(([c, n]) => <span key={n}><span style={{ display: "inline-block", width: 32, height: 8, background: c, verticalAlign: "middle", marginRight: 9 }} />{n}</span>)}
        </div>}

        {chuSan && CUM.map((c, i) => t >= c.tren[0][1] && (i + 1 === CUM.length || t < CUM[i + 1].tren[0][1] + 0.1) ? <CumChu key={i} t={t} ra={i + 1 < CUM.length ? CUM[i + 1].tren[0][1] - 0.28 : undefined} tren={c.tren} khoi={c.khoi} tk={c.tk} co={c.gon ? 128 : 210} manh={c.manh} tm={c.tm} tay={c.tay} tt={c.tt} coTay={c.gon ? 104 : (c.tay ?? "").length > 14 ? 96 : 126} mau={MAU.bac} y={c.gon ? 154 : 160} /> : null)}
        <DayThe t={t} ra={57.2} mau={MAU.bac} y={1440} w={414} h={142} the={[["Qua TP.HCM", "HƠN 11 KM", 54.3], ["Qua TP Đồng Nai", "HƠN 35 KM", 56.1]]} />
        {beat.k === "cta" && <div style={{ position: "absolute", left: 108, top: 1595, width: 864, display: "flex", justifyContent: "center", opacity: prog(lf, 20, 10) }}>
          <div style={{ fontFamily: F, fontWeight: 800, fontSize: 42, color: WHITE, ...GLASS, padding: "16px 36px" }}>Theo dõi @chuyen..bds</div>
        </div>}
        <div style={{ position: "absolute", left: 108, top: 1712, width: 864, textAlign: "center", fontFamily: F, fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.82)", textShadow: shadow }}>{demOn || (t > 59.5 && t < 64.4) ? "Minh họa. Hướng tuyến theo phương án nghiên cứu" : "Hướng tuyến, vị trí ga theo phương án nghiên cứu, có thể điều chỉnh"}</div>
      </>}
      {!noCredit && <div data-nosafe style={{ position: "absolute", left: 0, top: 1884, width: W, textAlign: "center", fontFamily: F, fontWeight: 500, fontSize: 17, color: "rgba(255,255,255,0.7)" }}>Nguồn: Dân trí, Thanh Niên</div>}

      {!bare && <TiengTTLT sfx={sfx} />}
    </AbsoluteFill>
  );
};
