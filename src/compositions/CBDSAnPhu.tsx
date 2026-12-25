import React from "react";
import { AbsoluteFill, Audio, Easing, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { CumChu, DayThe, MAU, useChuSan } from "../components/CumChu";
import { BanDo3D, But3D, Cam3, ORieng, chieu, oTo, xeLon } from "../components/BanDo3D";
import { Callout, Cum, Doc, DocCard, GLASS, Pt, doan, herm, inSafe, lblW, mkRoute, prog, shadow, useSafeCheck, win } from "./CBDSMetroTTLT";
import { TTLT } from "./CBDSMetroTTLTData";
import HINH from "./CBDSAnPhuHinh.json";
import NHA from "./CBDSAnPhuNha.json";
import O3D from "./CBDSAnPhuO3D.json";

/**
 * Chuyện BĐS: "Nút giao An Phú: N1.1 kịp Tết, N1.2 thì chưa" (dọc 1080×1920). Kịch bản: docs/kich-ban/15-nut-giao-an-phu.md.
 * Máy quay đổi qua lại giữa nhìn thẳng (thấy tổng thể) và nghiêng vừa phải từ xa; không bay sát nút giao (góp ý anh Hoàng 25/12).
 * Xuất phải có --gl=swangle; ô ảnh: python3 tools/tai-o-3d.py public/cbds_ap/tuyen.json public/cbds_ap/o3d. Mốc là giây thật của voice.wav.
 * Toạ độ px z14 cùng khung cbds_ttlt; tim cầu, hầm, đường, nhà: OpenStreetMap.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", WHITE = "#fff", GREEN = "#34E3A6", ORANGE = "#FF9F43", RED = "#FF5A4D";
const FPS = 30, W = 1080, SAFE = { l: 108, r: 972 }, HET = 57.93;
export const CBDS_ANPHU_FRAMES = Math.round((HET + 1.4) * FPS);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1), inout = Easing.bezier(0.45, 0, 0.55, 1);
const P = (L: unknown) => L as Pt[];
const mo = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: inout });

/* ---------- hình học ---------- */
const N11 = mkRoute(P(HINH.n11)), N12 = mkRoute(P(HINH.n12)), N2 = mkRoute(P(HINH.n2)), N3 = mkRoute(P(HINH.n3)), N4 = mkRoute(P(HINH.n4));
const VAO = mkRoute(P(HINH.vao)), VAO11 = mkRoute([...P(HINH.vao), ...P(HINH.n11).slice(1)]), NGOAI = mkRoute(P(HINH.ngoai)), THANG = mkRoute(P(HINH.thang)), HAM = mkRoute(P(HINH.ham));
const MCTB = mkRoute(P(HINH.mctB)), MCTN = mkRoute(P(HINH.mctN));
const G0 = 48.6, G1 = 56.6, GIUA = (G0 + G1) / 2; // hai nhịp còn hở của N1.1, khoảng 75 m, băng qua Mai Chí Thọ
const D_GOP = N12.distOf([1085, 1631.2]); // chỗ N1.2 nhập vào N1.1
const QUAY = NGOAI.distOf([1093, 1498]), D_TB = NGOAI.distOf([1076.5, 1612]);
const DAI = 2.0, CAO = 1.95; // bề rộng mặt cầu và độ cao (phóng cho dễ nhìn)
const doc = (d: number, T: number, a: number, b: number) => CAO * mo(d, 0, a) * (1 - mo(d, T - b, T));
const cao11 = (d: number) => Math.max(0.03, doc(d, N11.total, 30, 26)), cao12 = (d: number) => (d > D_GOP ? cao11(N11.distOf(N12.at(d))) : Math.max(0.03, CAO * mo(d, 3, 24)));

/* ---------- máy quay [giây, điểm nhìn, tỉ lệ, nghiêng, hướng nhìn] : luôn ở xa, xen kẽ thẳng và nghiêng ---------- */
const k = (t: number, x: number, y: number, s: number, tilt: number, head: number) => [t, x, y, Math.log(s), tilt, head];
const KEYS = [
  k(0, 1080, 1625, 13, 46, -10), k(3.0, 1078, 1626, 14.5, 47, 4), k(5.2, 1068, 1629, 12.5, 42, 10),
  k(7.0, 1030, 1610, 2.15, 3, 0), k(8.3, 1040, 1612, 2.3, 2, 0), k(9.7, 1082, 1616, 5.6, 2, 0), k(11.4, 1092, 1612, 6.0, 4, 0),
  k(12.6, 1096, 1520, 4.6, 4, 0), k(14.3, 1090, 1535, 5.4, 10, 0), k(16.2, 1080, 1614, 12, 43, 6), k(18.3, 1092, 1620, 12.5, 46, 14), k(19.8, 1080, 1620, 10.5, 20, 4), k(21.6, 1076, 1622, 10.5, 5, 0),
  k(24.0, 1074, 1624, 12, 20, -4), k(26.4, 1076, 1624, 13.5, 42, -10), k(28.2, 1070, 1626, 12, 38, -4),
  k(29.8, 1064, 1631, 10.5, 4, 0), k(31.4, 1064, 1631, 11, 4, 0), k(33.6, 1068, 1629, 14, 44, -8), k(35.8, 1060, 1632, 13.5, 46, 2), k(38.8, 1058, 1633, 14.5, 47, 12), k(40.7, 1064, 1624, 9.5, 30, 6),
  k(42.4, 1090, 1574, 5.2, 3, 0), k(45.4, 1088, 1558, 5.4, 2, 0), k(48.9, 1084, 1558, 5.6, 3, 0),
  k(50.4, 1076, 1654, 7.4, 38, -8), k(52.4, 1086, 1642, 8.6, 43, 4), k(54.4, 1078, 1626, 12, 46, -6), k(HET + 1.4, 1078, 1624, 9.5, 42, 8),
];
export const camAnPhu = (t: number): Cam3 => { const [cx, cy, ls, tilt, head] = herm(KEYS, t); return { cx, cy, s: Math.exp(ls), tilt: Math.max(1, Math.min(48, tilt)), head }; };

/* ---------- vẽ ---------- */
const MX = ["#F2F4F5", "#C9CED1", "#8E1B1F", "#2B4C7E", "#1F2327", "#F2F4F5", "#A8AEB2"];
const pxCau = (s: number) => Math.max(9, DAI * s);
type Rt = ReturnType<typeof mkRoute>;
/** một đoạn cầu vượt: thành bê tông, mặt nhựa, vạch giữa, trụ; vien: màu nhấn của nhánh */
const veCau = (b: But3D, r: Rt, a: number, c: number, h: (d: number) => number, o: { vien?: string; op?: number; nang?: number; sang?: number; tru?: boolean } = {}) => {
  if (c - a < 0.3) return; const s = b.cam.s, px = pxCau(s), op = o.op ?? 1, Q = doan(r, a, c, 0.6), n = Q.length - 1, hs = Q.map((_, i) => h(a + ((c - a) * i) / n) + (o.nang ?? 0));
  if (o.sang) b.dai(Q, { px: px * 3.6, color: o.vien ?? GOLD, op: 0.42 * o.sang, cong: true, z: 16 });
  b.cau(Q, hs, { px, color: o.vien ?? "#D9DDDE", op, nhip: o.tru === false ? 1e6 : 3.75, that: o.vien ? 0 : 1 });
  b.dai(Q, { px: px * 0.78, color: "#3A3F43", op, h: (i) => hs[i] + 0.06, z: 33 });
  b.dai(Q, { px: Math.max(1, px * 0.05), color: "#fff", op: 0.9 * op, h: (i) => hs[i] + 0.08, z: 33, dash: [0.9, 1.1, 0] });
};
/** khung xanh dự kiến: hai mép nét liền, lòng mờ, vạch chạy */
const veDuKien = (b: But3D, r: Rt, a: number, c: number, h: (d: number) => number, color: string, op: number, t: number) => {
  if (op <= 0 || c - a < 0.3) return; const px = pxCau(b.cam.s), Q = doan(r, a, c, 0.5), n = Q.length - 1, H = (i: number) => h(a + ((c - a) * i) / n);
  b.dai(Q, { px: px * 2.8, color, op: 0.3 * op, cong: true, h: H, z: 33 }); b.dai(Q, { px, color, op: 0.36 * op, h: H, z: 33 });
  [-0.5, 0.5].forEach((u) => b.dai(Q, { px: Math.max(2.2, px * 0.11), color, op, ngang: px * u, h: H, z: 34 })); b.dai(Q, { px: px * 0.5, color: "#fff", op: 0.6 * op, h: H, z: 34, dash: [0.7, 1.5, -t * 2] });
};
const veDuong = (b: But3D, L: Pt[], color: string, px: number, op = 1, h: number | ((i: number) => number) = 0, z = 20) => { if (op <= 0 || L.length < 2) return; b.dai(L, { px: px * 4, color, op: 0.34 * op, cong: true, z, h }); b.dai(L, { px: px * 1.6, color: "#05090B", op: 0.55 * op, z: z + 1, h }); b.dai(L, { px, color, op, z: z + 2, h }); b.dai(L, { px: px * 0.24, color: "#fff", op: 0.8 * op, z: z + 3, h }); };
const veDau = (b: But3D, p: Pt, color: string, h = 0) => { const w = b.w(p); b.quang(p, 54 * w, color, 0.8, h, false, 41); b.quang(p, 14 * w, "#ffffff", 1, h, false, 42); };
const datXe = (b: But3D, r: Rt, d: number, h: number, L: number, loai: number, ngang = 0, z = 34) => { if (d < 0.6 || d > r.total - 0.6) return; const p = r.at(d), q = r.at(d + 0.5), p0 = r.at(d - 0.5), g = Math.atan2(q[1] - p0[1], q[0] - p0[0]), tai = loai % 5 === 2; b.dat(tai ? xeLon(loai % 2 ? "#B5452F" : "#2B6CB0", true) : oTo(MX[((loai % 7) + 7) % 7]), [p[0] - Math.sin(g) * ngang, p[1] + Math.cos(g) * ngang], h, g, L * (tai ? 1.9 : 1), z); };
/** dòng xe đều trên một đường */
const dongXe = (b: But3D, r: Rt, t: number, o: { gian: number; v: number; h?: (d: number) => number; lan?: number[]; tu?: number; den?: number; L?: number }) => {
  const L = o.L ?? 0.95; (o.lan ?? [0]).forEach((u, j) => { const a = o.tu ?? 0, c = o.den ?? r.total; for (let i = Math.floor((a - o.v * t) / o.gian) - 1; i * o.gian + o.v * t < c; i++) { const lech = ((((i * 7 + j * 3) % 11) + 11) % 11) * 0.12 * (o.gian / 3), d = i * o.gian + o.v * t * (1 + 0) + lech + j * o.gian * 0.43; if (d > a && d < c) datXe(b, r, d, o.h ? o.h(d) + 0.1 : 0.04, L, i * 3 + j, u); } });
};
const ranh = P(HINH.binhtrung);

/** N1.1 đã nối chưa: mở đầu và phần nói về tương lai thì nối, lúc nói hiện trạng thì hở hai nhịp */
const noi = (t: number) => (t < 10 ? mo(t, 0.5, 2.3) : t < 19.5 ? 1 - mo(t, 18.9, 19.4) : mo(t, 26.6, 28.0));
/** N1.2: số nhịp minh hoạ đang mọc lên lúc nói "ba mố trụ, tám nhịp dầm" */
const NHIP8 = 8, D12a = 11, D12b = D_GOP;
const ve = (t: number) => (b: But3D) => {
  const s = b.cam.s, st = 1.2;
  // khoanh phường Bình Trưng
  const bt = win(t, 7.15, 9.4, 0.4); if (bt > 0) { const v0 = mo(t, 7.15, 8.3), R = [...ranh, ranh[0]], L = R.slice(0, Math.max(2, Math.ceil(R.length * v0))); b.vung(ranh, CYAN, 0.12 * bt * v0); b.dai(L, { px: 22, color: CYAN, op: 0.5 * bt, cong: true, z: 13 }); b.dai(L, { px: 3.4, color: CYAN, op: bt, z: 13 }); }
  // ba trục gặp nhau
  ([[P(HINH.mctN), 8.2, WHITE], [P(HINH.ldc), 9.0, ORANGE], [doan(THANG, 0, THANG.distOf([1080, 1629]), st).reverse(), 9.9, CYAN]] as [Pt[], number, string][]).forEach(([L, a, c]) => { const op = win(t, a, 11.7, 0.35); if (op > 0) { const r = mkRoute(L); veDuong(b, doan(r, 0, Math.max(1, r.total * mo(t, a, a + 0.9)), st), c, 10, op); } });
  // các nhánh đã chạy
  veCau(b, N2, 0, N2.total, (d) => Math.max(0.03, doc(d, N2.total, 24, 22))); veCau(b, N3, 0, N3.total, (d) => Math.max(0.03, doc(d, N3.total, 14, 40))); veCau(b, N4, 0, N4.total, (d) => Math.max(0.03, doc(d, N4.total, 40, 14)));
  if (s > 3.3) {
    dongXe(b, N2, t, { gian: 6.5, v: 2.6, h: (d) => doc(d, N2.total, 24, 22) }); dongXe(b, N3, t, { gian: 7, v: 2.4, h: (d) => doc(d, N3.total, 14, 40) }); dongXe(b, N4, t, { gian: 7, v: 2.4, h: (d) => doc(d, N4.total, 40, 14) });
    dongXe(b, MCTB, t, { gian: 5, v: 2.2, lan: [-0.35, 0.35], L: 0.8 }); dongXe(b, MCTN, t, { gian: 4.4, v: 1.9, lan: [-0.35, 0.35], L: 0.8 });
  }
  // N1.1
  const q = noi(t), noiBat = Math.max(win(t, -1, 3.6, 0.4), win(t, 11.6, 28.6, 0.5), win(t, 52.6, 70, 0.6)), v11 = t > 40.6 && t < 52.6 ? undefined : GOLD;
  veCau(b, N11, 0, G0, cao11, { vien: v11, sang: noiBat }); veCau(b, N11, G1, N11.total, cao11, { vien: v11, sang: noiBat });
  [[G0, GIUA, 0], [GIUA, G1, 0.42]].forEach(([a, c, tre]) => { const u = Math.max(0, Math.min(1, (q - tre) / 0.58)); if (u > 0) veCau(b, N11, a, c, cao11, { vien: v11, op: Math.min(1, u * 2.2), nang: 4.5 * (1 - inout(u)) ** 2, tru: false, sang: noiBat * u }); });
  if (q < 1) veDuKien(b, N11, G0, G1, cao11, RED, (1 - q) * (t < 41 ? 1 : 0), t);
  // N1.2: khung cam là phần chưa làm; đoạn nhập vào N1.1 đã có
  const n12 = Math.max(win(t, 3.2, 6.3, 0.4), win(t, 28.4, 41, 0.5), win(t, 52.8, 70, 0.6), 0.35 * win(t, 9, 28.6, 1)), chay = t > 28.4 && t < 34 ? mo(t, 28.9, 30.6) : 1;
  veDuKien(b, N12, 0, Math.max(0.5, D_GOP * chay), cao12, ORANGE, n12 * (1 - 0.55 * win(t, 36.4, 41.2, 0.4)), t);
  if (t > 36.1 && t < 41.2) {
    const ra = 1 - mo(t, 40.7, 41.2), dl = (D12b - D12a) / NHIP8;
    [0, 1, 2].forEach((i) => { const u = mo(t, 36.35 + i * 0.22, 36.75 + i * 0.22); if (u <= 0) return; const d = D12a + dl * (1 + i * 3), p = N12.at(d), h = cao12(d); b.cot(p, 0, h * 4 * u, 2.2, ORANGE, 0.85 * ra * u); b.quang(p, 2.6 * u, ORANGE, 0.9 * ra, 0.05, true, 40); });
    for (let i = 0; i < NHIP8; i++) { const u = interpolate(t, [37.2 + i * 0.15, 37.55 + i * 0.15], [0, 1], clamp); if (u > 0) veCau(b, N12, D12a + dl * i + 0.22, D12a + dl * (i + 1) - 0.22, cao12, { vien: "#FFD9A8", op: Math.min(1, u * 2) * ra, sang: 0.8 * ra * u, nang: 4.5 * (1 - inout(u)) ** 2, tru: false }); }
    const dd = mo(t, 38.2, 38.8); if (dd > 0) veDuong(b, doan(N12, 0, Math.max(0.8, D12a * dd), 0.6), RED, 14, ra, 0.1);
  }
  // xe đi thử N1.1: từ Võ Nguyên Giáp xuống, lên cầu, ra cao tốc
  const n0 = VAO.total, dx = interpolate(t, [12.0, 13.7, 15.4, 17.2, 18.8], [6, 62, n0 - 12, n0 + 58, n0 + 108], clamp), xe = win(t, 11.9, 19.0, 0.35);
  if (xe > 0) { const h = (d: number) => (d > n0 ? cao11(d - n0) + 0.16 : 0.1), a = Math.max(0, dx - 90), Q = doan(VAO11, a, dx, 0.8), n = Q.length - 1; veDuong(b, doan(VAO11, 0, Math.min(dx, n0), 1.2), GOLD, 9, xe * 0.9); b.dai(Q, { px: pxCau(s) * 0.55, color: "#FFF3B0", op: 0.85 * xe, h: (i) => h(a + ((dx - a) * i) / n), z: 36, mo: (i) => i / n }); datXe(b, VAO11, dx, h(dx), 1.9, 0, 0, 37); veDau(b, VAO11.at(dx), GOLD, h(dx) + 0.6); }
  // xe đi thử N1.2
  const x2 = win(t, 30.5, 34.3, 0.3); if (x2 > 0) { const d2 = interpolate(t, [30.6, 32.3, 33.0, 34.3], [1, D_GOP * 0.55, D_GOP * 0.8, N12.total - 8], clamp), Q = doan(N12, 0, d2, 0.7), n = Math.max(1, Q.length - 1); b.dai(Q, { px: pxCau(s) * 0.6, color: "#FFE3C2", op: 0.9 * x2, h: (i) => cao12((d2 * i) / n) + 0.14, z: 36 }); datXe(b, N12, d2, cao12(d2) + 0.16, 1.9, 5, 0, 37); veDau(b, N12.at(d2), ORANGE, cao12(d2) + 0.6); }
  // N1.1 thông: xe chạy đều trên cầu
  if (q > 0.98 && (t < 10 || t > 27.8) && s > 3.3) dongXe(b, N11, t, { gian: 6, v: 3.2, h: cao11 });
  // lộ trình tạm: cao tốc → Lương Định Của
  const lt = win(t, 41.4, 49.3, 0.4); if (lt > 0) {
    const cam = mo(t, 42.2, 44.2) * 0.999, dT = THANG.distOf([1080, 1629]), dC = Math.max(1, Math.min(dT, THANG.total * cam)); veDuong(b, doan(THANG, 0, dC, st), CYAN, 11, lt * (1 - 0.7 * mo(t, 45.4, 46)));
    const sai = win(t, 44.2, 46.6, 0.3); if (sai > 0) { const Q = doan(THANG, dT, Math.max(dT + 1, dT + (THANG.total - dT) * mo(t, 44.2, 44.9)), st); b.dai(Q, { px: 11, color: RED, op: 0.95 * sai, z: 22, dash: [3, 2.2, 0] }); }
    const d = interpolate(t, [45.4, 46.6, 47.7, 48.1, 48.9], [6, NGOAI.distOf([1080, 1590]), QUAY, QUAY + 14, NGOAI.total], clamp); if (t > 45.4) { veDuong(b, doan(NGOAI, 0, d, st), GREEN, 13, lt, 0.05, 24); datXe(b, NGOAI, Math.min(d, NGOAI.total - 1), 0.1, 2.6, 0, 0, 37); veDau(b, NGOAI.at(d), GREEN, 0.3); }
    const qd = win(t, 46.9, 49.2, 0.3); if (qd > 0) b.quang([1094.5, 1497], 9 + 1.5 * Math.sin(t * 6), GREEN, qd, 0.05, true, 40);
  }
  // hầm chui
  const hc = win(t, 49.6, 53.0, 0.4); if (hc > 0) { const d = Math.max(1, HAM.total * mo(t, 49.9, 51.9)), Q = doan(HAM, 0, d, st); b.dai(Q, { px: 46, color: CYAN, op: 0.4 * hc, cong: true, z: 24 }); b.dai(Q, { px: 13, color: CYAN, op: hc, z: 25 }); b.dai(Q, { px: 5, color: "#fff", op: 0.9 * hc, z: 26, dash: [2.4, 2, -t * 9] }); veDau(b, HAM.at(d), CYAN, 0.1); }
  b.nha(NHA as unknown as [number, Pt[], number][], 0.1065 * 1.15, () => 1, 0);
};
/* độ nét: càng gần nút giao dùng ảnh càng nét, mép tan dần */
const LOI = [mkRoute([[1000, 1640], [1150, 1615]]), mkRoute([[1080, 1500], [1060, 1760]])], nho = new Map<string, number>();
const moO = (x: number, y: number, z: number) => { const c = `${z}_${x}_${y}`; let v = nho.get(c); if (v === undefined) { const d = Math.min(...LOI.map((r) => { const p = r.at(r.distOf([x, y])); return Math.hypot(p[0] - x, p[1] - y); })), [r, e] = z >= 18 ? [48, 22] : z === 17 ? [108, 40] : [325, 90]; v = Math.max(0, Math.min(1, (r - d) / e)); nho.set(c, v); } return v; };

/* ---------- nhãn ---------- */
const LABELS: { at: Pt; t: string; c: string; a: number; b: number; k?: string; down?: boolean; h?: number }[] = [
  { at: N11.at(GIUA), t: "N1.1", c: GOLD, a: 1.2, b: 3.4, k: "Dự kiến 27 Tết", h: 2 },
  { at: N12.at(14), t: "N1.2", c: ORANGE, a: 4.9, b: 6.2, k: "Chưa kịp", h: 1.5 },
  { at: MCTN.at(MCTN.total * 0.56), t: "Mai Chí Thọ", c: WHITE, a: 8.6, b: 11.5 },
  { at: [1026, 1641.8], t: "Lương Định Của", c: ORANGE, a: 9.3, b: 11.5, down: true },
  { at: [1104, 1621.5], t: "Cao tốc Long Thành", c: CYAN, a: 10.2, b: 11.5 },
  { at: VAO.at(VAO.total * 0.18), t: "Võ Nguyên Giáp", c: WHITE, a: 13.6, b: 15.3, k: "Xe từ hướng" },
  { at: N11.at(20), t: "Mai Chí Thọ", c: WHITE, a: 15.1, b: 16.4, h: 1 },
  { at: N11.at(80), t: "Lên cao tốc", c: GOLD, a: 17.0, b: 18.3, h: 2 },
  { at: N12.at(2), t: "Lương Định Của", c: ORANGE, a: 31.4, b: 33.8, k: "Từ", down: true },
  { at: N12.at(D_GOP * 0.62), t: "Vượt Mai Chí Thọ", c: WHITE, a: 32.4, b: 34.1, h: 2 },
  { at: N12.at(D12a + 14), t: "3 mố trụ, 8 nhịp dầm", c: ORANGE, a: 36.4, b: 39.2, k: "Còn phải làm", down: true },
  { at: [1150, 1607.5], t: "Từ cao tốc về", c: CYAN, a: 41.9, b: 42.65, down: true },
  { at: [1040, 1638.6], t: "Tạm đóng đi thẳng", c: RED, a: 44.4, b: 46.8, k: "Ô tô", down: true },
  { at: NGOAI.at(QUAY + 5), t: "Chân cầu vượt Cát Lái", c: GREEN, a: 46.9, b: 49.1, k: "Quay đầu", down: true },
  { at: HAM.at(12), t: "Hầm sông Sài Gòn", c: CYAN, a: 50.0, b: 52.7, k: "Từ hướng" },
];

/* ---------- cụm chữ bạc 3D ---------- */
const CUM: Cum[] = [
  { tren: [["27 Tết này", -2], ["nút giao An Phú", -2]], khoi: "THÊM 1 CẦU", tk: -1.2, manh: "nhưng", tm: 3.58, tay: "một nhánh không kịp", tt: 4.1 },
  { tren: [["Bạn", 5.0], ["đi", 5.1]], khoi: "HƯỚNG NÀO?", tk: 5.22 },
  { tren: [["Đây là", 6.2], ["nút giao", 6.52]], khoi: "AN PHÚ", tk: 6.82, manh: "phường", tm: 7.28, tay: "Bình Trưng", tt: 7.4 },
  { tren: [["Nhánh", 11.62], ["thứ nhất", 11.8]], khoi: "N1.1", tk: 12.32, manh: "từ", tm: 13.88, tay: "Võ Nguyên Giáp", tt: 14.04 },
  { tren: [["Rẽ trái", 15.84], ["ngay trên cầu", 16.28]], khoi: "LÊN CAO TỐC", tk: 17.32, manh: "khỏi chờ", tm: 18.3, tay: "đèn đỏ", tt: 18.54 },
  { tren: [["Nhánh này", 19.6], ["từng hẹn", 19.84]], khoi: "HẸN 2 LẦN", tk: 20.2, gon: true },
  { tren: [["Giờ", 21.74], ["chỉ còn", 21.92]], khoi: "2 NHỊP CUỐI", tk: 22.26, manh: "dài khoảng", tm: 23.28, tay: "70 mét", tt: 23.6 },
  { tren: [["Công trường", 24.12], ["đang làm", 24.86]], khoi: "3 CA 4 KÍP", tk: 25.22 },
  { tren: [["Mốc mới", 26.46], ["dự kiến", 26.8]], khoi: "3/2/2027", tk: 27.0, manh: "tức", tm: 27.4, tay: "27 Tết", tt: 27.5 },
  { tren: [["Nhánh", 28.56], ["thứ hai", 28.7]], khoi: "N1.2", tk: 29.28, manh: "từ", tm: 31.3, tay: "Lương Định Của", tt: 31.5 },
  { tren: [["Mặt bằng", 34.38], ["tới đầu tháng 12", 34.72]], khoi: "MỚI GIAO", tk: 35.42, gon: true },
  { tren: [["Còn 3 mố trụ,", 36.26], ["đường đầu cầu", 38.28]], khoi: "8 NHỊP DẦM", tk: 37.28 },
  { tren: [["Dự kiến", 39.24], ["phải tới", 39.6]], khoi: "QUÝ 2/2027", tk: 39.86 },
  { tren: [["Tết này", 41.18], ["từ cao tốc về", 42.08]], khoi: "LƯƠNG ĐỊNH CỦA", tk: 42.66, manh: "ô tô", tm: 44.24, tay: "chưa đi thẳng được", tt: 44.6 },
  { tren: [["Rẽ phải", 45.64], ["ra Mai Chí Thọ", 46.14]], khoi: "QUAY ĐẦU", tk: 46.98, manh: "ở", tm: 47.28, tay: "cầu vượt Cát Lái", tt: 47.5 },
  { tren: [["Từ hầm", 49.84], ["sông Sài Gòn", 50.22]], khoi: "CHUI HẦM", tk: 51.16, manh: "lên cao tốc", tm: 51.62, tay: "như thường", tt: 51.98 },
  { tren: [["Tết này", 53.46], ["bạn về quê", 53.72]], khoi: "HƯỚNG NÀO?", tk: 54.08, manh: "bình luận", tm: 54.74, tay: "nhé", tt: 54.92 },
  { tren: [["Theo dõi để", 55.52], ["cập nhật thông xe", 55.7]], khoi: "CHUYỆN BĐS", tk: 55.95 },
];

/* ---------- báo chí ---------- */
const v = (x0: number, y0: number, x1: number, y1: number, a: number): [number, number, number, number, number] => [x0 / 1640, y0 / 1640, x1 / 1640, y1 / 1640, a];
const DOCS: Doc[] = [
  { src: "cbds_ap/doc/bxd_1.jpg", ar: 3000 / 1640, a: 3.5, b: 5.15, rot: -0.7, tag: "Báo Xây dựng, 23/12/2026", cam: [[3.5, 0.36, 0.32, 0.72], [5.1, 0.36, 0.31, 0.69]], marks: [v(155, 372, 1010, 435, 3.85), v(155, 440, 440, 505, 4.2)] },
  { src: "cbds_ap/doc/bxd_2.jpg", ar: 3000 / 1640, a: 26.35, b: 28.0, rot: 0.7, tag: "Báo Xây dựng, 23/12/2026", cam: [[26.35, 0.379, 0.9, 0.66], [28.3, 0.379, 0.91, 0.62]], marks: [v(888, 1498, 1080, 1538, 26.75), v(160, 1546, 620, 1586, 26.95)] },
  { src: "cbds_ap/doc/bxd_2.jpg", ar: 3000 / 1640, a: 34.1, b: 36.2, rot: -0.7, tag: "Báo Xây dựng, 23/12/2026", cam: [[34.1, 0.379, 1.04, 0.66], [36.1, 0.379, 1.05, 0.62]], marks: [v(530, 1624, 1080, 1664, 34.4), v(160, 1672, 822, 1712, 35.0)] },
  { src: "cbds_ap/doc/vne_1.jpg", ar: 3000 / 1640, a: 42.55, b: 44.3, rot: 0.7, tag: "Báo VnExpress, 7/12/2026", cam: [[42.55, 0.5, 0.47, 1.0], [44.3, 0.5, 0.46, 0.97]], marks: [v(240, 478, 1550, 524, 42.95), v(36, 536, 160, 582, 43.4)] },
];

/* ---------- khung ảnh, video trám: dải ngang mở ra từ một vạch sáng, ảnh trôi thật chậm ---------- */
const KT = 500, KH = 830;
type Khuon = { src: string; a: number; b: number; tag: string; tu: [number, number, number]; den: [number, number, number]; clip?: number; rong?: number; cao?: number };
// tu/den: [tâm x, tâm y (phần của ảnh), phóng so với mức vừa khít]
const KHUNG: Khuon[] = [
  { src: "cbds_ap/clip/1755.mp4", a: 18.15, b: 19.55, tag: "Video minh họa", tu: [0.5, 0.5, 1.03], den: [0.5, 0.5, 1.08], clip: 0, rong: 1080, cao: 810 },
  { src: "cbds_ap/anh/sg1.jpg", a: 21.65, b: 22.95, tag: "Ảnh: SGGP, 9/2026", tu: [0.40, 0.5, 1.0], den: [0.47, 0.5, 1.0], rong: 1600, cao: 900 },
  { src: "cbds_ap/anh/sg2.jpg", a: 22.95, b: 24.2, tag: "Ảnh: SGGP, 9/2026", tu: [0.6, 0.4, 1.0], den: [0.61, 0.4, 1.06], rong: 1600, cao: 900 },
  { src: "cbds_ap/anh/vov_cau.jpg", a: 24.2, b: 25.3, tag: "Ảnh: VOV Giao thông, 24/12/2026", tu: [0.42, 0.72, 1.45], den: [0.46, 0.7, 1.36], rong: 1920, cao: 1440 },
  { src: "cbds_ap/clip/4125.mp4", a: 25.3, b: 26.45, tag: "Video minh họa", tu: [0.5, 0.5, 1.03], den: [0.5, 0.5, 1.07], clip: 0, rong: 1080, cao: 810 },
];
const KhungTram: React.FC<{ q: Khuon; t: number; dau: boolean; cuoi: boolean }> = ({ q, t, dau, cuoi }) => {
  if (t < q.a - 0.001 || t > q.b + 0.25) return null;
  const mv = dau ? interpolate(t, [q.a, q.a + 0.4], [0, 1], { ...clamp, easing: ease }) : 1, quet = dau ? 1 : interpolate(t, [q.a, q.a + 0.35], [0, 1], { ...clamp, easing: inout }), dg = cuoi ? interpolate(t, [q.b - 0.1, q.b + 0.22], [0, 1], { ...clamp, easing: inout }) : 0, m = mv * (1 - dg);
  if (m <= 0) return null;
  const u = interpolate(t, [q.a, q.b + 0.25], [0, 1], clamp), g = (i: 0 | 1 | 2) => q.tu[i] + (q.den[i] - q.tu[i]) * u, fit = Math.max(W / q.rong!, KH / q.cao!), z = fit * g(2), w = q.rong! * z, h = q.cao! * z;
  const x = Math.min(0, Math.max(W - w, W / 2 - g(0) * w)), y = Math.min(0, Math.max(KH - h, KH / 2 - g(1) * h)), S: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: q.rong, height: q.cao, maxWidth: "none", transformOrigin: "0 0", transform: `translate(${x}px, ${y}px) scale(${z})` };
  return <div style={{ position: "absolute", left: 0, top: KT, width: W, height: KH, overflow: "hidden", clipPath: `inset(${(1 - m) * 50}% ${(1 - quet) * 100}% ${(1 - m) * 50}% 0)`, background: "#0A0F12" }}>
    {q.clip !== undefined ? <Sequence from={Math.round(q.a * FPS)} layout="none"><OffthreadVideo muted src={staticFile(q.src)} startFrom={q.clip} style={S} /></Sequence> : <Img src={staticFile(q.src)} style={S} />}
    {q.src.includes("sg2") && <HaiNhip t={t} x={x} y={y} z={z} />}
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 4, background: "linear-gradient(90deg,#8C98A3,#fff 40%,#C6CFD7)" }} /><div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 4, background: "linear-gradient(90deg,#C6CFD7,#fff 60%,#8C98A3)" }} />
    <div style={{ position: "absolute", left: 108, bottom: 22, fontFamily: F, fontWeight: 600, fontSize: 23, color: WHITE, textShadow: shadow }}>{q.tag}</div>
  </div>;
};
/** vẽ lên ảnh thật: đoạn cầu còn thiếu băng qua Mai Chí Thọ */
const HaiNhip: React.FC<{ t: number; x: number; y: number; z: number }> = ({ t, x, y, z }) => {
  const q = mo(t, 23.2, 23.85), A: Pt = [812, 292], B: Pt = [1186, 202], C: Pt = [1010, 212], D = `M${A} Q${C} ${B}`; if (q <= 0) return null;
  return <svg width={1600} height={900} viewBox="0 0 1600 900" style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: `translate(${x}px, ${y}px) scale(${z})`, overflow: "visible" }}>
    <path d={D} fill="none" stroke="#FF5A4D" strokeWidth={46} opacity={0.32} pathLength={1} strokeDasharray={`${q} 2`} /><path d={D} fill="none" stroke="#fff" strokeWidth={6} pathLength={1} strokeDasharray={`${q} 2`} />
    {[A, B].map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={13} fill="#FF5A4D" stroke="#fff" strokeWidth={4} opacity={i ? mo(t, 23.7, 23.85) : 1} />)}
  </svg>;
};

