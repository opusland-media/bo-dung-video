import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { CT_TIMING } from "./CBDSCtTiming";
import { CT } from "./CBDSCtData";

/**
 * Chuyện BĐS: "Cao tốc TP.HCM – Thủ Dầu Một – Chơn Thành" trên ảnh vệ tinh (dọc 1080×1920).
 * Cùng phong cách CBDSTuyen / CBDSMetro1KD đã duyệt.
 * Bản đồ: Sentinel-2 cloudless 2016 (EOX, CC BY 4.0). Tuyến: © OpenStreetMap contributors (relation 18525852).
 * Số liệu: Thanh Niên 29/10/2026, Báo Xây dựng 30/10/2026, Tuổi Trẻ 06/10/2026, VietnamPlus 05/09/2026, CafeLand 14/08/2026.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff", ORANGE = "#FF9F43";
const FPS = 30, W = 1080, H = 1920;
const IW = 2563, IH = 7662; // kích thước ảnh vệ tinh
const SAFE = { l: 108, r: 972, t: 150, b: 1770 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1);
const prog = (f: number, a: number, d: number) => interpolate(f, [a, a + d], [0, 1], { ...clamp, easing: ease });

type Pt = [number, number];
const PTS = CT.pts as unknown as Pt[];
const P = { nam: CT.nam as unknown as Pt, vd3: CT.vd3pt as unknown as Pt, vd4: CT.vd4x as unknown as Pt, bac: CT.bac as unknown as Pt };

/* ---------- hình học theo quãng đường dọc tuyến (Nam → Bắc) ---------- */
const cum: number[] = [0];
for (let i = 1; i < PTS.length; i++) cum.push(cum[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1]));
const TOTAL = cum[cum.length - 1];
const pointAt = (d: number): Pt => {
  d = Math.max(0, Math.min(TOTAL, d));
  let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
  const a = PTS[i - 1], b = PTS[i], t = (d - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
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
// điểm dừng của xe: theo toạ độ y (Bắc lên trên)
const atY = (y: number) => { for (let i = 1; i < PTS.length; i++) if (PTS[i][1] <= y) return cum[i]; return TOTAL; };
const OY = 1070; // ảnh vệ tinh mở rộng thêm về phía Bắc: toạ độ camera bên dưới viết theo khung cũ, cộng OY
const STOP: Record<string, number> = { nam: 0, tanuyen: atY(4750 + OY), vd4: distOf(P.vd4), dongnai: atY(1500 + OY), bac: TOTAL };
const pathBetween = (a: number, b: number): string => {
  if (b <= a) return "";
  const pts: Pt[] = [pointAt(a)];
  for (let i = 0; i < PTS.length; i++) if (cum[i] > a && cum[i] < b) pts.push(PTS[i]);
  pts.push(pointAt(b));
  return "M" + pts.map((p) => p.join(" ")).join(" L");
};
const poly = (L: readonly (readonly number[])[]) => "M" + L.map((p) => p.join(" ")).join(" L");
const multi = (LL: readonly (readonly (readonly number[])[])[]) => LL.map((L) => poly(L)).join(" ");

type Cam = { cx: number; cy: number; s: number };
type Card = { big: string; small: string; color?: string };
type Beat = {
  k: string; cam: Cam; to?: string; pin?: keyof typeof P; hl?: ("vd3" | "vd4" | "ql13" | "ql14")[];
  info?: { t: string; sub?: string; tag?: string; color?: string };
  cards?: Card[]; cap: string[];
  head?: { kicker: string; h1: string; h2: string };
};
const WIDE: Cam = { cx: 1350, cy: 3250, s: 0.43 };
const BEATS: Beat[] = [
  { k: "hook", cam: WIDE, head: { kicker: "VÌ SAO ĐƯỢC CHỜ ĐỢI?", h1: "CAO TỐC", h2: "TP.HCM – Chơn Thành" },
    cap: ["Cao tốc *TP.HCM – Thủ Dầu Một – Chơn Thành*", "hơn *52 km*, tối đa *100 km/h*", "nối thẳng lên *cửa ngõ Tây Nguyên*"] },
  { k: "tong", cam: { cx: 1350, cy: 3250, s: 0.46 }, cards: [{ big: "52+", small: "km" }, { big: "4 làn", small: "giai đoạn đầu" }, { big: "6 làn", small: "theo quy hoạch", color: CYAN }],
    cap: ["Dài *hơn 52 km*", "giai đoạn đầu *4 làn*, có *làn khẩn cấp*", "quy hoạch *6 làn*"] },
  { k: "dau", cam: { cx: 1750, cy: 5950, s: 0.85 }, to: "nam", pin: "nam", hl: ["vd3"], info: { t: "Kết nối Vành đai 3", sub: "Phía Nam tuyến, hướng về TP.HCM", tag: "ĐIỂM ĐẦU", color: CYAN },
    cap: ["Phía Nam, tuyến kết nối", "*Vành đai 3 TP.HCM*"] },
  { k: "tanuyen", cam: { cx: 1700, cy: 5100, s: 0.75 }, to: "tanuyen", info: { t: "Đi lên phía Bắc", sub: "Tân Khánh · Tân Hiệp · Vĩnh Tân · Tân Uyên", tag: "CAO TỐC 4 LÀN" },
    cap: ["Qua *Tân Khánh*, *Tân Hiệp*", "*Vĩnh Tân*, *Tân Uyên*"] },
  { k: "vd4", cam: { cx: 1590, cy: 4350, s: 1.0 }, to: "vd4", pin: "vd4", hl: ["vd4"], info: { t: "Giao Vành đai 4", sub: "Nút giao liên thông", tag: "NÚT GIAO", color: CYAN },
    cap: ["Cắt qua *Vành đai 4*", "có *nút giao liên thông*"] },
  { k: "binhco", cam: { cx: 1400, cy: 2500, s: 0.6 }, to: "dongnai", info: { t: "Bình Cơ · Phước Hòa · An Long", sub: "Rồi sang địa phận Đồng Nai", tag: "CAO TỐC 4 LÀN" },
    cap: ["Qua *Bình Cơ*, *Phước Hòa*, *An Long*", "rồi sang *Đồng Nai*"] },
  { k: "cuoi", cam: { cx: 1000, cy: 700, s: 1.0 }, to: "bac", pin: "bac", hl: ["ql14"], info: { t: "Điểm cuối · Chơn Thành", sub: "Nối cao tốc Gia Nghĩa – Chơn Thành, đường Hồ Chí Minh, QL14", tag: "LÊN TÂY NGUYÊN", color: ORANGE },
    cap: ["Điểm cuối ở *Chơn Thành*", "nối *Gia Nghĩa – Chơn Thành*", "*đường Hồ Chí Minh*, *QL14*", "đi tiếp lên *Tây Nguyên*"] },
  { k: "nutgiao", cam: WIDE, cards: [{ big: "6", small: "nút giao lớn" }, { big: "4", small: "ở TP.HCM" }, { big: "2", small: "ở Đồng Nai", color: CYAN }],
    cap: ["*6 nút giao* liên thông lớn", "*4* ở TP.HCM, *2* ở Đồng Nai"] },
  { k: "ql13", cam: { cx: 1250, cy: 3000, s: 0.45 }, hl: ["ql13"], info: { t: "Thêm một trục lên phía Bắc", sub: "Chạy phía đông Quốc lộ 13", tag: "TRỤC MỚI" },
    cap: ["Chạy phía đông *Quốc lộ 13*", "thêm một *trục cao tốc mới*"] },
  { k: "loiich", cam: WIDE, hl: ["vd3", "vd4"], info: { t: "Ai hưởng lợi?", sub: "Khu vực quanh các nút giao", tag: "LỢI ÍCH", color: GOLD },
    cap: ["*Tân Uyên*, *Bắc Tân Uyên*", "*Phú Giáo*, *Chơn Thành*", "nối nhanh hơn *Vành đai 3, 4*", "quanh *nút giao* hưởng lợi trước"] },
  { k: "tiendo", cam: { cx: 1350, cy: 3250, s: 0.46 }, cards: [{ big: "2/2025", small: "khởi công" }, { big: "cuối 2026", small: "đoạn Đồng Nai" }, { big: "6/2028", small: "toàn tuyến", color: CYAN }],
    cap: ["Khởi công *tháng 2/2025*", "đoạn Đồng Nai phấn đấu *cuối năm nay*", "toàn tuyến dự kiến *tháng 6/2028*"] },
  { k: "cta", cam: WIDE, head: { kicker: "CHUYỆN BĐS", h1: "NHÀ BẠN GẦN", h2: "NÚT GIAO NÀO?" }, cap: ["Bình luận để mình *xem giúp* nhé"] },
];
new Set(BEATS.map((b) => b.cam)).forEach((c) => { c.cy += OY; });

const startOf = (k: string) => Math.round((CT_TIMING.starts as Record<string, number>)[k] * FPS);
export const CBDS_CT_FRAMES = Math.round(CT_TIMING.total * FPS) + 45;

/* ---------- xe ô tô nhìn từ trên xuống ---------- */
const angleAt = (d: number) => { const a = pointAt(d - 8), b = pointAt(d + 8); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; };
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
  </defs>
);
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
      <path d={`M ${-k(9)} ${-Wd / 2 + k(1.8)} L ${-k(12)} ${-Wd / 2 + k(2.6)} L ${-k(12)} ${Wd / 2 - k(2.6)} L ${-k(9)} ${Wd / 2 - k(1.8)} Z`} fill="url(#cGlass)" />
      <rect x={L / 2 - k(2)} y={-Wd / 2 + k(1.5)} width={k(1.6)} height={k(3)} rx={k(0.6)} fill="#FFF3C4" />
      <rect x={L / 2 - k(2)} y={Wd / 2 - k(4.5)} width={k(1.6)} height={k(3)} rx={k(0.6)} fill="#FFF3C4" />
      <rect x={-L / 2 + k(0.4)} y={-Wd / 2 + k(1.5)} width={k(1.4)} height={k(3)} fill="#D7262E" />
      <rect x={-L / 2 + k(0.4)} y={Wd / 2 - k(4.5)} width={k(1.4)} height={k(3)} fill="#D7262E" />
    </g>
  );
};

