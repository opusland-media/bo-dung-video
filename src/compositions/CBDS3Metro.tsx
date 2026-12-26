import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { CumChu, DayThe, MAU, useChuSan } from "../components/CumChu";
import { BanDo3D, But3D, Cam3, ORieng, chieu, mayBay, toaTau } from "../components/BanDo3D";
import { Callout, Cum, Doc, GLASS, Pt, doan, herm, huong, inSafe, lblW, mkRoute, prog, shadow, useSafeCheck, win } from "./CBDSMetroTTLT";
import CU from "./CBDS7DuAnHinh.json";
import HINH from "./CBDS3MetroHinh.json";
import O3D from "./CBDS3MetroO3D.json";

/**
 * Chuyện BĐS: "3 tuyến metro: lễ khởi công 4/1, quý 3 mới thi công" (dọc 1080×1920). Kịch bản: docs/kich-ban/17-ba-tuyen-metro.md.
 * Xuất phải có --gl=swangle; ô ảnh nét: python3 tools/tai-o-3d.py public/cbds_3m/tuyen.json public/cbds_3m/o3d.
 * Toạ độ px z14, góc trên trái 106.52 / 11.10 (dùng chung nền với CBDS7DuAn). Mốc là giây thật của voice.wav.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", WHITE = "#fff", PINK = "#FF7AB8", GREEN = "#34E3A6";
const FPS = 30, W = 1080, SAFE = { l: 108, r: 972 }, HET = 57.0;
export const CBDS_3METRO_FRAMES = Math.round((HET + 1.3) * FPS);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1), inout = Easing.bezier(0.45, 0, 0.55, 1);
const Z12 = [-3728.3, -3563.7, 11884, 13048];
const P = (L: unknown) => L as Pt[];
const mo = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: inout });

const M2 = mkRoute([...P(CU.m2cao), ...P(CU.m2ngam).slice(1)]), D2 = mkRoute(P(CU.m2cao)).total, M1 = mkRoute([...P(CU.m1)].reverse());
const M6 = mkRoute([...P(HINH.ngam), ...P(HINH.cao).slice(1)]), D6 = mkRoute(P(HINH.ngam)).total;
const GA6 = HINH.ga.map((g) => ({ name: g.name, d: M6.distOf(g.p as unknown as Pt) })), dT3 = GA6[1].d, dSB = GA6[2].d;
type Rt = ReturnType<typeof mkRoute>;
const TUYEN: { so: number; ten: [string, string]; c: string; r: Rt; ngam: [number, number]; a: number; b: number; ve: [number, number]; moc: number; ghim: number; phai: boolean; duoi?: boolean }[] = [
  { so: 1, ten: ["Bình Dương", "Suối Tiên"], c: CYAN, r: M1, ngam: [1e9, 1e9], a: 8.0, b: 12.95, ve: [8.9, 11.2], moc: -0.8, ghim: 0.5, phai: true },
  { so: 2, ten: ["Thủ Dầu Một", "Tao Đàn"], c: GOLD, r: M2, ngam: [D2, 1e9], a: 13.0, b: 17.2, ve: [13.8, 15.4], moc: -0.1, ghim: 0.46, phai: false },
  { so: 3, ten: ["Tân Sơn Nhất", "Phú Hữu"], c: PINK, r: M6, ngam: [0, D6], a: 17.3, b: 37.2, ve: [19.7, 27.4], moc: 0.6, ghim: 0.2, phai: true, duoi: true },
];

/* ---------- máy quay: xen kẽ phẳng và nghiêng, đứng đủ xa ---------- */
const k = (t: number, x: number, y: number, s: number, tilt: number, head: number) => [t, x, y, Math.log(s), tilt, head];
const KEYS = [
  k(0, 2260, 2560, 0.42, 36, -8), k(2.6, 2310, 2330, 0.345, 12, -2), k(5.0, 2330, 2330, 0.33, 3, 0), k(7.6, 2330, 2300, 0.345, 8, 0),
  k(9.4, 2420, 1300, 0.62, 34, 5), k(10.6, 2900, 2050, 0.6, 38, 7), k(12.5, 2760, 1720, 0.5, 6, 0),
  k(14.1, 1960, 1500, 0.66, 36, 6), k(15.3, 2160, 2600, 0.52, 22, 0), k(16.7, 2080, 2300, 0.36, 4, 0),
  k(18.6, 2268, 3330, 0.45, 5, 0), k(20.4, 1520, 3430, 1.35, 30, -4), k(22.2, 1570, 3400, 1.75, 45, -10), k(24.4, 1625, 3380, 1.7, 42, -2),
  k(25.9, 2150, 3240, 0.95, 38, 8), k(27.0, 2850, 3300, 0.78, 32, 8), k(28.6, 2268, 3330, 0.46, 4, 0), k(31.0, 2268, 3330, 0.47, 8, 0),
  k(33.0, 1600, 3390, 1.3, 14, 0), k(34.6, 1585, 3400, 1.65, 44, 10), k(36.6, 1560, 3400, 1.5, 44, 16),
  k(38.6, 2300, 2400, 0.34, 4, 0), k(46.4, 2320, 2320, 0.335, 4, 0), k(48.4, 2320, 2420, 0.37, 24, 4), k(51.2, 2330, 2380, 0.35, 12, 0),
  k(53.0, 2330, 2310, 0.33, 3, 0), k(HET + 1.3, 2330, 2360, 0.345, 18, 4),
];
export const cam3Metro = (t: number): Cam3 => { const [cx, cy, ls, tilt, head] = herm(KEYS, t); return { cx, cy, s: Math.exp(ls), tilt: Math.max(1, Math.min(46, tilt)), head }; };

