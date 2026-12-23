import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { TDM_TIMING } from "./CBDSTdmTiming";

/**
 * Chuyện BĐS — video "tuyến metro trên ảnh vệ tinh" (dọc 1080×1920).
 * Bản đồ: Sentinel-2 cloudless 2016 (EOX, CC BY 4.0). Hướng tuyến vẽ minh hoạ theo mô tả của Ban QLĐSĐT TP.HCM.
 * Số liệu: phương án hướng tuyến TP.HCM duyệt 05/10/2026 (VTC/CafeF) và QĐ bồi thường (Báo Đầu tư).
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff";
const FPS = 30, W = 1080, H = 1920;
const SAFE = { l: 108, r: 972, t: 150, b: 1770 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1);
const prog = (f: number, a: number, d: number) => interpolate(f, [a, a + d], [0, 1], { ...clamp, easing: ease });

/* toạ độ điểm trên ảnh vệ tinh (px), tính từ kinh/vĩ độ */
const P: Record<string, [number, number]> = {
  C0: [1397, 395], pnt: [1172, 738], PK: [1031, 1178], C2: [1091, 1193], d1: [1110, 1250], d2: [1150, 1395], d3: [1265, 1470],
  C10: [1500, 2210], VP: [1680, 2420], C13: [1873, 2640], C14: [1801, 2732], C16: [1714, 2921], OD: [1708, 3053], C17: [1760, 3206],
  C18: [1684, 3364], HX: [1679, 3448], C20: [1621, 3499], C21: [1564, 3611], C22: [1513, 3688], C23: [1461, 3770],
};
const ROUTE = ["C0", "pnt", "PK", "C2", "d1", "d2", "d3", "C10", "VP", "C13", "C14", "C16", "OD", "C17", "C18", "HX", "C20", "C21", "C22", "C23"];
const UNDER_FROM = ROUTE.indexOf("C10");
const STATIONS = ["C0", "C2", "C10", "C13", "C14", "C17", "C18", "C20", "C21", "C22", "C23"];

