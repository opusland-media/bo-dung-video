import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { M1KD_TIMING } from "./CBDSM1kdTiming";
import { M1KD } from "./CBDSM1kdData";

/**
 * Chuyện BĐS: "Metro số 1 kéo dài lên Thành phố mới Bình Dương" trên ảnh vệ tinh (dọc 1080×1920).
 * Cùng phong cách CBDSTuyen (metro Thủ Dầu Một – Tao Đàn) đã duyệt.
 * Bản đồ: Sentinel-2 cloudless 2016 (EOX, CC BY 4.0). Tuyến: © OpenStreetMap contributors.
 * Ga đặt theo lý trình trong phương án hướng tuyến (Tiền Phong 07/09/2026, CafeLand 08/09/2026).
 * Tiến độ: Tuổi Trẻ 25/11/2026, Tiền Phong 10/12/2026.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff";
const FPS = 30, W = 1080, H = 1920;
const IW = 3379, IH = 4035; // kích thước ảnh vệ tinh
const SAFE = { l: 108, r: 972, t: 150, b: 1770 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1);
const prog = (f: number, a: number, d: number) => interpolate(f, [a, a + d], [0, 1], { ...clamp, easing: ease });

type Pt = [number, number];
const PTS = M1KD.pts as unknown as Pt[];
const ST = M1KD.st as unknown as Record<string, Pt>;
const MAIN = ["S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "S10", "S11", "S12", "S13", "S14", "S15", "S16", "S17"];

/* ---------- hình học theo quãng đường dọc tuyến ---------- */
const cum: number[] = [0];
for (let i = 1; i < PTS.length; i++) cum.push(cum[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1]));
const TOTAL = cum[cum.length - 1];
const pointAt = (d: number): Pt => {
  d = Math.max(0, Math.min(TOTAL, d));
  let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
  const a = PTS[i - 1], b = PTS[i], t = (d - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
};
// quãng đường tới mỗi ga: chiếu ga lên đoạn gần nhất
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
const SD: Record<string, number> = Object.fromEntries(Object.keys(ST).map((k) => [k, distOf(ST[k])]));
const D0 = SD.S1, D1 = SD.S17;
const pathBetween = (a: number, b: number): string => {
  if (b <= a) return "";
  const pts: Pt[] = [pointAt(a)];
  for (let i = 0; i < PTS.length; i++) if (cum[i] > a && cum[i] < b) pts.push(PTS[i]);
  pts.push(pointAt(b));
  return "M" + pts.map((p) => p.join(" ")).join(" L");
};
const poly = (L: readonly (readonly number[])[]) => "M" + L.map((p) => p.join(" ")).join(" L");

type Cam = { cx: number; cy: number; s: number };
type Card = { big: string; small: string; color?: string };
type Beat = {
  k: string; cam: Cam; to?: string;
  pin?: string; info?: { t: string; sub?: string; tag?: string; color?: string };
  cards?: Card[]; cap: string[];
  head?: { kicker: string; h1: string; h2: string };
};
const WIDE: Cam = { cx: 1760, cy: 1960, s: 0.5 };
const BEATS: Beat[] = [
  { k: "hook", cam: WIDE, head: { kicker: "DỰ KIẾN KHỞI CÔNG 12/2026", h1: "METRO SỐ 1", h2: "lên Bình Dương" },
    cap: ["Metro số 1 lên *Thành phố mới*", "*19 ga*, toàn tuyến *trên cao*", "Nhà bạn có *gần ga nào* không?"] },
  { k: "tong", cam: { cx: 1760, cy: 1960, s: 0.54 }, cards: [{ big: "30,66", small: "km" }, { big: "19", small: "ga trên cao" }, { big: "7", small: "phường" }],
    cap: ["Dài khoảng *30,66 km*", "đi qua *7 phường*"] },
  { k: "s1", cam: { cx: 1030, cy: 1000, s: 1.0 }, to: "S1", pin: "S1", info: { t: "Ga S1 · vòng xoay A1", sub: "Trung tâm Thành phố mới Bình Dương", tag: "GA ĐẦU TUYẾN" },
    cap: ["Ga đầu *S1* ở vòng xoay *A1*", "chạy giữa đường *Hùng Vương*"] },
  { k: "s5", cam: { cx: 920, cy: 1350, s: 0.95 }, to: "S5", pin: "S5", info: { t: "Ga S5 · đường Hùng Vương", sub: "Đổi sang metro Thủ Dầu Một – Tao Đàn", tag: "GA TRUNG CHUYỂN", color: CYAN },
    cap: ["Ga *S5* đổi sang metro", "*Thủ Dầu Một – Tao Đàn*"] },
  { k: "mptv", cam: { cx: 1080, cy: 1780, s: 0.85 }, to: "S7", info: { t: "Đường Mỹ Phước – Tân Vạn", sub: "Qua phường Phú Lợi, Thuận Giao", tag: "ĐI TRÊN CAO" },
    cap: ["Theo đường *Mỹ Phước – Tân Vạn*", "qua *Phú Lợi*, *Thuận Giao*"] },
  { k: "s8", cam: { cx: 1220, cy: 1950, s: 1.0 }, to: "S8", pin: "S8", info: { t: "Ga S8 · Thuận Giao", sub: "Ngay khu bến xe Bình Dương mới", tag: "ĐẦU MỐI XE KHÁCH" },
    cap: ["Ga *S8* đặt ngay khu", "*bến xe Bình Dương mới*"] },
  { k: "s11", cam: { cx: 1630, cy: 2330, s: 1.0 }, to: "S11", pin: "S11", info: { t: "Ga S11 · An Phú", sub: "Đổi sang ga An Phú, metro số 3", tag: "GA TRUNG CHUYỂN", color: CYAN },
    cap: ["Ga *S11* An Phú, nối", "*đường sắt quốc gia* và *metro số 3*"] },
  { k: "dian", cam: { cx: 1900, cy: 2560, s: 0.9 }, to: "S14", info: { t: "Lê Hồng Phong · Dĩ An", sub: "Song song đường sắt quốc gia", tag: "ĐI TRÊN CAO" },
    cap: ["Vào *Dĩ An*, theo *Lê Hồng Phong*", "song song *đường sắt quốc gia*"] },
  { k: "s17", cam: { cx: 2480, cy: 2980, s: 0.9 }, to: "S17", pin: "S17", info: { t: "Ga cuối S17 · Đông Hòa", sub: "Sát khu Suối Tiên, nối metro Đồng Nai", tag: "NỐI METRO SỐ 1 HIỆN HỮU", color: CYAN },
    cap: ["Ga *S16* nối ga *Nghĩa Sơn*", "ga cuối *S17* ở *Đông Hòa*", "nối *metro số 1* và *Đồng Nai*"] },
  { k: "tocdo", cam: { cx: 1760, cy: 1960, s: 0.54 }, cards: [{ big: "110 km/h", small: "tốc độ tối đa đề xuất", color: CYAN }],
    cap: ["Tối đa khoảng *110 km/h*"] },
  { k: "loiich", cam: WIDE, info: { t: "Ai hưởng lợi?", sub: "Nhà trong bán kính đi bộ quanh ga", tag: "LỢI ÍCH", color: GOLD },
    cap: ["*Thành phố mới*, *Thuận An*, *Dĩ An*", "đi metro vào mạng lưới *TP.HCM*", "bớt phụ thuộc *xe cá nhân* giờ cao điểm", "nhà quanh ga *hưởng lợi trước*"] },
  { k: "tiendo", cam: { cx: 1760, cy: 1960, s: 0.54 }, cards: [{ big: "25/12", small: "chi bồi thường" }, { big: "30/1", small: "giao mặt bằng" }, { big: "2030", small: "hoàn thành", color: CYAN }],
    cap: ["Bồi thường từ *25/12* năm nay", "bàn giao mặt bằng trước *30/1/2027*", "mục tiêu xong *năm 2030*"] },
  { k: "cta", cam: WIDE, head: { kicker: "CHUYỆN BĐS", h1: "NHÀ BẠN GẦN", h2: "GA NÀO?" }, cap: ["Bình luận để mình *xem giúp* nhé"] },
];

const startOf = (k: string) => Math.round((M1KD_TIMING.starts as Record<string, number>)[k] * FPS);
export const CBDS_M1KD_FRAMES = Math.round(M1KD_TIMING.total * FPS) + 45;

/* ---------- đoàn tàu metro (nhìn từ trên xuống) ---------- */
const CAR = 46, NCAR = 6;
const angleAt = (d: number) => { const a = pointAt(d - 6), b = pointAt(d + 6); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; };
const TrainDefs: React.FC = () => (
  <defs>
    <linearGradient id="tBody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#8E979C" /><stop offset="0.18" stopColor="#D5DADC" />
      <stop offset="0.5" stopColor="#F4F6F6" /><stop offset="0.82" stopColor="#C9CFD2" /><stop offset="1" stopColor="#7C868B" />
    </linearGradient>
    <linearGradient id="tGlass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#0E1A22" /><stop offset="0.45" stopColor="#2B4250" /><stop offset="1" stopColor="#0B141A" />
    </linearGradient>
    <linearGradient id="tRoofBox" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#9AA3A8" /><stop offset="0.5" stopColor="#C4CACD" /><stop offset="1" stopColor="#8A9398" />
    </linearGradient>
    <radialGradient id="tBeam" cx="0" cy="0.5" r="1">
      <stop offset="0" stopColor="#FFF6D8" stopOpacity="0.28" /><stop offset="1" stopColor="#FFF6D8" stopOpacity="0" />
    </radialGradient>
    <filter id="tShadow" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="3" /></filter>
    <filter id="lineGlow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="6" /></filter>
  </defs>
);
const MetroTrain: React.FC<{ d: number; sw: number }> = ({ d, sw }) => {
  const L = CAR * sw, Wd = 16 * sw, gap = 1.6 * sw;
  const cars = Array.from({ length: NCAR }, (_, i) => Math.max(D0, d - i * (L + gap) - L / 2));
  const k = (n: number) => n * sw;
  return (
    <g>
      {cars.map((c, i) => { const [x, y] = pointAt(c), a = angleAt(c);
        return <rect key={"s" + i} transform={`translate(${x + k(7)} ${y + k(10)}) rotate(${a})`} x={-L / 2} y={-Wd / 2} width={L} height={Wd} rx={k(4)} fill="#000" opacity={0.55} filter="url(#tShadow)" />; })}
      {cars.map((c, i) => {
        const [x, y] = pointAt(c), a = angleAt(c);
        const head = i === 0, tail = i === NCAR - 1;
        const nose = k(14);
        const shape = head
          ? `M ${-L / 2} ${-Wd / 2} H ${L / 2 - nose} C ${L / 2 - k(3)} ${-Wd / 2} ${L / 2} ${-Wd * 0.3} ${L / 2} 0 C ${L / 2} ${Wd * 0.3} ${L / 2 - k(3)} ${Wd / 2} ${L / 2 - nose} ${Wd / 2} H ${-L / 2} Z`
          : tail
          ? `M ${L / 2} ${-Wd / 2} H ${-L / 2 + nose} C ${-L / 2 + k(3)} ${-Wd / 2} ${-L / 2} ${-Wd * 0.3} ${-L / 2} 0 C ${-L / 2} ${Wd * 0.3} ${-L / 2 + k(3)} ${Wd / 2} ${-L / 2 + nose} ${Wd / 2} H ${L / 2} Z`
          : `M ${-L / 2} ${-Wd / 2} H ${L / 2} V ${Wd / 2} H ${-L / 2} Z`;
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}>
            {head && <path d={`M ${L / 2} ${-k(4)} L ${L / 2 + k(60)} ${-k(16)} L ${L / 2 + k(60)} ${k(16)} L ${L / 2} ${k(4)} Z`} fill="url(#tBeam)" />}
            <path d={shape} fill="url(#tBody)" stroke="#3A4246" strokeWidth={k(0.8)} />
            <rect x={-L / 2 + k(head ? 4 : 5)} y={Wd / 2 - k(3.2)} width={L - k(head || tail ? 18 : 10)} height={k(2.2)} fill="url(#tGlass)" />
            <rect x={-L / 2 + k(tail ? 14 : 5)} y={-Wd / 2 + k(1)} width={L - k(head || tail ? 18 : 10)} height={k(1.6)} fill="#5E686D" opacity={0.7} />
            <rect x={-L / 2 + k(tail ? 12 : 2)} y={Wd / 2 - k(5)} width={L - k(head || tail ? 14 : 4)} height={k(1.3)} fill={GOLD} opacity={0.9} />
            {[-0.2, 0.2].map((p, j) => (
              <rect key={j} x={L * p - k(6)} y={-k(5.5)} width={k(12)} height={k(11)} rx={k(1.5)} fill="url(#tRoofBox)" stroke="#6B7479" strokeWidth={k(0.6)} />
            ))}
            {[-0.2, 0.2].map((p, j) => [-3, 0, 3].map((q) => (
              <line key={`${j}${q}`} x1={L * p + k(q)} y1={-k(4)} x2={L * p + k(q)} y2={k(4)} stroke="#7D868B" strokeWidth={k(0.6)} />
            )))}
            <line x1={-L / 2 + k(1)} y1={-Wd / 2 + k(1)} x2={-L / 2 + k(1)} y2={Wd / 2 - k(1)} stroke="#2A3135" strokeWidth={k(1.2)} />
            {head && <path d={`M ${L / 2 - k(9)} ${-Wd * 0.36} C ${L / 2 - k(2.5)} ${-Wd * 0.3} ${L / 2 - k(1.2)} ${-Wd * 0.14} ${L / 2 - k(1.2)} 0 C ${L / 2 - k(1.2)} ${Wd * 0.14} ${L / 2 - k(2.5)} ${Wd * 0.3} ${L / 2 - k(9)} ${Wd * 0.36} Z`} fill="url(#tGlass)" />}
          </g>
        );
      })}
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

/* ---------- vòng đi bộ quanh ga ---------- */
const M_PER_PX = M1KD.mpp;
const RINGS = [{ m: 500, min: 6 }, { m: 1000, min: 12 }];
const WalkRings: React.FC<{ at: Pt; sw: number; t: number; label?: boolean; faint?: boolean }> = ({ at, sw, t, label = true, faint }) => {
  const [x, y] = at;
  return (
    <g>
      {RINGS.map((r, i) => {
        const R = r.m / M_PER_PX;
        const a = Math.max(0, Math.min(1, t * 1.6 - i * 0.6));
        const C = 2 * Math.PI * R;
        return (
          <g key={i} opacity={faint ? 0.55 : 1}>
            <circle cx={x} cy={y} r={R} fill={WHITE} fillOpacity={(i === 0 ? 0.1 : 0.05) * a} />
            <circle cx={x} cy={y} r={R} fill="none" stroke="#0B1410" strokeOpacity={0.6} strokeWidth={4.5 * sw} strokeDasharray={`${C * a} ${C}`} transform={`rotate(-90 ${x} ${y})`} />
            <circle cx={x} cy={y} r={R} fill="none" stroke={WHITE} strokeWidth={2 * sw} strokeDasharray={`${C * a} ${C}`} transform={`rotate(-90 ${x} ${y})`} />
            {label && a > 0.95 && (
              <g transform={`translate(${x + R * 0.71} ${y - R * 0.71})`} opacity={Math.min(1, (a - 0.95) * 20)}>
                <rect x={-10 * sw} y={-21 * sw} width={256 * sw} height={42 * sw} rx={21 * sw} fill="#0B1410" fillOpacity={0.88} stroke={WHITE} strokeOpacity={0.6} strokeWidth={1.2 * sw} />
                <text x={118 * sw} y={8 * sw} textAnchor="middle" fontFamily={F} fontWeight={700} fontSize={23 * sw} fill={WHITE}>
                  {r.m >= 1000 ? `${r.m / 1000} km` : `${r.m} m`} ≈ {r.min} phút đi bộ
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
};

const RING_ZOOM = 2.2;
const ringOf = (b: Beat) => (b.pin && MAIN.includes(b.pin) ? b.pin : undefined);
const zoomCam = (b: Beat): Cam => { const [x, y] = ST[ringOf(b)!]; return { cx: x, cy: y + 40, s: RING_ZOOM }; };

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

export const CBDSMetro1KD: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean }> = ({ safeCheck = false, sfx = true, bare = false, noCredit = false }) => {
  const f = useCurrentFrame();
  useSafeCheck(safeCheck, f);
  let bi = 0; BEATS.forEach((b, i) => { if (f >= startOf(b.k)) bi = i; });
  const beat = BEATS[bi];
  const bs = startOf(beat.k);
  const be = bi + 1 < BEATS.length ? startOf(BEATS[bi + 1].k) : CBDS_M1KD_FRAMES;
  const lf = Math.max(0, f - bs);

  // camera
  const prevB = BEATS[Math.max(0, bi - 1)];
  const prev = bi > 0 && ringOf(prevB) ? zoomCam(prevB) : prevB.cam;
  const t = bi === 0 ? 1 : prog(lf, 0, 24);
  const drift = 1 + 0.03 * Math.min(1, lf / Math.max(1, be - bs));
  const cam = { cx: prev.cx + (beat.cam.cx - prev.cx) * t, cy: prev.cy + (beat.cam.cy - prev.cy) * t, s: (prev.s + (beat.cam.s - prev.s) * t) * drift };
  const ring = ringOf(beat);
  const zStart = Math.round((be - bs) * 0.42);
  const zt = ring ? prog(lf, zStart, 26) : 0;
  if (ring) { const z = zoomCam(beat); cam.cx += (z.cx - cam.cx) * zt; cam.cy += (z.cy - cam.cy) * zt; cam.s += (z.s - cam.s) * zt; }

  // tàu chạy
  const reach = (k?: string) => (k ? SD[k] : undefined);
  let dPrev = D0, dNow = D0;
  for (let i = 0; i <= bi; i++) { const r = reach(BEATS[i].to); if (r != null) { dPrev = dNow; dNow = r; } }
  const curTo = reach(beat.to);
  const trainD = curTo != null ? dPrev + (dNow - dPrev) * prog(lf, 6, Math.min(be - bs - 10, 90)) : dNow;
  const iS1 = BEATS.findIndex((b) => b.k === "s1"), iEnd = BEATS.findIndex((b) => b.k === "s17");
  const running = bi >= iS1 && bi <= iEnd;
  const showM1 = bi >= iEnd;   // metro số 1 hiện hữu
  const showTdm = beat.k === "s5";
  const showAllRings = beat.k === "loiich" || beat.k === "cta";

  const hw = W / 2 / cam.s, hh = H / 2 / cam.s;
  cam.cx = Math.min(IW - hw, Math.max(hw, cam.cx));
  cam.cy = Math.min(IH - hh, Math.max(hh, cam.cy));
  const tx = W / 2 - cam.cx * cam.s, ty = H / 2 - cam.cy * cam.s;
  const sw = 1 / cam.s;

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <Img src={staticFile("cbds_m1kd/sat.jpg")} style={{ width: IW, height: IH, filter: "saturate(0.85) brightness(0.8)" }} />
        <svg width={IW} height={IH} style={{ position: "absolute", left: 0, top: 0 }}>
          <TrainDefs />
          {/* metro số 1 hiện hữu (Bến Thành – Suối Tiên) */}
          <RouteLine d={poly(M1KD.m1)} sw={sw} color={CYAN} faint={!showM1} />
          {showM1 && (() => { const [x, y] = M1KD.suoitien; return <>
            <circle cx={x} cy={y} r={11 * sw} fill="#0B1410" /><circle cx={x} cy={y} r={7.5 * sw} fill={CYAN} /><circle cx={x} cy={y} r={3.8 * sw} fill={WHITE} />
          </>; })()}
          {/* metro Thủ Dầu Một – Tao Đàn: hiện ở câu ga S5 */}
          {showTdm && <g opacity={prog(lf, 8, 14)}><RouteLine d={poly(M1KD.tdm)} sw={sw} color={CYAN} /></g>}
          {/* S0B, S0A: đề xuất giai đoạn sau */}
          <RouteLine d={pathBetween(0, D0)} sw={sw} color="#C9D1D6" faint dash />
          {/* tuyến chưa chạy tới: mảnh, mờ */}
          <RouteLine d={pathBetween(D0, D1)} sw={sw} color={GOLD} faint />
          {/* tuyến đã chạy qua / toàn tuyến */}
          <RouteLine d={running ? pathBetween(D0, trainD) : bi < iS1 ? pathBetween(D0, D1) : pathBetween(D0, D1)} sw={sw} color={GOLD} />
          {/* ga */}
          {Object.keys(ST).map((k) => {
            const later = k === "S0A" || k === "S0B";
            const [x, y] = ST[k];
            return <g key={k}>
              <circle cx={x} cy={y} r={9 * sw} fill="#0B1410" opacity={0.85} />
              <circle cx={x} cy={y} r={6.5 * sw} fill={later ? "#9AA4AA" : GOLD} />
              <circle cx={x} cy={y} r={3.6 * sw} fill={later ? "#0B1410" : WHITE} />
            </g>;
          })}
          {ring && <WalkRings at={ST[ring]} sw={sw} t={prog(lf, zStart + 10, 34)} />}
          {showAllRings && MAIN.map((k, i) => (
            <WalkRings key={k} at={ST[k]} sw={sw} t={prog(lf, 4 + i * 3, 30)} label={false} faint />
          ))}
          {beat.pin && (() => {
            const [x, y] = ST[beat.pin]; const pulse = (lf % 30) / 30;
            return <>
              <circle cx={x} cy={y} r={(18 + 40 * pulse) * sw} fill="none" stroke={WHITE} strokeOpacity={1 - pulse} strokeWidth={4 * sw} />
              <circle cx={x} cy={y} r={16 * sw} fill={WHITE} stroke={DARK} strokeWidth={5 * sw} />
            </>;
          })()}
          <MetroTrain d={bi < iS1 ? D0 + NCAR * CAR * sw : trainD} sw={sw} />
        </svg>
      </div>
      {!bare && <>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.15) 30%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.2) 70%, rgba(0,0,0,0.7) 100%)" }} />

        {/* chú giải */}
        <div style={{ position: "absolute", left: 108, top: 170, display: "flex", gap: 26, fontFamily: F, fontWeight: 700, fontSize: 26, color: WHITE, textShadow: shadow }}>
          <span><span style={{ display: "inline-block", width: 40, height: 8, background: GOLD, verticalAlign: "middle", marginRight: 10 }} />Tuyến mới (trên cao)</span>
          {showM1 && <span><span style={{ display: "inline-block", width: 40, height: 8, background: CYAN, verticalAlign: "middle", marginRight: 10 }} />Metro số 1 hiện hữu</span>}
          {showTdm && <span><span style={{ display: "inline-block", width: 40, height: 8, background: CYAN, verticalAlign: "middle", marginRight: 10 }} />Metro TDM – Tao Đàn</span>}
        </div>

        {beat.head && (() => {
          const a = bi === 0 ? 1 : prog(lf, 0, 8);
          return (
            <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, textShadow: shadow }}>
              <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: GOLD }}>{beat.head.kicker}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 108 : 100, lineHeight: 1.08, letterSpacing: -2, color: WHITE, whiteSpace: "nowrap", marginTop: 10 }}>{beat.head.h1}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 108 : 76, lineHeight: 1.1, letterSpacing: -1, color: GOLD, whiteSpace: "nowrap" }}>{beat.head.h2}</div>
            </div>
          );
        })()}

        {beat.info && (() => {
          const a = prog(lf, 4, 10);
          const col = beat.info.color ?? WHITE;
          return (
            <div style={{ position: "absolute", left: 108, top: 250, width: 864, opacity: a, transform: `translateY(${(1 - a) * 24}px)` }}>
              {beat.info.tag && <div style={{ display: "inline-block", fontFamily: F, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: DARK, background: col === WHITE ? GOLD : col, borderRadius: 10, padding: "6px 16px" }}>{beat.info.tag}</div>}
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: 64, lineHeight: 1.12, color: WHITE, marginTop: 16, textShadow: shadow }}>{beat.info.t}</div>
              {beat.info.sub && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 38, color: "rgba(255,255,255,0.9)", marginTop: 8, textShadow: shadow }}>{beat.info.sub}</div>}
            </div>
          );
        })()}

        {beat.cards && (
          <div style={{ position: "absolute", left: 108, top: 250, width: 864, display: "flex", gap: 20 }}>
            {beat.cards.map((c, i) => {
              const a = prog(lf, 4 + i * 8, 10);
              return (
                <div key={i} style={{ flex: 1, minWidth: 0, background: "rgba(10,18,14,0.78)", border: `3px solid ${c.color ?? GOLD}`, borderRadius: 22, padding: "18px 16px", opacity: a, transform: `translateY(${(1 - a) * 30}px)` }}>
                  <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.cards!.length > 2 ? 46 : 70, lineHeight: 1.05, color: c.color ?? GOLD, whiteSpace: "nowrap" }}>{c.big}</div>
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
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: 54, lineHeight: 1.22, color: WHITE, textAlign: "center", textShadow: shadow, opacity: k, transform: `translateY(${(1 - k) * 12}px)` }}>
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
        Ảnh vệ tinh: Sentinel-2 cloudless 2016 by EOX · Tuyến: © OpenStreetMap contributors · Hướng tuyến minh hoạ theo phương án công bố 09/2026
      </div>}

      {!bare && <Audio src={staticFile("cbds_m1kd/voice.wav")} />}
      {sfx && !bare && BEATS.map((b, i) => (
        <Sequence key={b.k} from={Math.max(0, startOf(b.k) - (i > 0 && b.cam === WIDE ? 6 : 0))} durationInFrames={40}>
          <Audio src={staticFile(`audio/cs_cut/${i === 0 ? "hit" : b.cam === WIDE ? "swoosh" : b.cards ? "snap" : "tick"}.wav`)} volume={0.6} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