/* ---------- vẽ ---------- */
const veTuyen = (b: But3D, L: Pt[], c: string, px: number, op: number, sang: number, ngam: boolean, t: number) => {
  if (op <= 0 || L.length < 2) return; const s = b.cam.s;
  b.dai(L, { px: px * (4 + 2 * sang), color: c, op: (0.28 + 0.3 * sang) * op, cong: true, z: 20 }); b.dai(L, { px: px * 1.65, color: "#05090B", op: 0.6 * op, z: 21 });
  b.dai(L, { px, color: c, op: (ngam ? 0.6 : 1) * op, z: 22 });
  b.dai(L, { px: px * 0.28, color: "#fff", op: 0.9 * op, z: 23, ...(ngam ? { dash: [16 / s, 14 / s, (-t * 26) / s] as [number, number, number] } : {}) });
};
const chayTau = (b: But3D, r: Rt, d: number, ngam: boolean, co = 60) => {
  const L = co * b.w(r.at(d)); b.quang(r.at(d - L * 1.4), L * 3, ngam ? CYAN : "#FFE7A0", 0.5, 0, false, 24);
  for (let i = 0; i < 3; i++) { const c = d - L * (i + 0.5) * 1.02; if (c > 0) b.dat(toaTau(i !== 1, ngam, 0, i === 2), r.at(c), 0.1 * L, huong(r, c, L * 0.4) + (i === 2 ? Math.PI : 0), L, 36); }
};
const SB = P(HINH.sb), NHA_GA: [string, Pt[], number][] = [["T1", P(HINH.T.T1), 23.42], ["T2", P(HINH.T.T2), 23.84], ["T3", P(HINH.T.T3), 24.14]];
const tam = (L: Pt[]): Pt => { const x = L.map((p) => p[0]), y = L.map((p) => p[1]); return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2]; };
const VUNG: { r: Pt[]; c: string; a: number; b: number; ten: string }[] = [
  { r: P(CU.ranh.bd), c: CYAN, a: 8.7, b: 10.2, ten: "PHƯỜNG BÌNH DƯƠNG" },
  { r: P(CU.ranh.dian), c: CYAN, a: 10.1, b: 11.7, ten: "PHƯỜNG DĨ AN" },
  { r: P(CU.ranh.tdm), c: GOLD, a: 13.9, b: 15.0, ten: "PHƯỜNG THỦ DẦU MỘT" },
  { r: SB, c: WHITE, a: 21.2, b: 25.2, ten: "SÂN BAY TÂN SƠN NHẤT" },
  { r: P(CU.ranh.td), c: GREEN, a: 26.2, b: 27.9, ten: "KHU THỦ ĐỨC CŨ" },
  { r: SB, c: PINK, a: 32.4, b: 37.4, ten: "" },
];
const DB: [Pt, Pt] = [[1361, 3423], [1742, 3278]];
const tong = (t: number) => Math.max(1 - mo(t, 7.6, 8.4), mo(t, 37.2, 38.2));
const veBay = (b: But3D, t: number) => ([[20.6, 1], [23.6, 1], [33.4, 1], [35.6, 1]] as [number, number][]).forEach(([a]) => {
  const u = (t - a) / 3.4; if (u < 0 || u > 1) return; const d = -0.05 + 1.35 * u * (0.5 + 0.5 * u), h = 60 * Math.pow(Math.max(0, d - 0.55), 1.5), p: Pt = [DB[0][0] + (DB[1][0] - DB[0][0]) * d, DB[0][1] + (DB[1][1] - DB[0][1]) * d], g = Math.atan2(DB[1][1] - DB[0][1], DB[1][0] - DB[0][0]);
  const q: Pt = [p[0] + h * 0.75, p[1] + h * 0.55]; b.dai([[q[0] - 7 * Math.cos(g), q[1] - 7 * Math.sin(g)], [q[0] + 7 * Math.cos(g), q[1] + 7 * Math.sin(g)]], { px: 9, color: "#000", op: 0.4, z: 24 });
  b.dat(mayBay(), p, h + 0.5, g, 19, 38);
});
const ve = (t: number) => (b: But3D) => {
  const s = b.cam.s;
  VUNG.forEach((v) => { const op = win(t, v.a, v.b, 0.4); if (op <= 0) return; const u = mo(t, v.a, v.a + 0.9), R = [...v.r, v.r[0]]; b.vung(v.r, v.c, (0.12 + 0.03 * Math.sin(t * 4)) * op * u); const L = R.slice(0, Math.max(2, Math.ceil(R.length * u))); b.dai(L, { px: 18, color: v.c, op: 0.45 * op, cong: true, z: 13 }); b.dai(L, { px: 3.2, color: v.c, op, z: 13 }); });
  NHA_GA.forEach(([, L, a]) => { const op = win(t, a - 0.1, 25.3, 0.3); if (op > 0) { b.vung(L, GOLD, 0.55 * op); b.dai([...L, L[0]], { px: 5, color: GOLD, op, z: 25 }); b.cot(tam(L), 0, 34 * op, 9, GOLD, 0.7 * op); } });
  const T = tong(t);
  TUYEN.forEach((q, i) => {
    const dang = win(t, q.a, q.b, 0.4), nhan6 = win(t, 44.0, 46.6, 0.3), op = Math.max(dang, T * (nhan6 > 0 && i < 2 ? 1 - 0.6 * nhan6 : 1), t > q.a ? 0.35 * (1 - T) : 0), sang = Math.max(dang * 0.8, T * 0.4 * (0.6 + 0.4 * Math.sin(t * 5 - i * 2)));
    const u = t < 8 ? mo(t, q.moc, q.moc + 1.1) * (1 - (i > 0 ? mo(t, 7.6, 8.3) : 0)) : i === 0 ? 1 : q.a < t ? 1 : 0; if (u <= 0.001) return;
    // tuyến 1 đã vẽ sẵn từ cảnh toàn, khi nói tới thì vẽ lại từ ga đầu
    const v = t > q.a && t < q.ve[1] + 0.1 ? (i === 2 ? interpolate(t, [19.7, 20.6, 21.0, 22.3, 24.0, 25.2, 27.4], [0, 0.03, 0.05, dT3 / M6.total, dSB / M6.total, 0.24, 1], clamp) : mo(t, q.ve[0], q.ve[1])) : u, den = q.r.total * v; if (den < 2) return;
    const buoc = Math.max(3, 5 / s), px = 9 + 3 * dang, [n0, n1] = q.ngam;
    ([[0, Math.min(den, n0), false], [n0, Math.min(den, n1), true], [n1, den, false]] as [number, number, boolean][]).forEach(([x, y, ng]) => { if (y - x > 1) veTuyen(b, doan(q.r, x, y, buoc), q.c, px, op, sang, ng, t); });
    if (v < 1 && t > 8) { const p = q.r.at(den), w = b.w(p); b.quang(p, 54 * w, q.c, 0.9, 0.1, false, 41); b.quang(p, 14 * w, "#fff", 1, 0.1, false, 42); }
  });
  // tuyến sắp nói tới hiện mờ sẵn để bản đồ không trống trong lúc chờ nét vẽ chạy
  TUYEN.slice(0, 2).forEach((q, i) => { const n = win(t, q.a - 0.6, q.ve[1] + 0.3, 0.35); if (n <= 0) return; const L = doan(q.r, 0, q.r.total * (i === 0 ? 1 : mo(t, 12.7, 13.6)), Math.max(3, 5 / s)); if (L.length < 2) return; b.dai(L, { px: 16, color: "#05090B", op: 0.5 * n, z: 19 }); b.dai(L, { px: 8, color: q.c, op: 0.75 * n, z: 19 }); });
  const n6 = win(t, 17.7, 27.8, 0.3); if (n6 > 0) { const d = M6.total * mo(t, 17.9, 19.1), L = doan(M6, 0, d, Math.max(3, 5 / s)); b.dai(L, { px: 16, color: "#05090B", op: 0.5 * n6, z: 19 }); b.dai(L, { px: 8, color: PINK, op: 0.75 * n6, z: 19 }); if (t < 19.15) { const p = M6.at(d), w = b.w(p); b.quang(p, 54 * w, PINK, 0.9, 0.1, false, 41); } }
  const g6 = win(t, 20.0, 37.2, 0.4); if (g6 > 0) GA6.forEach((g, i) => { const u = (i < 3 ? mo(t, 20 + i * 1.2, 20.4 + i * 1.2) : mo(t, 25 + i * 0.13, 25.3 + i * 0.13)) * g6, p = M6.at(g.d), w = b.w(p); if (u > 0) { b.quang(p, 17 * w * u, PINK, 0.9 * u, 0.1, false, 30); b.quang(p, 8 * w * u, "#fff", u, 0.12, false, 31); } });
  if (t > 11.0 && t < 13) { chayTau(b, M1, interpolate(t, [11, 13], [1500, 2600], clamp), false); }
  if (t > 15.4 && t < 17.2) chayTau(b, M2, interpolate(t, [15.4, 17.2], [900, 1900], clamp), false);
  if (t > 22.4 && t < 25.2) chayTau(b, M6, interpolate(t, [22.4, 25.2], [60, dSB + 60], clamp), true, 70);
  if (t > 28.6 && t < 31.6) { chayTau(b, M6, interpolate(t, [28.6, 31.6], [500, 1500], clamp), true); chayTau(b, M6, interpolate(t, [28.6, 31.6], [D6 + 60, M6.total - 10], clamp), false); }
  if (t > 33.4 && t < 37.2) chayTau(b, M6, interpolate(t, [33.4, 37.2], [40, dSB - 10], clamp), true, 70);
  veBay(b, t);
};
const nho = new Map<string, number>(), GSB: Pt = [1572.7, 3383];
const moO = (x: number, y: number, z: number) => { const c = `${z}_${x}_${y}`; let v = nho.get(c); if (v === undefined) { const p = M6.at(M6.distOf([x, y])), d = Math.hypot(p[0] - x, p[1] - y); v = Math.max(0, Math.min(1, Math.max((62 - d) / 40, (155 - Math.max(Math.abs(x - GSB[0]), Math.abs(y - GSB[1]))) / 50))); nho.set(c, v); } return v; };

