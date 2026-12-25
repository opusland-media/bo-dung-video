import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { CumChu, DayThe, MAU, useChuSan } from "../components/CumChu";
import { BanDo3D, But3D, Cam3, ORieng, chieu, oTo, toaTau, xeLon } from "../components/BanDo3D";
import { Callout, Cum, Doc, DocCard, GLASS, Pt, doan, herm, huong, inSafe, lblW, mkRoute, prog, shadow, useSafeCheck, win } from "./CBDSMetroTTLT";
import HINH from "./CBDS7DuAnHinh.json";
import O3D from "./CBDS7DuAnO3D.json";

/**
 * Chuyện BĐS: "7 dự án hơn 246.000 tỷ dự kiến khởi công dịp năm mới" (dọc 1080×1920). Kịch bản: docs/kich-ban/16-bay-du-an-khoi-cong.md.
 * Xuất phải có --gl=swangle; ô ảnh nét: python3 tools/tai-o-3d.py public/cbds_7da/tuyen.json public/cbds_7da/o3d.
 * Toạ độ px z14, góc trên trái 106.52 / 11.10. Tuyến, ranh: OpenStreetMap (phần quy hoạch). Mốc là giây thật của voice.wav.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", WHITE = "#fff", GREEN = "#34E3A6", ORANGE = "#FF9F43", PINK = "#FF7AB8", BLUE = "#4FA3FF", LIME = "#C6F24E";
const FPS = 30, W = 1080, SAFE = { l: 108, r: 972 }, HET = 63.7;
export const CBDS_7DUAN_FRAMES = Math.round((HET + 1.3) * FPS);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1), inout = Easing.bezier(0.45, 0, 0.55, 1);
const Z12 = [-3728.3, -3563.7, 11884, 13048];
const P = (L: unknown) => L as Pt[];
const mo = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: inout });

const M2 = mkRoute([...P(HINH.m2cao), ...P(HINH.m2ngam).slice(1)]), D2 = mkRoute(P(HINH.m2cao)).total, M1 = mkRoute([...P(HINH.m1)].reverse());
const Q22 = mkRoute(P(HINH.ql22)), GC = mkRoute(P(HINH.gocong)), LC = mkRoute(P(HINH.liencang)), BN = mkRoute(P(HINH.bacnam)), CN: Pt = [2440, 3690];
type Rt = ReturnType<typeof mkRoute>;
/** bảy dự án theo thứ tự lời đọc: a..b là lúc đang nói tới */
const DA: { so: number; ten: string; c: string; r?: Rt; p: Pt; a: number; b: number; ve: [number, number]; moc: number }[] = [
  { so: 1, ten: "Metro Thủ Dầu Một", c: GOLD, r: M2, p: M2.at(M2.total * 0.42), a: 8.6, b: 15.5, ve: [9.0, 11.2], moc: 0.4 },
  { so: 2, ten: "Metro Bình Dương", c: CYAN, r: M1, p: M1.at(M1.total * 0.5), a: 15.6, b: 20.5, ve: [16.2, 18.7], moc: 0.7 },
  { so: 3, ten: "Quốc lộ 22", c: ORANGE, r: Q22, p: Q22.at(Q22.total * 0.5), a: 20.6, b: 25.9, ve: [22.3, 23.6], moc: 1.0 },
  { so: 4, ten: "Nút Gò Công", c: GREEN, r: GC, p: GC.at(GC.total * 0.6), a: 27.0, b: 30.7, ve: [28.7, 30.1], moc: 1.3 },
  { so: 5, ten: "Liên cảng", c: BLUE, r: LC, p: LC.at(LC.total * 0.7), a: 30.8, b: 36.9, ve: [31.6, 33.4], moc: 1.6 },
  { so: 6, ten: "Nguyễn Hữu Thọ", c: PINK, r: BN, p: BN.at(BN.total * 0.5), a: 37.0, b: 44.6, ve: [38.9, 41.1], moc: 1.9 },
  { so: 7, ten: "Cung Thiếu nhi", c: LIME, p: CN, a: 44.7, b: 48.3, ve: [45.0, 45.9], moc: 2.2 },
];

