import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { BT_TIMING } from "./CBDSBtTiming";
import { BT } from "./CBDSBtData";

/**
 * Chuyện BĐS: "Phương án bồi thường metro Thủ Dầu Một – TP.HCM: đường nào được tính giá bao nhiêu?" (dọc 1080×1920).
 * Bản chuyển động liên tục: bản đồ 3D nghiêng, máy quay bay dọc từng tuyến đường, đường tự vẽ + vệt sáng,
 * tàu metro chạy, bong bóng giá bật theo giọng đọc, bảng số đếm lên, phụ đề hiện từng chữ.
 * Nguồn số liệu: CafeLand 16/12/2026 (theo Thanhnienviet).
 * Bản đồ: đường phố © OpenStreetMap contributors; nền Sentinel-2 cloudless 2016 by EOX (CC BY 4.0).
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff", RED = "#FF6B5A", ORANGE = "#FF9F43", GREEN = "#7CE38B", VIOLET = "#D59BFF", BLUE = "#7FB3FF";
const FPS = 30, W = 1080, H = 1920;
const IW = 2796, IH = 2469;
const PERSP = 1400, CY = 1180; // phối cảnh 3D, tâm nhìn hơi thấp để chừa chỗ phía trên cho bảng
const SAFE = { l: 108, r: 972, t: 150, b: 1770 };
const S = BT_TIMING.starts;
const END = BT_TIMING.total + 1.5;
export const CBDS_BT_FRAMES = Math.round(END * FPS);

/* ---------- tiện ích ---------- */
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const eout = (x: number) => 1 - Math.pow(1 - cl(x), 3);
const eio = (x: number) => { x = cl(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const pop = (dt: number) => (dt <= 0 ? 0 : 1 - Math.exp(-9 * dt) * Math.cos(15 * dt)); // bật nảy
const fade = (t: number, t0: number, t1: number, d = 0.3) => eout((t - t0) / d) * (1 - eout((t - (t1 - d)) / d));
const angD = (a: number, b: number) => ((((b - a) % 360) + 540) % 360) - 180;
const shadow = "0 2px 4px rgba(0,0,0,0.85), 0 4px 22px rgba(0,0,0,0.6)";

type P2 = number[];
type Lines = number[][][];
const B = BT as unknown as Record<string, any>;
const poly = (L: P2[]) => "M" + L.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L");
const multi = (LL: Lines) => LL.map(poly).join(" ");

/* ---------- số đếm lên ---------- */
const NUM_RE = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g;
const fmtNum = (v: number, dec: number, th: boolean) => {
  const [i, d] = v.toFixed(dec).split(".");
  const ii = th ? i.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : i;
  return d ? ii + "," + d : ii;
};
const countText = (s: string, p: number) =>
  p >= 1 ? s : s.replace(NUM_RE, (m) => {
    const dec = m.includes(",") ? m.split(",")[1].length : 0;
    const v = parseFloat(m.replace(/\./g, "").replace(",", "."));
    return fmtNum(v * eout(p), dec, m.includes(".") || v >= 10000);
  });

/* ---------- trục đường (spine) để máy quay bay dọc ---------- */
const allPts = (LL: Lines) => LL.flat();
const pick = (LL: Lines, key: (p: P2) => number) => allPts(LL).reduce((a, b) => (key(b) < key(a) ? b : a));
const d2 = (a: P2, b: P2) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
type Spine = { pts: P2[]; cum: number[]; len: number };
const mkSpine = (LL: Lines, from: P2, bins = 44): Spine => {
  const to = pick(LL, (p) => -d2(p, from));
  const dx = to[0] - from[0], dy = to[1] - from[1], L2 = dx * dx + dy * dy;
  const acc = Array.from({ length: bins }, () => [0, 0, 0]);
  allPts(LL).forEach((p) => {
    const u = ((p[0] - from[0]) * dx + (p[1] - from[1]) * dy) / L2;
    const b = Math.min(bins - 1, Math.max(0, Math.floor(u * bins)));
    acc[b][0] += p[0]; acc[b][1] += p[1]; acc[b][2]++;
  });
  let pts = acc.filter((a) => a[2] > 0).map((a) => [a[0] / a[2], a[1] / a[2]]);
  for (let k = 0; k < 2; k++)
    pts = pts.map((_, i) => {
      let sx = 0, sy = 0, n = 0;
      for (let j = i - 2; j <= i + 2; j++) if (j >= 0 && j < pts.length) { sx += pts[j][0]; sy += pts[j][1]; n++; }
      return [sx / n, sy / n];
    });
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.sqrt(d2(pts[i], pts[i - 1])));
  return { pts, cum, len: cum[cum.length - 1] };
};
const at = (sp: Spine, u: number): P2 => {
  const L = cl(u) * sp.len;
  let i = 1;
  while (i < sp.cum.length - 1 && sp.cum[i] < L) i++;
  const a = sp.pts[i - 1], b = sp.pts[i], q = (L - sp.cum[i - 1]) / Math.max(1e-6, sp.cum[i] - sp.cum[i - 1]);
  return [lerp(a[0], b[0], q), lerp(a[1], b[1], q)];
};
const heading = (sp: Spine, u: number) => {
  const a = at(sp, u - 0.07), b = at(sp, u + 0.07);
  return (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
};

/* ---------- các tuyến đường ---------- */
type RoadKey = "yersin" | "tqd" | "ngt" | "dlbdBac" | "dlbdNam" | "lhpSeg" | "cmt8";
const ROADS: Record<RoadKey, { name: string; color: string; lines: Lines; sp: Spine }> = {
  yersin: { name: "Bác sĩ Yersin", color: RED, lines: B.yersin, sp: mkSpine(B.yersin, pick(B.yersin, (p) => p[0])) },
  tqd: { name: "Thích Quảng Đức", color: ORANGE, lines: B.tqd, sp: mkSpine(B.tqd, pick(B.tqd, (p) => p[0])) },
  ngt: { name: "Ngô Gia Tự", color: GREEN, lines: B.ngt, sp: mkSpine(B.ngt, pick(B.ngt, (p) => p[0])) },
  // bay từ phía bắc xuống Sân Banh, rồi nối tiếp Sân Banh → Suối Cát
  dlbdBac: { name: "Đại lộ Bình Dương", color: GOLD, lines: B.dlbdBac, sp: mkSpine(B.dlbdBac, pick(B.dlbdBac, (p) => -d2(p, B.sanbanh))) },
  dlbdNam: { name: "ĐL Bình Dương (Suối Cát – Sân Banh)", color: GOLD, lines: B.dlbdNam, sp: mkSpine(B.dlbdNam, pick(B.dlbdNam, (p) => d2(p, B.sanbanh))) },
  lhpSeg: { name: "Lê Hồng Phong", color: VIOLET, lines: B.lhpSeg, sp: mkSpine(B.lhpSeg, pick(B.lhpSeg, (p) => d2(p, B.lhpcmt))) },
  cmt8: { name: "Cách Mạng Tháng Tám", color: BLUE, lines: B.cmt8, sp: mkSpine(B.cmt8, pick(B.cmt8, (p) => -p[1])) },
};
const METRO = mkSpine(B.metro, pick(B.metro, (p) => p[1]), 60);
const METRO_R = mkSpine(B.metro, pick(B.metro, (p) => -p[1]), 60);

/* ---------- máy quay ---------- */
type Cam = { cx: number; cy: number; s: number; rot: number; tilt: number };
const fol = (sp: Spine, u: number, s: number, tilt = 50): Cam => { const p = at(sp, u); return { cx: p[0], cy: p[1], s, rot: -90 - heading(sp, u), tilt }; };
const orb = (cx: number, cy: number, s: number, rot: number, tilt = 50): Cam => ({ cx, cy, s, rot, tilt });
type Shot = { t0: number; t1: number; f: (p: number) => Cam; road?: RoadKey; u?: (p: number) => number };
const follow = (t0: number, t1: number, road: RoadKey, u0: number, u1: number, s: number, tilt = 50): Shot => ({
  t0, t1, road, u: (p) => lerp(u0, u1, p), f: (p) => fol(ROADS[road].sp, lerp(u0, u1, p), s, tilt),
});
const SHOTS: Shot[] = [
  { t0: 0, t1: S.tuyen, road: "yersin", u: (p) => 0.05 + 0.8 * p, f: (p) => fol(ROADS.yersin.sp, 0.05 + 0.8 * p, lerp(0.5, 1.45, eio(p * 2.4)), lerp(62, 48, eout(p * 2))) },
  { t0: S.tuyen, t1: S.daucuoi, f: (p) => fol(METRO, 0.03 + 0.9 * p, 0.62, 50) },
  { t0: S.daucuoi, t1: S.tdm, f: (p) => orb(1420, 1260, lerp(0.56, 0.64, p), lerp(-140, -95, p), 52) },
  { t0: S.tdm, t1: S.dinhgia, f: (p) => orb(lerp(1350, 1250, p), lerp(1220, 1150, p), lerp(0.78, 0.95, p), lerp(-95, -55, p), 48) },
  { t0: S.dinhgia, t1: S.yersin, f: (p) => orb(1330, 1260, lerp(0.6, 0.7, p), lerp(-55, -75, p), 42) },
  follow(S.yersin, S.tqd, "yersin", 0.06, 0.94, 1.5),
  follow(S.tqd, S.dlbd1, "tqd", 0.1, 0.9, 1.35),
  follow(S.dlbd1, S.dlbd2, "dlbdBac", 0.02, 0.98, 1.05),
  follow(S.dlbd2, S.lhp, "dlbdNam", 0.02, 0.95, 1.2),
  follow(S.lhp, S.khac, "lhpSeg", 0.05, 0.95, 1.6),
  { t0: S.khac, t1: S.tdc, f: (p) => orb(lerp(1300, 1380, p), lerp(1200, 1300, p), lerp(0.62, 0.7, p), lerp(-60, 0, p), 46) },
  follow(S.tdc, S.hotro, "cmt8", 0.18, 0.78, 0.95),
  { t0: S.hotro, t1: S.tiendo, f: (p) => orb(1300, 1200, lerp(0.7, 0.82, p), lerp(0, 40, p), 50) },
  { t0: S.tiendo, t1: S.cta, f: (p) => fol(METRO_R, lerp(0.62, 0.38, p), 0.85, 50) },
  { t0: S.cta, t1: END, f: (p) => orb(lerp(1400, 1350, p), 1250, lerp(0.8, 0.58, eout(p)), lerp(40, 5, p), lerp(48, 58, p)) },
];
const BLEND = 1.6;
const shotP = (sh: Shot, t: number) => (t - sh.t0) / (sh.t1 - sh.t0);
const camAt = (t: number): Cam => {
  let i = 0;
  SHOTS.forEach((sh, k) => { if (t >= sh.t0) i = k; });
  const sh = SHOTS[i];
  const c = sh.f(Math.min(1.15, shotP(sh, t)));
  if (i === 0 || t - sh.t0 >= BLEND) return c;
  const pv = SHOTS[i - 1].f(Math.min(1.15, shotP(SHOTS[i - 1], t)));
  const q = eio((t - sh.t0) / BLEND);
  return { cx: lerp(pv.cx, c.cx, q), cy: lerp(pv.cy, c.cy, q), s: lerp(pv.s, c.s, q) * (1 - 0.12 * Math.sin(Math.PI * q)), rot: pv.rot + angD(pv.rot, c.rot) * q, tilt: lerp(pv.tilt, c.tilt, q) };
};
// vị trí trên đường mà máy quay sẽ tới ở thời điểm t (để đặt bong bóng giá phía trước)
const roadUAt = (road: RoadKey, t: number) => {
  const sh = SHOTS.find((s) => s.road === road && t >= s.t0 - 0.01 && t <= s.t1);
  return sh && sh.u ? cl(sh.u(shotP(sh, t))) : 0.5;
};
const project = (c: Cam, p: P2) => {
  const X = (p[0] - c.cx) * c.s, Y = (p[1] - c.cy) * c.s;
  const r = (c.rot * Math.PI) / 180, a = (c.tilt * Math.PI) / 180;
  const rx = X * Math.cos(r) - Y * Math.sin(r), ry = X * Math.sin(r) + Y * Math.cos(r);
  const k = PERSP / (PERSP - ry * Math.sin(a));
  return { x: W / 2 + rx * k, y: CY + ry * Math.cos(a) * k, k };
};

/* ---------- lịch hiện đường / ghim / bong bóng ---------- */
const ROAD_ON: { r: RoadKey; t0: number; t1: number }[] = [
  { r: "yersin", t0: 0.3, t1: S.tuyen }, { r: "dlbdBac", t0: 66.4, t1: S.yersin }, { r: "dlbdNam", t0: 66.4, t1: S.yersin },
  { r: "yersin", t0: 67.4, t1: S.tqd }, { r: "tqd", t0: 68.5, t1: S.yersin }, { r: "lhpSeg", t0: 69.2, t1: S.yersin }, { r: "ngt", t0: 70.1, t1: S.yersin },
  { r: "tqd", t0: S.tqd, t1: S.dlbd1 }, { r: "dlbdBac", t0: S.dlbd1, t1: S.lhp }, { r: "dlbdNam", t0: S.dlbd2, t1: S.lhp }, { r: "lhpSeg", t0: S.lhp, t1: S.khac },
  { r: "tqd", t0: 114.5, t1: 117.4 }, { r: "yersin", t0: 118.5, t1: 121.3 }, { r: "dlbdBac", t0: 122.8, t1: S.tdc }, { r: "dlbdNam", t0: 122.8, t1: S.tdc },
  { r: "cmt8", t0: 136.2, t1: S.hotro },
];
const PINS: { p: P2; t0: number; t1: number; label: string }[] = [
  { p: B.sanbanh, t0: 89.1, t1: S.lhp, label: "Ngã tư Sân Banh" },
  { p: B.suoicat, t0: 100.6, t1: S.lhp, label: "Suối Cát" },
  { p: B.lhpcmt, t0: 107.7, t1: S.khac, label: "Ngã ba CMT8" },
];
type Bubble = { t: number; t1: number; road: RoadKey; label: string; val: string; color: string; big?: boolean };
const BUBBLES: Bubble[] = [
  { t: 3.2, t1: S.tuyen, road: "yersin", label: "Mặt tiền Yersin", val: "108,4", color: RED, big: true },
  { t: 74.2, t1: S.tqd, road: "yersin", label: "Hai mặt tiền", val: "108,4", color: RED, big: true },
  { t: 77.1, t1: S.tqd, road: "yersin", label: "Một mặt tiền", val: "78,8 – 98,5", color: RED },
  { t: 82.8, t1: S.dlbd1, road: "tqd", label: "Thích Quảng Đức", val: "64,1 – 88,1", color: ORANGE, big: true },
  { t: 91.8, t1: S.dlbd2, road: "dlbdBac", label: "Một mặt tiền", val: "59,6 – 74,5", color: GOLD },
  { t: 95.1, t1: S.dlbd2, road: "dlbdBac", label: "Hai mặt tiền", val: "hơn 82", color: GOLD, big: true },
  { t: 97.0, t1: S.dlbd2, road: "dlbdBac", label: "Trong hẻm", val: "27,8 – 43,5", color: GOLD },
  { t: 102.4, t1: S.lhp, road: "dlbdNam", label: "Suối Cát – Sân Banh", val: "25,8 – 76,2", color: GOLD, big: true },
  { t: 108.9, t1: S.khac, road: "lhpSeg", label: "Lê Hồng Phong", val: "49,9 – 62,3", color: VIOLET, big: true },
  { t: 137.6, t1: S.hotro, road: "cmt8", label: "TĐC mặt tiền CMT8", val: "77,4", color: BLUE, big: true },
];
BUBBLES.forEach((b, i) => { const n = BUBBLES[i + 1]; if (n && n.road === b.road && n.t < b.t1) b.t1 = n.t + 0.3; });
const BUB_U = BUBBLES.map((b) => cl(roadUAt(b.road, b.t + 1.6) + 0.02));

/* ---------- phụ đề (mốc theo giọng đọc, faster-whisper) ---------- */
const CAPS: [number, string][] = [
  [0, "Mặt tiền *Bác sĩ Yersin*, Thủ Dầu Một"], [2.4, "đề xuất bồi thường hơn *108 triệu/m²*"], [5.4, "Làm *metro Thủ Dầu Một – TP.HCM*"],
  [7.1, "đường nào được *tính giá bao nhiêu*?"], [8.8, "*Xem hết* trong video này"],
  [10.5, "Tuyến dài *33,2 km*, qua *16 phường*"], [14.9, "*17,7 km* trên cao, *15,5 km* đi ngầm"], [18.6, "*24 ga*: *11* ga trên cao, *13* ga ngầm"],
  [22.1, "Đầu tuyến nối *ga S5* (TP mới Bình Dương – Suối Tiên)"], [26.0, "Cuối tuyến nối *ga Tao Đàn*, tuyến số 2"], [28.9, "Depot *Hiệp Bình Phước* khoảng *26,8 ha*"],
  [32.8, "Bồi thường, hỗ trợ, tái định cư cả tuyến"], [36.8, "hơn *36.586 tỷ đồng*, ngân sách TP"],
  [40.5, "Riêng *phường Thủ Dầu Một*"], [41.4, "thu hồi khoảng *66.229 m²* đất"], [44.5, "khoảng *274 trường hợp*"],
  [46.5, "Nhiều nhất: *đất ở đô thị*, hơn *21.300 m²*"], [49.8, "kế đến *cây lâu năm*, *đất công viên*"],
  [52.4, "Tổng chi phí hơn *3.190 tỷ đồng*"], [56.5, "tiền đất hơn *2.348 tỷ*"], [59.1, "nhà, công trình hơn *297 tỷ*"],
  [61.6, "Khoảng *46.527 m²* được định giá"], [65.1, "dọc *5 tuyến đường*"], [66.4, "*ĐL Bình Dương*, *Bác sĩ Yersin*"], [68.5, "*Thích Quảng Đức*, *Lê Hồng Phong*, *Ngô Gia Tự*"],
  [71.1, "*Cao nhất*: đường *Bác sĩ Yersin*"], [73.0, "hai mặt tiền khoảng *108,4 triệu/m²*"], [76.5, "một mặt tiền *78,8 – 98,5 triệu*"], [79.3, "tùy *tỷ lệ dài/rộng* thửa đất"],
  [81.8, "*Thích Quảng Đức*: *64,1 – 88,1 triệu/m²*"], [85.7, "cao nhất là *đất hai mặt tiền*"],
  [87.7, "*ĐL Bình Dương*: *Sân Banh → Mũi Dùi*"], [91.0, "một mặt tiền *59,6 – 74,5 triệu*"], [94.2, "hai mặt tiền hơn *82 triệu*"], [96.2, "trong hẻm *27,8 – 43,5 triệu*"],
  [100.2, "Đoạn *Suối Cát → Sân Banh*"], [102.1, "*25,8 – 76,2 triệu/m²*"],
  [105.7, "*Lê Hồng Phong*: ĐL Bình Dương → *CMT8*"], [108.6, "*49,9 – 62,3 triệu/m²*"],
  [111.5, "Đất *SXKD 70 năm*: *Thích Quảng Đức* cao nhất"], [115.3, "khoảng *44 triệu/m²*"], [117.4, "*Cây lâu năm*: *Yersin* vị trí 1, khoảng *44,5 triệu*"],
  [121.3, "*Lúa, cây hằng năm* dọc ĐL Bình Dương"], [123.4, "*17,6 – 29,5 triệu/m²*"],
  [126.3, "Khoảng *45 trường hợp* được tái định cư"], [128.7, "tại khu TĐC *Chánh Nghĩa*"], [130.4, "*bốc thăm* ngẫu nhiên, *phiếu kín*"],
  [132.2, "Giá đất TĐC *35,2 – 77,4 triệu/m²*"], [136.2, "mặt tiền *CMT8*: *77,4 triệu*"], [138.8, "nội bộ từ 9 m: *48 triệu*"],
  [141.8, "Thuê nhà *7 triệu/hộ/tháng*"], [144.2, "với hộ từ *4 người* trở xuống"], [146.0, "từ người thứ 5: *+1,75 triệu*/người"], [149.0, "tối đa *21 triệu/tháng*"],
  [151.0, "Bàn giao sớm: thưởng tối đa *50 triệu*"],
  [154.7, "Niêm yết công khai *10 ngày*"], [156.5, "từ *15* đến *25/12*"], [158.6, "*25/12 – 14/1/2027*: bàn giao chủ đầu tư"], [163.3, "Xong mặt bằng trước *31/1/2027*"],
  [168.2, "Metro chạy: quanh *ga trung tâm* hưởng lợi trước"], [172.8, "*Nhà bạn* nằm trên *đường nào*?"], [174.1, "Bình luận, mình *xem giúp*"], [175.6, "Theo dõi *Chuyện BĐS*"],
];
const words = (s: string) => {
  const out: { w: string; hl: boolean }[] = [];
  s.split("*").forEach((part, i) => part.split(" ").filter(Boolean).forEach((w, k) => {
    if (k === 0 && /^[,.:?!)]/.test(w) && out.length) { const m = w.match(/^[,.:?!)]+/)![0]; out[out.length - 1].w += m; w = w.slice(m.length); if (!w) return; }
    out.push({ w, hl: i % 2 === 1 });
  }));
  return out;
};
const Caption: React.FC<{ t: number }> = ({ t }) => {
  let i = -1;
  CAPS.forEach((c, k) => { if (t >= c[0]) i = k; });
  if (i < 0) return null;
  const [t0, txt] = CAPS[i];
  const t1 = i + 1 < CAPS.length ? CAPS[i + 1][0] : END;
  const ws = words(txt);
  const step = Math.min(0.16, ((t1 - t0) * 0.6) / ws.length);
  const out = t > t1 - 0.12 ? 1 - (t - (t1 - 0.12)) / 0.12 : 1;
  return (
    <div style={{ position: "absolute", left: 108, top: 1440, width: 864, display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: 14, rowGap: 2, opacity: out }}>
      {ws.map((w, k) => {
        const dt = t - (t0 + k * step);
        const p = pop(dt);
        return (
          <span key={k} style={{ display: "inline-block", fontFamily: F, fontWeight: 800, fontSize: 54, lineHeight: 1.22, color: w.hl ? GOLD : WHITE, textShadow: shadow, opacity: cl(dt * 8), transform: `translateY(${(1 - cl(p)) * 26}px) scale(${0.6 + 0.4 * p})` }}>{w.w}</span>
        );
      })}
    </div>
  );
};