/** ba lần hẹn: hai mốc cũ bị gạch, mốc mới sáng lên */
const BaHen: React.FC<{ t: number }> = ({ t }) => {
  const op = win(t, 19.7, 21.75, 0.25); if (op <= 0) return null;
  return <div style={{ position: "absolute", left: 108, top: 1330, width: 864, height: 170, opacity: op }}>
    <div style={{ position: "absolute", left: 0, top: 34, width: 864 * mo(t, 19.7, 21.2), height: 5, background: "linear-gradient(90deg,#8C98A3,#fff)" }} />
    {([["Tháng 10", 20.14, 0], ["Tháng 12", 20.92, 290], ["Mốc mới?", 21.35, 575]] as [string, number, number][]).map(([c, a, x], i) => {
      const p = mo(t, a, a + 0.25), g = i < 2 ? mo(t, a + 0.35, a + 0.6) : 0;
      return <div key={c} style={{ position: "absolute", left: x, top: 20, opacity: p }}><div style={{ width: 32, height: 32, background: i < 2 ? "#FF5A4D" : GOLD, border: "4px solid #fff", boxSizing: "border-box", transform: `rotate(45deg) scale(${p})` }} />
        <div style={{ position: "relative", marginTop: 26, fontFamily: F, fontWeight: 800, fontSize: 56, letterSpacing: -2, color: i < 2 ? "#E9EEF2" : GOLD, textShadow: shadow, whiteSpace: "nowrap" }}>{c}<div style={{ position: "absolute", left: -6, top: 42, height: 6, width: `${g * 106}%`, background: "#FF5A4D", transform: "rotate(-4deg)" }} /></div></div>;
    })}
  </div>;
};