/* ---------- máy quay [giây, điểm nhìn, tỉ lệ, nghiêng, hướng]: xen kẽ phẳng và nghiêng, luôn đủ xa ---------- */
const k = (t: number, x: number, y: number, s: number, tilt: number, head: number) => [t, x, y, Math.log(s), tilt, head];
const KEYS = [
  k(0, 2120, 2820, 0.34, 34, -7), k(2.6, 2100, 2740, 0.292, 12, -2), k(5.2, 2120, 2700, 0.278, 3, 0), k(7.0, 2080, 2620, 0.3, 6, 0),
  k(8.7, 1860, 1500, 0.72, 34, 4), k(10.0, 2040, 2150, 0.5, 14, 2), k(11.9, 2090, 2360, 0.46, 2, 0), k(13.3, 2140, 1800, 0.95, 44, -8), k(14.7, 2270, 3080, 0.92, 38, 4),
  k(16.4, 2650, 1500, 0.52, 14, 0), k(18.2, 2830, 2080, 0.74, 36, 6), k(19.9, 2720, 1640, 0.5, 3, 0),
  k(21.2, 850, 2480, 0.82, 4, 0), k(22.7, 880, 2700, 1.2, 38, 8), k(24.6, 885, 2670, 1.12, 45, 6),
  k(26.5, 3020, 3240, 0.4, 5, 0), k(27.7, 3420, 3170, 1.1, 34, -8), k(29.0, 3440, 3110, 1.45, 45, -14), k(30.4, 3430, 3090, 1.2, 26, -4),
  k(31.6, 3310, 3850, 1.05, 4, 0), k(33.4, 3310, 3850, 1.4, 42, 10), k(35.9, 3330, 3840, 1.35, 46, 20),
  k(37.6, 2330, 4680, 0.7, 5, 0), k(39.2, 2280, 4720, 0.95, 30, -6), k(41.2, 2330, 4850, 1.15, 45, -14), k(43.9, 2320, 4860, 1.0, 40, -4),
  k(45.2, 2470, 3720, 1.05, 10, 0), k(47.6, 2450, 3710, 1.5, 45, 12),
  k(49.4, 2095, 2700, 0.29, 4, 0), k(53.8, 2110, 2660, 0.295, 4, 0), k(55.6, 2420, 2100, 0.42, 26, 4), k(57.8, 2420, 2150, 0.4, 32, -4),
  k(59.6, 2120, 2700, 0.278, 4, 0), k(HET + 1.3, 2130, 2740, 0.284, 16, 4),
];
export const cam7DuAn = (t: number): Cam3 => { const [cx, cy, ls, tilt, head] = herm(KEYS, t); return { cx, cy, s: Math.exp(ls), tilt: Math.max(1, Math.min(46, tilt)), head }; };