/* ---------- lớp bản đồ 3D ---------- */
const Glow: React.FC<{ L: P2[]; sw: number; color: string; draw: number; w?: number }> = ({ L, sw, color, draw, w = 1 }) => {
  const d = poly(L);
  const j = { fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const, pathLength: 1, strokeDasharray: "1 1", strokeDashoffset: 1 - draw };
  return <>
    <path d={d} {...j} stroke={color} strokeOpacity={0.45} strokeWidth={24 * w * sw} filter="url(#glow)" />
    <path d={d} {...j} stroke="#0B1410" strokeOpacity={0.9} strokeWidth={12 * w * sw} />
    <path d={d} {...j} stroke={color} strokeWidth={7.5 * w * sw} />
    <path d={d} {...j} stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={1.6 * sw} />
  </>;
};
const MapLayer: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  const sw = 1 / c.s;
  const flow = -t * 0.6;
  const train = (u: number, key: string) => {
    const p = at(METRO, u), h = heading(METRO, u);
    return <g key={key} transform={`translate(${p[0]} ${p[1]}) rotate(${h})`}>
      <rect x={-46 * sw} y={-11 * sw} width={92 * sw} height={22 * sw} rx={11 * sw} fill={CYAN} opacity={0.35} filter="url(#glow)" />
      <rect x={-40 * sw} y={-8 * sw} width={80 * sw} height={16 * sw} rx={8 * sw} fill="#E9FBFF" stroke={CYAN} strokeWidth={3 * sw} />
    </g>;
  };
  return (
    <svg width={IW} height={IH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <defs><filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter></defs>
      <rect x={-3000} y={-3000} width={IW + 6000} height={IH + 6000} fill="#0C1215" />
      <image href={staticFile("cbds_bt/sat.jpg")} width={IW} height={IH} opacity={0.5} style={{ filter: "saturate(0.6) brightness(0.55)" }} />
      <path d={multi(B.water)} fill="none" stroke="#3B86B8" strokeOpacity={0.8} strokeWidth={4.5 * sw} />
      <path d={multi(B.minor)} fill="none" stroke="#A9B6C1" strokeOpacity={0.36} strokeWidth={1.4 * sw} strokeLinecap="round" strokeLinejoin="round" />
      <path d={multi(B.major)} fill="none" stroke="#E3E8EC" strokeOpacity={0.6} strokeWidth={3.6 * sw} strokeLinecap="round" strokeLinejoin="round" />
      {/* metro: nền + vệt chảy + tàu chạy */}
      {(() => {
        const draw = t < S.tuyen ? 1 : t < S.tuyen + 9 ? eout((t - S.tuyen) / 9) : 1;
        const strong = t >= S.tuyen && t < S.tdm ? 1 : 0.75;
        return <g opacity={strong}>
          {B.metro.map((L: P2[], i: number) => <Glow key={i} L={L} sw={sw} color={CYAN} draw={t < S.tuyen ? 1 : draw} w={0.8} />)}
          <path d={multi(B.metro)} fill="none" stroke="#FFFFFF" strokeOpacity={0.9} strokeWidth={3 * sw} strokeDasharray={`${30 * sw} ${90 * sw}`} strokeDashoffset={flow * 400 * sw} strokeLinecap="round" />
          {train((t * 0.035) % 1, "a")}
          {train((t * 0.035 + 0.5) % 1, "b")}
        </g>;
      })()}
      {ROAD_ON.filter((o) => t > o.t0 - 0.05 && t < o.t1 + 0.6).map((o, i) => {
        const R = ROADS[o.r];
        const draw = eout((t - o.t0) / 1.3);
        const a = 1 - cl((t - o.t1) / 0.6);
        const cu = ((t - o.t0) * 0.28) % 1; // vệt sáng chạy dọc đường
        const cp = at(R.sp, cu);
        return <g key={i} opacity={a}>
          {R.lines.map((L, k) => <Glow key={k} L={L} sw={sw} color={R.color} draw={draw} />)}
          {draw > 0.95 && <>
            <circle cx={cp[0]} cy={cp[1]} r={26 * sw} fill={R.color} opacity={0.5} filter="url(#glow)" />
            <circle cx={cp[0]} cy={cp[1]} r={8 * sw} fill="#FFFFFF" />
          </>}
        </g>;
      })}
    </svg>
  );
};

