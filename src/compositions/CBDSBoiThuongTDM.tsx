import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { BT_TIMING } from "./CBDSBtTiming";
import { BT } from "./CBDSBtData";

/**
 * Chuyện BĐS: "Phương án bồi thường metro Thủ Dầu Một – TP.HCM: đường nào được tính giá bao nhiêu?" (dọc 1080×1920).
 * Nguồn số liệu: CafeLand 16/12/2026 (theo Thanhnienviet).
 * Bản đồ: đường phố © OpenStreetMap contributors; nền Sentinel-2 cloudless 2016 by EOX (CC BY 4.0).
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff", RED = "#FF6B5A", ORANGE = "#FF9F43", GREEN = "#7CE38B";
const FPS = 30, W = 1080, H = 1920;
const IW = 2796, IH = 2469;
const SAFE = { l: 108, r: 972, t: 150, b: 1770 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1);
const prog = (f: number, a: number, d: number) => interpolate(f, [a, a + d], [0, 1], { ...clamp, easing: ease });

type Pt = readonly number[];
type Lines = readonly (readonly Pt[])[];
const poly = (L: readonly Pt[]) => "M" + L.map((p) => p.join(" ")).join(" L");
const multi = (LL: Lines) => LL.map(poly).join(" ");
const midOf = (LL: Lines): Pt => { let best = LL[0]; LL.forEach((l) => { if (l.length > best.length) best = l; }); return best[Math.floor(best.length / 2)]; };

const nearY = (LL: Lines, y: number): Pt => { let b = LL[0][0]; LL.forEach((l) => l.forEach((p) => { if (Math.abs(p[1] - y) < Math.abs(b[1] - y)) b = p; })); return b; };

type RoadKey = "yersin" | "tqd" | "ngt" | "dlbdBac" | "dlbdNam" | "lhpSeg";
const ROADS: Record<RoadKey, { name: string; color: string; lines: Lines; at?: Pt }> = {
  yersin: { name: "Bác sĩ Yersin", color: RED, lines: BT.yersin },
  tqd: { name: "Thích Quảng Đức", color: ORANGE, lines: BT.tqd },
  ngt: { name: "Ngô Gia Tự", color: GREEN, lines: BT.ngt },
  dlbdBac: { name: "ĐL Bình Dương (Sân Banh – Mũi Dùi)", color: GOLD, lines: BT.dlbdBac, at: nearY(BT.dlbdBac, 1150) },
  dlbdNam: { name: "ĐL Bình Dương (Suối Cát – Sân Banh)", color: GOLD, lines: BT.dlbdNam },
  lhpSeg: { name: "Lê Hồng Phong", color: "#D59BFF", lines: BT.lhpSeg },
};

type Cam = { cx: number; cy: number; s: number };
type Card = { big: string; small: string; color?: string };
type Board = { title: string; rows: [string, string, string?][]; note?: string };
type Beat = {
  k: string; cam: Cam; roads?: RoadKey[]; metroDraw?: boolean; pins?: (keyof typeof PINS)[];
  info?: { t: string; sub?: string; tag?: string; color?: string };
  cards?: Card[]; board?: Board; cap: string[];
  head?: { kicker: string; h1: string; h2: string };
};
const PINS = { sanbanh: { p: BT.sanbanh, t: "Ngã tư Sân Banh" }, suoicat: { p: BT.suoicat, t: "Suối Cát" }, lhpcmt: { p: BT.lhpcmt, t: "Cách Mạng Tháng Tám" } };
const WIDE: Cam = { cx: 1450, cy: 1235, s: 0.78 };
const OVER: Cam = { cx: 1350, cy: 1300, s: 0.7 };
const ALL: RoadKey[] = ["yersin", "tqd", "ngt", "dlbdBac", "dlbdNam", "lhpSeg"];
const tr = (v: string) => `${v} tr/m²`;
const BEATS: Beat[] = [
  { k: "hook", cam: { cx: 930, cy: 1060, s: 1.25 }, roads: ["yersin"], head: { kicker: "PHƯƠNG ÁN BỒI THƯỜNG METRO", h1: "108,4 TRIỆU/m²", h2: "đường Bác sĩ Yersin" },
    cap: ["Mặt tiền *Bác sĩ Yersin*: hơn *108,4 triệu/m²*", "Metro *Thủ Dầu Một – TP.HCM*", "đường nào được *tính giá bao nhiêu*?"] },
  { k: "tuyen", cam: WIDE, metroDraw: true, cards: [{ big: "33,2 km", small: "qua 16 phường" }, { big: "17,7 km", small: "đi trên cao" }, { big: "15,5 km", small: "đi ngầm", color: CYAN }],
    cap: ["Dài *33,2 km*, qua *16 phường*", "*17,7 km* trên cao", "*15,5 km* đi ngầm", "*24 ga*: *11* trên cao, *13* ga ngầm"] },
  { k: "daucuoi", cam: WIDE, info: { t: "Ga S5 → Ga Tao Đàn", sub: "Depot Hiệp Bình Phước, khoảng 26,8 ha", tag: "ĐIỂM ĐẦU – ĐIỂM CUỐI", color: CYAN },
    cap: ["Đầu tuyến nối *ga S5*", "metro *TP mới Bình Dương – Suối Tiên*", "cuối tuyến nối *ga Tao Đàn* (tuyến số 2)", "depot *Hiệp Bình Phước* ~*26,8 ha*"] },
  { k: "von", cam: WIDE, cards: [{ big: "36.586 tỷ", small: "bồi thường, hỗ trợ, TĐC cả tuyến" }],
    cap: ["Dự án bồi thường cả tuyến", "hơn *36.586 tỷ đồng*", "ngân sách *TP.HCM*"] },
  { k: "tdm", cam: WIDE, cards: [{ big: "66.229 m²", small: "đất thu hồi" }, { big: "274", small: "trường hợp", color: CYAN }],
    cap: ["Riêng *phường Thủ Dầu Một*", "thu hồi khoảng *66.229 m²*", "khoảng *274 trường hợp*", "nhiều nhất *đất ở đô thị*: hơn *21.300 m²*", "kế đến *cây lâu năm*, *công viên*"] },
  { k: "tien", cam: WIDE, cards: [{ big: "3.190 tỷ", small: "tổng chi phí" }, { big: "2.348 tỷ", small: "tiền đất" }, { big: "297 tỷ", small: "nhà, công trình", color: CYAN }],
    cap: ["Tổng chi phí hơn *3.190 tỷ đồng*", "tiền đất hơn *2.348 tỷ*", "nhà, công trình hơn *297 tỷ*"] },
  { k: "dinhgia", cam: OVER, roads: ALL, info: { t: "46.527 m² được định giá", sub: "Dọc 5 tuyến đường", tag: "ĐỊNH GIÁ ĐẤT" },
    cap: ["Khoảng *46.527 m²* được định giá", "dọc *5 tuyến đường*", "*Đại lộ Bình Dương*, *Bác sĩ Yersin*", "*Thích Quảng Đức*, *Lê Hồng Phong*, *Ngô Gia Tự*"] },
  { k: "yersin", cam: { cx: 930, cy: 1060, s: 1.25 }, roads: ["yersin"], board: { title: "Bác sĩ Yersin · đất ở", rows: [["Hai mặt tiền", "108,4", "CAO NHẤT"], ["Một mặt tiền", "78,8 – 98,5"]], note: "triệu đồng/m², tùy tỷ lệ dài/rộng thửa đất" },
    cap: ["*Cao nhất*: đường *Bác sĩ Yersin*", "hai mặt tiền *108,4 triệu/m²*", "một mặt tiền *78,8 – 98,5 triệu*", "tùy *tỷ lệ dài/rộng* thửa đất"] },
  { k: "tqd", cam: { cx: 1135, cy: 1240, s: 1.05 }, roads: ["tqd"], board: { title: "Thích Quảng Đức · đất ở", rows: [["Cả tuyến", "64,1 – 88,1"], ["Hai mặt tiền", "88,1", "CAO NHẤT"]], note: "triệu đồng/m²" },
    cap: ["*Thích Quảng Đức*", "*64,1 – 88,1 triệu/m²*", "cao nhất là *hai mặt tiền*"] },
  { k: "dlbd1", cam: { cx: 980, cy: 950, s: 0.8 }, roads: ["dlbdBac"], pins: ["sanbanh"], board: { title: "ĐL Bình Dương · Sân Banh → Mũi Dùi", rows: [["Một mặt tiền", "59,6 – 74,5"], ["Hai mặt tiền", "hơn 82"], ["Trong hẻm", "27,8 – 43,5"]], note: "triệu đồng/m²" },
    cap: ["*Đại lộ Bình Dương*", "đoạn *Sân Banh – Mũi Dùi*", "một mặt tiền *59,6 – 74,5 triệu*", "hai mặt tiền hơn *82 triệu*", "trong hẻm *27,8 – 43,5 triệu*"] },
  { k: "dlbd2", cam: { cx: 1895, cy: 1640, s: 1.0 }, roads: ["dlbdNam"], pins: ["sanbanh", "suoicat"], board: { title: "ĐL Bình Dương · Suối Cát → Sân Banh", rows: [["Đất ở", "25,8 – 76,2"]], note: "triệu đồng/m²" },
    cap: ["Đoạn *Suối Cát – Sân Banh*", "*25,8 – 76,2 triệu/m²*"] },
  { k: "lhp", cam: { cx: 1810, cy: 1760, s: 1.3 }, roads: ["lhpSeg"], pins: ["lhpcmt"], board: { title: "Lê Hồng Phong · ĐLBD → CMT8", rows: [["Đất ở", "49,9 – 62,3"]], note: "triệu đồng/m²" },
    cap: ["*Lê Hồng Phong*", "đoạn *ĐL Bình Dương – CMT8*", "*49,9 – 62,3 triệu/m²*"] },
  { k: "khac", cam: OVER, roads: ALL, board: { title: "Các loại đất khác", rows: [["SXKD 70 năm · Thích Quảng Đức", "~44"], ["SXKD 70 năm · ĐL Bình Dương", "34,6 – 37,3"], ["Cây lâu năm · Yersin (VT1)", "44,5"], ["Cây lâu năm · Thích Quảng Đức", "~36"], ["Lúa, cây hằng năm · ĐLBD", "17,6 – 29,5"]], note: "triệu đồng/m²" },
    cap: ["Đất *SXKD 70 năm*: *Thích Quảng Đức* cao nhất", "*cây lâu năm*: *Yersin* VT1 ~*44,5 triệu*", "*lúa, cây hằng năm*: *17,6 – 29,5 triệu*"] },
  { k: "tdc", cam: WIDE, board: { title: "Tái định cư Chánh Nghĩa", rows: [["Mặt tiền CMT8", "77,4"], ["Nội bộ từ 9 m", "48"], ["Nội bộ dưới 9 m", "35,2"]], note: "giá đất tái định cư, triệu đồng/m² · ~45 trường hợp, bốc thăm phiếu kín" },
    cap: ["*~45 trường hợp* tái định cư", "khu TĐC *Chánh Nghĩa*", "*bốc thăm* bằng *phiếu kín*", "giá *35,2 – 77,4 triệu/m²*", "mặt tiền *CMT8 77,4*, nội bộ từ 9 m *48 triệu*"] },
  { k: "hotro", cam: WIDE, board: { title: "Hỗ trợ", rows: [["Thuê nhà · hộ ≤ 4 người", "7 tr/tháng"], ["Từ người thứ 5", "+1,75 tr/người"], ["Tối đa", "21 tr/tháng"], ["Bàn giao sớm", "tối đa 50 tr/hộ", "THƯỞNG"]] },
    cap: ["Thuê nhà *7 triệu/hộ/tháng*", "từ người thứ 5 *+1,75 triệu*", "tối đa *21 triệu/tháng*", "bàn giao sớm thưởng tối đa *50 triệu*"] },
  { k: "tiendo", cam: WIDE, metroDraw: false, cards: [{ big: "15–25/12", small: "niêm yết 10 ngày" }, { big: "25/12–14/1", small: "bàn giao chủ đầu tư" }, { big: "31/1/2027", small: "xong mặt bằng", color: CYAN }],
    cap: ["Niêm yết *15 – 25/12*", "*25/12 – 14/1/2027*: bàn giao chủ đầu tư", "xong mặt bằng trước *31/1/2027*"] },
  { k: "cta", cam: WIDE, head: { kicker: "CHUYỆN BĐS", h1: "NHÀ BẠN", h2: "Ở ĐƯỜNG NÀO?" }, cap: ["Quanh *ga trung tâm* hưởng lợi trước", "Bình luận để mình *xem giúp* nhé"] },
];

const startOf = (k: string) => Math.round((BT_TIMING.starts as Record<string, number>)[k] * FPS);
export const CBDS_BT_FRAMES = Math.round(BT_TIMING.total * FPS) + 45;

const Glow: React.FC<{ d: string; sw: number; color: string; w?: number; dash?: number }> = ({ d, sw, color, w = 1, dash }) => {
  const j = { fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return <>
    <path d={d} {...j} stroke={color} strokeOpacity={0.45} strokeWidth={22 * w * sw} filter="url(#glow)" />
    <path d={d} {...j} stroke="#0B1410" strokeOpacity={0.9} strokeWidth={12 * w * sw} />
    <path d={d} {...j} stroke={color} strokeWidth={7.5 * w * sw} strokeDasharray={dash} />
    <path d={d} {...j} stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={1.4 * sw} />
  </>;
};
const MapLabel: React.FC<{ at: Pt; text: string; sw: number; color: string; a: number }> = ({ at, text, sw, color, a }) => {
  const fs = 26 * sw, w = (text.length * 0.56 * 26 + 36) * sw;
  return <g transform={`translate(${at[0]} ${at[1] - 34 * sw})`} opacity={a} data-nosafe>
    <rect x={-w / 2} y={-fs * 0.95} width={w} height={fs * 1.6} rx={fs * 0.8} fill="#0B1410" fillOpacity={0.9} stroke={color} strokeWidth={2.5 * sw} />
    <text x={0} y={fs * 0.32} textAnchor="middle" fontFamily={F} fontWeight={800} fontSize={fs} fill={WHITE}>{text}</text>
  </g>;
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


export const CBDSBoiThuongTDM: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean; at?: number }> = ({ safeCheck = false, sfx = true, bare = false, noCredit = false, at }) => {
  const cf = useCurrentFrame();
  const f = at ?? cf;
  useSafeCheck(safeCheck, f);
  let bi = 0; BEATS.forEach((b, i) => { if (f >= startOf(b.k)) bi = i; });
  const beat = BEATS[bi];
  const bs = startOf(beat.k);
  const be = bi + 1 < BEATS.length ? startOf(BEATS[bi + 1].k) : CBDS_BT_FRAMES;
  const lf = Math.max(0, f - bs);

  const prev = BEATS[Math.max(0, bi - 1)].cam;
  const t = bi === 0 ? 1 : prog(lf, 0, 26);
  const drift = 1 + 0.04 * Math.min(1, lf / Math.max(1, be - bs));
  const cam = { cx: prev.cx + (beat.cam.cx - prev.cx) * t, cy: prev.cy + (beat.cam.cy - prev.cy) * t, s: (prev.s + (beat.cam.s - prev.s) * t) * drift };
  const hw = W / 2 / cam.s, hh = H / 2 / cam.s;
  cam.cx = Math.min(IW - hw, Math.max(hw, cam.cx));
  cam.cy = Math.min(IH - hh, Math.max(hh, cam.cy));
  const tx = W / 2 - cam.cx * cam.s, ty = H / 2 - cam.cy * cam.s;
  const sw = 1 / cam.s;
  const iT = BEATS.findIndex((b) => b.k === "tuyen");
  const metroA = bi < iT ? 0.35 : bi === iT ? prog(lf, 0, 60) : 1;
  const fadeIn = prog(lf, 6, 16);
  const roads = beat.roads ?? [];

  return (
    <AbsoluteFill style={{ background: "#05090C", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <Img src={staticFile("cbds_bt/sat.jpg")} style={{ width: IW, height: IH, filter: "saturate(0.7) brightness(0.42) blur(1.5px)" }} />
        <svg width={IW} height={IH} style={{ position: "absolute", left: 0, top: 0 }}>
          <defs><filter id="glow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="6" /></filter></defs>
          <path d={multi(BT.water)} fill="none" stroke="#3B7FA8" strokeOpacity={0.7} strokeWidth={4 * sw} />
          <path d={multi(BT.minor)} fill="none" stroke="#9AA7B2" strokeOpacity={0.32} strokeWidth={1.3 * sw} strokeLinecap="round" strokeLinejoin="round" />
          <path d={multi(BT.major)} fill="none" stroke="#D8DEE3" strokeOpacity={0.55} strokeWidth={3.4 * sw} strokeLinecap="round" strokeLinejoin="round" />
          {/* metro Thủ Dầu Một – Tao Đàn (đề xuất) */}
          <g opacity={metroA}>
            {(() => { const d = multi(BT.metro); const len = 6000; const draw = bi === iT ? prog(lf, 0, 70) : 1;
              return <g style={{ strokeDasharray: bi === iT ? `${len * draw} ${len}` : undefined } as React.CSSProperties}><Glow d={d} sw={sw} color={CYAN} w={0.8} /></g>; })()}
          </g>
          {roads.map((k) => <g key={k} opacity={roads.length > 2 ? prog(lf, 4 + ALL.indexOf(k) * 6, 14) : fadeIn}><Glow d={multi(ROADS[k].lines)} sw={sw} color={ROADS[k].color} /></g>)}
          {(beat.pins ?? []).map((k, i) => { const p = PINS[k].p; const pulse = ((lf + i * 10) % 30) / 30; return <g key={k} opacity={fadeIn}>
            <circle cx={p[0]} cy={p[1]} r={(16 + 34 * pulse) * sw} fill="none" stroke={WHITE} strokeOpacity={1 - pulse} strokeWidth={3.5 * sw} />
            <circle cx={p[0]} cy={p[1]} r={13 * sw} fill={WHITE} stroke={DARK} strokeWidth={4 * sw} />
          </g>; })}
          {roads.filter((k) => roads.length < 3 || (k !== "dlbdNam" && k !== "lhpSeg")).map((k, i) => <MapLabel key={k} at={roads.length > 2 && k === "dlbdBac" ? nearY(BT.dlbdBac, 650) : ROADS[k].at ?? midOf(ROADS[k].lines)} text={roads.length > 2 && k === "dlbdBac" ? "Đại lộ Bình Dương" : ROADS[k].name} sw={sw} color={ROADS[k].color} a={roads.length > 2 ? prog(lf, 10 + i * 6, 10) : prog(lf, 10, 10)} />)}
          {(beat.pins ?? []).map((k) => <MapLabel key={k} at={[PINS[k].p[0], PINS[k].p[1] + 80 * sw]} text={PINS[k].t} sw={sw * 0.85} color={WHITE} a={prog(lf, 14, 10)} />)}
        </svg>
      </div>
      {IH * cam.s < H && <AbsoluteFill style={{ background: `linear-gradient(180deg, #05090C 0px, #05090C ${H - IH * cam.s}px, rgba(5,9,12,0) ${H - IH * cam.s + 220}px)` }} />}
      {!bare && <>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.2) 34%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.25) 70%, rgba(0,0,0,0.75) 100%)" }} />
        <div style={{ position: "absolute", left: 108, top: 170, width: 864, display: "flex", flexWrap: "wrap", columnGap: 26, rowGap: 6, fontFamily: F, fontWeight: 700, fontSize: 26, color: WHITE, textShadow: shadow }}>
          <span><span style={{ display: "inline-block", width: 40, height: 8, background: CYAN, verticalAlign: "middle", marginRight: 10 }} />Metro Thủ Dầu Một – Tao Đàn (đề xuất)</span>
        </div>

        {beat.head && (() => {
          const a = bi === 0 ? 1 : prog(lf, 0, 8);
          return (
            <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, textShadow: shadow }}>
              <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: GOLD }}>{beat.head.kicker}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 110 : 96, lineHeight: 1.08, letterSpacing: -2, color: WHITE, whiteSpace: "nowrap", marginTop: 10 }}>{beat.head.h1}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.k === "cta" ? 96 : 64, lineHeight: 1.1, letterSpacing: -1, color: GOLD, whiteSpace: "nowrap" }}>{beat.head.h2}</div>
            </div>
          );
        })()}

        {beat.info && (() => {
          const a = prog(lf, 4, 10); const col = beat.info.color ?? WHITE;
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
                <div key={i} style={{ flex: 1, minWidth: 0, background: "rgba(10,18,14,0.82)", border: `3px solid ${c.color ?? GOLD}`, borderRadius: 22, padding: "18px 16px", opacity: a, transform: `translateY(${(1 - a) * 30}px)` }}>
                  <div style={{ fontFamily: F, fontWeight: 800, fontSize: beat.cards!.length === 1 ? 84 : beat.cards!.length === 2 ? 60 : 36, lineHeight: 1.05, color: c.color ?? GOLD, whiteSpace: "nowrap" }}>{c.big}</div>
                  <div style={{ fontFamily: F, fontWeight: 600, fontSize: 28, color: WHITE, marginTop: 8 }}>{c.small}</div>
                </div>
              );
            })}
          </div>
        )}

        {beat.board && (() => {
          const a = prog(lf, 2, 10);
          return (
            <div style={{ position: "absolute", left: 108, top: 240, width: 864, opacity: a, transform: `translateY(${(1 - a) * 24}px)`, background: "rgba(8,14,12,0.86)", border: `3px solid ${GOLD}`, borderRadius: 24, padding: "22px 28px 18px", boxSizing: "border-box" }}>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: 40, color: GOLD, lineHeight: 1.15 }}>{beat.board.title}</div>
              {beat.board.rows.map((r, i) => {
                const ra = prog(lf, 8 + i * 7, 8);
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.15)", opacity: ra, transform: `translateX(${(1 - ra) * 30}px)` }}>
                    <div style={{ fontFamily: F, fontWeight: 600, fontSize: 32, color: WHITE, lineHeight: 1.2 }}>{r[0]}{r[2] && <span style={{ marginLeft: 12, fontSize: 22, fontWeight: 800, color: DARK, background: RED, borderRadius: 8, padding: "3px 10px", verticalAlign: "middle" }}>{r[2]}</span>}</div>
                    <div style={{ fontFamily: F, fontWeight: 800, fontSize: 42, color: GOLD, whiteSpace: "nowrap" }}>{r[1]}</div>
                  </div>
                );
              })}
              {beat.board.note && <div style={{ fontFamily: F, fontWeight: 500, fontSize: 24, color: "rgba(255,255,255,0.75)", marginTop: 14 }}>{beat.board.note}</div>}
            </div>
          );
        })()}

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
        Số liệu: CafeLand 16/12/2026 (theo Thanhnienviet), phương án đang niêm yết · Bản đồ: © OpenStreetMap contributors, Sentinel-2 cloudless by EOX
      </div>}

      {!bare && <Audio src={staticFile("cbds_bt/voice.wav")} />}
      {sfx && !bare && BEATS.map((b, i) => (
        <Sequence key={b.k} from={Math.max(0, startOf(b.k) - (i > 0 && b.cam === WIDE ? 6 : 0))} durationInFrames={40}>
          <Audio src={staticFile(`audio/cs_cut/${i === 0 ? "hit" : (b.cam === WIDE || b.cam === OVER) && !b.board ? "swoosh" : b.cards || b.board ? "snap" : "tick"}.wav`)} volume={0.6} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