/* ---------- vẽ ---------- */
const MX = ["#F2F4F5", "#C9CED1", "#8E1B1F", "#2B4C7E", "#1F2327", "#F2F4F5", "#A8AEB2"];
const veTuyen = (b: But3D, L: Pt[], c: string, px: number, op: number, sang: number, ngam = false) => {
  if (op <= 0 || L.length < 2) return;
  b.dai(L, { px: px * (4 + 2 * sang), color: c, op: (0.28 + 0.3 * sang) * op, cong: true, z: 20 }); b.dai(L, { px: px * 1.65, color: "#05090B", op: 0.6 * op, z: 21 });
  b.dai(L, { px, color: c, op: (ngam ? 0.55 : 1) * op, z: 22 });
  const s = b.cam.s; b.dai(L, { px: px * 0.28, color: "#fff", op: 0.9 * op, z: 23, ...(ngam ? { dash: [16 / s, 14 / s, 0] as [number, number, number] } : {}) });
};
/** đường ô tô thật: nhựa, vạch giữa, viền màu nhấn */
const veNhua = (b: But3D, L: Pt[], c: string, px: number, op: number) => {
  if (op <= 0 || L.length < 2) return; const s = b.cam.s;
  b.dai(L, { px: px * 2.6, color: c, op: 0.45 * op, cong: true, z: 20 }); b.dai(L, { px: px * 1.16, color: c, op, z: 21 }); b.dai(L, { px, color: "#34393D", op, z: 22 });
  b.dai(L, { px: Math.max(2, px * 0.1), color: "#4E9A57", op, z: 23 });
  [-0.25, 0.25].forEach((u) => b.dai(L, { px: 1.6, color: "#fff", op: 0.85 * op, ngang: px * u, z: 23, dash: [9 / s, 11 / s, 0] }));
};
const chayXe = (b: But3D, r: Rt, t: number, den: number, px: number, tai: number) => {
  const s = b.cam.s, L = (px * 0.6) / s;
  ([[-0.37, -1], [-0.13, -1], [0.13, 1], [0.37, 1]] as [number, number][]).forEach(([u, chieuXe], j) => {
    const v = (70 + j * 9) / 1.1, n = Math.ceil(r.total / 150);
    for (let i = 0; i < n; i++) {
      const d0 = (((i * 150 + j * 47 + ((i * 7) % 5) * 14 + v * t) % r.total) + r.total) % r.total, d = chieuXe > 0 ? d0 : r.total - d0; if (d > den - 4 || d < 4) continue;
      const p = r.at(d), g = huong(r, d, 4), la = (i + j) % 5 < tai, o = (u * px) / s;
      b.dat(la ? xeLon((i + j) % 2 ? "#B5452F" : "#2B6CB0", true) : oTo(MX[(i * 3 + j) % 7]), [p[0] - Math.sin(g) * o, p[1] + Math.cos(g) * o], 0.05, g + (chieuXe > 0 ? 0 : Math.PI), L * (la ? 1.7 : 1), 34);
    }
  });
};
const chayTau = (b: But3D, r: Rt, d: number, ngam: boolean, op: number) => {
  if (op < 0.5) return; const L = 60 * b.w(r.at(d)); b.quang(r.at(d - L * 1.4), L * 3, ngam ? CYAN : "#FFE7A0", 0.5, 0, false, 24);
  for (let i = 0; i < 3; i++) { const c = d - L * (i + 0.5) * 1.02; if (c > 0) b.dat(toaTau(i !== 1, ngam, 0, i === 2), r.at(c), 0.1 * L, huong(r, c, L * 0.4) + (i === 2 ? Math.PI : 0), L, 36); }
};
const VUNG: { r: Pt[]; c: string; a: number; b: number; ten: string }[] = [
  { r: P(HINH.ranh.tdm), c: GOLD, a: 8.7, b: 10.6, ten: "PHƯỜNG THỦ DẦU MỘT" },
  { r: P(HINH.ranh.bd), c: CYAN, a: 16.5, b: 18.0, ten: "PHƯỜNG BÌNH DƯƠNG" },
  { r: P(HINH.ranh.dian), c: CYAN, a: 17.6, b: 19.4, ten: "PHƯỜNG DĨ AN" },
  { r: P(HINH.ranh.hm), c: ORANGE, a: 20.7, b: 23.2, ten: "XÃ HÓC MÔN" },
  { r: P(HINH.ranh.td), c: GREEN, a: 25.9, b: 28.0, ten: "KHU THỦ ĐỨC CŨ" },
  { r: P(HINH.ranh.nb), c: PINK, a: 39.3, b: 42.0, ten: "XÃ NHÀ BÈ" },
  { r: P(HINH.ranh.ak), c: LIME, a: 44.9, b: 48.4, ten: "PHƯỜNG AN KHÁNH" },
];
const tong = (t: number) => Math.max(1 - mo(t, 7.4, 8.4), win(t, 48.4, 54.4, 0.6), mo(t, 58.2, 59.2));
const ve = (t: number) => (b: But3D) => {
  const s = b.cam.s;
  VUNG.forEach((v) => { const op = win(t, v.a, v.b, 0.4); if (op <= 0) return; const u = mo(t, v.a, v.a + 0.9), R = [...v.r, v.r[0]]; b.vung(v.r, v.c, (0.12 + 0.03 * Math.sin(t * 4)) * op * u); const L = R.slice(0, Math.max(2, Math.ceil(R.length * u))); b.dai(L, { px: 18, color: v.c, op: 0.45 * op, cong: true, z: 13 }); b.dai(L, { px: 3.2, color: v.c, op, z: 13 }); });
  const T = tong(t), hai = win(t, 54.3, 58.4, 0.4);
  const cv = win(t, 40.2, 43.4, 0.4); if (cv > 0) veTuyen(b, P(HINH.benluc), WHITE, 7, cv * 0.8, 0);
  const v3 = win(t, 22.8, 37, 0.5); if (v3 > 0) (HINH.vd3 as unknown as Pt[][]).forEach((L) => { b.dai(L, { px: 7, color: "#0B1014", op: 0.6 * v3, z: 19 }); b.dai(L, { px: 3.6, color: "#fff", op: 0.9 * v3, z: 19 }); });
  DA.forEach((q, i) => {
    const dang = win(t, q.a, q.b, 0.4), moDau = mo(t, q.moc, q.moc + 0.9) * (1 - mo(t, 7.4, 8.2)), xong = t > q.a ? 1 : 0, op = Math.max(dang, T * (t < 8.4 ? 1 : 1), 0.4 * xong * (1 - T)), sang = Math.max(dang, hai * (i < 2 ? 1 : 0), T * 0.45 * (0.6 + 0.4 * Math.sin(t * 5 - i)));
    if (!q.r) {
      const u = t < 8.4 ? moDau : xong * mo(t, q.ve[0], q.ve[1]); if (u <= 0) return; const w = 1 / s;
      b.cot(q.p, 0, 190 * w * u, 13 * w, q.c, 0.85 * Math.max(op, 0.4)); b.quang(q.p, 60 * w * u, q.c, 0.7 * op, 0.05, false, 19);
      const n = (t * 0.7) % 1; b.quang(q.p, (30 + 120 * n) * w, q.c, (1 - n) * op, 0.05, true, 19); return;
    }
    const u = t < 8.4 ? moDau : q.a < t ? mo(t, q.ve[0], q.ve[1]) : 0; if (u <= 0.001) return;
    const den = q.r.total * u, buoc = Math.max(3, 5 / s), gan = i > 1 && s > 0.62 && dang > 0.05 ? dang : 0, px = 9 + 3 * dang, mm = op * (hai > 0 && i > 1 ? 1 - 0.6 * hai : 1);
    if (gan > 0) { veNhua(b, doan(q.r, 0, den, 4), q.c, 40, 1); chayXe(b, q.r, t, den, 40, i === 4 ? 4 : 1); }
    else if (i === 0) { veTuyen(b, doan(M2, 0, Math.min(D2, den), buoc), q.c, px, mm, sang); if (den > D2) veTuyen(b, doan(M2, D2, den, buoc), CYAN, px, mm, sang, true); }
    else veTuyen(b, doan(q.r, 0, den, buoc), i === 1 ? WHITE : q.c, px, mm, sang);
    if (i === 1) b.dai(doan(M1, 0, den, buoc), { px: px * 0.7, color: CYAN, op: mm, z: 23 });
    if (u < 1 && t > 8.4) { const p = q.r.at(den), w = b.w(p); b.quang(p, 54 * w, q.c, 0.9, 0.1, false, 41); b.quang(p, 14 * w, "#fff", 1, 0.1, false, 42); }
  });
  // ga và tàu
  const g2 = win(t, 11.2, 15.5, 0.3); if (g2 > 0) HINH.ga2.forEach((g, i) => { const u = mo(t, 11.3 + i * 0.03, 11.55 + i * 0.03) * g2, p = g.p as unknown as Pt, w = b.w(p); if (u > 0) { b.quang(p, 15 * w * u, i < 11 ? GOLD : CYAN, 0.9 * u, 0.1, false, 30); b.quang(p, 7 * w * u, "#fff", u, 0.12, false, 31); } });
  if (t > 12.2 && t < 15.6) { chayTau(b, M2, interpolate(t, [12.2, 13.7, 15.6], [650, D2 - 60, D2 + 1050], clamp), t > 13.75, 1); chayTau(b, M2, interpolate(t, [12.2, 15.6], [1300, 1750], clamp), false, 1); }
  if (t > 17.2 && t < 20.4) { chayTau(b, M1, interpolate(t, [17.2, 20.4], [1500, 2900], clamp), false, 1); chayTau(b, M1, interpolate(t, [17.2, 20.4], [400, 1500], clamp), false, 1); }
};
/* ảnh nét chỉ phủ dọc bốn tuyến đường bộ và Thủ Thiêm, mép tan dần */
const LOI = [Q22, GC, LC, BN, mkRoute([[2400, 3640], [2480, 3740]])], nho = new Map<string, number>();
const moO = (x: number, y: number, z: number) => { const c = `${z}_${x}_${y}`; let v = nho.get(c); if (v === undefined) { const d = Math.min(...LOI.map((r) => { const p = r.at(r.distOf([x, y])); return Math.hypot(p[0] - x, p[1] - y); })); v = Math.max(0, Math.min(1, (72 - d) / 40)); nho.set(c, v); } return v; };