/* ---------- nhãn ---------- */
const LABELS: { at: Pt; t: string; c: string; a: number; b: number; k?: string; down?: boolean }[] = [
  { at: M1.at(4), t: "TP mới Bình Dương", c: CYAN, a: 8.95, b: 10.1, k: "Ga đầu", down: true },
  { at: M1.at(M1.total - 4), t: "Suối Tiên", c: CYAN, a: 10.9, b: 12.8, k: "Ga cuối" },
  { at: M2.at(6), t: "Đường Hùng Vương", c: GOLD, a: 14.05, b: 15.0, k: "Ga đầu", down: true },
  { at: M2.at(M2.total - 2), t: "Công viên Tao Đàn", c: GOLD, a: 14.8, b: 17.1, k: "Ga cuối" },
  { at: M6.at(2), t: "Bà Quẹo", c: PINK, a: 20.1, b: 22.3, k: "Gặp metro số 2", down: true },
  { at: tam(NHA_GA[0][1]), t: "T1", c: GOLD, a: 23.42, b: 25.2, down: true },
  { at: tam(NHA_GA[1][1]), t: "T2", c: GOLD, a: 23.84, b: 25.2 },
  { at: tam(NHA_GA[2][1]), t: "T3", c: GOLD, a: 24.14, b: 25.2, down: true },
  { at: M6.at(GA6[7].d), t: "Phạm Văn Đồng", c: PINK, a: 25.4, b: 26.9 },
  { at: M6.at(M6.total - 3), t: "Phú Hữu", c: PINK, a: 27.1, b: 31.4, k: "Ga cuối", down: true },
  { at: M6.at(2), t: "Bà Quẹo", c: PINK, a: 28.6, b: 31.4, k: "Ga đầu", down: true },
];