type Cam = { cx: number; cy: number; s: number };
type Card = { big: string; small: string; color?: string };
type Beat = {
  k: string; cam: Cam; to?: string; // tàu chạy tới điểm này trong câu
  pin?: string; info?: { t: string; sub?: string; tag?: string; color?: string };
  cards?: Card[]; cap: string[];
  head?: { kicker: string; h1: string; h2: string };
};
const WIDE: Cam = { cx: 1450, cy: 2080, s: 0.5 };
const BEATS: Beat[] = [
  { k: "hook", cam: WIDE, head: { kicker: "VỪA DUYỆT HƯỚNG TUYẾN · 05/10/2026", h1: "METRO 113.000 TỶ", h2: "Bình Dương → Tao Đàn" },
    cap: ["Metro *113.000 tỷ* Bình Dương → Tao Đàn", "Có đi qua *nhà bạn* không?"] },
  { k: "tong", cam: { cx: 1450, cy: 2080, s: 0.54 }, cards: [{ big: "33,2", small: "km" }, { big: "24", small: "nhà ga" }, { big: "16", small: "phường" }],
    cap: ["Dài khoảng *33,2 km*, *24 nhà ga*", "đi qua *16 phường*"] },
  { k: "c0", cam: { cx: 1300, cy: 640, s: 1.0 }, to: "C0", pin: "C0", info: { t: "Ga C0 · đường Hùng Vương", sub: "Phường Bình Dương", tag: "NỐI METRO SỐ 1 (GA S5)" },
    cap: ["Ga đầu *C0* trên đường Hùng Vương", "nối *metro số 1* Bình Dương – Suối Tiên"] },
  { k: "pnt", cam: { cx: 1120, cy: 1050, s: 0.95 }, to: "C2", pin: "PK", info: { t: "Ngã năm Phước Kiến", sub: "Nhập vào Đại lộ Bình Dương", tag: "ĐI TRÊN CAO", color: GOLD },
    cap: ["Chạy *trên cao*, rẽ vào Phạm Ngọc Thạch", "rồi nhập *Đại lộ Bình Dương*"] },
  { k: "dlbd", cam: { cx: 1320, cy: 1720, s: 0.72 }, to: "C10", cards: [{ big: "11", small: "ga trên cao", color: GOLD }, { big: "C0→C10", small: "dọc Đại lộ Bình Dương", color: GOLD }],
    cap: ["*11 ga đầu* từ C0 đến C10", "nằm *trên cao* dọc Đại lộ Bình Dương"] },
  { k: "c10", cam: { cx: 1520, cy: 2230, s: 1.05 }, to: "C10", pin: "C10", info: { t: "Ga C10 · Thuận An", sub: "Trước BV Quốc tế Becamex, Lotte Mart", tag: "BẮT ĐẦU ĐI NGẦM ↓", color: CYAN },
    cap: ["Tới ga *C10*, vượt Quốc lộ 13", "rồi *chui xuống đất*"] },
  { k: "ngam", cam: WIDE, cards: [{ big: "17,7 km", small: "trên cao", color: GOLD }, { big: "15,5 km", small: "đi ngầm · 13 ga", color: CYAN }],
    cap: ["*13 ga ngầm* về tới Tao Đàn", "*15,5 km* ngầm · *17,7 km* trên cao"] },
  { k: "c13", cam: { cx: 1760, cy: 2500, s: 1.0 }, to: "C13", pin: "C13", info: { t: "Ga C13 · Chợ đầu mối Thủ Đức", sub: "Đi ngầm qua khu dân cư Vĩnh Phú", tag: "NỐI METRO SỐ 10", color: CYAN },
    cap: ["Đi ngầm qua *Vĩnh Phú*", "tới chợ đầu mối Thủ Đức, nối *metro số 10*"] },
  { k: "depot", cam: { cx: 1790, cy: 2740, s: 1.1 }, to: "C14", pin: "C14", info: { t: "Depot Hiệp Bình Phước", sub: "Bảo dưỡng, đậu tàu qua đêm", tag: "KHOẢNG 26 HA", color: GOLD },
    cap: ["*Depot Hiệp Bình Phước*", "rộng khoảng *26 ha*"] },
  { k: "c17", cam: { cx: 1730, cy: 3080, s: 1.1 }, to: "C17", pin: "C17", info: { t: "Ga C17 · Phạm Văn Đồng", sub: "Giao đường sắt Bắc – Nam", tag: "NỐI METRO SỐ 6", color: CYAN },
    cap: ["Qua Vạn Phúc, *cầu Ông Dầu*", "ga *C17* nối *metro số 6*"] },
  { k: "song", cam: { cx: 1690, cy: 3300, s: 1.15 }, to: "C18", pin: "C18", info: { t: "Ga C18 · Ngã năm Đài Liệt sĩ", sub: "Vượt ngầm sông Sài Gòn", tag: "NỐI METRO SỐ 5", color: CYAN },
    cap: ["*Vượt ngầm sông Sài Gòn*", "ga *C18* nối *metro số 5*"] },
  { k: "nh", cam: { cx: 1590, cy: 3570, s: 1.15 }, to: "C22", pin: "C22", info: { t: "Hàng Xanh → Nguyễn Thị Minh Khai", sub: "Ga Hoa Lư, Nhà văn hóa Thanh niên", tag: "NỐI METRO SỐ 4", color: CYAN },
    cap: ["Qua *Hàng Xanh*, theo Nguyễn Thị Minh Khai", "ga Nhà văn hóa Thanh niên nối *metro số 4*"] },
  { k: "tao", cam: { cx: 1470, cy: 3740, s: 1.25 }, to: "C23", pin: "C23", info: { t: "Ga cuối C23 · Công viên Tao Đàn", sub: "Phường Bến Thành", tag: "NỐI METRO SỐ 2 VÀ SỐ 3", color: GOLD },
    cap: ["Ga cuối *C23* ở công viên *Tao Đàn*", "nối *metro số 2* và *số 3*"] },
  { k: "tien", cam: WIDE, cards: [{ big: "113.000 tỷ", small: "vốn dự kiến" }, { big: "36.586 tỷ", small: "bồi thường, GPMB" }, { big: "85,8 ha", small: "đất thu hồi" }],
    cap: ["Vốn dự kiến khoảng *113.000 tỷ*", "riêng GPMB gần *36.600 tỷ*"] },
  { k: "tiendo", cam: { cx: 1450, cy: 2080, s: 0.54 }, cards: [{ big: "2026", small: "khởi công (cuối năm)", color: GOLD }, { big: "2030", small: "hoàn thành (cuối năm)", color: CYAN }],
    cap: ["Khởi công *cuối 2026*", "hoàn thành *cuối 2030*"] },
  { k: "cta", cam: WIDE, head: { kicker: "CHUYỆN BĐS", h1: "NHÀ BẠN GẦN", h2: "GA NÀO?" }, cap: ["Bình luận để mình *xem giúp* nhé"] },
];

