import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { VD3, VD3_TIMING } from "./CBDSVd3Data";

/**
 * Chuyện BĐS — "Vì sao ai cũng nhắc Vành đai 3?" (dọc 1080×1920).
 * Bản đồ: Sentinel-2 cloudless 2016 (EOX, CC BY 4.0). Tuyến: © OpenStreetMap contributors (ODbL).
 * Số liệu: Thanh Niên 05/12/2026, Báo Xây dựng 11/12 & 12/11/2026, Dân Trí 13/12/2026, PLO, VnExpress (docs/kich-ban/01-vanh-dai-3.md).
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", RING = "#FF6B4A", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff";
const FPS = 30, W = 1080, H = 1920, IW = 5360, IH = 4626;
const SAFE = { l: 108, r: 972, t: 150, b: 1770 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1);
const prog = (f: number, a: number, d: number) => interpolate(f, [a, a + d], [0, 1], { ...clamp, easing: ease });

/* ---------- hình học tuyến ---------- */
type Pt = [number, number];
const PTS = VD3.pts as unknown as Pt[];
const cum: number[] = [0];
for (let i = 1; i < PTS.length; i++) cum.push(cum[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1]));
const KM = 1000 / VD3.mpp; // px ảnh mỗi km
const D = VD3.D;
const END = cum[cum.length - 1];
const pointAt = (d: number): Pt => {
  d = Math.max(0, Math.min(END, d));
  let lo = 1, hi = cum.length - 1;
  while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < d) lo = m + 1; else hi = m; }
  const a = PTS[lo - 1], b = PTS[lo], t = (d - cum[lo - 1]) / Math.max(1e-6, cum[lo] - cum[lo - 1]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
};
// đường đi giữa hai khoảng cách (được cả chiều ngược)
const slice = (a: number, b: number): Pt[] => {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  const out: Pt[] = [pointAt(lo)];
  for (let i = 0; i < PTS.length; i++) if (cum[i] > lo && cum[i] < hi) out.push(PTS[i]);
  out.push(pointAt(hi));
  return a <= b ? out : out.reverse();
};
const toD = (pts: Pt[]) => (pts.length < 2 ? "" : "M" + pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L"));
const ELEV_FROM = D.nhontrach; // cầu cạn Tân Vạn → cầu Nhơn Trạch (≈ 17 km)

const NODE: Record<string, { d: number; label: string; side: "l" | "r" }> = {
  tanvan: { d: END, label: "Nút Tân Vạn", side: "r" },
  binhchuan: { d: D.binhchuan, label: "Nút Bình Chuẩn", side: "r" },
  binhgoi: { d: D.binhgoi, label: "Cầu Bình Gởi", side: "r" },
  trungluong: { d: D.trungluong, label: "Cao tốc Trung Lương", side: "r" },
  bllt: { d: D.bllt_w + 6 * KM, label: "Bến Lức – Long Thành", side: "r" },
  nhontrach: { d: D.nhontrach, label: "Cầu Nhơn Trạch", side: "l" },
  ltdg: { d: D.ltdg, label: "Cao tốc Long Thành – Dầu Giây", side: "l" },
};
const nodeAt = (k: string) => pointAt(NODE[k].d);

/* ---------- nhịp ---------- */
type Cam = { cx: number; cy: number; s: number };
type Card = { big: string; small: string; color?: string };
type Beat = {
  k: string; cam: Cam; car?: [number, number]; // xe chạy từ d → d trong câu
  info?: { t: string; sub?: string; tag?: string; color?: string };
  cards?: Card[]; cap: string[]; labels?: string[]; ring?: string;
  head?: { kicker: string; h1: string; h2: string };
};
const WIDE: Cam = { cx: 2730, cy: 2200, s: 0.2 };
const ELEV: Cam = { cx: 4130, cy: 2020, s: 0.56 };
const BEATS: Beat[] = [
  { k: "hook", cam: { ...ELEV, s: 0.5 }, car: [END, D.ltdg],
    head: { kicker: "DỰ KIẾN THÔNG XE GIỮA THÁNG 12/2026", h1: "17 KM TRÊN CAO", h2: "Vành đai 3 TP.HCM" },
    cap: ["*17 km* đường trên cao *đầu tiên*", "chỉ là *một phần* của Vành đai 3"] },
  { k: "tong", cam: WIDE, cards: [{ big: "76 km", small: "tuyến chính" }, { big: "75.000 tỷ", small: "vốn (khoảng)" }, { big: "3", small: "địa phương" }],
    cap: ["Vòng cao tốc dài khoảng *76 km*", "nối sang *Đồng Nai* và *Tây Ninh*"] },
  { k: "trencao", cam: ELEV, car: [END, D.ltdg], labels: ["tanvan", "vgp", "ltdg"],
    info: { t: "Tân Vạn → cao tốc Long Thành – Dầu Giây", sub: "Đi ngang Vinhomes Grand Park", tag: "TỐI ĐA 80 KM/H", color: GOLD },
    cap: ["Từ *Tân Vạn*, ngang *Vinhomes Grand Park*", "tới thẳng cao tốc *Long Thành – Dầu Giây*", "đi *một mạch*, không xuống đường dưới"] },
  { k: "tanvan", cam: { cx: 3990, cy: 1330, s: 1.2 }, ring: "tanvan", labels: ["tanvan"],
    info: { t: "Nút Tân Vạn", sub: "Cầu vượt Quốc lộ 1, cầu cạn nhiều nhánh", tag: "CỬA NGÕ PHÍA ĐÔNG", color: GOLD },
    cap: ["*Nút Tân Vạn*, cửa ngõ phía Đông", "từ *Mỹ Phước – Tân Vạn* lên thẳng cầu cạn"] },
  { k: "binhgoi", cam: { cx: 2850, cy: 900, s: 0.38 }, car: [0, D.binhgoi], labels: ["binhchuan", "binhgoi"],
    info: { t: "Bình Chuẩn → cầu Bình Gởi", sub: "Vượt sông Sài Gòn", tag: "8,9 KM" },
    cap: ["Đi tiếp về phía Tây", "*Bình Chuẩn → cầu Bình Gởi* dài *8,9 km*"] },
  { k: "khep", cam: WIDE, car: [D.binhgoi, D.nhontrach], labels: ["trungluong", "bllt", "nhontrach"],
    info: { t: "Khép kín vòng", sub: "Trung Lương · Bến Lức – Long Thành · Nhơn Trạch", tag: "VỀ MIỀN TÂY" },
    cap: ["Nối cao tốc *Trung Lương* về miền Tây", "qua *cầu Nhơn Trạch* khép vòng"] },
  { k: "loiich", cam: WIDE,
    info: { t: "Không cần xuyên nội đô", tag: "KHI KHÉP KÍN", color: GOLD },
    cap: ["Đi *sân bay*, *cảng*, *miền Tây*", "*không cần* chạy xuyên nội đô", "*Dĩ An, Thuận An, Thủ Đức* hưởng lợi trước"] },
  { k: "tiendo", cam: { ...WIDE, s: 0.21 }, cards: [{ big: "Cuối 2026", small: "tuyến chính (mục tiêu)", color: GOLD }, { big: "Đầu 2027", small: "một số đoạn", color: RING }],
    cap: ["Tuyến chính: mục tiêu *cuối 2026*", "một số đoạn: *đầu 2027*"] },
  { k: "cta", cam: WIDE, head: { kicker: "CHUYỆN BĐS", h1: "NHÀ BẠN GẦN", h2: "NÚT GIAO NÀO?" }, cap: ["Bình luận để mình *xem giúp* nhé"] },
];
const startOf = (k: string) => Math.round((VD3_TIMING.starts as Record<string, number>)[k] * FPS);
export const CBDS_VD3_FRAMES = Math.round(VD3_TIMING.total * FPS) + 40;

/* ---------- nét tuyến ---------- */
const j = { fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const Road: React.FC<{ d: string; sw: number; color: string; elev?: boolean; faint?: boolean }> = ({ d, sw, color, elev, faint }) => {
  if (!d) return null;
  if (faint) return <>
    <path d={d} {...j} stroke="#0B1410" strokeOpacity={0.6} strokeWidth={7 * sw} />
    <path d={d} {...j} stroke={color} strokeOpacity={0.55} strokeWidth={3 * sw} strokeDasharray={`${10 * sw} ${7 * sw}`} />
  </>;
  return <>
    <path d={d} {...j} stroke={color} strokeOpacity={elev ? 0.55 : 0.35} strokeWidth={(elev ? 26 : 20) * sw} filter="url(#glow)" />
    <path d={d} {...j} stroke="#0B1410" strokeOpacity={0.9} strokeWidth={(elev ? 13 : 11) * sw} />
    {elev ? <>
      {/* cầu cạn: hai làn sáng + dải phân cách */}
      <path d={d} {...j} stroke={color} strokeWidth={9 * sw} />
      <path d={d} {...j} stroke="#0B1410" strokeOpacity={0.85} strokeWidth={1.6 * sw} />
      <path d={d} {...j} stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={0.8 * sw} strokeDasharray={`${4 * sw} ${6 * sw}`} transform="" />
    </> : <>
      <path d={d} {...j} stroke={color} strokeWidth={6.5 * sw} />
      <path d={d} {...j} stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={1.2 * sw} />
    </>}
  </>;
};

/* ---------- xe (nhìn từ trên xuống) + vệt đèn ---------- */
const Car: React.FC<{ d: number; dir: number; sw: number }> = ({ d, dir, sw }) => {
  const [x, y] = pointAt(d);
  const a = pointAt(d - dir * 8 * sw), b = pointAt(d + dir * 8 * sw);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
  const L = 30 * sw, Wd = 14 * sw, k = (n: number) => n * sw;
  const trail = [0.25, 0.5, 1].map((f, i) => <path key={i} d={toD(slice(d - dir * 140 * sw * f, d))} {...j} stroke="#FFE7A3" strokeOpacity={0.22 + i * 0.12} strokeWidth={(3 + i * 1.5) * sw} />);
  return (
    <g>
      {trail}
      <g transform={`translate(${x} ${y}) rotate(${ang})`}>
        <path d={`M ${L / 2} ${-k(3)} L ${L / 2 + k(55)} ${-k(15)} L ${L / 2 + k(55)} ${k(15)} L ${L / 2} ${k(3)} Z`} fill="url(#beam)" />
        <rect x={-L / 2 + k(3)} y={-Wd / 2 + k(4)} width={L} height={Wd} rx={k(5)} fill="#000" opacity={0.5} filter="url(#soft)" />
        <rect x={-L / 2} y={-Wd / 2} width={L} height={Wd} rx={k(5)} fill="url(#carBody)" stroke="#1C2226" strokeWidth={k(0.8)} />
        <path d={`M ${L / 2 - k(10)} ${-Wd / 2 + k(1.8)} Q ${L / 2 - k(5)} 0 ${L / 2 - k(10)} ${Wd / 2 - k(1.8)} L ${L / 2 - k(13)} ${Wd / 2 - k(2.5)} L ${L / 2 - k(13)} ${-Wd / 2 + k(2.5)} Z`} fill="url(#glass)" />
        <rect x={-L / 2 + k(3)} y={-Wd / 2 + k(2.5)} width={k(5)} height={Wd - k(5)} rx={k(1.5)} fill="url(#glass)" />
        <rect x={-L / 2 + k(9)} y={-Wd / 2 + k(2)} width={L - k(24)} height={Wd - k(4)} rx={k(2)} fill="#DCE2E5" opacity={0.6} />
        <rect x={L / 2 - k(2)} y={-Wd / 2 + k(1.5)} width={k(2)} height={k(3)} fill="#FFF6D8" />
        <rect x={L / 2 - k(2)} y={Wd / 2 - k(4.5)} width={k(2)} height={k(3)} fill="#FFF6D8" />
        <rect x={-L / 2} y={-Wd / 2 + k(1.5)} width={k(1.6)} height={k(3)} fill="#FF3B30" />
        <rect x={-L / 2} y={Wd / 2 - k(4.5)} width={k(1.6)} height={k(3)} fill="#FF3B30" />
      </g>
    </g>
  );
};

/* ---------- nhãn trên bản đồ ---------- */
const Pill: React.FC<{ at: Pt; text: string; side: "l" | "r"; sw: number; a: number; color?: string }> = ({ at, text, side, sw, a, color = WHITE }) => {
  const fs = 25 * sw, w = (text.length * 13.6 + 34) * sw, h = 44 * sw, off = 22 * sw;
  const x = side === "r" ? at[0] + off : at[0] - off - w;
  return (
    <g opacity={a}>
      <rect x={x} y={at[1] - h / 2} width={w} height={h} rx={h / 2} fill="#0B1410" fillOpacity={0.88} stroke={color} strokeOpacity={0.8} strokeWidth={1.4 * sw} />
      <text x={x + w / 2} y={at[1] + fs * 0.36} textAnchor="middle" fontFamily={F} fontWeight={700} fontSize={fs} fill={color}>{text}</text>
    </g>
  );
};
const Node: React.FC<{ at: Pt; sw: number; big?: boolean }> = ({ at, sw, big }) => <g>
  <circle cx={at[0]} cy={at[1]} r={(big ? 14 : 10) * sw} fill="#0B1410" opacity={0.9} />
  <circle cx={at[0]} cy={at[1]} r={(big ? 10 : 7) * sw} fill={WHITE} />
  <circle cx={at[0]} cy={at[1]} r={(big ? 5 : 3.5) * sw} fill={RING} />
</g>;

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
      if (!el || el.closest("[data-nosafe]")) continue;
      let o: HTMLElement | null = el, hidden = false;
      while (o && o !== document.body) { if (getComputedStyle(o).opacity === "0" || o.getAttribute?.("opacity") === "0") { hidden = true; break; } o = o.parentElement; }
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
const PLACES = VD3.places as unknown as Record<string, Pt>;

/* ---------- gốc ---------- */
export const CBDSVanhDai3: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean }> = ({ safeCheck = false, sfx = true, bare = false, noCredit = false }) => {
  const f = useCurrentFrame();
  useSafeCheck(safeCheck, f);
  let bi = 0; BEATS.forEach((b, i) => { if (f >= startOf(b.k)) bi = i; });
  const beat = BEATS[bi];
  const bs = startOf(beat.k);
  const be = bi + 1 < BEATS.length ? startOf(BEATS[bi + 1].k) : CBDS_VD3_FRAMES;
  const lf = Math.max(0, f - bs), len = be - bs;

  const prev = BEATS[Math.max(0, bi - 1)].cam;
  const t = bi === 0 ? 1 : prog(lf, 0, 24);
  const drift = 1 + 0.035 * Math.min(1, lf / Math.max(1, len));
  const cam = { cx: prev.cx + (beat.cam.cx - prev.cx) * t, cy: prev.cy + (beat.cam.cy - prev.cy) * t, s: (prev.s + (beat.cam.s - prev.s) * t) * drift };
  const tx = W / 2 - cam.cx * cam.s, ty = H / 2 - cam.cy * cam.s;
  const sw = 1 / cam.s;

  // xe
  const carT = beat.car ? prog(lf, 8, Math.max(20, len - 18)) : 0;
  const carD = beat.car ? beat.car[0] + (beat.car[1] - beat.car[0]) * carT : 0;
  const carDir = beat.car ? Math.sign(beat.car[1] - beat.car[0]) : 1;

  // tuyến đã hiện: câu mở đầu chỉ có đoạn trên cao; câu tổng quan vẽ cả vòng
  const drawAll = bi === 0 ? 0 : bi === 1 ? prog(lf, 4, len - 30) : 1;
  const ringPath = toD(slice(0, Math.max(1, ELEV_FROM * drawAll)));
  const elevPath = toD(slice(ELEV_FROM, END));

  const labelA = (i: number) => prog(lf, 10 + i * Math.max(12, Math.floor((len - 40) / 3)), 10);
  const lab = (k: string) => (k === "vgp" ? { at: PLACES.vgp, text: "Vinhomes Grand Park", side: "r" as const } : { at: nodeAt(k), text: NODE[k].label, side: NODE[k].side });

  // lợi ích: mũi tên từ khu công nghiệp Bình Dương
  const kcn = PLACES.kcnbd;
  const arrows = [
    { pts: [kcn, ...slice(END, D.ltdg), [5340, pointAt(D.ltdg)[1] + 40] as Pt], c: GOLD },
    { pts: [kcn, ...slice(END, D.bllt_e), [5320, 4560] as Pt], c: CYAN },
    { pts: [kcn, ...slice(D.binhchuan, D.trungluong), [40, 4420] as Pt], c: RING },
  ];

  return (
    <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
      {/* nền mờ cho phần ngoài ảnh */}
      <Img src={staticFile("cbds_vd3/sat.jpg")} style={{ position: "absolute", left: -200, top: -200, width: W + 400, height: H + 400, objectFit: "cover", filter: "blur(40px) brightness(0.35) saturate(0.7)" }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <Img src={staticFile("cbds_vd3/sat.jpg")} style={{ width: IW, height: IH, filter: "saturate(0.85) brightness(0.78)",
          WebkitMaskImage: "linear-gradient(to right, transparent, #000 4%, #000 96%, transparent), linear-gradient(to bottom, transparent, #000 4%, #000 96%, transparent)",
          WebkitMaskComposite: "source-in", maskComposite: "intersect" } as React.CSSProperties} />
        <svg width={IW} height={IH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <defs>
            <filter id="glow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="7" /></filter>
            <filter id="soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2.5" /></filter>
            <linearGradient id="carBody" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#7E878C" /><stop offset="0.25" stopColor="#E9EDEF" /><stop offset="0.5" stopColor="#FFFFFF" /><stop offset="0.75" stopColor="#DDE2E4" /><stop offset="1" stopColor="#6F787D" />
            </linearGradient>
            <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#101C24" /><stop offset="0.5" stopColor="#2E4654" /><stop offset="1" stopColor="#0C151B" /></linearGradient>
            <radialGradient id="beam" cx="0" cy="0.5" r="1"><stop offset="0" stopColor="#FFF6D8" stopOpacity="0.35" /><stop offset="1" stopColor="#FFF6D8" stopOpacity="0" /></radialGradient>
          </defs>
          {/* vòng chưa vẽ: mảnh, mờ */}
          {bi >= 1 && <Road d={toD(slice(0, ELEV_FROM))} sw={sw} color={RING} faint />}
          <Road d={ringPath} sw={sw} color={RING} />
          <Road d={elevPath} sw={sw} color={GOLD} elev />

          {/* bán kính 3 km quanh nút */}
          {beat.ring && (() => {
            const c = nodeAt(beat.ring), R = 3 * KM, a = prog(lf, 16, 30), C = 2 * Math.PI * R;
            return <g>
              <circle cx={c[0]} cy={c[1]} r={R} fill={WHITE} fillOpacity={0.07 * a} />
              <circle cx={c[0]} cy={c[1]} r={R} fill="none" stroke="#0B1410" strokeOpacity={0.6} strokeWidth={4.5 * sw} strokeDasharray={`${C * a} ${C}`} transform={`rotate(-90 ${c[0]} ${c[1]})`} />
              <circle cx={c[0]} cy={c[1]} r={R} fill="none" stroke={WHITE} strokeWidth={2 * sw} strokeDasharray={`${C * a} ${C}`} transform={`rotate(-90 ${c[0]} ${c[1]})`} />
              <Pill at={[c[0] - R * 0.71 + 8 * sw, c[1] + R * 0.71]} text="Bán kính 3 km" side="r" sw={sw} a={a > 0.95 ? 1 : 0} />
            </g>;
          })()}

          {/* lợi ích: mũi tên ra sân bay, cảng, miền Tây + vùng hưởng lợi */}
          {beat.k === "loiich" && <>
            {arrows.map((ar, i) => {
              const a = prog(lf, 6 + i * 14, 40);
              return <g key={i}>
                <path d={toD(ar.pts)} {...j} stroke="#0B1410" strokeOpacity={0.7 * Math.min(1, a * 3)} strokeWidth={14 * sw} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - a} />
                <path d={toD(ar.pts)} {...j} stroke={ar.c} strokeWidth={7 * sw} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - a} />
              </g>;
            })}
            {(["dian", "thuanan", "thuduc"] as const).map((k, i) => {
              const a = prog(lf, Math.round(len * 0.62) + i * 8, 14), p = PLACES[k], pulse = (lf % 36) / 36;
              return <g key={k} opacity={a}>
                <circle cx={p[0]} cy={p[1]} r={2.5 * KM} fill={GOLD} fillOpacity={0.22} stroke={GOLD} strokeWidth={3 * sw} />
                <circle cx={p[0]} cy={p[1]} r={2.5 * KM * (1 + 0.4 * pulse)} fill="none" stroke={GOLD} strokeOpacity={1 - pulse} strokeWidth={3 * sw} />
              </g>;
            })}
          </>}

          {beat.k === "loiich" && (() => { const pulse = (lf % 30) / 30, a = 1 - prog(lf, Math.round(len * 0.55), 10); return <g opacity={a}>
            <circle cx={kcn[0]} cy={kcn[1]} r={(14 + 34 * pulse) * sw} fill="none" stroke={WHITE} strokeOpacity={1 - pulse} strokeWidth={4 * sw} />
            <circle cx={kcn[0]} cy={kcn[1]} r={13 * sw} fill={WHITE} stroke={DARK} strokeWidth={5 * sw} />
          </g>; })()}
          {/* nút giao */}
          {bi >= 2 && Object.keys(NODE).map((k) => <Node key={k} at={nodeAt(k)} sw={sw} />)}
          {beat.k === "cta" && Object.keys(NODE).map((k, i) => {
            const c = nodeAt(k), a = prog(lf, 4 + i * 4, 24), R = 3 * KM;
            return <circle key={k} cx={c[0]} cy={c[1]} r={R * a} fill={WHITE} fillOpacity={0.12} stroke={WHITE} strokeOpacity={0.7} strokeWidth={2 * sw} />;
          })}

          {/* xe */}
          {beat.car && <Car d={carD} dir={carDir} sw={sw} />}

          {/* nhãn */}
          {!bare && beat.labels?.map((k, i) => { const L = lab(k); return <Pill key={k} at={L.at} text={L.text} side={L.side} sw={sw} a={labelA(i)} />; })}
        </svg>
      </div>

      {!bare && <>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.66) 0%, rgba(0,0,0,0.18) 28%, rgba(0,0,0,0) 48%, rgba(0,0,0,0.2) 68%, rgba(0,0,0,0.72) 100%)" }} />

        {/* chú giải */}
        <div style={{ position: "absolute", left: 108, top: 170, display: "flex", gap: 26, fontFamily: F, fontWeight: 700, fontSize: 26, color: WHITE, textShadow: shadow }}>
          <span><span style={{ display: "inline-block", width: 40, height: 9, background: GOLD, verticalAlign: "middle", marginRight: 10, boxShadow: `0 0 10px ${GOLD}` }} />Đoạn trên cao</span>
          <span><span style={{ display: "inline-block", width: 40, height: 7, background: RING, verticalAlign: "middle", marginRight: 10 }} />Vành đai 3</span>
        </div>

        {/* nhãn mũi tên lợi ích (lớp chữ thường để nằm trong vùng an toàn) */}
        {beat.k === "loiich" && [
          { t: "Sân bay Long Thành →", top: 1000, right: true, c: GOLD, i: 0 },
          { t: "Cảng Cái Mép ↘", top: 1290, right: true, c: CYAN, i: 1 },
          { t: "↙ Miền Tây", top: 1290, right: false, c: RING, i: 2 },
        ].map((l) => (
          <div key={l.t} style={{ position: "absolute", top: l.top, ...(l.right ? { right: 108 } : { left: 108 }), opacity: prog(lf, 30 + l.i * 14, 10),
            fontFamily: F, fontWeight: 800, fontSize: 30, color: DARK, background: l.c, borderRadius: 30, padding: "8px 20px" }}>{l.t}</div>
        ))}
        {beat.k === "loiich" && (() => {
          const sx = tx + kcn[0] * cam.s, sy = ty + kcn[1] * cam.s, a = prog(lf, 4, 10) * (1 - prog(lf, Math.round(len * 0.55), 10));
          return <div style={{ position: "absolute", left: sx - 130, top: sy - 64, width: 260, textAlign: "center", opacity: a,
            fontFamily: F, fontWeight: 800, fontSize: 26, color: WHITE, textShadow: shadow }}>KCN Bình Dương</div>;
        })()}
        {beat.k === "loiich" && (["dian", "thuanan", "thuduc"] as const).map((k, i) => {
          const p = PLACES[k], sx = tx + p[0] * cam.s, sy = ty + p[1] * cam.s;
          const name = { dian: "Dĩ An", thuanan: "Thuận An", thuduc: "Thủ Đức" }[k];
          const dx = { dian: 18, thuanan: -150, thuduc: 18 }[k], dy = { dian: -60, thuanan: -64, thuduc: 8 }[k];
          return <div key={k} style={{ position: "absolute", left: sx + dx, top: sy + dy, opacity: prog(lf, Math.round(len * 0.62) + i * 8, 10),
            fontFamily: F, fontWeight: 800, fontSize: 28, color: WHITE, textShadow: shadow, whiteSpace: "nowrap" }}>{name}</div>;
        })}

        {beat.head && (() => {
          const a = bi === 0 ? 1 : prog(lf, 0, 8);
          return (
            <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, textShadow: shadow }}>
              <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 2, color: GOLD }}>{beat.head.kicker}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 104 : 96, lineHeight: 1.08, letterSpacing: -2, color: WHITE, whiteSpace: "nowrap", marginTop: 10 }}>{beat.head.h1}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 96 : 66, lineHeight: 1.1, letterSpacing: -1, color: GOLD, whiteSpace: "nowrap" }}>{beat.head.h2}</div>
            </div>
          );
        })()}

        {beat.info && (() => {
          const a = prog(lf, 4, 10), col = beat.info.color ?? WHITE;
          return (
            <div style={{ position: "absolute", left: 108, top: 250, width: 864, opacity: a, transform: `translateY(${(1 - a) * 24}px)` }}>
              {beat.info.tag && <div style={{ display: "inline-block", fontFamily: F, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: DARK, background: col === WHITE ? RING : col, borderRadius: 10, padding: "6px 16px" }}>{beat.info.tag}</div>}
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: 60, lineHeight: 1.12, color: WHITE, marginTop: 16, textShadow: shadow }}>{beat.info.t}</div>
              {beat.info.sub && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 36, color: "rgba(255,255,255,0.92)", marginTop: 8, textShadow: shadow }}>{beat.info.sub}</div>}
            </div>
          );
        })()}

        {beat.cards && (
          <div style={{ position: "absolute", left: 108, top: 250, width: 864, display: "flex", gap: 20 }}>
            {beat.cards.map((c, i) => {
              const a = prog(lf, 4 + i * 8, 10);
              return (
                <div key={i} style={{ flex: 1, minWidth: 0, background: "rgba(10,18,14,0.8)", border: `3px solid ${c.color ?? GOLD}`, borderRadius: 22, padding: "18px 16px", opacity: a, transform: `translateY(${(1 - a) * 30}px)` }}>
                  <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.cards!.length > 2 ? 46 : 64, lineHeight: 1.05, color: c.color ?? GOLD, whiteSpace: "nowrap" }}>{c.big}</div>
                  <div style={{ fontFamily: F, fontWeight: 600, fontSize: 28, color: WHITE, marginTop: 8 }}>{c.small}</div>
                </div>
              );
            })}
          </div>
        )}

        {(() => {
          const n = beat.cap.length, part = Math.floor(len / n);
          const ci = Math.max(0, Math.min(n - 1, Math.floor(lf / Math.max(1, part))));
          const k = bi === 0 && ci === 0 ? 1 : prog(lf - ci * part, 0, 5);
          return (
            <div style={{ position: "absolute", left: 108, top: 1450, width: 864, display: "flex", justifyContent: "center" }}>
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

      {!noCredit && <div style={{ position: "absolute", left: 108, top: bare ? 1712 : 1700, width: 864, fontFamily: F, fontWeight: 500, fontSize: bare ? 15 : 17, lineHeight: 1.35, color: "rgba(255,255,255,0.75)" }}>
        Ảnh vệ tinh: Sentinel-2 cloudless 2016 by EOX (Copernicus Sentinel data 2016) · Tuyến: © OpenStreetMap contributors · Số liệu: Thanh Niên, Báo Xây dựng, Dân Trí 12/2026
      </div>}

      {!bare && <Audio src={staticFile("cbds_vd3/voice.wav")} />}
      {sfx && !bare && BEATS.map((b, i) => (
        <Sequence key={b.k} from={Math.max(0, startOf(b.k) - (i > 0 && b.cam === WIDE ? 6 : 0))} durationInFrames={40}>
          <Audio src={staticFile(`audio/cs_cut/${i === 0 ? "hit" : b.cam === WIDE ? "swoosh" : b.cards ? "snap" : "tick"}.wav`)} volume={0.6} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