/* ---------- nhãn ---------- */
const LABELS: { at: Pt; t: string; c: string; a: number; b: number; k?: string; down?: boolean }[] = [
  { at: M2.at(6), t: "Đường Hùng Vương", c: GOLD, a: 8.95, b: 10.1, k: "Ga đầu", down: true },
  { at: M2.at(M2.total - 2), t: "Công viên Tao Đàn", c: CYAN, a: 10.1, b: 12.5, k: "Ga cuối" },
  { at: M2.at(D2 * 0.6), t: "Trên cao", c: GOLD, a: 12.75, b: 13.9, k: "11 ga" },
  { at: M2.at(D2 + 700), t: "Đi ngầm", c: CYAN, a: 13.9, b: 15.4, k: "13 ga" },
  { at: M1.at(4), t: "TP mới Bình Dương", c: CYAN, a: 16.5, b: 17.7, down: true },
  { at: M1.at(M1.total - 4), t: "Suối Tiên", c: CYAN, a: 18.5, b: 20.3 },
  { at: Q22.at(3), t: "Ngã tư An Sương", c: ORANGE, a: 22.4, b: 24.6 },
  { at: Q22.at(Q22.total - 3), t: "Vành đai 3", c: WHITE, a: 23.15, b: 24.6, down: true },
  { at: GC.at(2), t: "Vành đai 3", c: GREEN, a: 29.1, b: 30.7, down: true },
  { at: GC.at(GC.total - 2), t: "Xa lộ Hà Nội", c: WHITE, a: 29.7, b: 30.75, down: true },
  { at: LC.at(3), t: "Cát Lái", c: BLUE, a: 32.1, b: 34.2, down: true },
  { at: LC.at(LC.total * 0.66), t: "Phú Hữu", c: BLUE, a: 32.75, b: 34.2, down: true },
  { at: LC.at(LC.total - 3), t: "Vành đai 3", c: WHITE, a: 35.6, b: 36.8 },
  { at: BN.at(3), t: "Nguyễn Văn Linh", c: PINK, a: 38.9, b: 40.6 },
  { at: BN.at(BN.total - 3), t: "Bến Lức - Long Thành", c: WHITE, a: 40.5, b: 42.9, k: "Cao tốc" },
  { at: CN, t: "Cung Thiếu nhi", c: LIME, a: 45.8, b: 48.2, k: "Trong khu Thủ Thiêm", down: true },
];