/* ---------- nét tuyến ---------- */
const RouteLine: React.FC<{ d: string; sw: number; color: string; faint?: boolean; dash?: boolean }> = ({ d, sw, color, faint, dash }) => {
  if (!d) return null;
  const j = { fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  if (faint) return <>
    <path d={d} {...j} stroke="#0B1410" strokeOpacity={0.7} strokeWidth={8 * sw} />
    <path d={d} {...j} stroke={color} strokeOpacity={0.8} strokeWidth={3.5 * sw} strokeDasharray={dash ? `${9 * sw} ${6 * sw}` : undefined} />
  </>;
  return <>
    <path d={d} {...j} stroke={color} strokeOpacity={0.45} strokeWidth={22 * sw} filter="url(#lineGlow)" />
    <path d={d} {...j} stroke="#0B1410" strokeOpacity={0.9} strokeWidth={11 * sw} />
    <path d={d} {...j} stroke={color} strokeWidth={7 * sw} />
    <path d={d} {...j} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={1.4 * sw} />
  </>;
};

/* ---------- kiểm tra vùng an toàn ---------- */
const useSafeCheck = (on: boolean, f: number) => {
  React.useEffect(() => {
    if (!on) return;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const bad: string[] = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const txt = (n.textContent ?? "").trim();
      if (!txt) continue;
      const el = n.parentElement as HTMLElement;
      if (!el || el.closest("[data-nosafe]") || getComputedStyle(el).opacity === "0") continue;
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

const Pin: React.FC<{ at: Pt; sw: number; lf: number; color?: string }> = ({ at, sw, lf, color = WHITE }) => {
  const [x, y] = at; const pulse = (lf % 30) / 30;
  return <>
    <circle cx={x} cy={y} r={(20 + 46 * pulse) * sw} fill="none" stroke={color} strokeOpacity={1 - pulse} strokeWidth={4 * sw} />
    <circle cx={x} cy={y} r={17 * sw} fill={color} stroke={DARK} strokeWidth={5 * sw} />
    <circle cx={x} cy={y} r={6 * sw} fill={DARK} />
  </>;
};

export const CBDSCaoTocCT: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean }> = ({ safeCheck = false, sfx = true, bare = false, noCredit = false }) => {
  const f = useCurrentFrame();
  useSafeCheck(safeCheck, f);
  let bi = 0; BEATS.forEach((b, i) => { if (f >= startOf(b.k)) bi = i; });
  const beat = BEATS[bi];
  const bs = startOf(beat.k);
  const be = bi + 1 < BEATS.length ? startOf(BEATS[bi + 1].k) : CBDS_CT_FRAMES;
  const lf = Math.max(0, f - bs);

  // camera
  const prev = BEATS[Math.max(0, bi - 1)].cam;
  const t = bi === 0 ? 1 : prog(lf, 0, 26);
  const drift = 1 + 0.035 * Math.min(1, lf / Math.max(1, be - bs));
  const cam = { cx: prev.cx + (beat.cam.cx - prev.cx) * t, cy: prev.cy + (beat.cam.cy - prev.cy) * t, s: (prev.s + (beat.cam.s - prev.s) * t) * drift };
  // câu mở đầu: lia từ Nam lên Bắc
  if (beat.k === "hook") { const h = prog(lf, 0, be - bs); cam.cy = 4300 + OY - 2100 * h; }

  // xe chạy
  const reach = (k?: string) => (k ? STOP[k] : undefined);
  let dPrev = 0, dNow = 0;
  for (let i = 0; i <= bi; i++) { const r = reach(BEATS[i].to); if (r != null) { dPrev = dNow; dNow = r; } }
  const curTo = reach(beat.to);
  const carD = curTo != null ? dPrev + (dNow - dPrev) * prog(lf, 6, Math.max(20, Math.min(be - bs - 10, 100))) : dNow;
  const iDau = BEATS.findIndex((b) => b.k === "dau"), iCuoi = BEATS.findIndex((b) => b.k === "cuoi");
  const driving = bi >= iDau && bi <= iCuoi;
  const hl = new Set(beat.hl ?? []);

  const hw = W / 2 / cam.s, hh = H / 2 / cam.s;
  cam.cx = Math.min(IW - hw, Math.max(hw, cam.cx));
  cam.cy = Math.min(IH - hh, Math.max(hh, cam.cy));
  const tx = W / 2 - cam.cx * cam.s, ty = H / 2 - cam.cy * cam.s;
  const sw = 1 / cam.s;
  const fadeIn = prog(lf, 6, 14);
  const ctx = (k: "vd3" | "vd4" | "ql13" | "ql14", L: string, label?: string) => hl.has(k)
    ? <g opacity={fadeIn}><RouteLine d={L} sw={sw} color={k === "ql13" || k === "ql14" ? ORANGE : CYAN} /></g>
    : <RouteLine d={L} sw={sw} color={k === "ql13" || k === "ql14" ? "#E8D9C4" : "#BFEFFF"} faint />;

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <Img src={staticFile("cbds_ct/sat.jpg")} style={{ width: IW, height: IH, filter: "saturate(0.85) brightness(0.8)" }} />
        <svg width={IW} height={IH} style={{ position: "absolute", left: 0, top: 0 }}>
          <Defs />
          {ctx("ql13", multi(CT.ql13))}
          {ctx("ql14", multi(CT.ql14))}
          {ctx("vd4", multi(CT.vd4))}
          {ctx("vd3", multi(CT.vd3))}
          {/* đoạn phía Nam nối Vành đai 3: OSM chưa vẽ, minh hoạ nét đứt */}
          <RouteLine d={poly([P.vd3, P.nam])} sw={sw} color={GOLD} faint dash />
          <RouteLine d={pathBetween(0, TOTAL)} sw={sw} color={GOLD} faint />
          <RouteLine d={driving ? pathBetween(0, carD) : pathBetween(0, TOTAL)} sw={sw} color={GOLD} />
          {[P.vd4, P.bac].map((p, i) => <g key={i}>
            <circle cx={p[0]} cy={p[1]} r={11 * sw} fill="#0B1410" opacity={0.85} /><circle cx={p[0]} cy={p[1]} r={7.5 * sw} fill={GOLD} /><circle cx={p[0]} cy={p[1]} r={3.8 * sw} fill={WHITE} />
          </g>)}
          {beat.k === "loiich" && [P.nam, P.vd4, P.bac].map((p, i) => {
            const a = prog(lf, 6 + i * 8, 20), R = (2500 / CT.mpp) * a;
            return <circle key={i} cx={p[0]} cy={p[1]} r={R} fill={GOLD} fillOpacity={0.12} stroke={GOLD} strokeWidth={3 * sw} strokeOpacity={0.9} />;
          })}
          {beat.pin && <Pin at={P[beat.pin]} sw={sw} lf={lf} />}
          {driving || bi > iCuoi
            ? <><Car d={Math.max(0, carD - 70 * sw)} sw={sw} lane={-5} /><Car d={carD} sw={sw} lane={5} /></>
            : <Car d={40 * sw} sw={sw} />}
        </svg>
      </div>
      {!bare && <>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.15) 30%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.2) 70%, rgba(0,0,0,0.7) 100%)" }} />

        <div style={{ position: "absolute", left: 108, top: 170, width: 864, display: "flex", flexWrap: "wrap", columnGap: 26, rowGap: 6, fontFamily: F, fontWeight: 700, fontSize: 26, color: WHITE, textShadow: shadow }}>
          <span><span style={{ display: "inline-block", width: 40, height: 8, background: GOLD, verticalAlign: "middle", marginRight: 10 }} />Cao tốc mới</span>
          {(hl.has("vd3") || hl.has("vd4")) && <span><span style={{ display: "inline-block", width: 40, height: 8, background: CYAN, verticalAlign: "middle", marginRight: 10 }} />{hl.has("vd3") && hl.has("vd4") ? "Vành đai 3, 4" : hl.has("vd3") ? "Vành đai 3" : "Vành đai 4"}</span>}
          {(hl.has("ql13") || hl.has("ql14")) && <span><span style={{ display: "inline-block", width: 40, height: 8, background: ORANGE, verticalAlign: "middle", marginRight: 10 }} />{hl.has("ql13") ? "Quốc lộ 13" : "Quốc lộ 14"}</span>}
        </div>

        {beat.head && (() => {
          const a = bi === 0 ? 1 : prog(lf, 0, 8);
          return (
            <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, textShadow: shadow }}>
              <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: GOLD }}>{beat.head.kicker}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 104 : 110, lineHeight: 1.08, letterSpacing: -2, color: WHITE, whiteSpace: "nowrap", marginTop: 10 }}>{beat.head.h1}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 96 : 68, lineHeight: 1.1, letterSpacing: -1, color: GOLD, whiteSpace: "nowrap" }}>{beat.head.h2}</div>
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
              {beat.info.sub && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 36, lineHeight: 1.25, color: "rgba(255,255,255,0.92)", marginTop: 8, textShadow: shadow }}>{beat.info.sub}</div>}
            </div>
          );
        })()}

        {beat.cards && (
          <div style={{ position: "absolute", left: 108, top: 250, width: 864, display: "flex", gap: 20 }}>
            {beat.cards.map((c, i) => {
              const a = prog(lf, 4 + i * 8, 10);
              return (
                <div key={i} style={{ flex: 1, minWidth: 0, background: "rgba(10,18,14,0.78)", border: `3px solid ${c.color ?? GOLD}`, borderRadius: 22, padding: "18px 16px", opacity: a, transform: `translateY(${(1 - a) * 30}px)` }}>
                  <div style={{ fontFamily: F, fontWeight: 800, fontSize: 46, lineHeight: 1.05, color: c.color ?? GOLD, whiteSpace: "nowrap" }}>{c.big}</div>
                  <div style={{ fontFamily: F, fontWeight: 600, fontSize: 28, color: WHITE, marginTop: 8 }}>{c.small}</div>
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
        Ảnh vệ tinh: Sentinel-2 cloudless 2016 by EOX · Tuyến: © OpenStreetMap contributors · Đoạn nét đứt phía Nam: minh hoạ
      </div>}

      {!bare && <Audio src={staticFile("cbds_ct/voice.wav")} />}
      {sfx && !bare && BEATS.map((b, i) => (
        <Sequence key={b.k} from={Math.max(0, startOf(b.k) - (i > 0 && b.cam === WIDE ? 6 : 0))} durationInFrames={40}>
          <Audio src={staticFile(`audio/cs_cut/${i === 0 ? "hit" : b.cam === WIDE ? "swoosh" : b.cards ? "snap" : "tick"}.wav`)} volume={0.6} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