/* ---------- thời gian ---------- */
const startOf = (k: string) => Math.round((TDM_TIMING.starts as Record<string, number>)[k] * FPS);
export const CBDS_TUYEN_FRAMES = Math.round(TDM_TIMING.total * FPS) + 45;

/* ---------- hình học ---------- */
type Pt = [number, number];
const segLen = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const cum: number[] = [0];
for (let i = 1; i < ROUTE.length; i++) cum.push(cum[i - 1] + segLen(P[ROUTE[i - 1]], P[ROUTE[i]]));
const pointAt = (d: number): Pt => {
  d = Math.max(0, Math.min(cum[cum.length - 1], d));
  let i = 1; while (i < cum.length - 1 && cum[i] < d) i++;
  const a = P[ROUTE[i - 1]], b = P[ROUTE[i]], t = (d - cum[i - 1]) / Math.max(1, cum[i] - cum[i - 1]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
};
const pathTo = (d: number, fromIdx = 0, toIdx = ROUTE.length - 1): string => {
  const pts: Pt[] = [];
  const d0 = cum[fromIdx];
  if (d <= d0) return "";
  for (let i = fromIdx; i <= toIdx && cum[i] <= d; i++) pts.push(P[ROUTE[i]]);
  if (d < cum[toIdx]) pts.push(pointAt(d)); else pts.push(P[ROUTE[toIdx]]);
  return "M" + pts.map((p) => p.join(" ")).join(" L");
};
const fullPath = (a: number, b: number) => "M" + ROUTE.slice(a, b + 1).map((k) => P[k].join(" ")).join(" L");

/* ---------- đoàn tàu metro (nhìn từ trên xuống, kiểu ảnh vệ tinh) ---------- */
const CAR = 46; // chiều dài 1 toa, px màn hình (toa thật ~20 m × 3 m → tỉ lệ ~6,5:1)
const NCAR = 6;
const angleAt = (d: number) => { const a = pointAt(d - 6), b = pointAt(d + 6); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; };
const TrainDefs: React.FC = () => (
  <defs>
    {/* thân nhôm: sáng ở giữa mái, tối dần ra hai mép (khối trụ) */}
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
  const under = d > cum[UNDER_FROM];
  const accent = under ? CYAN : GOLD;
  const cars = Array.from({ length: NCAR }, (_, i) => Math.max(0, d - i * (L + gap) - L / 2));
  const k = (n: number) => n * sw;
  return (
    <g opacity={under ? 0.92 : 1}>
      {/* bóng đổ mềm (trên cao bóng xa hơn, đi ngầm bóng sát) */}
      {cars.map((c, i) => { const [x, y] = pointAt(c), a = angleAt(c);
        return <rect key={"s" + i} transform={`translate(${x + k(under ? 2 : 7)} ${y + k(under ? 3 : 10)}) rotate(${a})`} x={-L / 2} y={-Wd / 2} width={L} height={Wd} rx={k(4)} fill="#000" opacity={0.55} filter="url(#tShadow)" />; })}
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
            {/* dải cửa sổ hai bên (thấy mép khi nhìn nghiêng nhẹ) */}
            <rect x={-L / 2 + k(head ? 4 : 5)} y={Wd / 2 - k(3.2)} width={L - k(head || tail ? 18 : 10)} height={k(2.2)} fill="url(#tGlass)" />
            <rect x={-L / 2 + k(tail ? 14 : 5)} y={-Wd / 2 + k(1)} width={L - k(head || tail ? 18 : 10)} height={k(1.6)} fill="#5E686D" opacity={0.7} />
            {/* sọc nhận diện mảnh dọc thân */}
            <rect x={-L / 2 + k(tail ? 12 : 2)} y={Wd / 2 - k(5)} width={L - k(head || tail ? 14 : 4)} height={k(1.3)} fill={accent} opacity={0.9} />
            {/* thiết bị trên mái: điều hoà 2 cụm + bộ lấy điện */}
            {[-0.2, 0.2].map((p, j) => (
              <rect key={j} x={L * p - k(6)} y={-k(5.5)} width={k(12)} height={k(11)} rx={k(1.5)} fill="url(#tRoofBox)" stroke="#6B7479" strokeWidth={k(0.6)} />
            ))}
            {[-0.2, 0.2].map((p, j) => [-3, 0, 3].map((q) => (
              <line key={`${j}${q}`} x1={L * p + k(q)} y1={-k(4)} x2={L * p + k(q)} y2={k(4)} stroke="#7D868B" strokeWidth={k(0.6)} />
            )))}
            <line x1={-L / 2 + k(1)} y1={-Wd / 2 + k(1)} x2={-L / 2 + k(1)} y2={Wd / 2 - k(1)} stroke="#2A3135" strokeWidth={k(1.2)} />
            {/* kính lái */}
            {head && <path d={`M ${L / 2 - k(9)} ${-Wd * 0.36} C ${L / 2 - k(2.5)} ${-Wd * 0.3} ${L / 2 - k(1.2)} ${-Wd * 0.14} ${L / 2 - k(1.2)} 0 C ${L / 2 - k(1.2)} ${Wd * 0.14} ${L / 2 - k(2.5)} ${Wd * 0.3} ${L / 2 - k(9)} ${Wd * 0.36} Z`} fill="url(#tGlass)" />}
            {head && <path d={`M ${L / 2 - k(8)} ${-Wd * 0.28} C ${L / 2 - k(4)} ${-Wd * 0.2} ${L / 2 - k(3)} ${-Wd * 0.1} ${L / 2 - k(3)} ${-Wd * 0.02}`} stroke="#9FC4D6" strokeOpacity={0.6} strokeWidth={k(0.8)} fill="none" />}
          </g>
        );
      })}
    </g>
  );
};