const CUM: Cum[] = [
  { tren: [["7 dự án", -2], ["ở TP.HCM", -2]], khoi: "246.000 TỶ", tk: -1.2, manh: "dự kiến", tm: 3.32, tay: "khởi công năm mới", tt: 3.7 },
  { tren: [["Coi thử", 5.46], ["có cái nào", 5.94]], khoi: "GẦN NHÀ BẠN?", tk: 6.3 },
  { tren: [["Metro", 8.76], ["Thủ Dầu Một", 8.94]], khoi: "VỀ TAO ĐÀN", tk: 9.42, manh: "dài hơn", tm: 10.44, tay: "33 km", tt: 10.6 },
  { tren: [["Đoạn đầu", 12.36], ["trên cao, sau đó", 12.88]], khoi: "CHUI NGẦM", tk: 13.74, manh: "qua cả", tm: 14.34, tay: "sông Sài Gòn", tt: 14.66 },
  { tren: [["Metro thứ hai", 15.6], ["từ thành phố mới", 16.3]], khoi: "BÌNH DƯƠNG", tk: 17.08, manh: "về", tm: 18.3, tay: "Suối Tiên", tt: 18.5 },
  { tren: [["Qua", 20.66], ["Hóc Môn", 20.78]], khoi: "QUỐC LỘ 22", tk: 21.44, manh: "mở lên", tm: 24.8, tay: "10 làn xe", tt: 25.06 },
  { tren: [["Sang Thủ Đức", 25.94], ["nút giao", 27.14]], khoi: "GÒ CÔNG", tk: 27.44, manh: "ngã tư", tm: 27.7, tay: "4 tầng", tt: 27.8 },
  { tren: [["Đường nối", 28.66], ["Vành đai 3 ra", 29.18]], khoi: "XA LỘ HÀ NỘI", tk: 29.86, gon: true },
  { tren: [["Gần đó", 30.88], ["là đường", 31.42]], khoi: "LIÊN CẢNG", tk: 31.72, manh: "Cát Lái", tm: 32.14, tay: "Phú Hữu", tt: 32.74 },
  { tren: [["Nối cảng", 35.46], ["ra", 35.84]], khoi: "VÀNH ĐAI 3", tk: 35.92 },
  { tren: [["Xuống phía nam", 37.08], ["đường", 37.94]], khoi: "NGUYỄN HỮU THỌ", tk: 38.04, manh: "qua", tm: 39.66, tay: "Nhà Bè", tt: 39.8 },
  { tren: [["Gần 9 km,", 41.58], ["mở lên", 42.4]], khoi: "10 LÀN XE", tk: 42.56, manh: "ở giữa có", tm: 43.42, tay: "đường trên cao", tt: 43.6 },
  { tren: [["Và ngay", 44.78], ["Thủ Thiêm", 45.14]], khoi: "CUNG THIẾU NHI", tk: 45.82, manh: "hơn", tm: 46.76, tay: "1.800 tỷ", tt: 46.94 },
  { tren: [["Còn ngày", 48.48], ["khởi công", 48.8]], khoi: "CHƯA CHẮC", tk: 49.6 },
  { tren: [["Riêng", 54.36], ["2 tuyến metro", 54.56]], khoi: "CÒN THỦ TỤC", tk: 55.44, manh: "chưa trình", tm: 57.2, tay: "thẩm định", tt: 57.54 },
  { tren: [["Nhà bạn", 58.56], ["gần dự án", 58.88]], khoi: "SỐ MẤY?", tk: 59.3, manh: "bình luận", tm: 59.96, tay: "nhé", tt: 60.3 },
  { tren: [["Theo dõi kênh", 61.02], ["khởi công là báo", 61.2]], khoi: "CHUYỆN BĐS", tk: 61.4 },
];

type The = [string, string, number][];
const THE: { ra: number; the: The }[] = [
  { ra: 15.4, the: [["Chiều dài", "hơn 33 km", 10.62], ["Số ga", "24 ga", 11.5], ["Vốn khoảng", "118.000 tỷ", 12.0]] },
  { ra: 20.4, the: [["Chiều dài", "≈ 31 km", 19.3], ["Vốn khoảng", "102.000 tỷ", 19.6]] },
  { ra: 24.65, the: [["Chiều dài", "hơn 8 km", 23.9], ["Vốn xây lắp", "5.137 tỷ", 24.1]] },
  { ra: 30.7, the: [["Đường nối", "5,9 km", 29.3], ["Vốn xây lắp", "5.860 tỷ", 29.8]] },
  { ra: 36.9, the: [["Chiều dài", "5,9 km", 33.42], ["Bề rộng", "60 m", 34.44], ["Tổng vốn", "6.490 tỷ", 35.0]] },
  { ra: 43.3, the: [["Chiều dài", "gần 9 km", 41.58], ["Vốn xây lắp", "6.927 tỷ", 42.0]] },
];