const CUM: Cum[] = [
  { tren: [["Ngày 4/1 tới,", -2], ["làm lễ khởi công", -2]], khoi: "3 TUYẾN METRO", tk: -1.2, manh: "TP.HCM", tm: 1.54, tay: "dự kiến", tt: 2.04 },
  { tren: [["Nhưng muốn thấy", 4.9], ["công trường", 5.3]], khoi: "CHỜ QUÝ 3?", tk: 6.64 },
  { tren: [["Tuyến đầu tiên", 8.0], ["từ thành phố mới", 8.7]], khoi: "BÌNH DƯƠNG", tk: 9.4, manh: "về", tm: 10.6, tay: "Suối Tiên", tt: 10.9 },
  { tren: [["Tuyến thứ hai", 13.06], ["từ", 13.78]], khoi: "THỦ DẦU MỘT", tk: 14.04, manh: "về", tm: 14.58, tay: "Tao Đàn", tt: 15.06 },
  { tren: [["Tuyến thứ ba", 17.34], ["đáng chú ý:", 17.9]], khoi: "METRO SỐ 6", tk: 18.8, manh: "từ ga", tm: 19.68, tay: "Bà Quẹo", tt: 20.18 },
  { tren: [["Chui ngầm", 20.72], ["qua sân bay", 21.16]], khoi: "TÂN SƠN NHẤT", tk: 21.56, manh: "nối cả", tm: 22.52, tay: "3 nhà ga", tt: 22.8 },
  { tren: [["Rồi chạy dọc", 24.94], ["Phạm Văn Đồng", 25.46]], khoi: "QUA THỦ ĐỨC", tk: 26.06, manh: "về tới", tm: 26.76, tay: "Phú Hữu", tt: 27.12 },
  { tren: [["Gần 23 km,", 27.84], ["mà hơn", 29.32]], khoi: "18 KM NGẦM", tk: 29.74, manh: "dưới", tm: 30.72, tay: "lòng đất", tt: 30.86 },
  { tren: [["Cái khó", 31.78], ["nằm ngay", 32.08]], khoi: "ĐOẠN SÂN BAY", tk: 32.48 },
  { tren: [["Tuyến đi ngầm", 33.64], ["qua đất quốc phòng", 34.06]], khoi: "CHƯA DUYỆT", tk: 36.02, manh: "phương án", tm: 36.4, tay: "tuyến", tt: 36.6 },
  { tren: [["Và đây là chỗ", 37.26], ["hai báo viết", 38.18]], khoi: "KHÁC NHAU", tk: 38.74 },
  { tren: [["Báo Thanh Niên:", 39.7], ["làm lễ", 40.6]], khoi: "4/1, CẢ 3 TUYẾN", tk: 40.98 },
  { tren: [["Báo Dân trí:", 42.98], ["metro số 6 chậm nhất", 44.12]], khoi: "QUÝ 2/2027", tk: 45.72 },
  { tren: [["Còn thi công", 46.72], ["cả 3 tuyến,", 47.22]], khoi: "QUÝ 3/2027", tk: 49.02, manh: "thành phố", tm: 49.3, tay: "phấn đấu", tt: 49.5 },
  { tren: [["Nhà bạn", 51.52], ["gần", 51.84]], khoi: "TUYẾN NÀO?", tk: 51.98, manh: "bình luận", tm: 52.84, tay: "nhé", tt: 53.14 },
  { tren: [["Theo dõi kênh", 53.86], ["có ngày là báo", 54.24]], khoi: "CHUYỆN BĐS", tk: 54.56 },
];
type The = [string, string, number][];
const THE: { ra: number; the: The }[] = [
  { ra: 12.9, the: [["Chiều dài", "≈ 31 km", 11.36]] },
  { ra: 17.2, the: [["Chiều dài", "hơn 33 km", 15.42], ["Số ga", "24 ga", 15.9]] },
  { ra: 25.1, the: [["Trong sân bay", "2 ga ngầm", 22.7], ["Nối thẳng tới", "T1, T2, T3", 23.42]] },
  { ra: 37.2, the: [["Thành phố đã trình", "Chờ Thủ tướng xem xét", 35.1]] },
  { ra: 31.6, the: [["Chiều dài", "≈ 22,9 km", 28.34], ["Đi ngầm", "18,7 km", 29.74], ["Trên cao", "4,2 km", 30.3]] },
];
const DOCS: Doc[] = [
  { src: "cbds_3m/doc/tn.jpg", ar: 1580 / 1640, a: 39.55, b: 42.95, rot: -0.7, tag: "Báo Thanh Niên, 26/12/2026", cam: [[39.55, 0.54, 0.42, 0.92], [40.4, 0.54, 0.44, 0.9], [41.3, 0.55, 0.55, 0.88], [42.95, 0.55, 0.56, 0.87]], marks: [[0.145, 0.676, 0.912, 0.708, 41.2], [0.145, 0.711, 0.238, 0.743, 41.8]] },
  { src: "cbds_3m/doc/dt.jpg", ar: 2900 / 1640, a: 42.95, b: 46.6, rot: 0.7, tag: "Báo Dân trí, 26/12/2026", cam: [[42.95, 0.54, 0.41, 0.92], [43.8, 0.54, 0.42, 0.9], [45.0, 0.55, 1.35, 0.88], [46.6, 0.55, 1.36, 0.86]], marks: [[0.37, 1.482, 0.752, 1.518, 45.3]] },
];