/* ---------- nét tuyến kiểu bản đồ hạ tầng ---------- */
const RouteLine: React.FC<{ d: string; sw: number; color: string; under?: boolean; faint?: boolean }> = ({ d, sw, color, under, faint }) => {
  if (!d) return null;
  const j = { fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  if (faint) return <>
    <path d={d} {...j} stroke="#0B1410" strokeOpacity={0.7} strokeWidth={8 * sw} />
    <path d={d} {...j} stroke={color} strokeOpacity={0.8} strokeWidth={3.5 * sw} strokeDasharray={under ? `${9 * sw} ${6 * sw}` : undefined} />
  </>;
  return <>
    {/* quầng sáng */}
    <path d={d} {...j} stroke={color} strokeOpacity={under ? 0.35 : 0.45} strokeWidth={22 * sw} filter="url(#lineGlow)" />
    {/* viền tối tách khỏi nền */}
    <path d={d} {...j} stroke="#0B1410" strokeOpacity={0.9} strokeWidth={11 * sw} />
    {under ? <>
      {/* đi ngầm: ống hầm 2 vách + tim tuyến chấm */}
      <path d={d} {...j} stroke={color} strokeWidth={8 * sw} />
      <path d={d} {...j} stroke="#0B1410" strokeWidth={4 * sw} />
      <path d={d} {...j} stroke={color} strokeOpacity={0.9} strokeWidth={1.6 * sw} strokeDasharray={`${6 * sw} ${5 * sw}`} strokeLinecap="butt" />
    </> : <>
      {/* trên cao: dải liền + vệt sáng giữa */}
      <path d={d} {...j} stroke={color} strokeWidth={7 * sw} />
      <path d={d} {...j} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={1.4 * sw} />
    </>}
  </>;
};

/* ---------- vòng đi bộ quanh ga ---------- */
// Ảnh nền: ô Sentinel-2 zoom 14, vĩ độ ~10,9° → khoảng 9,38 m mỗi px ảnh.
const M_PER_PX = 156543.03 * Math.cos(10.9 * Math.PI / 180) / 2 ** 14;
const RINGS = [
  { m: 500, min: 6 },   // đi bộ ~5 km/h
  { m: 1000, min: 12 },
];
const WalkRings: React.FC<{ at: [number, number]; sw: number; t: number; label?: boolean; faint?: boolean }> = ({ at, sw, t, label = true, faint }) => {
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
            <circle cx={x} cy={y} r={R} fill="none" stroke="#0B1410" strokeOpacity={0.6} strokeWidth={4.5 * sw}
              strokeDasharray={`${C * a} ${C}`} transform={`rotate(-90 ${x} ${y})`} />
            <circle cx={x} cy={y} r={R} fill="none" stroke={WHITE} strokeWidth={2 * sw}
              strokeDasharray={i === 0 ? `${C * a} ${C}` : `${C * a} ${C}`} transform={`rotate(-90 ${x} ${y})`} />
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
const ringOf = (b: Beat) => (b.pin && STATIONS.includes(b.pin) && b.k !== "depot" ? b.pin : undefined);
const zoomCam = (b: Beat): Cam => { const [x, y] = P[ringOf(b)!]; return { cx: x, cy: y + 40, s: RING_ZOOM }; };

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

/* ---------- gốc ---------- */
export const CBDSTuyen: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean }> = ({ safeCheck = false, sfx = true, bare = false, noCredit = false }) => {
  const f = useCurrentFrame();
  useSafeCheck(safeCheck, f);
  // câu hiện tại
  let bi = 0; BEATS.forEach((b, i) => { if (f >= startOf(b.k)) bi = i; });
  const beat = BEATS[bi];
  const bs = startOf(beat.k);
  const be = bi + 1 < BEATS.length ? startOf(BEATS[bi + 1].k) : CBDS_TUYEN_FRAMES;
  const lf = Math.max(0, f - bs);

  // camera: chuyển từ camera câu trước sang câu này trong 24 khung
  const prevB = BEATS[Math.max(0, bi - 1)];
  const prev = bi > 0 && ringOf(prevB) ? zoomCam(prevB) : prevB.cam;
  const t = bi === 0 ? 1 : prog(lf, 0, 24);
  const drift = 1 + 0.03 * Math.min(1, lf / Math.max(1, be - bs));
  const cam = { cx: prev.cx + (beat.cam.cx - prev.cx) * t, cy: prev.cy + (beat.cam.cy - prev.cy) * t, s: (prev.s + (beat.cam.s - prev.s) * t) * drift };
  // giai đoạn 2 của câu: zoom sát vào ga, hiện vòng đi bộ
  const ring = ringOf(beat);
  const zStart = Math.round((be - bs) * 0.42);
  const zt = ring ? prog(lf, zStart, 26) : 0;
  if (ring) { const z = zoomCam(beat); cam.cx += (z.cx - cam.cx) * zt; cam.cy += (z.cy - cam.cy) * zt; cam.s += (z.s - cam.s) * zt; }

  // tàu chạy: vị trí theo câu có "to"
  const reach = (k?: string) => (k ? cum[ROUTE.indexOf(k)] : undefined);
  let dPrev = 0, dNow = 0;
  for (let i = 0; i <= bi; i++) { const r = reach(BEATS[i].to); if (r != null) { dPrev = dNow; dNow = r; } }
  const curTo = reach(beat.to);
  const trainD = curTo != null ? dPrev + (dNow - dPrev) * prog(lf, 6, Math.min(be - bs - 10, 90)) : dNow;
  const showTrain = bi >= 2 && bi <= 12;

  // giữ khung nhìn trong ảnh (không lộ nền đen)
  const hw = W / 2 / cam.s, hh = H / 2 / cam.s;
  cam.cx = Math.min(2816 - hw, Math.max(hw, cam.cx));
  cam.cy = Math.min(4096 - hh, Math.max(hh, cam.cy));
  const tx = W / 2 - cam.cx * cam.s, ty = H / 2 - cam.cy * cam.s;
  const sw = 1 / cam.s; // độ dày nét không đổi theo zoom

  return (
    <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
      {/* bản đồ + tuyến */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 2816, height: 4096, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <Img src={staticFile("cbds_metro_tdm/sat.jpg")} style={{ width: 2816, height: 4096, filter: "saturate(0.85) brightness(0.8)" }} />
        <svg width={2816} height={4096} style={{ position: "absolute", left: 0, top: 0 }}>
          <TrainDefs />
          {/* tuyến phía trước (chưa chạy tới): mảnh, mờ */}
          <RouteLine d={fullPath(0, UNDER_FROM)} sw={sw} color={GOLD} faint />
          <RouteLine d={fullPath(UNDER_FROM, ROUTE.length - 1)} sw={sw} color={CYAN} under faint />
          {/* tuyến đã chạy qua / toàn tuyến */}
          <RouteLine d={showTrain ? pathTo(trainD, 0, UNDER_FROM) : fullPath(0, UNDER_FROM)} sw={sw} color={GOLD} />
          <RouteLine d={showTrain ? pathTo(trainD, UNDER_FROM) : fullPath(UNDER_FROM, ROUTE.length - 1)} sw={sw} color={CYAN} under />
          {/* ga: kiểu bản đồ giao thông */}
          {STATIONS.map((k) => {
            const c = ROUTE.indexOf(k) >= UNDER_FROM && k !== "C10" ? CYAN : GOLD;
            return <g key={k}>
              <circle cx={P[k][0]} cy={P[k][1]} r={9 * sw} fill="#0B1410" opacity={0.85} />
              <circle cx={P[k][0]} cy={P[k][1]} r={6.5 * sw} fill={c} />
              <circle cx={P[k][0]} cy={P[k][1]} r={3.6 * sw} fill="#FFFFFF" />
            </g>;
          })}
          {/* depot */}
          {beat.k === "depot" && <circle cx={P.C14[0] - 40} cy={P.C14[1] - 10} r={(70 + 10 * Math.sin(lf / 6)) } fill="rgba(244,197,66,0.18)" stroke={GOLD} strokeWidth={4 * sw} strokeDasharray={`${10 * sw} ${8 * sw}`} />}
          {/* vòng đi bộ quanh ga đang nói */}
          {ring && <WalkRings at={P[ring]} sw={sw} t={prog(lf, zStart + 10, 34)} />}
          {/* kết: vòng 1 km quanh mọi ga */}
          {beat.k === "cta" && STATIONS.filter((k) => k !== "C14").map((k, i) => (
            <WalkRings key={k} at={P[k]} sw={sw} t={prog(lf, 4 + i * 3, 30)} label={false} faint />
          ))}
          {/* ga đang nói */}
          {beat.pin && (() => {
            const [x, y] = P[beat.pin]; const pulse = (lf % 30) / 30;
            return <>
              <circle cx={x} cy={y} r={(18 + 40 * pulse) * sw} fill="none" stroke={WHITE} strokeOpacity={1 - pulse} strokeWidth={4 * sw} />
              <circle cx={x} cy={y} r={16 * sw} fill={WHITE} stroke={DARK} strokeWidth={5 * sw} />
            </>;
          })()}
          {/* tàu */}
          <MetroTrain d={bi < 2 ? NCAR * CAR * sw : trainD} sw={sw} />
        </svg>
      </div>
      {!bare && <>
      {/* tối trên/dưới cho chữ */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.15) 30%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.2) 70%, rgba(0,0,0,0.7) 100%)" }} />

      {/* chú giải trên cao / ngầm */}
      <div style={{ position: "absolute", left: 108, top: 170, display: "flex", gap: 26, fontFamily: F, fontWeight: 700, fontSize: 26, color: WHITE, textShadow: shadow }}>
        <span><span style={{ display: "inline-block", width: 40, height: 8, background: GOLD, verticalAlign: "middle", marginRight: 10 }} />Trên cao</span>
        <span><span style={{ display: "inline-block", width: 40, height: 10, boxSizing: "border-box", border: `3px solid ${CYAN}`, background: "#0B1410", borderRadius: 3, verticalAlign: "middle", marginRight: 10 }} />Đi ngầm</span>
      </div>

      {/* tiêu đề lớn */}
      {beat.head && (() => {
        const a = bi === 0 ? 1 : prog(lf, 0, 8);
        return (
          <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, textShadow: shadow }}>
            <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: GOLD }}>{beat.head.kicker}</div>
            <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 108 : 92, lineHeight: 1.08, letterSpacing: -2, color: WHITE, whiteSpace: "nowrap", marginTop: 10 }}>{beat.head.h1}</div>
            <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 108 : 76, lineHeight: 1.1, letterSpacing: -1, color: GOLD, whiteSpace: "nowrap" }}>{beat.head.h2}</div>
          </div>
        );
      })()}

      {/* thẻ thông tin ga */}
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

      {/* thẻ số */}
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

      {/* phụ đề */}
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
      {/* ghi nguồn */}
      {!noCredit && <div style={{ position: "absolute", left: 108, top: bare ? 1726 : 1712, width: 864, fontFamily: F, fontWeight: 500, fontSize: bare ? 15 : 18, lineHeight: 1.35, color: "rgba(255,255,255,0.75)" }}>
        Ảnh vệ tinh: Sentinel-2 cloudless 2016 by EOX (Copernicus Sentinel data 2016) · Hướng tuyến minh hoạ theo phương án Ban QLĐSĐT TP.HCM, 10/2026
      </div>}

      {!bare && <Audio src={staticFile("cbds_metro_tdm/voice.wav")} />}
      {sfx && !bare && BEATS.map((b, i) => (
        <Sequence key={b.k} from={Math.max(0, startOf(b.k) - (i > 0 && (b.cam === WIDE || b.k === "c0") ? 6 : 0))} durationInFrames={40}>
          <Audio src={staticFile(`audio/cs_cut/${i === 0 ? "hit" : b.cam === WIDE || b.k === "c0" ? "swoosh" : b.cards ? "snap" : "tick"}.wav`)} volume={0.6} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