/* ---------- nhãn, ghim, bong bóng trên bản đồ (chiếu ra màn hình) ---------- */
const onScreen = (q: { x: number; y: number; k: number }) => q.k > 0.35 && q.y > 330 && q.y < 1700 && q.x > 60 && q.x < 1020;
const clampX = (x: number, w: number) => Math.max(SAFE.l + w / 2, Math.min(SAFE.r - w / 2, x));
const Overlays: React.FC<{ t: number; c: Cam }> = ({ t, c }) => {
  const els: React.ReactNode[] = [];
  // nhãn tên đường
  const seen = new Set<string>();
  ROAD_ON.filter((o) => t > o.t0 + 0.4 && t < o.t1).forEach((o, i) => {
    if (seen.has(o.r)) return; seen.add(o.r);
    if (BUBBLES.some((b) => b.road === o.r && t > b.t && t < b.t1)) return;
    const R = ROADS[o.r];
    const sh = SHOTS.find((s) => s.road === o.r && t >= s.t0 && t <= s.t1);
    const u = sh && sh.u ? cl(sh.u(shotP(sh, t)) + 0.16) : 0.5;
    const q = project(c, at(R.sp, u));
    if (!onScreen(q)) return;
    const a = eout((t - o.t0 - 0.4) / 0.4) * (1 - eout((t - (o.t1 - 0.3)) / 0.3));
    const name = o.r === "dlbdBac" && t < S.dlbd1 ? "ĐL Bình Dương" : o.r === "dlbdNam" && t < S.dlbd2 ? "" : R.name;
    if (!name) return;
    const w = name.length * 15 + 40;
    els.push(<div key={"l" + i} style={{ position: "absolute", left: clampX(q.x, w) - w / 2, top: q.y - 60, width: w, textAlign: "center", opacity: a, transform: `scale(${0.85 + 0.15 * pop(t - o.t0 - 0.4)})` }}>
      <span style={{ display: "inline-block", fontFamily: F, fontWeight: 800, fontSize: 26, color: WHITE, background: "rgba(11,20,16,0.9)", border: `3px solid ${R.color}`, borderRadius: 30, padding: "5px 16px", whiteSpace: "nowrap" }}>{name}</span>
    </div>);
  });
  // ghim
  PINS.filter((p) => t > p.t0 && t < p.t1).forEach((p, i) => {
    const q = project(c, p.p);
    if (!onScreen(q)) return;
    const a = fade(t, p.t0, p.t1);
    const ph = ((t - p.t0) * 1.2) % 1;
    const w = p.label.length * 14 + 36;
    els.push(<div key={"p" + i} style={{ position: "absolute", left: 0, top: 0, opacity: a }}>
      <div style={{ position: "absolute", left: q.x - 60, top: q.y - 60, width: 120, height: 120, borderRadius: "50%", border: "4px solid #fff", opacity: 1 - ph, transform: `scale(${0.2 + ph})` }} />
      <div style={{ position: "absolute", left: q.x - 14, top: q.y - 14, width: 28, height: 28, borderRadius: "50%", background: "#fff", border: `6px solid ${DARK}`, transform: `scale(${pop(t - p.t0)})` }} />
      <div style={{ position: "absolute", left: clampX(q.x, w) - w / 2, top: q.y + 26, width: w, textAlign: "center" }}>
        <span style={{ fontFamily: F, fontWeight: 700, fontSize: 24, color: WHITE, background: "rgba(11,20,16,0.85)", borderRadius: 20, padding: "4px 14px", whiteSpace: "nowrap" }}>{p.label}</span>
      </div>
    </div>);
  });
  // bong bóng giá
  BUBBLES.forEach((b, i) => {
    if (t < b.t || t > b.t1) return;
    const q = project(c, at(ROADS[b.road].sp, BUB_U[i]));
    if (q.k < 0.35 || q.y < 300 || q.y > 1760) return;
    const p = pop(t - b.t);
    const a = cl((t - b.t) * 6) * (1 - cl((t - (b.t1 - 0.3)) / 0.3)) * cl((1560 - q.y) / 120);
    const w = b.big ? 460 : 400, hh = b.big ? 150 : 128;
    const x = clampX(q.x, w);
    const stem = 90;
    els.push(<div key={"b" + i} style={{ position: "absolute", left: 0, top: 0, opacity: a }}>
      <div style={{ position: "absolute", left: q.x - 3, top: q.y - stem, width: 6, height: stem * cl(p), background: b.color, boxShadow: `0 0 12px ${b.color}` }} />
      <div style={{ position: "absolute", left: q.x - 11, top: q.y - 11, width: 22, height: 22, borderRadius: "50%", background: b.color, boxShadow: `0 0 20px ${b.color}` }} />
      <div style={{ position: "absolute", left: x - w / 2, top: q.y - stem - hh, width: w, height: hh, transformOrigin: `${q.x - x + w / 2}px ${hh}px`, transform: `scale(${p})`, background: "rgba(8,14,12,0.92)", border: `4px solid ${b.color}`, borderRadius: 26, boxShadow: `0 0 30px ${b.color}66`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: F, fontWeight: 700, fontSize: 25, color: "rgba(255,255,255,0.9)", whiteSpace: "nowrap" }}>{b.label}</div>
        <div style={{ fontFamily: F, fontWeight: 800, fontSize: b.big ? 58 : 48, lineHeight: 1.05, color: b.color, whiteSpace: "nowrap" }}>{countText(b.val, (t - b.t) / 0.9)}<span style={{ fontSize: 24, color: WHITE, marginLeft: 8 }}>tr/m²</span></div>
      </div>
    </div>);
  });
  return <>{els}</>;
};