const v = (x0: number, y0: number, x1: number, y1: number, a: number): [number, number, number, number, number] => [x0 / 820, y0 / 820, x1 / 820, y1 / 820, a];
const DOCS: Doc[] = [
  { src: "cbds_7da/doc/dt.jpg", ar: 1485 / 1640, a: 50.3, b: 52.35, rot: -0.7, tag: "Báo Dân trí, 13/12/2026", cam: [[50.3, 0.53, 0.42, 0.92], [52.6, 0.53, 0.4, 0.86]], marks: [v(112, 222, 772, 268, 50.6), v(112, 270, 668, 316, 51.1)] },
  { src: "cbds_7da/doc/tt.jpg", ar: 1485 / 1640, a: 52.35, b: 54.3, rot: 0.7, tag: "Báo Tuổi Trẻ, 24/12/2026", cam: [[52.35, 0.52, 0.43, 0.94], [54.3, 0.51, 0.42, 0.88]], marks: [v(166, 302, 344, 326, 53.1), v(349, 302, 620, 326, 53.45)] },
];

/* ---------- ảnh trám: dải ngang mở ra từ một vạch sáng ---------- */
const KT = 500, KH = 830;
type Khuon = { src: string; a: number; b: number; tag: string; tu: [number, number, number]; den: [number, number, number]; rong: number; cao: number };
const KHUNG: Khuon[] = [
  { src: "ql22", a: 24.7, b: 25.85, tag: "Nút giao An Sương. Ảnh: Dân trí", tu: [0.48, 0.5, 1.02], den: [0.54, 0.45, 1.1], rong: 1360, cao: 907 },
  { src: "gocong2", a: 27.55, b: 28.75, tag: "Phối cảnh. Ảnh: Tư vấn thiết kế / Tuổi Trẻ", tu: [0.42, 0.45, 1.02], den: [0.5, 0.45, 1.08], rong: 960, cao: 540 },
  { src: "xe", a: 34.3, b: 35.5, tag: "Ảnh: Trí Đức / Tuổi Trẻ", tu: [0.5, 0.5, 1.0], den: [0.56, 0.5, 1.07], rong: 1800, cao: 1201 },
  { src: "bacnam", a: 43.35, b: 44.7, tag: "Phối cảnh. Ảnh: Tuổi Trẻ, 24/12/2026", tu: [0.4, 0.55, 1.02], den: [0.46, 0.5, 1.12], rong: 1800, cao: 1259 },
];
const KhungTram: React.FC<{ q: Khuon; t: number }> = ({ q, t }) => {
  if (t < q.a - 0.001 || t > q.b + 0.25) return null;
  const m = interpolate(t, [q.a, q.a + 0.4], [0, 1], { ...clamp, easing: ease }) * (1 - interpolate(t, [q.b - 0.1, q.b + 0.22], [0, 1], { ...clamp, easing: inout })); if (m <= 0) return null;
  const u = interpolate(t, [q.a, q.b + 0.25], [0, 1], clamp), g = (i: 0 | 1 | 2) => q.tu[i] + (q.den[i] - q.tu[i]) * u, z = Math.max(W / q.rong, KH / q.cao) * g(2), w = q.rong * z, h = q.cao * z;
  const x = Math.min(0, Math.max(W - w, W / 2 - g(0) * w)), y = Math.min(0, Math.max(KH - h, KH / 2 - g(1) * h));
  return <div style={{ position: "absolute", left: 0, top: KT, width: W, height: KH, overflow: "hidden", clipPath: `inset(${(1 - m) * 50}% 0 ${(1 - m) * 50}% 0)`, background: "#0A0F12" }}>
    <Img src={staticFile(`cbds_7da/anh/${q.src}.jpg`)} style={{ position: "absolute", left: 0, top: 0, width: q.rong, height: q.cao, maxWidth: "none", transformOrigin: "0 0", transform: `translate(${x}px, ${y}px) scale(${z})` }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 4, background: "linear-gradient(90deg,#8C98A3,#fff 40%,#C6CFD7)" }} /><div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 4, background: "linear-gradient(90deg,#C6CFD7,#fff 60%,#8C98A3)" }} />
    <div style={{ position: "absolute", left: 108, bottom: 22, fontFamily: F, fontWeight: 600, fontSize: 23, color: WHITE, textShadow: shadow }}>{q.tag}</div>
  </div>;
};