/** thẻ bài báo: như DocCard nhưng tô vàng bằng màu trong suốt, không dùng mixBlendMode (swangle vẽ lỗi, làm tối cả dải quanh thẻ) */
const TheBao: React.FC<{ d: Doc; t: number }> = ({ d, t }) => {
  const DW = 972, DH = 880, kk = interpolate(t, [d.a, d.a + 0.4], [0, 1], { ...clamp, easing: ease }), out = interpolate(t, [d.b - 0.35, d.b], [0, 1], { ...clamp, easing: inout });
  const g = (j: 1 | 2 | 3) => interpolate(t, d.cam.map((c) => c[0]), d.cam.map((c) => c[j]), { ...clamp, easing: inout }), pw = DW / g(3);
  return <div style={{ position: "absolute", left: (W - DW) / 2, top: 480, width: DW, height: DH, overflow: "hidden", background: "#fff", boxShadow: "0 18px 50px rgba(0,0,0,.6)", opacity: 1 - out, transform: `translateY(${(1 - kk) * 1300 - out * 160}px) rotate(${d.rot * (2 - kk)}deg)` }}>
    <div style={{ position: "absolute", left: DW / 2 - g(1) * pw, top: DH / 2 - g(2) * pw, width: pw, height: pw * d.ar }}>
      <Img src={staticFile(d.src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", maxWidth: "none" }} />
      {d.marks.map((m, i) => { const mk = interpolate(t, [m[4], m[4] + 0.4], [0, 1], { ...clamp, easing: inout }); return mk <= 0 ? null : <div key={i} style={{ position: "absolute", left: m[0] * pw, top: m[1] * pw, width: (m[2] - m[0]) * pw * mk, height: (m[3] - m[1]) * pw, background: "rgba(255,214,20,.45)", borderRadius: 4 }} />; })}
    </div>
    <div data-nosafe style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "12px 64px 14px", background: "rgba(10,16,15,0.88)", fontFamily: F, fontWeight: 600, fontSize: 24, color: WHITE }}>Nguồn: {d.tag}</div>
  </div>;
};

