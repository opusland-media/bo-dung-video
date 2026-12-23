import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { VD4_TIMING } from "./CBDSVd4Timing";
import { VD4 } from "./CBDSVd4Data";

/**
 * Chuyện BĐS: "Vành đai 4 TP.HCM: vòng ngoài dài nhất Đông Nam Bộ" trên ảnh vệ tinh (dọc 1080×1920).
 * Cùng phong cách CBDSTuyen / CBDSCaoTocCT đã duyệt; máy quay chạy liên tục theo đường cong mượt (không cắt cảnh).
 * Bản đồ: Sentinel-2 cloudless 2016 (EOX, CC BY 4.0), z13 + nền vùng z11. Tuyến: © OpenStreetMap contributors (relation 13584503).
 * Số liệu: Tuổi Trẻ 27/06/2025, Thanh Niên 18/06/2025 & 15/10/2026, Tuổi Trẻ 15/10/2026, Báo Xây dựng 09/11/2026 & 11/12/2026.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff", ORANGE = "#FF9F43", GREEN = "#7CF29A", PINK = "#FF7AB6";
const FPS = 30, W = 1080, H = 1920;
const IW = 5185, IH = 4033; // ảnh vệ tinh z13
const REG = { left: -2796.2, top: -4340.25, w: 2694 * 4, h: 3115 * 4 }; // nền vùng z11 (×4)
const SAFE = { l: 108, r: 972, t: 150, b: 1770 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1);
const inout = Easing.bezier(0.45, 0, 0.55, 1);
const prog = (f: number, a: number, d: number) => interpolate(f, [a, a + d], [0, 1], { ...clamp, easing: ease });

type Pt = [number, number];
const PTS = VD4.pts as unknown as Pt[];
const g = (k: keyof typeof VD4) => VD4[k] as unknown as Pt;
const P = {
  phumy: g("phumy"), hiepphuoc: g("hiepphuoc"), thubien: g("thubien"), longthanh: g("longthanh"), caimep: g("caimep"),
  cangHP: g("cangHP"), center: g("center"), ltdg: g("x_ltdg"), ct30: g("x_ct30"), ql13: g("x_ql13"), tl: g("x_tl"),
};

/* ---------- hình học dọc tuyến (Phú Mỹ → vòng lên Bắc → Hiệp Phước) ---------- */
const cum: number[] = [0];
for (let i = 1; i < PTS.length; i++) cum.push(cum[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1]));
const TOTAL = cum[cum.length - 1];
const pointAt = (d: number): Pt => {
  d = Math.max(0, Math.min(TOTAL, d));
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
const pathBetween = (a: number, b: number): string => {
  if (b <= a) return "";
  const pts: Pt[] = [pointAt(a)];
  for (let i = 0; i < PTS.length; i++) if (cum[i] > a && cum[i] < b) pts.push(PTS[i]);
  pts.push(pointAt(b));
  return "M" + pts.map((p) => p.join(" ")).join(" L");
};
const poly = (L: readonly (readonly number[])[]) => "M" + L.map((p) => p.join(" ")).join(" L");
const multi = (LL: readonly (readonly (readonly number[])[])[]) => LL.map((L) => poly(L)).join(" ");

// ranh 3 địa phương dọc tuyến (theo km các nguồn: Đồng Nai Km18+480 → Km64+630; đoạn Tây Ninh ~74,5 km + 3,8 km TP.HCM)
const D_DN0 = cum[VD4.i_dn0], D_DN1 = cum[VD4.i_dn1], D_TN0 = cum[VD4.i_tn0], D_TN1 = cum[VD4.i_tn1];
const SECTIONS: { a: number; b: number; c: string }[] = [
  { a: 0, b: D_DN0, c: CYAN }, { a: D_DN0, b: D_DN1, c: ORANGE }, { a: D_DN1, b: D_TN0, c: CYAN }, { a: D_TN0, b: D_TN1, c: GREEN }, { a: D_TN1, b: TOTAL, c: CYAN },
];

const T = VD4_TIMING.starts;
const startOf = (k: keyof typeof T) => Math.round(T[k] * FPS);
export const CBDS_VD4_FRAMES = Math.round((VD4_TIMING.total + 1.5) * FPS);

/* ---------- xe chạy: quãng đường theo thời gian (giây) ---------- */
const D_THUBIEN = distOf(P.thubien), D_QL13 = distOf(P.ql13), D_TL = distOf(P.tl), D_LTDG = distOf(P.ltdg);
const CAR_KEYS: [number, number][] = [
  [T.dau + 0.6, 0], [T.dongnai - 0.2, D_DN0 * 0.85],
  [T.thubien + 0.4, D_THUBIEN - 40], [T.binhduong - 0.3, D_THUBIEN + 260],
  [T.tayninh - 0.3, D_QL13 + 60], [T.cuoi - 0.6, D_TL + 520], [T.vong - 0.4, TOTAL],
];
const carDist = (t: number) => {
  if (t <= CAR_KEYS[0][0]) return 0;
  for (let i = 1; i < CAR_KEYS.length; i++) {
    const [t0, d0] = CAR_KEYS[i - 1], [t1, d1] = CAR_KEYS[i];
    if (t <= t1) return d0 + (d1 - d0) * inout((t - t0) / (t1 - t0));
  }
  return TOTAL;
};

/* ---------- máy quay: các khoá [giây, cx, cy, s], nội suy Hermite mượt, luôn hướng Bắc ---------- */
const OV: [number, number, number] = [2500, 1950, 0.215];
type K = [number, number, number, number];
const follow = (t0: number, t1: number, s: number, lead = 0.6): K[] => {
  const out: K[] = [];
  for (let t = t0; t <= t1 + 1e-6; t += 1.0) { const p = pointAt(carDist(Math.min(t + lead, T.vong))); out.push([t, p[0], p[1], s]); }
  return out;
};
const KEYS: K[] = [
  [0, ...OV.slice(0, 2), 0.2] as K, [6.6, 2500, 1950, 0.212],
  [12.5, 2500, 1960, 0.216],
  [15.6, 4420, 3260, 0.62], [17.6, 4560, 3150, 0.7],
  ...follow(19.4, 25.0, 0.5),
  [26.9, 3390, 860, 0.82], [28.8, 3330, 820, 0.86],
  ...follow(30.4, 35.6, 0.48),
  [36.9, 1500, 700, 0.42],
  ...follow(38.0, 43.8, 0.4, 0.8),
  [45.6, 2480, 3300, 0.72], [47.0, 2470, 3330, 0.76],
  [49.8, 2500, 1950, 0.205], [55.4, 2500, 1950, 0.213],
  [57.0, 2500, 1950, 0.212], [62.3, 2500, 1950, 0.218],
  [63.6, 2500, 1900, 0.21], [69.6, 2500, 1900, 0.216],
  [71.0, 2500, 1950, 0.205], [VD4_TIMING.total + 1.5, 2500, 1950, 0.216],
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
const angleAt = (d: number) => { const a = pointAt(d - 6), b = pointAt(d + 6); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; };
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
    <radialGradient id="cityGlow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stopColor={GOLD} stopOpacity="0.35" /><stop offset="1" stopColor={GOLD} stopOpacity="0" />
    </radialGradient>
    <filter id="cShadow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2.5" /></filter>
    <filter id="lineGlow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="6" /></filter>
  </defs>
);
// xe tải container nhìn từ trên xuống (Vành đai 4 là trục hàng hoá)
const Truck: React.FC<{ d: number; sw: number; lane?: number; color?: string }> = ({ d, sw, lane = 0, color = "#C8492F" }) => {
  const [x, y] = pointAt(d), a = angleAt(d), k = (n: number) => n * sw;
  const L = k(46), Wd = k(15);
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) translate(0 ${k(lane)})`}>
      <rect x={-L / 2 + k(4)} y={-Wd / 2 + k(5)} width={L} height={Wd} rx={k(3)} fill="#000" opacity={0.55} filter="url(#cShadow)" />
      <path d={`M ${L / 2} ${-k(4)} L ${L / 2 + k(50)} ${-k(14)} L ${L / 2 + k(50)} ${k(14)} L ${L / 2} ${k(4)} Z`} fill="url(#cBeam)" />
      <rect x={-L / 2} y={-Wd / 2} width={L - k(12)} height={Wd} rx={k(1.5)} fill={color} stroke="#2A1510" strokeWidth={k(0.7)} />
      {[0.2, 0.4, 0.6, 0.8].map((q) => <rect key={q} x={-L / 2 + (L - k(12)) * q - k(0.4)} y={-Wd / 2 + k(1.2)} width={k(0.8)} height={Wd - k(2.4)} fill="#000" opacity={0.25} />)}
      <rect x={L / 2 - k(11)} y={-Wd / 2 + k(0.8)} width={k(11)} height={Wd - k(1.6)} rx={k(3)} fill="url(#cBody)" stroke="#3A4246" strokeWidth={k(0.6)} />
      <rect x={L / 2 - k(4)} y={-Wd / 2 + k(2)} width={k(2.6)} height={Wd - k(4)} rx={k(1)} fill="url(#cGlass)" />
      <rect x={L / 2 - k(1.4)} y={-Wd / 2 + k(1.5)} width={k(1.2)} height={k(2.6)} fill="#FFF3C4" />
      <rect x={L / 2 - k(1.4)} y={Wd / 2 - k(4.1)} width={k(1.2)} height={k(2.6)} fill="#FFF3C4" />
    </g>
  );
};
const Car: React.FC<{ d: number; sw: number; lane?: number }> = ({ d, sw, lane = 0 }) => {
  const [x, y] = pointAt(d), a = angleAt(d), k = (n: number) => n * sw;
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

const RouteLine: React.FC<{ d: string; sw: number; color: string; faint?: boolean; dash?: boolean; w?: number }> = ({ d, sw, color, faint, dash, w = 1 }) => {
  if (!d) return null;
  const j = { fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  if (faint) return <>
    <path d={d} {...j} stroke="#0B1410" strokeOpacity={0.7} strokeWidth={8 * sw * w} />
    <path d={d} {...j} stroke={color} strokeOpacity={0.85} strokeWidth={3.5 * sw * w} strokeDasharray={dash ? `${9 * sw} ${6 * sw}` : undefined} />
  </>;
  return <>
    <path d={d} {...j} stroke={color} strokeOpacity={0.45} strokeWidth={22 * sw * w} filter="url(#lineGlow)" />
    <path d={d} {...j} stroke="#0B1410" strokeOpacity={0.9} strokeWidth={11 * sw * w} />
    <path d={d} {...j} stroke={color} strokeWidth={7 * sw * w} />
    <path d={d} {...j} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={1.4 * sw * w} />
  </>;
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

const Pin: React.FC<{ at: Pt; sw: number; lf: number; color?: string; a?: number }> = ({ at, sw, lf, color = WHITE, a = 1 }) => {
  const [x, y] = at; const pulse = (lf % 30) / 30;
  return <g opacity={a}>
    <circle cx={x} cy={y} r={(20 + 46 * pulse) * sw} fill="none" stroke={color} strokeOpacity={1 - pulse} strokeWidth={4 * sw} />
    <circle cx={x} cy={y} r={17 * sw} fill={color} stroke={DARK} strokeWidth={5 * sw} />
    <circle cx={x} cy={y} r={6 * sw} fill={DARK} />
  </g>;
};

/* ---------- nhịp nội dung ---------- */
type Card = { big: string; small: string; color?: string };
type Beat = {
  k: keyof typeof T; info?: { t: string; sub?: string; tag?: string; color?: string }; cards?: Card[]; cap: string[];
  head?: { kicker: string; h1: string; h2: string }; big?: boolean;
};
const BEATS: Beat[] = [
  { k: "hook", big: true, head: { kicker: "VÌ SAO GỌI LÀ DÀI NHẤT ĐÔNG NAM BỘ?", h1: "VÀNH ĐAI 4", h2: "vòng ngoài ~207 km" },
    cap: ["Con đường *dài nhất Đông Nam Bộ*", "khoảng *207 km*", "một *vòng cung lớn* quanh TP.HCM"] },
  { k: "tong", big: true, cards: [{ big: "3", small: "địa phương" }, { big: "4 làn", small: "giai đoạn đầu" }, { big: "8 làn", small: "mặt bằng chờ sẵn", color: CYAN }],
    cap: ["Qua *TP.HCM*, *Đồng Nai*, *Tây Ninh*", "giai đoạn đầu *4 làn*, *100 km/h*", "mặt bằng giải phóng đủ *8 làn*"] },
  { k: "dau", info: { t: "Bắt đầu ở Phú Mỹ", sub: "Kết nối cụm cảng Cái Mép – Thị Vải", tag: "ĐIỂM ĐẦU · PHÍA ĐÔNG", color: CYAN },
    cap: ["Phía Đông, bắt đầu ở *Phú Mỹ*", "nối cụm cảng *Cái Mép – Thị Vải*"] },
  { k: "dongnai", info: { t: "~46 km qua Đồng Nai", sub: "Cắt cao tốc TP.HCM – Long Thành – Dầu Giây, phía đông sân bay Long Thành", tag: "ĐỒNG NAI", color: ORANGE },
    cap: ["Khoảng *46 km* qua *Đồng Nai*", "cắt cao tốc *Long Thành – Dầu Giây*", "ngay phía đông *sân bay Long Thành*"] },
  { k: "thubien", info: { t: "Cầu Thủ Biên", sub: "Vượt sông Đồng Nai, sang Thường Tân, Bắc Tân Uyên", tag: "VƯỢT SÔNG", color: CYAN },
    cap: ["Vượt sông bằng *cầu Thủ Biên*", "sang *Thường Tân*, *Bắc Tân Uyên*"] },
  { k: "binhduong", info: { t: "~48 km qua Bình Dương cũ", sub: "Giao cao tốc TP.HCM – Chơn Thành và Quốc lộ 13", tag: "KHỞI CÔNG 6/2025", color: GOLD },
    cap: ["Đoạn Bình Dương cũ *gần 48 km*", "khởi công từ *tháng 6/2025*", "giao cao tốc *Chơn Thành*, *QL13*"] },
  { k: "tayninh", info: { t: "~78 km phía Tây Nam", sub: "Hậu Nghĩa · Bến Lức · Cần Giuộc, giao cao tốc TP.HCM – Trung Lương", tag: "TÂY NINH", color: GREEN },
    cap: ["Vượt *sông Sài Gòn*, qua *Củ Chi*", "đoạn Tây Nam *khoảng 78 km*", "*Hậu Nghĩa*, *Bến Lức*, *Cần Giuộc*", "giao cao tốc *TP.HCM – Trung Lương*"] },
  { k: "cuoi", info: { t: "Điểm cuối Hiệp Phước", sub: "Cạnh cụm cảng Hiệp Phước", tag: "ĐIỂM CUỐI · PHÍA NAM", color: CYAN },
    cap: ["Điểm cuối ở *Hiệp Phước*", "cạnh *cụm cảng Hiệp Phước*"] },
  { k: "vong", big: true, info: { t: "Một vòng nối cảng, sân bay", sub: "Thêm đường vòng ngoài cho hàng hoá, không cần chạy vào trung tâm", tag: "VÒNG NGOÀI", color: GOLD },
    cap: ["Nối *cảng phía Đông*, *cảng phía Nam*", "*sân bay Long Thành*, cao tốc hướng tâm", "hàng hoá có thêm *đường vòng ngoài*"] },
  { k: "tiendo", big: true, cards: [{ big: "10", small: "dự án thành phần" }, { big: "7", small: "đã khởi công" }, { big: "2028", small: "mục tiêu thông xe", color: CYAN }],
    cap: ["*10* dự án thành phần", "đến tháng 12: *7* dự án đã khởi công", "mục tiêu thông xe *năm 2028*"] },
  { k: "loiich", big: true, info: { t: "Ai hưởng lợi trước?", sub: "Khu vực quanh các nút giao", tag: "LỢI ÍCH", color: GOLD },
    cap: ["Quanh các *nút giao* hưởng lợi trước", "*Trảng Bom*, *Bắc Tân Uyên*, *Bến Cát*", "*Củ Chi*, *Đức Hòa*, *Bến Lức*, *Cần Giuộc*"] },
  { k: "cta", big: true, head: { kicker: "CHUYỆN BĐS", h1: "NHÀ BẠN GẦN", h2: "ĐOẠN NÀO?" }, cap: ["Bình luận để mình *xem giúp* nhé"] },
];

// nhãn địa danh trên bản đồ: [điểm, chữ, màu, từ giây, đến giây]
const LABELS: { at: Pt; t: string; c: string; a: number; b: number; dy?: number }[] = [
  { at: P.caimep, t: "Cảng Cái Mép – Thị Vải", c: CYAN, a: T.dau + 0.8, b: T.dongnai + 1.0 },
  { at: P.phumy, t: "Phú Mỹ", c: WHITE, a: T.dau + 0.4, b: T.dongnai + 0.5, dy: -1 },
  { at: P.longthanh, t: "✈ Sân bay Long Thành", c: WHITE, a: T.dongnai + 2.4, b: T.thubien },
  { at: P.ltdg, t: "CT TP.HCM – Long Thành – Dầu Giây", c: PINK, a: T.dongnai + 1.4, b: T.thubien - 0.2, dy: -1 },
  { at: P.thubien, t: "Cầu Thủ Biên", c: CYAN, a: T.thubien + 0.4, b: T.binhduong },
  { at: P.ct30, t: "CT TP.HCM – Chơn Thành", c: PINK, a: T.binhduong + 3.6, b: T.tayninh, dy: -1 },
  { at: P.ql13, t: "Quốc lộ 13", c: ORANGE, a: T.binhduong + 4.6, b: T.tayninh + 0.6 },
  { at: P.tl, t: "CT TP.HCM – Trung Lương", c: PINK, a: T.tayninh + 5.4, b: T.cuoi },
  { at: P.cangHP, t: "Cảng Hiệp Phước", c: CYAN, a: T.cuoi + 0.4, b: T.vong + 0.8, dy: -1 },
  // vòng tổng quan
  { at: P.center, t: "Trung tâm TP.HCM", c: GOLD, a: T.vong + 0.6, b: T.tiendo },
  { at: P.caimep, t: "Cảng Cái Mép", c: CYAN, a: T.vong + 0.3, b: T.tiendo },
  { at: P.cangHP, t: "Cảng Hiệp Phước", c: CYAN, a: T.vong + 1.0, b: T.tiendo },
  { at: P.longthanh, t: "✈ Long Thành", c: WHITE, a: T.vong + 1.8, b: T.tiendo, dy: -1 },
];
// khu vực hưởng lợi
const AREAS: { at: Pt; t: string }[] = [
  { at: [3903, 1306], t: "Trảng Bom" }, { at: [3050, 560], t: "Bắc Tân Uyên" }, { at: [1573, 237], t: "Bến Cát" },
  { at: [990, 1009], t: "Củ Chi" }, { at: [420, 1500], t: "Đức Hòa" }, { at: [932, 3144], t: "Bến Lức" }, { at: [1900, 3420], t: "Cần Giuộc" },
];
const JUNCS: Pt[] = [P.ltdg, P.thubien, P.ct30, P.ql13, P.tl];

export const CBDSVanhDai4: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean; at?: number }> = ({ safeCheck = false, sfx = true, bare = false, noCredit = false, at }) => {
  const f0 = useCurrentFrame();
  const f = at ?? f0;
  useSafeCheck(safeCheck, f);
  const t = f / FPS;
  let bi = 0; BEATS.forEach((b, i) => { if (f >= startOf(b.k)) bi = i; });
  const beat = BEATS[bi];
  const bs = startOf(beat.k);
  const be = bi + 1 < BEATS.length ? startOf(BEATS[bi + 1].k) : CBDS_VD4_FRAMES;
  const lf = Math.max(0, f - bs);

  const cam = camAt(t);
  const tx = W / 2 - cam.cx * cam.s, ty = H / 2 - cam.cy * cam.s;
  const sw = 1 / cam.s;
  const scr = (p: Pt): Pt => [p[0] * cam.s + tx, p[1] * cam.s + ty];

  const carD = carDist(t);
  const driving = t >= T.dau && t < T.vong;
  // vẽ tuyến lúc mở đầu (0,4 → 5 giây), rồi giữ cả vòng; khi xe chạy: đoạn đã qua sáng hơn
  const drawn = TOTAL * interpolate(t, [0.4, 5.2], [0, 1], { ...clamp, easing: inout });
  const sectionsOn = interpolate(t, [T.tong + 0.3, T.tong + 1.3, T.dau - 0.4, T.dau + 0.4], [0, 1, 1, 0], clamp);
  const hlCtx = (a: number, b: number) => interpolate(t, [a, a + 0.6, b - 0.4, b], [0, 1, 1, 0], clamp);
  const hlLTDG = Math.max(hlCtx(T.dongnai + 1.0, T.thubien), hlCtx(T.vong + 2.2, T.tiendo));
  const hlCT = Math.max(hlCtx(T.binhduong + 3.4, T.tayninh + 0.6), hlCtx(T.vong + 2.2, T.tiendo));
  const hlQL = hlCtx(T.binhduong + 4.4, T.tayninh + 0.8);
  const hlTL = Math.max(hlCtx(T.tayninh + 5.2, T.cuoi), hlCtx(T.vong + 2.2, T.tiendo));
  const ringPulse = t >= T.vong && t < T.tiendo ? 0.5 + 0.5 * Math.sin((t - T.vong) * 5) : 0;
  const ctxLine = (d: string, a: number, color: string) => <>
    <RouteLine d={d} sw={sw} color="#E8E0F0" faint w={0.8} />
    {a > 0 && <g opacity={a}><RouteLine d={d} sw={sw} color={color} w={0.8} /></g>}
  </>;

  return (
    <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <Img src={staticFile("cbds_vd4/region.jpg")} style={{ position: "absolute", left: REG.left, top: REG.top, width: REG.w, height: REG.h, filter: "saturate(0.8) brightness(0.6)" }} />
        <Img src={staticFile("cbds_vd4/sat.jpg")} style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, filter: "saturate(0.85) brightness(0.72)" }} />
        <svg width={IW} height={IH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <Defs />
          {/* vầng sáng trung tâm khi nói "vòng bao quanh" */}
          {(() => { const a = Math.max(hlCtx(1.0, T.tong + 0.5) * 0.8, hlCtx(T.vong + 0.4, T.tiendo)); return a > 0 ? <circle cx={P.center[0]} cy={P.center[1]} r={900} fill="url(#cityGlow)" opacity={a} /> : null; })()}
          {ctxLine(multi(VD4.ltdg), hlLTDG, PINK)}
          {ctxLine(multi(VD4.ct30), hlCT, PINK)}
          {ctxLine(multi(VD4.tl), hlTL, PINK)}
          {ctxLine(multi(VD4.ql13), hlQL, ORANGE)}
          {/* tuyến Vành đai 4 */}
          <RouteLine d={pathBetween(0, TOTAL)} sw={sw} color={GOLD} faint />
          {!driving && <RouteLine d={pathBetween(0, t < T.dau ? drawn : TOTAL)} sw={sw} color={GOLD} w={1 + 0.5 * ringPulse} />}
          {driving && <RouteLine d={pathBetween(0, carD)} sw={sw} color={GOLD} />}
          {sectionsOn > 0 && <g opacity={sectionsOn}>{SECTIONS.map((s, i) => {
            const a = prog(t * FPS, (T.tong + 0.3 + i * 0.25) * FPS, 18);
            return <RouteLine key={i} d={pathBetween(s.a, s.a + (s.b - s.a) * a)} sw={sw} color={s.c} w={1.15} />;
          })}</g>}
          {/* chấm sáng chạy vòng (tổng quan) */}
          {t >= T.vong && t < T.loiich && [0, 1, 2, 3].map((i) => {
            const d = ((t - T.vong) * TOTAL / 7 + (i * TOTAL) / 4) % TOTAL; const p = pointAt(d);
            return <g key={i}><circle cx={p[0]} cy={p[1]} r={26 * sw} fill={WHITE} opacity={0.25} /><circle cx={p[0]} cy={p[1]} r={12 * sw} fill={WHITE} /></g>;
          })}
          {/* điểm đầu / cuối / nút giao */}
          {[P.phumy, P.hiepphuoc, ...JUNCS].map((p, i) => <g key={i} opacity={interpolate(t, [4.5, 5.5], [0, 1], clamp)}>
            <circle cx={p[0]} cy={p[1]} r={11 * sw} fill="#0B1410" opacity={0.85} /><circle cx={p[0]} cy={p[1]} r={7.5 * sw} fill={GOLD} /><circle cx={p[0]} cy={p[1]} r={3.8 * sw} fill={WHITE} />
          </g>)}
          {/* vòng lan toả quanh nút giao (lợi ích) */}
          {beat.k === "loiich" && JUNCS.concat([P.phumy, P.hiepphuoc]).map((p, i) => {
            const a = prog(lf, 4 + i * 6, 22), R = (5000 / VD4.mpp) * a;
            return <circle key={i} cx={p[0]} cy={p[1]} r={R} fill={GOLD} fillOpacity={0.13} stroke={GOLD} strokeWidth={3 * sw} strokeOpacity={0.9} />;
          })}
          {beat.k === "dau" && <Pin at={P.phumy} sw={sw} lf={lf} color={CYAN} />}
          {beat.k === "dongnai" && <Pin at={P.ltdg} sw={sw} lf={lf} color={PINK} a={prog(lf, 30, 10)} />}
          {beat.k === "thubien" && <Pin at={P.thubien} sw={sw} lf={lf} color={CYAN} />}
          {beat.k === "binhduong" && <><Pin at={P.ct30} sw={sw} lf={lf} color={PINK} a={prog(lf, 105, 10)} /><Pin at={P.ql13} sw={sw} lf={lf} color={ORANGE} a={prog(lf, 135, 10)} /></>}
          {beat.k === "tayninh" && <Pin at={P.tl} sw={sw} lf={lf} color={PINK} a={prog(lf, 160, 10)} />}
          {beat.k === "cuoi" && <Pin at={P.hiepphuoc} sw={sw} lf={lf} color={CYAN} />}
          {/* xe chạy trên tuyến */}
          {driving
            ? <><Truck d={Math.max(0, carD - 60 * sw)} sw={sw} lane={-5} /><Car d={carD} sw={sw} lane={5} /></>
            : t >= T.vong && <>{[0.12, 0.37, 0.62, 0.87].map((q, i) => <Truck key={i} d={(q * TOTAL + (t - T.vong) * 140) % TOTAL} sw={sw} lane={i % 2 ? 5 : -5} color={i % 2 ? "#2F6FC8" : "#C8492F"} />)}</>}
        </svg>
      </div>

      {!bare && <>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.15) 28%, rgba(0,0,0,0) 45%, rgba(0,0,0,0) 66%, rgba(0,0,0,0.3) 76%, rgba(0,0,0,0.72) 100%)" }} />

        {/* nhãn địa danh gắn trên bản đồ */}
        {LABELS.map((L, i) => {
          const a = interpolate(t, [L.a, L.a + 0.4, L.b - 0.3, L.b], [0, 1, 1, 0], clamp);
          if (a <= 0) return null;
          const [x, y] = scr(L.at);
          const up = (L.dy ?? 1) < 0;
          const left = Math.max(110, Math.min(970 - 600, x - 300));
          const top = up ? y - 92 : y + 30;
          if (top < 560 || top > 1340) return null;
          return <div key={i} style={{ position: "absolute", left, top, width: 600, display: "flex", justifyContent: "center", opacity: a, transform: `scale(${0.85 + 0.15 * a})` }}>
            <div style={{ fontFamily: F, fontWeight: 800, fontSize: 30, color: L.c === WHITE ? DARK : DARK, background: L.c, borderRadius: 12, padding: "6px 14px", boxShadow: "0 4px 16px rgba(0,0,0,0.55)", whiteSpace: "nowrap" }}>{L.t}</div>
          </div>;
        })}
        {beat.k === "loiich" && AREAS.map((A, i) => {
          const a = prog(lf, 50 + i * 12, 8);
          const [x, y] = scr(A.at);
          return <div key={i} style={{ position: "absolute", left: Math.max(118, Math.min(962 - 260, x - 130)), top: y - 24, width: 260, display: "flex", justifyContent: "center", opacity: a, transform: `translateY(${(1 - a) * 16}px)` }}>
            <div style={{ fontFamily: F, fontWeight: 800, fontSize: 30, color: WHITE, textShadow: shadow, background: "rgba(10,18,14,0.72)", border: `2px solid ${GOLD}`, borderRadius: 40, padding: "4px 16px", whiteSpace: "nowrap" }}>{A.t}</div>
          </div>;
        })}

        {/* chú giải */}
        <div style={{ position: "absolute", left: 108, top: 170, width: 864, display: "flex", flexWrap: "wrap", columnGap: 24, rowGap: 6, fontFamily: F, fontWeight: 700, fontSize: 26, color: WHITE, textShadow: shadow }}>
          {sectionsOn > 0.05 ? <>
            {[["TP.HCM", CYAN], ["Đồng Nai", ORANGE], ["Tây Ninh", GREEN]].map(([n, c]) => <span key={n} style={{ opacity: sectionsOn }}><span style={{ display: "inline-block", width: 40, height: 8, background: c, verticalAlign: "middle", marginRight: 10 }} />{n}</span>)}
          </> : <>
            <span><span style={{ display: "inline-block", width: 40, height: 8, background: GOLD, verticalAlign: "middle", marginRight: 10 }} />Vành đai 4</span>
            {Math.max(hlLTDG, hlCT, hlTL) > 0.05 && <span><span style={{ display: "inline-block", width: 40, height: 8, background: PINK, verticalAlign: "middle", marginRight: 10 }} />Cao tốc hướng tâm</span>}
            {hlQL > 0.05 && <span><span style={{ display: "inline-block", width: 40, height: 8, background: ORANGE, verticalAlign: "middle", marginRight: 10 }} />Quốc lộ 13</span>}
          </>}
        </div>

        {beat.head && (() => {
          const a = bi === 0 ? 1 : prog(lf, 0, 8);
          return (
            <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, textShadow: shadow }}>
              <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 2, color: GOLD }}>{beat.head.kicker}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 104 : 116, lineHeight: 1.08, letterSpacing: -2, color: WHITE, whiteSpace: "nowrap", marginTop: 10 }}>{beat.head.h1}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 96 : 66, lineHeight: 1.1, letterSpacing: -1, color: GOLD, whiteSpace: "nowrap" }}>{beat.head.h2}</div>
            </div>
          );
        })()}

        {beat.info && (() => {
          const a = prog(lf, 4, 10);
          const col = beat.info.color ?? WHITE;
          return (
            <div style={{ position: "absolute", left: 108, top: 250, width: 864, opacity: a, transform: `translateY(${(1 - a) * 24}px)` }}>
              {beat.info.tag && <div style={{ display: "inline-block", fontFamily: F, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: DARK, background: col === WHITE ? GOLD : col, borderRadius: 10, padding: "6px 16px" }}>{beat.info.tag}</div>}
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: 62, lineHeight: 1.12, color: WHITE, marginTop: 16, textShadow: shadow }}>{beat.info.t}</div>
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
                  <div style={{ fontFamily: F, fontWeight: 800, fontSize: 52, lineHeight: 1.05, color: c.color ?? GOLD, whiteSpace: "nowrap" }}>{c.big}</div>
                  <div style={{ fontFamily: F, fontWeight: 600, fontSize: 27, color: WHITE, marginTop: 8 }}>{c.small}</div>
                </div>
              );
            })}
          </div>
        )}

        {/* thanh tiến độ 7/10 dự án thành phần */}
        {beat.k === "tiendo" && (
          <div style={{ position: "absolute", left: 108, top: 1250, width: 864, display: "flex", gap: 10, opacity: prog(lf, 26, 8) }}>
            {Array.from({ length: 10 }).map((_, i) => {
              const on = i < 7 && lf > 34 + i * 6;
              return <div key={i} style={{ flex: 1, height: 26, borderRadius: 8, background: on ? GOLD : "rgba(255,255,255,0.18)", border: "2px solid rgba(255,255,255,0.5)", boxShadow: on ? `0 0 16px ${GOLD}` : "none" }} />;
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
        Ảnh vệ tinh: Sentinel-2 cloudless 2016 by EOX · Tuyến: © OpenStreetMap contributors · Hướng tuyến theo quy hoạch, minh hoạ
      </div>}

      {!bare && <Audio src={staticFile("cbds_vd4/voice.wav")} />}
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
    </AbsoluteFill>
  );
};