/** số thứ tự dự án ghim trên bản đồ lúc nhìn toàn thành phố; tên đặt lệch hai bên cho khỏi chồng nhau */
const BEN: [number, number][] = [[-1, 0], [1, 0], [1, 0], [-1, 0], [-1, 0], [1, 0], [-1, 0]];
export const SoGhim: React.FC<{ t: number; cam: Cam3; bia?: boolean }> = ({ t, cam }) => <>{DA.map((q, i) => {
  const T = tong(t), op = T * (t < 8.4 ? mo(t, q.moc, q.moc + 0.35) : 1) * (t > 48 && t < 58 ? 1 - Math.max(0, ...DOCS.map((d) => win(t, d.a, d.b, 0.3))) : 1); if (op <= 0.01) return null;
  const p = chieu(cam, q.p), phai = BEN[i][0] > 0, z = interpolate(t < 8.4 ? t : t - 58.8 - i * 0.12, t < 8.4 ? [q.moc, q.moc + 0.3] : [0, 0.25], [1.7, 1], clamp);
  const n = q.ten.length * 17.5 + 44, x0 = phai ? p.x - 30 : p.x - n, x1 = phai ? p.x + n : p.x + 30, mep = Math.max(0, Math.min(1, (x0 - 108) / 16, (968 - x1) / 16, (1690 - p.y) / 30, (p.y - 420) / 30)); if (mep <= 0.01) return null;
  return <div key={q.so} style={{ position: "absolute", left: p.x, top: p.y + BEN[i][1], opacity: op * mep }}>
    <div style={{ position: "absolute", left: -29, top: -29, width: 58, height: 58, background: q.c, border: "4px solid #fff", boxSizing: "border-box", boxShadow: "0 6px 20px rgba(0,0,0,.6)", transform: `scale(${t < 8.4 || t > 58.5 ? z : 1})`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F, fontWeight: 800, fontSize: 36, color: "#0B1014" }}>{q.so}</div>
    <div style={{ position: "absolute", top: -23, ...(phai ? { left: 40 } : { right: 40 }), whiteSpace: "nowrap", fontFamily: F, fontWeight: 800, fontSize: 32, color: WHITE, textShadow: shadow }}>{q.ten}</div>
  </div>;
})}</>;
/** thanh 7 ô: nói tới dự án nào thì ô đó sáng */
const Thanh7: React.FC<{ t: number }> = ({ t }) => { const op = win(t, 8.5, 48.5, 0.4); return op <= 0 ? null : <div style={{ position: "absolute", left: 108, top: 1640, width: 864, display: "flex", gap: 9, opacity: op }}>{DA.map((q) => { const on = t >= q.a, dang = t >= q.a && t < q.b + 0.2, u = mo(t, q.a, Math.max(q.a + 0.5, q.b)); return <div key={q.so} style={{ position: "relative", flex: 1, height: 46, background: "rgba(10,16,20,.72)", border: `2px solid ${dang ? "#fff" : "rgba(255,255,255,.35)"}`, boxSizing: "border-box", overflow: "hidden" }}><div style={{ position: "absolute", inset: 0, width: `${u * 100}%`, background: q.c, opacity: dang ? 1 : 0.75 }} /><div style={{ position: "relative", textAlign: "center", fontFamily: F, fontWeight: 800, fontSize: 27, lineHeight: "41px", color: on && u > 0.5 ? "#0B1014" : WHITE }}>{q.so}</div></div>; })}</div>; };

const NHO = 0.3;
const Tieng: React.FC<{ q: number; f: string; v: number; d?: number }> = ({ q, f, v: vol, d = 40 }) => <Sequence from={Math.max(0, Math.round(q * FPS))} durationInFrames={d}><Audio src={staticFile(`audio/${f}.wav`)} volume={vol * NHO} /></Sequence>;
export const Tieng7DuAn: React.FC<{ sfx?: boolean }> = ({ sfx = true }) => <>
  <Audio src={staticFile("cbds_7da/voice.wav")} />
  {sfx && <>
    <Tieng q={0} f="cs_cut/hit" v={0.6} />
    {DA.map((q) => <Tieng key={"p" + q.so} q={q.moc} f="cs_cut/tap" v={0.5} d={12} />)}
    {CUM.filter((c) => c.tk > 0).map((c) => <Tieng key={c.tk} q={c.tk} f="cs_cut/snap" v={0.5} d={20} />)}
    {[7.7, 15.6, 20.4, 25.9, 30.8, 37.0, 44.7, 48.4, 58.4].map((q) => <Tieng key={"s" + q} q={q - 0.1} f="cs_cut/swoosh" v={0.6} />)}
    {KHUNG.map((d) => <Tieng key={"k" + d.a} q={d.a} f="cs_foley/shutter" v={0.5} d={20} />)}
    {DOCS.map((d) => <Tieng key={"d" + d.a} q={d.a} f="cs_foley/paper_slide" v={0.7} />)}
    {DOCS.flatMap((d) => d.marks).map((m) => <Tieng key={"m" + m[4]} q={m[4]} f="cs_foley/pencil" v={0.45} d={14} />)}
    {LABELS.map((L, i) => <Tieng key={"l" + i} q={L.a} f="cs_cut/tick" v={0.35} d={20} />)}
  </>}
</>;