/* ---------- ảnh trám ---------- */
const KT = 500, KH = 830;
type Khuon = { src: string; a: number; b: number; tag: string; tu: [number, number, number]; den: [number, number, number]; rong: number; cao: number; kh?: number };
const KHUNG: Khuon[] = [
  { src: "sb", a: 32.75, b: 34.7, tag: "Phương án 1 là phương án đề xuất. Đồ họa: Ngọc Tân / Dân trí", tu: [0.42, 0.5, 1.0], den: [0.6, 0.5, 1.0], rong: 1020, cao: 561, kh: 640 },
  { src: "tb", a: 49.55, b: 51.3, tag: "Bàn giao đất cho metro số 2, 21/12. Ảnh: Phường Tam Bình / Thanh Niên", tu: [0.45, 0.6, 1.0], den: [0.55, 0.55, 1.08], rong: 2048, cao: 1242 },
];
const KhungTram: React.FC<{ q: Khuon; t: number }> = ({ q, t }) => {
  if (t < q.a - 0.001 || t > q.b + 0.25) return null; const kh = q.kh ?? KH;
  const m = interpolate(t, [q.a, q.a + 0.4], [0, 1], { ...clamp, easing: ease }) * (1 - interpolate(t, [q.b - 0.1, q.b + 0.22], [0, 1], { ...clamp, easing: inout })); if (m <= 0) return null;
  const u = interpolate(t, [q.a, q.b + 0.25], [0, 1], clamp), g = (i: 0 | 1 | 2) => q.tu[i] + (q.den[i] - q.tu[i]) * u, z = Math.max(W / q.rong, kh / q.cao) * g(2), w = q.rong * z, h = q.cao * z;
  const x = Math.min(0, Math.max(W - w, W / 2 - g(0) * w)), y = Math.min(0, Math.max(kh - h, kh / 2 - g(1) * h));
  return <div style={{ position: "absolute", left: 0, top: KT, width: W, height: kh, overflow: "hidden", clipPath: `inset(${(1 - m) * 50}% 0 ${(1 - m) * 50}% 0)`, background: "#0A0F12" }}>
    <Img src={staticFile(`cbds_3m/anh/${q.src}.jpg`)} style={{ position: "absolute", left: 0, top: 0, width: q.rong, height: q.cao, maxWidth: "none", transformOrigin: "0 0", transform: `translate(${x}px, ${y}px) scale(${z})` }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 4, background: "linear-gradient(90deg,#8C98A3,#fff 40%,#C6CFD7)" }} /><div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 4, background: "linear-gradient(90deg,#C6CFD7,#fff 60%,#8C98A3)" }} />
    <div style={{ position: "absolute", left: 100, bottom: 18, padding: "4px 10px 6px", background: "rgba(8,12,15,.72)", fontFamily: F, fontWeight: 600, fontSize: 22, color: WHITE }}>{q.tag}</div>
  </div>;
};

/** số thứ tự tuyến ghim lúc nhìn toàn thành phố */
export const Ghim3: React.FC<{ t: number; cam: Cam3 }> = ({ t, cam }) => <>{TUYEN.map((q) => {
  const op = tong(t) * (t < 8.4 ? mo(t, q.moc, q.moc + 0.35) : 1) * (1 - Math.max(0, win(t, DOCS[0].a, DOCS[1].b, 0.3), ...KHUNG.map((d) => win(t, d.a, d.b + 0.2, 0.3)))); if (op <= 0.01) return null;
  const p = chieu(cam, q.r.at(q.r.total * q.ghim)), n = Math.max(...q.ten.map((x) => x.length)) * 18 + 44, x0 = q.phai ? p.x - 30 : p.x - n, x1 = q.phai ? p.x + n : p.x + 30, mep = Math.max(0, Math.min(1, (x0 - 108) / 10, (972 - x1) / 10, (p.y - 430) / 30)); if (mep <= 0.01) return null;
  return <div key={q.so} style={{ position: "absolute", left: p.x, top: p.y, opacity: op * mep }}>
    <div style={{ position: "absolute", left: -29, top: -29, width: 58, height: 58, background: q.c, border: "4px solid #fff", boxSizing: "border-box", boxShadow: "0 6px 20px rgba(0,0,0,.6)", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F, fontWeight: 800, fontSize: 36, color: "#0B1014" }}>{q.so}</div>
    <div style={{ position: "absolute", top: q.duoi ? 34 : -42, ...(q.duoi ? { left: -29 } : q.phai ? { left: 42 } : { right: 42, textAlign: "right" }), whiteSpace: "nowrap", fontFamily: F, fontWeight: 800, fontSize: 32, lineHeight: 1.25, color: WHITE, textShadow: shadow }}>{q.ten[0]}<br />{q.ten[1]}</div>
  </div>;
})}</>;