const NHO = 0.3;
const Tieng: React.FC<{ q: number; f: string; v: number; d?: number }> = ({ q, f, v: vol, d = 40 }) => <Sequence from={Math.max(0, Math.round(q * FPS))} durationInFrames={d}><Audio src={staticFile(`audio/${f}.wav`)} volume={vol * NHO} /></Sequence>;
export const TiengAnPhu: React.FC<{ sfx?: boolean }> = ({ sfx = true }) => <>
  <Audio src={staticFile("cbds_ap/voice.wav")} />
  {sfx && <>
    <Tieng q={0} f="cs_cut/hit" v={0.6} />
    {CUM.filter((c) => c.tk > 0).map((c) => <Tieng key={c.tk} q={c.tk} f="cs_cut/snap" v={0.5} d={20} />)}
    {[6.0, 15.6, 28.4, 41.0, 49.4, 53.2].map((q) => <Tieng key={"s" + q} q={q - 0.2} f="cs_cut/swoosh" v={0.6} />)}
    {KHUNG.map((d) => <Tieng key={"k" + d.a} q={d.a} f="cs_foley/shutter" v={0.5} d={20} />)}
    {DOCS.map((d) => <Tieng key={"d" + d.a} q={d.a} f="cs_foley/paper_slide" v={0.7} />)}
    {[20.5, 21.25, ...DOCS.flatMap((d) => d.marks).map((m) => m[4])].map((m) => <Tieng key={"m" + m} q={m} f="cs_foley/pencil" v={0.45} d={14} />)}
    {[1.6, 2.25].map((q) => <Tieng key={"n" + q} q={q} f="cs_foley/desk_thock" v={0.6} d={20} />)}
    {Array.from({ length: 8 }, (_, i) => <Tieng key={"p" + i} q={37.5 + i * 0.15} f="cs_cut/tap" v={0.45} d={10} />)}
    {LABELS.map((L, i) => <Tieng key={"l" + i} q={L.a} f="cs_cut/tick" v={0.35} d={20} />)}
  </>}