/* ---------- bảng thông tin phía trên ---------- */
const Box: React.FC<{ a: number; children: React.ReactNode; top?: number; border?: string }> = ({ a, children, top = 240, border = GOLD }) => (
  <div style={{ position: "absolute", left: 108, top, width: 864, boxSizing: "border-box", opacity: a, transform: `translateY(${(1 - a) * 40}px) scale(${0.94 + 0.06 * a})`, background: "rgba(8,14,12,0.88)", border: `3px solid ${border}`, borderRadius: 26, padding: "22px 28px 20px", boxShadow: "0 20px 60px rgba(0,0,0,0.55)" }}>{children}</div>
);
const Kicker: React.FC<{ t: number; t0: number; txt: string; color?: string }> = ({ t, t0, txt, color = GOLD }) => {
  const n = Math.floor(cl((t - t0) / 0.6) * txt.length);
  return <div style={{ fontFamily: F, fontWeight: 800, fontSize: 28, letterSpacing: 3, color, whiteSpace: "nowrap" }}>{txt.slice(0, n)}<span style={{ opacity: n < txt.length ? 1 : 0 }}>▍</span></div>;
};
const BigCount: React.FC<{ t: number; t0: number; val: string; unit?: string; size?: number; color?: string }> = ({ t, t0, val, unit, size = 120, color = GOLD }) => {
  const p = pop(t - t0);
  return <div style={{ fontFamily: F, fontWeight: 800, fontSize: size, lineHeight: 1.05, color, whiteSpace: "nowrap", opacity: cl((t - t0) * 6), transform: `scale(${0.7 + 0.3 * p})`, transformOrigin: "0 50%", textShadow: `0 0 ${30 + 10 * Math.sin(t * 4)}px ${color}55` }}>
    {countText(val, (t - t0) / 1.0)}{unit && <span style={{ fontSize: size * 0.42, color: WHITE, marginLeft: 14 }}>{unit}</span>}
  </div>;
};
type Row = { label: string; val: string; t: number; tag?: string; range?: [number, number] };
const SCALE_MAX = 110;
const Board: React.FC<{ t: number; t0: number; t1: number; title: string; rows: Row[]; note?: [number, string]; color?: string }> = ({ t, t0, t1, title, rows, note, color = GOLD }) => (
  <Box a={fade(t, t0, t1, 0.4)} border={color}>
    <div style={{ fontFamily: F, fontWeight: 800, fontSize: 38, color, lineHeight: 1.15 }}>{title}</div>
    {rows.map((r, i) => {
      const ra = eout((t - r.t) / 0.35);
      if (t < r.t) return null;
      const g = eout((t - r.t) / 0.9);
      const [lo, hi] = r.range ?? [0, 0];
      const hiNow = lerp(lo, hi, g);
      return (
        <div key={i} style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.15)", opacity: ra, transform: `translateX(${(1 - ra) * 60}px)` }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
            <div style={{ fontFamily: F, fontWeight: 600, fontSize: 31, color: WHITE, lineHeight: 1.2 }}>{r.label}{r.tag && <span style={{ marginLeft: 12, fontSize: 21, fontWeight: 800, color: DARK, background: RED, borderRadius: 8, padding: "3px 10px", verticalAlign: "middle", display: "inline-block", transform: `scale(${pop(t - r.t - 0.5)})` }}>{r.tag}</span>}</div>
            <div style={{ fontFamily: F, fontWeight: 800, fontSize: 42, color, whiteSpace: "nowrap" }}>{countText(r.val, (t - r.t) / 0.9)}</div>
          </div>
          {r.range && (
            <div style={{ position: "relative", height: 12, marginTop: 10, borderRadius: 6, background: "rgba(255,255,255,0.1)" }}>
              <div style={{ position: "absolute", left: `${(lo / SCALE_MAX) * 100}%`, width: `calc(${(Math.max(0, hiNow - lo) / SCALE_MAX) * 100}% + 12px)`, top: 0, bottom: 0, borderRadius: 6, background: `linear-gradient(90deg, ${color}99, ${color})`, boxShadow: `0 0 14px ${color}88` }} />
            </div>
          )}
        </div>
      );
    })}
    {note && t > note[0] && <div style={{ fontFamily: F, fontWeight: 500, fontSize: 23, color: "rgba(255,255,255,0.75)", marginTop: 14, opacity: eout((t - note[0]) / 0.4) }}>{note[1]}</div>}
  </Box>
);
const Person: React.FC<{ s: number; color: string }> = ({ s, color }) => (
  <svg width={54} height={80} viewBox="0 0 54 80" style={{ transform: `scale(${s})`, transformOrigin: "50% 100%" }}>
    <circle cx={27} cy={16} r={13} fill={color} /><path d="M4 78 Q4 36 27 34 Q50 36 50 78 Z" fill={color} />
  </svg>
);