/** trục năm 2027: lễ khởi công ở đầu năm, thi công tận quý 3; đoạn giữa là thời gian chờ */
const TRUC: { a: number; b: number; le: number; cho: [number, number]; tc: number }[] = [
  { a: 2.6, b: 7.9, le: 2.8, cho: [5.0, 7.0], tc: 7.0 },
  { a: 46.8, b: 53.7, le: 46.9, cho: [47.6, 49.0], tc: 49.02 },
];
const Truc2027: React.FC<{ t: number }> = ({ t }) => <>{TRUC.map((r) => {
  const op = win(t, r.a, r.b, 0.35); if (op <= 0) return null;
  const x = (m: number) => (m / 12) * 864, c = interpolate(t, r.cho, [0, 1], { ...clamp, easing: inout }), hien = (a: number) => prog(t * FPS, a * FPS, 10);
  const Moc = (m: number, a: number, nho: string, to: string, mau: string, canh: "l" | "c" | "r") => { const h = hien(a); return h <= 0 ? null : <div style={{ position: "absolute", left: x(m), top: 0, opacity: h }}><div style={{ position: "absolute", left: -2, top: 92 - 4, width: 4, height: 40, background: mau }} /><div style={{ position: "absolute", top: (1 - h) * 16, ...(canh === "l" ? { left: -2 } : canh === "r" ? { right: -2 } : { transform: "translateX(-50%)" }), ...GLASS, borderTop: `5px solid ${mau}`, padding: "6px 18px 9px", whiteSpace: "nowrap", fontFamily: F, color: WHITE }}><div style={{ fontWeight: 600, fontSize: 22, color: mau }}>{nho}</div><div style={{ fontWeight: 800, fontSize: 33, lineHeight: 1.1 }}>{to}</div></div></div>; };
  return <div key={r.a} style={{ position: "absolute", left: 108, top: 1462, width: 864, height: 230, opacity: op }}>
    <div style={{ position: "absolute", left: 0, top: 128, width: 864, height: 58, display: "flex", border: `2px solid ${MAU.bac.vien}`, boxSizing: "border-box", background: "rgba(10,15,19,.86)" }}>{[1, 2, 3, 4].map((n) => <div key={n} style={{ flex: 1, borderLeft: n > 1 ? "2px solid rgba(255,255,255,.35)" : undefined, position: "relative", overflow: "hidden" }}>{n === 3 && <div style={{ position: "absolute", inset: 0, background: GREEN, opacity: hien(r.tc) }} />}<div style={{ position: "relative", textAlign: "center", fontFamily: F, fontWeight: 800, fontSize: 27, lineHeight: "52px", color: n === 3 && hien(r.tc) > 0.5 ? "#0B1014" : WHITE }}>{n === 1 ? "Quý 1/2027" : `Quý ${n}`}</div></div>)}</div>
    <div style={{ position: "absolute", left: x(0.13), top: 190, height: 9, width: (x(6) - x(0.13)) * c, background: `repeating-linear-gradient(90deg, ${GOLD} 0 20px, transparent 20px 32px)` }} />
    {Moc(0.13, r.le, "4/1 (dự kiến)", "Lễ khởi công", GOLD, "l")}
    {Moc(7.5, r.tc, "Phấn đấu", "Thi công", GREEN, "c")}
  </div>;
})}</>;

const NHO = 0.3;
const Tieng: React.FC<{ q: number; f: string; v: number; d?: number }> = ({ q, f, v: vol, d = 40 }) => <Sequence from={Math.max(0, Math.round(q * FPS))} durationInFrames={d}><Audio src={staticFile(`audio/${f}.wav`)} volume={vol * NHO} /></Sequence>;
export const Tieng3Metro: React.FC<{ sfx?: boolean }> = ({ sfx = true }) => <>
  <Audio src={staticFile("cbds_3m/voice.wav")} />
  {sfx && <>
    <Tieng q={0} f="cs_cut/hit" v={0.6} />
    {TUYEN.map((q) => <Tieng key={"p" + q.so} q={q.moc} f="cs_cut/tap" v={0.5} d={12} />)}
    {CUM.filter((c) => c.tk > 0).map((c) => <Tieng key={c.tk} q={c.tk} f="cs_cut/snap" v={0.5} d={20} />)}
    {[7.9, 13.0, 17.3, 24.8, 31.7, 37.2, 46.6].map((q) => <Tieng key={"s" + q} q={q - 0.1} f="cs_cut/swoosh" v={0.6} />)}
    {KHUNG.map((d) => <Tieng key={"k" + d.a} q={d.a} f="cs_foley/shutter" v={0.5} d={20} />)}
    {DOCS.map((d) => <Tieng key={"d" + d.a} q={d.a} f="cs_foley/paper_slide" v={0.7} />)}
    {DOCS.flatMap((d) => d.marks).map((m) => <Tieng key={"m" + m[4]} q={m[4]} f="cs_foley/pencil" v={0.45} d={14} />)}
    {LABELS.map((L, i) => <Tieng key={"l" + i} q={L.a} f="cs_cut/tick" v={0.35} d={20} />)}
  </>}
</>;