</>;

export const CBDSAnPhu: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; at?: number; quay?: (c: Cam3) => Cam3; net?: number }> = ({ safeCheck = false, sfx = true, bare = false, at, quay, net }) => {
  const f0 = useCurrentFrame(), f = at ?? f0, t = f / FPS, chuSan = useChuSan(); useSafeCheck(safeCheck, f0);
  const cam = quay ? quay(camAnPhu(t)) : camAnPhu(t), docDim = Math.max(0, ...DOCS.map((q) => win(t, q.a, q.b, 0.35)));
  return <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
    <BanDo3D cam={cam} khung={f0} muMo={[0.96, 3]} nen={[{ src: "cbds_ttlt/z12.jpg", rect: TTLT.lop.z12, lop: 0 }, { src: "cbds_ttlt/z14.jpg", rect: TTLT.lop.z14, lop: 1, mep: 260 }]} o={O3D as unknown as ORieng[]} thuMucO="cbds_ap/o3d" moO={moO} dem={0} ve={ve(t)} net={net} />
    {!bare && <>
      {(() => { const a = win(t, 7.4, 9.0, 0.3); if (a <= 0) return null; const q = chieu(cam, [1000, 1560]); return <div style={{ position: "absolute", left: 0, top: 0, transform: `translate(${Math.max(320, Math.min(760, q.x))}px, ${q.y}px)`, opacity: a }}><div style={{ position: "absolute", transform: "translateX(-50%)", ...GLASS, borderTop: `4px solid ${CYAN}`, padding: "10px 24px 12px", fontFamily: F, fontWeight: 700, fontSize: 27, letterSpacing: 2, color: WHITE, whiteSpace: "nowrap" }}>PHƯỜNG BÌNH TRƯNG</div></div>; })()}
      {LABELS.map((L, i) => {
        const a = interpolate(t, [L.a, L.a + 0.25, L.b - 0.3, L.b], [0, 1, 1, 0], clamp); if (a <= 0) return null;
        const kk = interpolate(t, [L.a, L.a + 0.8], [0, 1], { ...clamp, easing: ease }), h = L.h ?? 0, q1 = chieu(camAnPhu((L.a + L.b) / 2), L.at, h), q = chieu(cam, L.at, h), wpx = lblW(L.t, L.k), hpx = L.k ? 84 : 62; if (q.k <= 0) return null;
        const right = q1.x + wpx < SAFE.r - 8 ? true : q1.x - wpx > SAFE.l + 8 ? false : q1.x < W / 2, up = !L.down, bx = right ? q.x + wpx / 2 : q.x - wpx / 2, by = up ? q.y - 58 - hpx / 2 : q.y + 58 + hpx / 2, fa = a * inSafe(bx, by + hpx / 2, wpx / 2 + 6, hpx);
        return fa <= 0.01 ? null : <Callout key={i} at={[q.x, q.y]} title={L.t} kicker={L.k} color={L.c} a={fa} k={kk} right={right} upward={up} pin={1} />;
      })}
      {(() => { const a = win(t, 44.5, 46.6, 0.25), q = chieu(cam, [1068, 1631.5]); return a > 0 ? <svg width={110} height={110} viewBox="-55 -55 110 110" style={{ position: "absolute", left: q.x - 55, top: q.y - 55, opacity: a, transform: `scale(${1.5 - 0.5 * mo(t, 44.5, 44.75)})` }}><circle r={48} fill="#D8232A" stroke="#fff" strokeWidth={6} /><rect x={-30} y={-9} width={60} height={18} fill="#fff" /></svg> : null; })()}
      <AbsoluteFill style={{ background: "#05080A", opacity: 0.4 * docDim }} />
      {KHUNG.map((q, i) => <KhungTram key={q.a} q={q} t={t} dau={i === 0 || KHUNG[i - 1].b < q.a - 0.05} cuoi={i + 1 === KHUNG.length || KHUNG[i + 1].a > q.b + 0.05} />)}
      {DOCS.filter((q) => t > q.a && t < q.b).map((q) => <DocCard key={q.a} d={q} t={t} last />)}
      <BaHen t={t} />
      {chuSan && CUM.map((c, i) => t >= c.tren[0][1] && (i + 1 === CUM.length || t < CUM[i + 1].tren[0][1] + 0.1) ? <CumChu key={i} t={t} ra={i + 1 < CUM.length ? CUM[i + 1].tren[0][1] - 0.28 : undefined} tren={c.tren} khoi={c.khoi} tk={c.tk} co={c.gon ? 150 : 190} manh={c.manh} tm={c.tm} tay={c.tay} tt={c.tt} coTay={(c.tay ?? "").length > 14 ? 96 : 118} mau={MAU.bac} y={160} /> : null)}
      <DayThe t={t} ra={40.85} mau={MAU.bac} y={1450} w={414} h={142} the={[["N1.1 dự kiến", "3/2/2027", 39.3], ["N1.2 dự kiến", "QUÝ 2/2027", 39.95]]} />
      <DayThe t={t} ra={HET + 3} mau={MAU.bac} y={1420} w={414} h={142} the={[["N1.1 dự kiến", "3/2/2027", 53.6], ["N1.2 dự kiến", "QUÝ 2/2027", 54.2]]} />
      {t > 55.4 && <div style={{ position: "absolute", left: 108, top: 1590, width: 864, display: "flex", justifyContent: "center", opacity: prog(t * FPS, 55.6 * FPS, 10) }}><div style={{ fontFamily: F, fontWeight: 800, fontSize: 40, color: WHITE, ...GLASS, padding: "14px 36px" }}>Theo dõi @chuyen..bds</div></div>}
      <div style={{ position: "absolute", left: 108, top: 1716, width: 864, textAlign: "center", fontFamily: F, fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.9)", textShadow: shadow }}>Cầu 3D là hình minh họa. Các mốc thông xe là dự kiến</div>
      <div data-nosafe style={{ position: "absolute", left: 0, top: 1884, width: W, textAlign: "center", fontFamily: F, fontWeight: 500, fontSize: 17, color: "rgba(255,255,255,0.8)", textShadow: shadow }}>Nguồn: Báo Xây dựng, VOV Giao thông, VnExpress, SGGP, VTC News</div>
      <TiengAnPhu sfx={sfx} />
    </>}
  </AbsoluteFill>;
};