const Panels: React.FC<{ t: number }> = ({ t }) => {
  const tile = (t0: number, big: string, small: string, color = GOLD) => {
    const p = pop(t - t0);
    return <div style={{ flex: "1 1 0", minWidth: 0, background: "rgba(8,14,12,0.88)", border: `3px solid ${color}`, borderRadius: 22, padding: "16px 20px", opacity: cl((t - t0) * 6), transform: `translateY(${(1 - cl(p)) * 40}px) scale(${0.8 + 0.2 * p})` }}>
      <div style={{ fontFamily: F, fontWeight: 800, fontSize: 60, lineHeight: 1.05, color, whiteSpace: "nowrap" }}>{countText(big, (t - t0) / 0.9)}</div>
      <div style={{ fontFamily: F, fontWeight: 600, fontSize: 27, color: WHITE, marginTop: 6 }}>{small}</div>
    </div>;
  };
  const out: React.ReactNode[] = [];
  /* hook */
  if (t < S.tuyen) {
    const a1 = fade(t, 0, 5.4, 0.3), a2 = fade(t, 5.4, S.tuyen, 0.3);
    out.push(<div key="h1" style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a1, textShadow: shadow }}>
      <Kicker t={t} t0={0.1} txt="PHƯƠNG ÁN BỒI THƯỜNG METRO" />
      <div style={{ fontFamily: F, fontWeight: 800, fontSize: 70, color: WHITE, marginTop: 8, transform: `translateX(${(1 - eout(t / 0.5)) * -80}px)` }}>Mặt tiền <span style={{ color: RED }}>Yersin</span></div>
      {t > 3.2 && <BigCount t={t} t0={3.2} val="108,4" unit="triệu/m²" size={136} />}
    </div>);
    out.push(<div key="h2" style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a2, textShadow: shadow }}>
      <Kicker t={t} t0={5.4} txt="METRO THỦ DẦU MỘT – TP.HCM" color={CYAN} />
      {["ĐƯỜNG NÀO", "GIÁ BAO NHIÊU?"].map((s, i) => {
        const p = pop(t - (7.1 + i * 0.7));
        return <div key={i} style={{ fontFamily: F, fontWeight: 800, fontSize: i ? 96 : 110, lineHeight: 1.08, letterSpacing: -2, color: i ? GOLD : WHITE, whiteSpace: "nowrap", opacity: cl(p * 2), transform: `translateY(${(1 - cl(p)) * 60}px) scale(${0.8 + 0.2 * p})`, transformOrigin: "0 50%" }}>{s}</div>;
      })}
    </div>);
  }
  /* tuyến */
  if (t >= S.tuyen - 0.1 && t < S.daucuoi) {
    const a = fade(t, S.tuyen, S.daucuoi, 0.35);
    out.push(<div key="tu" style={{ position: "absolute", left: 108, top: 240, width: 864, opacity: a }}>
      <div style={{ display: "flex", gap: 18 }}>{tile(12.2, "33,2 km", "dài toàn tuyến")}{tile(13.9, "16", "phường đi qua")}</div>
      <div style={{ display: "flex", gap: 18, marginTop: 18 }}>{tile(15.1, "17,7 km", "đi trên cao")}{tile(16.8, "15,5 km", "đi ngầm", CYAN)}</div>
      {t > 18.9 && <div style={{ marginTop: 18, background: "rgba(8,14,12,0.88)", border: `3px solid ${GOLD}`, borderRadius: 22, padding: "16px 20px", opacity: cl((t - 18.9) * 5) }}>
        <div style={{ fontFamily: F, fontWeight: 800, fontSize: 44, color: WHITE }}>{countText("24", (t - 18.9) / 0.8)} ga <span style={{ fontSize: 26, color: GOLD, marginLeft: 12 }}>■ 11 trên cao</span><span style={{ fontSize: 26, color: CYAN, marginLeft: 14 }}>■ 13 ngầm</span></div>
        <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
          {Array.from({ length: 24 }, (_, i) => {
            const tt = i < 11 ? 19.9 + i * 0.07 : 21.0 + (i - 11) * 0.06;
            const p = pop(t - tt);
            return <div key={i} style={{ width: 25, height: 25, borderRadius: "50%", background: i < 11 ? GOLD : CYAN, opacity: t > tt ? 1 : 0.15, transform: `scale(${t > tt ? p : 0.7})`, boxShadow: t > tt ? `0 0 10px ${i < 11 ? GOLD : CYAN}` : "none" }} />;
          })}
        </div>
      </div>}
    </div>);
  }
  /* đầu – cuối */
  if (t >= S.daucuoi - 0.1 && t < S.von) {
    const a = fade(t, S.daucuoi, S.von, 0.35);
    const g = eio((t - 22.3) / 4.2); // tuyến vẽ từ S5 sang Tao Đàn
    const x0 = 70, x1 = 794, y = 150;
    const tr = x0 + (x1 - x0) * ((t * 0.18) % 1);
    out.push(<Box key="dc" a={a} border={CYAN}>
      <Kicker t={t} t0={S.daucuoi} txt="ĐIỂM ĐẦU – ĐIỂM CUỐI" color={CYAN} />
      <div style={{ position: "relative", height: 360 }}>
        <svg width={808} height={360} style={{ position: "absolute", left: 0, top: 0 }}>
          <line x1={x0} y1={y} x2={x1} y2={y} stroke="rgba(255,255,255,0.12)" strokeWidth={14} strokeLinecap="round" />
          <line x1={x0} y1={y} x2={x0 + (x1 - x0) * g} y2={y} stroke={CYAN} strokeWidth={14} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 10px ${CYAN})` }} />
          {g > 0.99 && <rect x={tr - 34} y={y - 11} width={68} height={22} rx={11} fill="#E9FBFF" stroke={CYAN} strokeWidth={3} />}
          {[x0, x1].map((x, i) => {
            const tt = i ? 26.0 : 22.1;
            return <g key={i} opacity={t > tt ? 1 : 0}><circle cx={x} cy={y} r={30 * pop(t - tt)} fill={DARK} stroke={i ? GOLD : CYAN} strokeWidth={8} /></g>;
          })}
          {t > 28.9 && <g transform={`translate(${x0 + (x1 - x0) * 0.82} ${y})`} opacity={cl((t - 28.9) * 4)}>
            <line x1={0} y1={0} x2={0} y2={70 * eout((t - 28.9) / 0.5)} stroke={GOLD} strokeWidth={5} strokeDasharray="8 8" />
            <rect x={-30} y={70} width={60} height={44} rx={8} fill={GOLD} transform={`scale(${pop(t - 29.2)})`} style={{ transformOrigin: "0px 92px" } as React.CSSProperties} />
          </g>}
        </svg>
        <div style={{ position: "absolute", left: 0, top: 200, width: 360, opacity: cl((t - 22.1) * 4), fontFamily: F }}>
          <div style={{ fontWeight: 800, fontSize: 40, color: CYAN }}>Ga S5</div>
          <div style={{ fontWeight: 600, fontSize: 24, color: WHITE }}>metro TP mới Bình Dương – Suối Tiên</div>
        </div>
        <div style={{ position: "absolute", right: 0, top: 30, width: 380, textAlign: "right", opacity: cl((t - 26.0) * 4), fontFamily: F }}>
          <div style={{ fontWeight: 800, fontSize: 40, color: GOLD }}>Ga Tao Đàn</div>
          <div style={{ fontWeight: 600, fontSize: 24, color: WHITE }}>tuyến số 2 · phường Bến Thành</div>
        </div>
        {t > 28.9 && <div style={{ position: "absolute", right: 0, top: 280, width: 420, textAlign: "right", opacity: cl((t - 29.2) * 4), fontFamily: F }}>
          <div style={{ fontWeight: 800, fontSize: 32, color: WHITE }}>Depot Hiệp Bình Phước</div>
          <div style={{ fontWeight: 800, fontSize: 32, color: GOLD }}>khoảng {countText("26,8", (t - 30.8) / 0.8)} ha</div>
        </div>}
      </div>
    </Box>);
  }
  /* vốn */
  if (t >= S.von - 0.1 && t < S.tdm) {
    const a = fade(t, S.von, S.tdm, 0.35);
    out.push(<Box key="vo" a={a}>
      <Kicker t={t} t0={S.von} txt="BỒI THƯỜNG · HỖ TRỢ · TÁI ĐỊNH CƯ" />
      <div style={{ fontFamily: F, fontWeight: 700, fontSize: 32, color: WHITE, marginTop: 8 }}>cả tuyến metro, hơn</div>
      {t > 36.8 ? <BigCount t={t} t0={36.8} val="36.586" unit="tỷ đồng" size={128} /> : <div style={{ height: 134 }} />}
      <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 90, marginTop: 10 }}>
        {Array.from({ length: 28 }, (_, i) => {
          const h = 20 + 70 * ((i + 1) / 28) * eout((t - 36.8 - i * 0.03) / 0.6);
          return <div key={i} style={{ flex: 1, height: h, borderRadius: 4, background: `linear-gradient(180deg, ${GOLD}, #9A7416)` }} />;
        })}
      </div>
      {t > 38.8 && <div style={{ display: "inline-block", marginTop: 16, fontFamily: F, fontWeight: 800, fontSize: 30, color: DARK, background: GOLD, borderRadius: 30, padding: "8px 22px", transform: `scale(${pop(t - 38.8)})`, transformOrigin: "0 50%" }}>Ngân sách TP.HCM</div>}
    </Box>);
  }
  /* phường TDM */
  if (t >= S.tdm - 0.1 && t < S.tien) {
    const a = fade(t, S.tdm, S.tien, 0.35);
    const bars: [string, string, number, number][] = [["Đất ở đô thị", "hơn 21.300 m²", 21362, 46.5], ["Cây lâu năm", "17.402 m²", 17402, 50.4], ["Công viên", "15.076 m²", 15076, 51.2]];
    out.push(<Box key="td" a={a}>
      <Kicker t={t} t0={S.tdm} txt="PHƯỜNG THỦ DẦU MỘT" />
      <div style={{ display: "flex", gap: 30, marginTop: 6 }}>
        <div style={{ flex: 1.3 }}>{t > 42.3 && <BigCount t={t} t0={42.3} val="66.229" unit="m²" size={80} />}<div style={{ fontFamily: F, fontWeight: 600, fontSize: 26, color: WHITE, opacity: cl((t - 42.3) * 4) }}>đất thu hồi</div></div>
        <div style={{ flex: 1 }}>{t > 45.0 && <BigCount t={t} t0={45.0} val="274" size={80} color={CYAN} />}<div style={{ fontFamily: F, fontWeight: 600, fontSize: 26, color: WHITE, opacity: cl((t - 45.0) * 4) }}>trường hợp</div></div>
      </div>
      {bars.map(([n, v, x, tt], i) => t > tt && (
        <div key={i} style={{ marginTop: 16, opacity: cl((t - tt) * 5) }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: F, fontWeight: 700, fontSize: 28, color: WHITE }}><span>{n}</span><span style={{ color: GOLD }}>{countText(v, (t - tt) / 0.9)}</span></div>
          <div style={{ height: 16, borderRadius: 8, background: "rgba(255,255,255,0.1)", marginTop: 6 }}>
            <div style={{ width: `${(x / 21362) * 100 * eout((t - tt) / 0.9)}%`, height: "100%", borderRadius: 8, background: i ? (i === 1 ? GREEN : CYAN) : GOLD, boxShadow: "0 0 12px rgba(255,255,255,0.3)" }} />
          </div>
        </div>
      ))}
    </Box>);
  }
  /* tiền */
  if (t >= S.tien - 0.1 && t < S.dinhgia) {
    const a = fade(t, S.tien, S.dinhgia, 0.35);
    const g1 = eout((t - 57.5) / 1.0), g2 = eout((t - 60.1) / 0.8);
    out.push(<Box key="ti" a={a}>
      <Kicker t={t} t0={S.tien} txt="TỔNG CHI PHÍ TẠI PHƯỜNG TDM" />
      <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, color: WHITE, marginTop: 6 }}>hơn</div>
      {t > 54.8 ? <BigCount t={t} t0={54.8} val="3.190" unit="tỷ đồng" size={120} /> : <div style={{ height: 126 }} />}
      <div style={{ display: "flex", height: 46, borderRadius: 14, overflow: "hidden", background: "rgba(255,255,255,0.08)", marginTop: 16, opacity: cl((t - 55.5) * 3) }}>
        <div style={{ width: `${(2348 / 3190) * 100 * g1}%`, background: GOLD }} />
        <div style={{ width: `${(297 / 3190) * 100 * g2}%`, background: CYAN }} />
      </div>
      <div style={{ display: "flex", gap: 30, marginTop: 14, fontFamily: F, fontWeight: 700, fontSize: 30 }}>
        {t > 57.5 && <div style={{ color: WHITE, opacity: cl((t - 57.5) * 4) }}><span style={{ color: GOLD }}>■</span> Tiền đất <span style={{ color: GOLD }}>{countText("2.348", (t - 57.5) / 0.9)} tỷ</span></div>}
        {t > 60.1 && <div style={{ color: WHITE, opacity: cl((t - 60.1) * 4) }}><span style={{ color: CYAN }}>■</span> Nhà, công trình <span style={{ color: CYAN }}>{countText("297", (t - 60.1) / 0.9)} tỷ</span></div>}
      </div>
    </Box>);
  }
  /* định giá */
  if (t >= S.dinhgia - 0.1 && t < S.yersin) {
    const a = fade(t, S.dinhgia, S.yersin, 0.35);
    const chips: [string, string, number][] = [["ĐL Bình Dương", GOLD, 66.4], ["Bác sĩ Yersin", RED, 67.4], ["Thích Quảng Đức", ORANGE, 68.5], ["Lê Hồng Phong", VIOLET, 69.2], ["Ngô Gia Tự", GREEN, 70.1]];
    out.push(<Box key="dg" a={a}>
      <Kicker t={t} t0={S.dinhgia} txt="ĐẤT ĐƯỢC ĐỊNH GIÁ" />
      {t > 61.9 ? <BigCount t={t} t0={61.9} val="46.527" unit="m²" size={110} /> : <div style={{ height: 116 }} />}
      <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, color: WHITE, opacity: cl((t - 65.1) * 4) }}>dọc 5 tuyến đường</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 14 }}>
        {chips.map(([n, col, tt], i) => t > tt && <div key={i} style={{ fontFamily: F, fontWeight: 800, fontSize: 28, color: DARK, background: col, borderRadius: 30, padding: "8px 20px", transform: `scale(${pop(t - tt)})` }}>{n}</div>)}
      </div>
    </Box>);
  }
  /* từng tuyến đường */
  if (t >= S.yersin - 0.1 && t < S.tqd) out.push(<Board key="ye" t={t} t0={S.yersin} t1={S.tqd} color={RED} title="Bác sĩ Yersin · đất ở" rows={[
    { label: "Hai mặt tiền", val: "108,4", t: 74.2, tag: "CAO NHẤT", range: [108.4, 108.4] }, { label: "Một mặt tiền", val: "78,8 – 98,5", t: 77.1, range: [78.8, 98.5] }]} note={[79.3, "triệu đồng/m², tùy tỷ lệ dài/rộng thửa đất"]} />);
  if (t >= S.tqd - 0.1 && t < S.dlbd1) out.push(<Board key="tq" t={t} t0={S.tqd} t1={S.dlbd1} color={ORANGE} title="Thích Quảng Đức · đất ở" rows={[
    { label: "Cả tuyến", val: "64,1 – 88,1", t: 82.8, range: [64.1, 88.1] }, { label: "Cao nhất", val: "hai mặt tiền", t: 85.7 }]} note={[83.5, "triệu đồng/m²"]} />);
  if (t >= S.dlbd1 - 0.1 && t < S.dlbd2) out.push(<Board key="d1" t={t} t0={S.dlbd1} t1={S.dlbd2} title="ĐL Bình Dương · Sân Banh → Mũi Dùi" rows={[
    { label: "Một mặt tiền", val: "59,6 – 74,5", t: 91.8, range: [59.6, 74.5] }, { label: "Hai mặt tiền", val: "hơn 82", t: 95.1, range: [82, 82] }, { label: "Trong hẻm", val: "27,8 – 43,5", t: 97.0, range: [27.8, 43.5] }]} note={[92.5, "triệu đồng/m²"]} />);
  if (t >= S.dlbd2 - 0.1 && t < S.lhp) out.push(<Board key="d2" t={t} t0={S.dlbd2} t1={S.lhp} title="ĐL Bình Dương · Suối Cát → Sân Banh" rows={[
    { label: "Đất ở", val: "25,8 – 76,2", t: 102.4, range: [25.8, 76.2] }]} note={[103, "triệu đồng/m²"]} />);
  if (t >= S.lhp - 0.1 && t < S.khac) out.push(<Board key="lh" t={t} t0={S.lhp} t1={S.khac} color={VIOLET} title="Lê Hồng Phong · ĐLBD → CMT8" rows={[
    { label: "Đất ở", val: "49,9 – 62,3", t: 108.9, range: [49.9, 62.3] }]} note={[109.5, "triệu đồng/m²"]} />);
  if (t >= S.khac - 0.1 && t < S.tdc) out.push(<Board key="kh" t={t} t0={S.khac} t1={S.tdc} title="Các loại đất khác" rows={[
    { label: "SXKD 70 năm · Thích Quảng Đức", val: "44", t: 115.7, range: [44, 44] },
    { label: "SXKD 70 năm · ĐL Bình Dương", val: "34,6 – 37,3", t: 116.6, range: [34.6, 37.3] },
    { label: "Cây lâu năm · Yersin VT1", val: "44,5", t: 120.0, range: [44.5, 44.5] },
    { label: "Lúa, cây hằng năm · ĐLBD", val: "17,6 – 29,5", t: 123.6, range: [17.6, 29.5] }]} note={[112.5, "khoảng, triệu đồng/m²"]} />);
  /* tái định cư */
  if (t >= S.tdc - 0.1 && t < 132.4) {
    const a = fade(t, S.tdc, 132.4, 0.35);
    out.push(<Box key="tc" a={a}>
      <Kicker t={t} t0={S.tdc} txt="TÁI ĐỊNH CƯ" />
      <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>{t > 126.6 && <BigCount t={t} t0={126.6} val="45" size={130} />}<div style={{ fontFamily: F, fontWeight: 700, fontSize: 34, color: WHITE, opacity: cl((t - 126.9) * 4) }}>trường hợp</div></div>
      {t > 128.9 && <div style={{ fontFamily: F, fontWeight: 800, fontSize: 40, color: GOLD, opacity: cl((t - 128.9) * 4) }}>Khu TĐC Chánh Nghĩa</div>}
      <div style={{ position: "relative", height: 150, marginTop: 14 }}>
        {t > 130.4 && [0, 1, 2, 3].map((i) => {
          const ph = (t - 130.4) * 5 + i * 1.6;
          const x = 300 + Math.sin(ph) * 220 * eout((t - 130.4) / 0.3);
          return <div key={i} style={{ position: "absolute", left: x, top: 10 + i * 6, width: 150, height: 104, borderRadius: 12, background: i % 2 ? "#E8D9B0" : "#F3E6C2", border: "3px solid #9A7416", boxShadow: "0 8px 20px rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F, fontWeight: 800, fontSize: 24, color: "#6B4E0E", zIndex: Math.round(Math.cos(ph) * 10) + 10 }}>PHIẾU KÍN</div>;
        })}
      </div>
    </Box>);
  }
  if (t >= 132.2 && t < S.hotro) out.push(<Board key="tg" t={t} t0={132.2} t1={S.hotro} color={BLUE} title="Giá đất tái định cư" rows={[
    { label: "Khung giá", val: "35,2 – 77,4", t: 133.2, range: [35.2, 77.4] }, { label: "Mặt tiền CMT8", val: "77,4", t: 137.6, tag: "CAO NHẤT", range: [77.4, 77.4] },
    { label: "Đường nội bộ từ 9 m", val: "48", t: 140.6, range: [48, 48] }]} note={[134.5, "triệu đồng/m²"]} />);
  /* hỗ trợ */
  if (t >= S.hotro - 0.1 && t < S.tiendo) {
    const a = fade(t, S.hotro, S.tiendo, 0.35);
    const extra = t < 146.8 ? 0 : t < 147.6 ? 1 : t < 148.4 ? 2 : t < 149.2 ? 3 : 4;
    const money = t < 142.5 ? 0 : t < 147.3 ? 7 : Math.min(21, 7 + 1.75 * Math.min(8, (t - 147.3) * 4));
    out.push(<Box key="ho" a={a}>
      <Kicker t={t} t0={S.hotro} txt="HỖ TRỢ THUÊ NHÀ" />
      <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 96, marginTop: 8 }}>
        {Array.from({ length: 4 + extra }, (_, i) => <Person key={i} color={i < 4 ? WHITE : GOLD} s={i < 4 ? pop(t - 144.6 - i * 0.12) : pop(t - 146.8 - (i - 4) * 0.8)} />)}
        {t > 146.8 && <div style={{ fontFamily: F, fontWeight: 800, fontSize: 34, color: GOLD, marginLeft: 12, marginBottom: 14, opacity: cl((t - 147.3) * 4) }}>+1,75 tr/người</div>}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 10, fontFamily: F }}>
        <div style={{ fontWeight: 800, fontSize: 76, color: GOLD }}>{money ? fmtNum(money, money % 1 ? 2 : 0, false) : "0"}<span style={{ fontSize: 30, color: WHITE, marginLeft: 10 }}>triệu/tháng</span></div>
        <div style={{ fontWeight: 700, fontSize: 26, color: WHITE, opacity: cl((t - 149.4) * 4) }}>tối đa 21</div>
      </div>
      <div style={{ position: "relative", height: 20, borderRadius: 10, background: "rgba(255,255,255,0.1)", marginTop: 8 }}>
        <div style={{ width: `${(money / 21) * 100}%`, height: "100%", borderRadius: 10, background: `linear-gradient(90deg, ${GOLD}aa, ${GOLD})`, boxShadow: `0 0 14px ${GOLD}` }} />
      </div>
      {t > 151.0 && <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 18, padding: "14px 18px", borderRadius: 18, background: "rgba(255,107,90,0.15)", border: `3px solid ${RED}`, transform: `scale(${pop(t - 151.0)})`, transformOrigin: "0 50%" }}>
        <div style={{ fontSize: 54, transform: `rotate(${Math.sin(t * 8) * 8}deg)` }}>🎁</div>
        <div style={{ fontFamily: F }}><div style={{ fontWeight: 700, fontSize: 27, color: WHITE }}>Bàn giao mặt bằng sớm: thưởng</div>{t > 153.3 && <div style={{ fontWeight: 800, fontSize: 44, color: RED, opacity: cl((t - 153.3) * 5) }}>tối đa {countText("50", (t - 153.5) / 0.7)} triệu/hộ</div>}</div>
      </div>}
    </Box>);
  }
  /* tiến độ */
  if (t >= S.tiendo - 0.1 && t < S.cta) {
    const a = fade(t, S.tiendo, S.cta, 0.35);
    const xs = [0, 0.213, 0.638, 1].map((v) => 30 + v * 744);
    const segs: [number, number, number, string][] = [[0, 1, 156.5, GOLD], [1, 2, 158.6, CYAN], [2, 3, 163.3, GREEN]];
    const labels: [string, string, number][] = [["15/12", "niêm yết", 156.5], ["25/12", "", 157.4], ["14/1/2027", "bàn giao CĐT", 160.0], ["31/1/2027", "XONG MẶT BẰNG", 165.4]];
    let head = xs[0];
    segs.forEach(([i0, i1, tt]) => { if (t > tt) head = lerp(xs[i0], xs[i1], eio((t - tt) / (i1 === 3 ? 2.2 : 1.6))); });
    out.push(<Box key="tđ" a={a} border={GREEN}>
      <Kicker t={t} t0={S.tiendo} txt="TIẾN ĐỘ" color={GREEN} />
      <div style={{ fontFamily: F, fontWeight: 800, fontSize: 44, color: WHITE, marginTop: 4 }}>Niêm yết <span style={{ color: GOLD }}>{t > 155.9 ? countText("10", (t - 155.9) / 0.5) : "…"} ngày</span></div>
      <div style={{ position: "relative", height: 250, marginTop: 10 }}>
        <svg width={808} height={250} style={{ position: "absolute", left: 0, top: 0 }}>
          <line x1={xs[0]} y1={110} x2={xs[3]} y2={110} stroke="rgba(255,255,255,0.15)" strokeWidth={12} strokeLinecap="round" />
          {segs.map(([i0, i1, tt, col], k) => t > tt && <line key={k} x1={xs[i0]} y1={110} x2={lerp(xs[i0], xs[i1], eio((t - tt) / (i1 === 3 ? 2.2 : 1.6)))} y2={110} stroke={col} strokeWidth={12} strokeLinecap="round" />)}
          {xs.map((x, k) => <circle key={k} cx={x} cy={110} r={t > labels[k][2] ? 16 * pop(t - labels[k][2]) + 2 : 9} fill={t > labels[k][2] ? WHITE : "#556"} />)}
          {t > 156.5 && <circle cx={head} cy={110} r={24 + 6 * Math.sin(t * 6)} fill="none" stroke={WHITE} strokeWidth={4} opacity={0.8} />}
        </svg>
        {labels.map(([d, s, tt], k) => t > tt - 0.2 && (
          <div key={k} style={{ position: "absolute", left: Math.max(0, Math.min(808 - 190, xs[k] - 95)), top: k % 2 ? 0 : 140, width: 190, textAlign: k === 0 ? "left" : k === 3 ? "right" : "center", fontFamily: F, opacity: cl((t - tt + 0.2) * 4) }}>
            <div style={{ fontWeight: 800, fontSize: 32, color: k === 3 ? GREEN : WHITE, whiteSpace: "nowrap" }}>{d}</div>
            {s && <div style={{ fontWeight: 700, fontSize: 22, color: "rgba(255,255,255,0.8)", whiteSpace: "nowrap" }}>{s}</div>}
          </div>
        ))}
      </div>
    </Box>);
  }
  /* kết */
  if (t >= S.cta - 0.1) {
    const a = fade(t, S.cta, END + 1, 0.35);
    out.push(<div key="ct" style={{ position: "absolute", left: 108, top: 240, width: 864, opacity: a, textShadow: shadow }}>
      <Kicker t={t} t0={S.cta} txt="KHI METRO CHẠY" color={CYAN} />
      <div style={{ fontFamily: F, fontWeight: 800, fontSize: 52, color: WHITE, marginTop: 8, opacity: cl((t - 169.2) * 3) }}>quanh <span style={{ color: CYAN }}>ga trung tâm</span><br />hưởng lợi trước</div>
      {["NHÀ BẠN", "Ở ĐƯỜNG NÀO?"].map((s, i) => {
        const p = pop(t - (172.8 + i * 0.6));
        return <div key={i} style={{ fontFamily: F, fontWeight: 800, fontSize: i ? 96 : 110, lineHeight: 1.08, letterSpacing: -2, color: i ? GOLD : WHITE, whiteSpace: "nowrap", marginTop: i ? 0 : 30, opacity: cl(p * 2), transform: `translateY(${(1 - cl(p)) * 60}px) scale(${0.8 + 0.2 * p})`, transformOrigin: "0 50%" }}>{s}</div>;
      })}
    </div>);
    if (t > 175.6) out.push(<div key="fl" style={{ position: "absolute", left: 108, top: 1610, width: 864, display: "flex", justifyContent: "center" }}>
      <div style={{ fontFamily: F, fontWeight: 800, fontSize: 42, color: DARK, background: GOLD, borderRadius: 60, padding: "16px 36px", transform: `scale(${pop(t - 175.6) * (1 + 0.04 * Math.sin(t * 7))})` }}>Theo dõi @chuyen..bds</div>
    </div>);
  }
  return <>{out}</>;
};