export const CBDS3Metro: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; at?: number; quay?: (c: Cam3) => Cam3; net?: number }> = ({ safeCheck = false, sfx = true, bare = false, at, quay, net }) => {
  const f0 = useCurrentFrame(), f = at ?? f0, t = f / FPS, chuSan = useChuSan(); useSafeCheck(safeCheck, f0);
  const cam = quay ? quay(cam3Metro(t)) : cam3Metro(t), docDim = win(t, DOCS[0].a, DOCS[1].b, 0.35);
  return <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
    <BanDo3D cam={cam} khung={f0} muMo={[0.96, 3]} nen={[{ src: "cbds_7da/z12.jpg", rect: Z12, lop: 0 }, { src: "cbds_7da/z14.jpg", rect: [0, 0, 4427, 5931], lop: 1, mep: 260 }]} o={(cam.s > 0.6 ? O3D : []) as unknown as ORieng[]} thuMucO="cbds_3m/o3d" moO={moO} dem={0} ve={ve(t)} net={net} />
    {!bare && <>
      {VUNG.filter((z) => z.ten).map((z) => { const a = win(t, z.a + 0.3, z.ten.startsWith("SÂN") ? 23.3 : z.b, 0.3); if (a <= 0) return null; const c = z.r.reduce((s, p) => [s[0] + p[0] / z.r.length, s[1] + p[1] / z.r.length], [0, 0]) as Pt, q = chieu(cam, z.ten.startsWith("SÂN") ? [1560, 3290] : c), n = z.ten.length * 10.5 + 26; return <div key={z.ten} style={{ position: "absolute", left: 0, top: 0, transform: `translate(${Math.max(108 + n, Math.min(972 - n, q.x))}px, ${Math.max(600, Math.min(1330, q.y))}px)`, opacity: a }}><div style={{ position: "absolute", transform: "translateX(-50%)", ...GLASS, borderTop: `4px solid ${z.c}`, padding: "10px 24px 12px", fontFamily: F, fontWeight: 700, fontSize: 27, letterSpacing: 2, color: WHITE, whiteSpace: "nowrap" }}>{z.ten}</div></div>; })}
      {LABELS.map((L, i) => {
        const a = interpolate(t, [L.a, L.a + 0.25, L.b - 0.3, L.b], [0, 1, 1, 0], clamp); if (a <= 0) return null;
        const kk = interpolate(t, [L.a, L.a + 0.8], [0, 1], { ...clamp, easing: ease }), q1 = chieu(cam3Metro((L.a + L.b) / 2), L.at), q = chieu(cam, L.at), wpx = lblW(L.t, L.k), hpx = L.k ? 84 : 62; if (q.k <= 0) return null;
        const right = q1.x + wpx < SAFE.r - 8 ? true : q1.x - wpx > SAFE.l + 8 ? false : q1.x < W / 2, up = !L.down, bx = right ? q.x + wpx / 2 : q.x - wpx / 2, by = up ? q.y - 58 - hpx / 2 : q.y + 58 + hpx / 2, fa = a * inSafe(bx, by + hpx / 2, wpx / 2 + 6, hpx);
        return fa <= 0.01 ? null : <Callout key={i} at={[q.x, q.y]} title={L.t} kicker={L.k} color={L.c} a={fa} k={kk} right={right} upward={up} pin={1} />;
      })}
      <Ghim3 t={t} cam={cam} />
      {docDim > 0 && <AbsoluteFill style={{ background: `rgba(5,8,10,${(0.4 * docDim).toFixed(3)})` }} />}
      {KHUNG.map((q) => <KhungTram key={q.a} q={q} t={t} />)}
      {DOCS.filter((q) => t > q.a && t < q.b).map((q) => <AbsoluteFill key={q.a} style={{ isolation: "isolate" }}><TheBao d={q} t={t} /></AbsoluteFill>)}
      {chuSan && CUM.map((c, i) => t >= c.tren[0][1] && (i + 1 === CUM.length || t < CUM[i + 1].tren[0][1] + 0.1) ? <CumChu key={i} t={t} ra={i + 1 < CUM.length ? CUM[i + 1].tren[0][1] - 0.28 : undefined} tren={c.tren} khoi={c.khoi} tk={c.tk} co={c.gon ? 150 : 190} manh={c.manh} tm={c.tm} tay={c.tay} tt={c.tt} coTay={118} mau={MAU.bac} y={160} /> : null)}
      {THE.map((q) => <DayThe key={q.ra} t={t} ra={q.ra} mau={MAU.bac} y={1510} w={q.the.length === 3 ? 276 : q.ra === 37.2 ? 864 : 414} h={142} the={q.the} />)}
      <Truc2027 t={t} />
      {t > 53.8 && <div style={{ position: "absolute", left: 108, top: 1590, width: 864, display: "flex", justifyContent: "center", opacity: prog(t * FPS, 54.2 * FPS, 10) }}><div style={{ fontFamily: F, fontWeight: 800, fontSize: 40, color: WHITE, ...GLASS, padding: "14px 36px" }}>Theo dõi @chuyen..bds</div></div>}
      <div style={{ position: "absolute", left: 108, top: 1716, width: 864, textAlign: "center", fontFamily: F, fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.9)", textShadow: shadow }}>Hướng tuyến minh họa theo quy hoạch. Các mốc thời gian là dự kiến</div>
      <div data-nosafe style={{ position: "absolute", left: 0, top: 1884, width: W, textAlign: "center", fontFamily: F, fontWeight: 500, fontSize: 17, color: "rgba(255,255,255,0.8)", textShadow: shadow }}>Nguồn: Thanh Niên, Dân trí, VietNamNet</div>
      <Tieng3Metro sfx={sfx} />
    </>}
  </AbsoluteFill>;
};