export const CBDS7DuAn: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; at?: number; quay?: (c: Cam3) => Cam3; net?: number }> = ({ safeCheck = false, sfx = true, bare = false, at, quay, net }) => {
  const f0 = useCurrentFrame(), f = at ?? f0, t = f / FPS, chuSan = useChuSan(); useSafeCheck(safeCheck, f0);
  const cam = quay ? quay(cam7DuAn(t)) : cam7DuAn(t), docDim = Math.max(0, ...DOCS.map((q) => win(t, q.a, q.b, 0.35)));
  return <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
    <BanDo3D cam={cam} khung={f0} muMo={[0.96, 3]} nen={[{ src: "cbds_7da/z12.jpg", rect: Z12, lop: 0 }, { src: "cbds_7da/z14.jpg", rect: [0, 0, 4427, 5931], lop: 1, mep: 260 }]} o={(cam.s > 0.6 ? O3D : []) as unknown as ORieng[]} thuMucO="cbds_7da/o3d" moO={moO} dem={0} ve={ve(t)} net={net} />
    {!bare && <>
      {VUNG.map((z) => { const a = win(t, z.a + 0.3, z.ten.includes("AN KHÁNH") ? 45.9 : z.b, 0.3); if (a <= 0) return null; const c = z.r.reduce((s, p) => [s[0] + p[0] / z.r.length, s[1] + p[1] / z.r.length], [0, 0]) as Pt, q = chieu(cam, c), n = z.ten.length * 10.5 + 26; return <div key={z.ten} style={{ position: "absolute", left: 0, top: 0, transform: `translate(${Math.max(108 + n, Math.min(972 - n, q.x))}px, ${Math.max(640, Math.min(1330, q.y))}px)`, opacity: a }}><div style={{ position: "absolute", transform: "translateX(-50%)", ...GLASS, borderTop: `4px solid ${z.c}`, padding: "10px 24px 12px", fontFamily: F, fontWeight: 700, fontSize: 27, letterSpacing: 2, color: WHITE, whiteSpace: "nowrap" }}>{z.ten}</div></div>; })}
      {LABELS.map((L, i) => {
        const a = interpolate(t, [L.a, L.a + 0.25, L.b - 0.3, L.b], [0, 1, 1, 0], clamp); if (a <= 0) return null;
        const kk = interpolate(t, [L.a, L.a + 0.8], [0, 1], { ...clamp, easing: ease }), q1 = chieu(cam7DuAn((L.a + L.b) / 2), L.at), q = chieu(cam, L.at), wpx = lblW(L.t, L.k), hpx = L.k ? 84 : 62; if (q.k <= 0) return null;
        const right = q1.x + wpx < SAFE.r - 8 ? true : q1.x - wpx > SAFE.l + 8 ? false : q1.x < W / 2, up = !L.down, bx = right ? q.x + wpx / 2 : q.x - wpx / 2, by = up ? q.y - 58 - hpx / 2 : q.y + 58 + hpx / 2, fa = a * inSafe(bx, by + hpx / 2, wpx / 2 + 6, hpx);
        return fa <= 0.01 ? null : <Callout key={i} at={[q.x, q.y]} title={L.t} kicker={L.k} color={L.c} a={fa} k={kk} right={right} upward={up} pin={1} />;
      })}
      <SoGhim t={t} cam={cam} />
      <AbsoluteFill style={{ background: "#05080A", opacity: 0.4 * docDim }} />
      {KHUNG.map((q) => <KhungTram key={q.a} q={q} t={t} />)}
      {DOCS.filter((q) => t > q.a && t < q.b).map((q) => <DocCard key={q.a} d={q} t={t} last />)}
      {chuSan && CUM.map((c, i) => t >= c.tren[0][1] && (i + 1 === CUM.length || t < CUM[i + 1].tren[0][1] + 0.1) ? <CumChu key={i} t={t} ra={i + 1 < CUM.length ? CUM[i + 1].tren[0][1] - 0.28 : undefined} tren={c.tren} khoi={c.khoi} tk={c.tk} co={c.gon ? 150 : 190} manh={c.manh} tm={c.tm} tay={c.tay} tt={c.tt} coTay={(c.tay ?? "").length > 14 ? 96 : 118} mau={MAU.bac} y={160} /> : null)}
      {THE.map((q) => <DayThe key={q.ra} t={t} ra={q.ra} mau={MAU.bac} y={1470} w={q.the.length === 3 ? 276 : 414} h={142} the={q.the} />)}
      <Thanh7 t={t} />
      {t > 61 && <div style={{ position: "absolute", left: 108, top: 1626, width: 864, display: "flex", justifyContent: "center", opacity: prog(t * FPS, 61.2 * FPS, 10) }}><div style={{ fontFamily: F, fontWeight: 800, fontSize: 40, color: WHITE, ...GLASS, padding: "14px 36px" }}>Theo dõi @chuyen..bds</div></div>}
      <div style={{ position: "absolute", left: 108, top: 1716, width: 864, textAlign: "center", fontFamily: F, fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.9)", textShadow: shadow }}>Hướng tuyến minh họa theo quy hoạch. Ngày khởi công là dự kiến</div>
      <div data-nosafe style={{ position: "absolute", left: 0, top: 1884, width: W, textAlign: "center", fontFamily: F, fontWeight: 500, fontSize: 17, color: "rgba(255,255,255,0.8)", textShadow: shadow }}>Nguồn: Dân trí, VnExpress, Tuổi Trẻ, CafeLand, VTV</div>
      <Tieng7DuAn sfx={sfx} />
    </>}
  </AbsoluteFill>;
};