/* ---------- âm thanh ---------- */
const SFX: [number, string, number][] = [
  [0, "hit", 0.6],
  ...(["tuyen", "daucuoi", "von", "tdm", "tien", "dinhgia", "yersin", "tqd", "dlbd1", "dlbd2", "lhp", "khac", "tdc", "hotro", "tiendo", "cta"] as const).map((k) => [(S as Record<string, number>)[k] - 0.2, "swoosh", 0.5] as [number, string, number]),
  ...BUBBLES.map((b) => [b.t, "snap", 0.6] as [number, string, number]),
  ...[12.2, 13.9, 15.1, 16.8, 18.9, 22.1, 26.0, 28.9, 36.8, 38.8, 42.3, 45.0, 46.5, 50.4, 51.2, 54.8, 57.5, 60.1, 61.9, 66.4, 67.4, 68.5, 69.2, 70.1,
    77.1, 85.7, 97.0, 115.7, 116.6, 120.0, 123.6, 126.6, 128.9, 133.2, 140.6, 142.5, 146.8, 149.4, 151.0, 153.5, 156.5, 158.6, 160.0, 165.4, 172.8, 175.6].map((x) => [x, "tick", 0.55] as [number, string, number]),
];

export const CBDSBoiThuongTDM: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean; at?: number }> = ({ sfx = true, bare = false, noCredit = false, at: atF }) => {
  const cf = useCurrentFrame();
  const f = atF ?? cf;
  const t = f / FPS;
  const c = camAt(t);
  return (
    <AbsoluteFill style={{ background: "#070B0E", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, perspective: PERSP, perspectiveOrigin: `${W / 2}px ${CY}px` }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: `${W / 2}px ${CY}px`, transform: `rotateX(${c.tilt}deg)` }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, transformOrigin: "0 0", transform: `translate(${W / 2}px, ${CY}px) rotate(${c.rot}deg) scale(${c.s}) translate(${-c.cx}px, ${-c.cy}px)` }}>
            <MapLayer t={t} c={c} />
          </div>
        </div>
      </div>
      {/* sương mù chân trời + tối đáy */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, #070B0E 0%, rgba(7,11,14,0.95) 15%, rgba(7,11,14,0.5) 33%, rgba(7,11,14,0) 50%, rgba(7,11,14,0) 68%, rgba(7,11,14,0.7) 88%, rgba(7,11,14,0.9) 100%)" }} />
      <Overlays t={t} c={c} />
      {!bare && <>
        <div style={{ position: "absolute", left: 108, top: 170, width: 864, fontFamily: F, fontWeight: 700, fontSize: 25, color: WHITE, textShadow: shadow }}>
          <span style={{ display: "inline-block", width: 40, height: 8, background: CYAN, verticalAlign: "middle", marginRight: 10, boxShadow: `0 0 10px ${CYAN}` }} />Metro Thủ Dầu Một – Tao Đàn (đề xuất)
        </div>
        <Panels t={t} />
        <Caption t={t} />
      </>}
      {!noCredit && <div style={{ position: "absolute", left: 108, top: bare ? 1726 : 1712, width: 864, fontFamily: F, fontWeight: 500, fontSize: bare ? 15 : 18, lineHeight: 1.35, color: "rgba(255,255,255,0.75)" }}>
        Số liệu: CafeLand 16/12/2026 (theo Thanhnienviet), phương án đang niêm yết · Bản đồ: © OpenStreetMap contributors, Sentinel-2 cloudless by EOX
      </div>}
      {!bare && <Audio src={staticFile("cbds_bt/voice.wav")} />}
      {sfx && !bare && SFX.map(([tt, n, v], i) => (
        <Sequence key={i} from={Math.max(0, Math.round(tt * FPS))} durationInFrames={36}>
          <Audio src={staticFile(`audio/cs_cut/${n}.wav`)} volume={v} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
