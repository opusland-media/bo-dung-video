import React from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { CumChu, DayThe, MAU, useChuSan } from "../components/CumChu";
import { ConDau, ToLich } from "../components/BanDoFX";
import { BanDo3D, But3D, Cam3, ORieng, chieu, oTo, xeLon } from "../components/BanDo3D";
import { Callout, Cum, Doc, DocCard, GLASS, Pt, Zone, centroid, doan, herm, inSafe, lblW, mkRoute, prog, shadow, useSafeCheck, win } from "./CBDSMetroTTLT";
import { TTLT } from "./CBDSMetroTTLTData";
import HINH from "./CBDSVd3bHinh.json";
import NHA from "./CBDSVd3bNha.json";
import O3D from "./CBDSVd3bO3D.json";
import TUYEN from "./CBDSVd3bTuyen.json";
import VONG from "./CBDSVd3bVong.json";

/**
 * Chuyện BĐS: "Vành đai 3: 17 km trên cao dự kiến thông xe 26/12" (dọc 1080×1920). Kịch bản: docs/kich-ban/11-vanh-dai-3-thong-xe.md.
 * Bản đồ 3D (BanDo3D), xuất phải có --gl=swangle, ô ảnh tải bằng tools/tai-o-3d.py. Mọi mốc là giây thật của public/cbds_vd3b/voice.wav.
 * Toạ độ px theo ảnh Mapbox z14; tuyến, ranh cũ, khu đô thị, đường nối: OpenStreetMap.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", WHITE = "#fff", GREEN = "#34E3A6", ORANGE = "#FF9F43", RED = "#FF5A4D";
const FPS = 30, W = 1080, H = 1920, SAFE = { l: 108, r: 972 }, HET = 54.86;
export const CBDS_VD3B_FRAMES = Math.round((HET + 1.5) * FPS);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1), inout = Easing.bezier(0.45, 0, 0.55, 1);
const P = (L: unknown) => L as Pt[];
const mo = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: inout });

/* ---------- hình học ---------- */
const KM = 106.52, R = mkRoute(P(TUYEN.pts)), QL1 = mkRoute(P(HINH.ql1)), NOI = mkRoute(P(HINH.noi)), CT = mkRoute(P(TTLT.ct)), V76 = mkRoute(P(VONG));
const D_TV = R.distOf([1982.7, 394.3]), D_VGP = R.distOf([2094, 1017]), D_GC = R.distOf([1977, 1299]), D_HLD = R.distOf([1965, 1663.5]), D_NT = R.distOf([2088.6, 1951.5]);
const D0 = D_HLD - 17 * KM; // 17 km tính từ nút giao cao tốc Long Thành ngược về đường Mỹ Phước – Tân Vạn
const MPTV = mkRoute(P(HINH.mptv).filter((p) => p[0] < 1430).concat([R.at(0)]));
const kcR = (x: number, y: number) => { let b = 1e9; for (let i = 0; i <= R.total; i += 12) { const p = R.at(i); b = Math.min(b, Math.hypot(p[0] - x, p[1] - y)); } return b; };
const nho = new Map<string, number>();
// hành lang ảnh nét phía bắc Tân Vạn (tải bằng public/cbds_vd3b/tuyen_bac.json)
const BAC2 = [mkRoute(P(HINH.mptv).filter((p) => p[0] > 950 && p[0] < 1430)), mkRoute([[1300, 40], [1700, -30], [2100, 60], [2450, 260], [2450, 600]])];
const kcB = (x: number, y: number) => Math.min(...BAC2.map((q) => { const p = q.at(q.distOf([x, y])); return Math.hypot(p[0] - x, p[1] - y); }));
const moO = (x: number, y: number, z: number) => { const k0 = `${z}_${x}_${y}`; let v = nho.get(k0); if (v === undefined) { v = Math.max(0, Math.min(1, Math.max(((z >= 17 ? 75 : 290) - kcR(x, y)) / (z >= 17 ? 25 : 90), z >= 17 ? 0 : (250 - kcB(x, y)) / 90))); nho.set(k0, v); } return v; };

/* ---------- vệt sáng chạy dọc tuyến theo lời đọc [giây, px trên tuyến] ---------- */
const DK: [number, number][] = [[8.8, 20], [10.4, 330], [11.3, D_TV], [12.7, D_TV + 60], [14.4, D_TV + 330], [15.8, D_VGP - 120], [17.1, D_VGP + 130], [18.6, D_HLD - 20], [19.7, D_HLD + 40], [20.6, D_NT], [21.5, D_NT + 160], [23.0, D_VGP - 330], [25.8, D_VGP - 130], [26.4, D_VGP - 120]];
const trace = (t: number) => interpolate(t, DK.map((d) => d[0]), DK.map((d) => d[1]), clamp);
const muot = (t: number) => { let s = 0; for (let i = -4; i <= 4; i++) s += trace(t + i * 0.09); return s / 9; };
const dMo = (t: number) => D0 + interpolate(t, [0, 3.7], [0.12, 1], { ...clamp, easing: Easing.bezier(0.35, 0, 0.6, 1) }) * (D_HLD - D0);
const dCuoi = (t: number) => D_TV + 160 + (t - 49.3) * 88;
const chuThe = (t: number): Pt => R.at(t < 6 ? dMo(t) : t < 30 ? muot(t) : dCuoi(t));

/* ---------- máy quay [giây, điểm nhìn, tỉ lệ, nghiêng, hướng nhìn, bám] : xa vừa phải, xoay êm ---------- */
const k = (t: number, c: Pt, s: number, tilt: number, head: number, bam = 0) => [t, c[0], c[1], Math.log(s), tilt, head, bam];
const KEYS = [
  k(0, R.at(D0), 1.5, 62, 150, 1), k(1.9, R.at(D0 + 700), 1.0, 61, 168, 1), k(3.6, [2060, 1080], 0.72, 56, 176), k(5.1, [1500, 430], 0.4, 48, 152), k(6.5, [2800, 1250], 0.33, 48, 138), k(7.9, [2000, 900], 0.6, 55, 150),
  k(9.2, R.at(60), 1.35, 60, 122, 0.8), k(10.9, R.at(500), 1.45, 61, 118, 1), k(12.4, R.at(D_TV), 1.45, 60, 142, 1), k(14.0, R.at(1), 1.35, 60, 160, 1), k(15.8, R.at(1), 1.5, 61, 172, 1), k(17.2, R.at(1), 1.35, 60, 182, 1), k(18.7, R.at(1), 1.2, 58, 178, 1), k(20.3, R.at(1), 1.25, 59, 164, 1), k(21.5, R.at(1), 1.1, 57, 160, 1), k(22.2, R.at(1), 1.25, 57, 166, 1),
  k(23.2, R.at(1), 2.7, 62, 170, 1), k(25.6, R.at(1), 2.9, 62, 178, 1), k(27.3, [560, 1330], 0.25, 34, 174), k(31.0, [560, 1330], 0.27, 38, 160),
  k(32.8, [2500, 950], 0.36, 50, 140), k(34.6, [2700, 1050], 0.4, 52, 132), k(35.8, [1850, 560], 1.25, 58, 126), k(37.1, [1870, 545], 1.35, 59, 116), k(38.6, [2050, 850], 0.36, 48, 124), k(40.2, [2050, 900], 0.4, 51, 134),
  k(41.7, R.at(D_GC), 1.5, 60, 150), k(43.0, [1790, 1070], 1.15, 57, 146), k(45.9, [1840, 1130], 1.35, 59, 160), k(47.2, R.at(D_VGP), 0.95, 57, 170), k(49.4, R.at(D_TV + 160), 1.3, 60, 160, 0.8), k(52, R.at(D_TV + 300), 1.45, 61, 170, 1), k(HET + 1.5, R.at(D_VGP), 1.3, 60, 180, 1),
];
export const camVd3b = (t: number): Cam3 => { const [x, y, ls, tilt, head, b] = herm(KEYS, t), q = chuThe(t), m = Math.max(0, Math.min(1, b)); return { cx: x + (q[0] - x) * m, cy: y + (q[1] - y) * m, s: Math.exp(ls), tilt: Math.max(30, Math.min(64, tilt)), head }; };

/* ---------- khoanh vùng nơi được nhắc ---------- */
const Z = TTLT.zones, ZONES: (Zone & { tat?: number })[] = [
  { key: "bd", ring: P(HINH.binhduong), color: ORANGE, short: "Bình Dương", wins: [{ a: 4.5, b: 7.0, name: "Bình Dương (cũ)" }, { a: 32.4, b: 34.8, name: "Bình Dương (cũ)" }, { a: 37.8, b: 40.1, name: "Bình Dương (cũ)" }] },
  { key: "lt", ring: P(Z.sanbay), color: CYAN, short: "Long Thành", wins: [{ a: 5.3, b: 7.1, name: "Sân bay Long Thành" }, { a: 32.9, b: 35 }] },
  { key: "td", ring: P(HINH.thuduc), color: GREEN, short: "Thủ Đức", wins: [{ a: 14.5, b: 16.0, name: "TP Thủ Đức (cũ)" }, { a: 37.2, b: 40.1, name: "Khu Đông TP.HCM" }], tat: 40.3 },
  { key: "vgp", ring: P(HINH.vgp), color: GOLD, short: "Vinhomes", wins: [{ a: 15.7, b: 17.6, name: "Vinhomes Grand Park" }, { a: 22.6, b: 25.8 }] },
  { key: "dn", ring: P(Z.dongnai), color: GOLD, short: "Đồng Nai", wins: [{ a: 20.8, b: 22.1 }, { a: 38.4, b: 40.1, name: "Đồng Nai" }], tat: 40.3 },
  { key: "nt", ring: P(Z.nhontrach), color: GREEN, short: "Nhơn Trạch", wins: [{ a: 20.3, b: 22.1, name: "Nhơn Trạch, Đồng Nai" }, { a: 33.5, b: 35, name: "Nhơn Trạch" }], tat: 36 },
];
const cho: Record<string, Pt> = { bd: [900, -60], dn: [3300, 900], nt: [2600, 2350] }; // chỗ đặt tên cho vùng rộng
const act = (z: Zone, t: number) => Math.max(0, ...z.wins.map((w) => win(t, w.a, w.b, 0.45)));
const veVung = (b: But3D, z: Zone & { tat?: number }, t: number) => {
  const w0 = z.wins[0]; if (t <= w0.a) return;
  const tat = z.tat ? interpolate(t, [z.tat, z.tat + 0.6], [1, 0], clamp) : 1, q = act(z, t), ve = mo(t, w0.a, w0.a + 1.3); if (tat <= 0) return;
  const r = [...z.ring, z.ring[0]], L = r.slice(0, Math.max(2, Math.ceil(r.length * ve))), to = z.key === "bd" || z.key === "dn";
  const mo0 = to ? q : 0.45 + 0.55 * q; // vùng lớn chỉ sáng lúc nhắc, tránh rối
  b.vung(z.ring, z.color, (0.03 + q * (0.1 + 0.04 * Math.sin((t - w0.a) * 3.2))) * ve * tat);
  if (q > 0) b.dai(L, { px: 24, color: z.color, op: 0.6 * q * tat, cong: true, phang: 0.9, z: 13 });
  b.dai(L, { px: to ? 4.2 : 3.2, color: z.color, op: tat * mo0, phang: 0.9, z: 13 }); b.dai(L, { px: 1.2, color: "#FFF7D6", op: 0.8 * tat * mo0, phang: 0.9, z: 13 });
};

/* ---------- đường trên cao: hai chiều, mỗi chiều hai làn, xe nằm gọn trong làn ---------- */
const caoTai = (b: But3D, d: number) => 17 * b.w(R.at(d)) * interpolate(d, [D0 - 30, D0 + 160], [0.03, 1], { ...clamp, easing: inout }) * interpolate(b.cam.s, [0.3, 1], [0.35, 1], clamp);
const pxDuong = (s: number) => interpolate(s, [0.22, 0.6, 1.2, 2.5], [9, 18, 40, 58], clamp);
const MX = ["#F2F4F5", "#C9CED1", "#8E1B1F", "#2B4C7E", "#1F2327", "#F2F4F5", "#A8AEB2"];
const veDuongCao = (b: But3D, t: number, sangToi: [number, number], op = 1) => {
  const s = b.cam.s, px = pxDuong(s), st = Math.max(4, 8 / s), Q = doan(R, 0, R.total, st), n = Q.length - 1, D = (i: number) => (i / n) * R.total, hs = Q.map((_, i) => caoTai(b, D(i)));
  b.dai(Q, { px: px * 3.4, color: GOLD, op: 0.34 * op, cong: true, z: 16 });
  b.cau(Q, hs, { px, color: "#FFFFFF", op: 1, nhip: 9, that: 0 });
  b.dai(Q, { px: px * 0.76, color: "#34383B", h: (i) => hs[i] + 0.4 * b.w(Q[i]) * s, z: 33 });
  const ke = (u: number, w: number, c: string, dash?: [number, number, number]) => b.dai(Q, { px: Math.max(1, px * w), color: c, ngang: px * u, h: (i) => hs[i] + 0.5 * b.w(Q[i]) * s, z: 33, dash });
  ke(0, 0.05, "#E9ECEE"); if (s > 0.8) { [-0.355, 0.355].forEach((u) => ke(u, 0.02, "#F2F2EC")); [-0.19, 0.19].forEach((u) => ke(u, 0.025, "#fff", [6, 8, 0])); }
  const [a, c] = sangToi; if (c - a > 2) { const V = doan(R, a, c, st), h = (i: number) => caoTai(b, a + ((c - a) * i) / (V.length - 1)) + 0.7 * b.w(V[i]) * s; if (s < 0.8) { b.dai(V, { px: px * 0.9, color: GOLD, op: 0.95 * op, h, z: 34 }); b.dai(V, { px: px * 2.6, color: GOLD, op: 0.5 * op, cong: true, h, z: 34 }); } else { [-0.47, 0.47].forEach((u) => { b.dai(V, { px: px * 0.12, color: GOLD, op, ngang: px * u, h, z: 34 }); b.dai(V, { px: px * 0.5, color: GOLD, op: 0.6 * op, ngang: px * u, cong: true, h, z: 34 }); }); } }
};
const veXe = (b: But3D, t: number, tam: number) => {
  const s = b.cam.s; if (s < 0.75) return; const px = pxDuong(s), gian = 46;
  for (const [u, lan, v] of [[1, 1, 26], [1, 2, 19], [-1, 1, -26], [-1, 2, -19]] as const) for (let i = Math.floor((tam - 900 - v * t) / gian); i < (tam + 900 - v * t) / gian; i++) {
    const n = ((i * 7 + lan * 3 + (u > 0 ? 0 : 5)) % 11 + 11) % 11, d = i * gian + v * t + n * 1.6 + (lan === 1 ? 0 : 20); if (d < 20 || d > R.total - 20) continue;
    const p = R.at(d), q = R.at(d + 3), p0 = R.at(d - 3), g = Math.atan2(q[1] - p0[1], q[0] - p0[0]), w = b.w(p) * px * (lan === 1 ? 0.105 : 0.272), lon = lan === 2 && n % 4 === 1, L = px * (lon ? 0.5 : 0.31) * b.w(p);
    b.dat(lon ? xeLon(n % 8 === 1 ? "#F4F6F7" : "#2B6CB0", n % 8 !== 1) : oTo(MX[n % 7]), [p[0] - Math.sin(g) * u * w, p[1] + Math.cos(g) * u * w], caoTai(b, d) + 0.5 * b.w(p) * s, g + (u < 0 ? Math.PI : 0), L, 34);
  }
};
const veDuong = (b: But3D, L: Pt[], color: string, px: number, op = 1, h = 0) => { if (op <= 0 || L.length < 2) return; b.dai(L, { px: px * 4.5, color, op: 0.32 * op, cong: true, z: 20, h }); b.dai(L, { px: px * 1.7, color: "#05090B", op: 0.6 * op, z: 21, h }); b.dai(L, { px, color, op, z: 22, h }); b.dai(L, { px: px * 0.22, color: "#fff", op: 0.75 * op, z: 23, h }); };
const veDau = (b: But3D, p: Pt, color: string, h = 0) => { const w = b.w(p); b.quang(p, 58 * w, color, 0.8, h, false, 41); b.quang(p, 15 * w, "#ffffff", 1, h, false, 42); };
/** luồng sáng chạy theo đường */
const veLuong = (b: But3D, r: ReturnType<typeof mkRoute>, t: number, color: string, op: number, px = 10) => { const u = 60 / b.cam.s; b.dai(doan(r, 0, r.total, u / 8), { px, color, op, z: 24, dash: [u * 0.4, u * 0.6, -t * 130 / b.cam.s] }); };
// đường đi thẳng Bình Dương → Vành đai 3 → cao tốc Long Thành → sân bay
const THANG = mkRoute([...doan(MPTV, 0, MPTV.total, 20), ...doan(R, 6, D_HLD, 20), ...doan(CT, CT.distOf([1965, 1663.5]) + 6, CT.distOf([4260, 1500]), 20)]);

const LABELS: { at: Pt; t: string; c: string; a: number; b: number; k?: string; down?: boolean; h?: boolean }[] = [
  { at: R.at(120), t: "Mỹ Phước – Tân Vạn", c: ORANGE, a: 9.3, b: 11.0, k: "Bắt đầu từ" },
  { at: R.at(D_TV), t: "Nút giao Tân Vạn", c: GOLD, a: 10.9, b: 13.4, h: true },
  { at: QL1.at(QL1.total * 0.72), t: "Quốc lộ 1", c: WHITE, a: 11.9, b: 13.6, down: true },
  { at: R.at(D_HLD), t: "Cao tốc Long Thành", c: CYAN, a: 17.7, b: 19.9, k: "TP.HCM – Dầu Giây", h: true },
  { at: R.at(D_NT), t: "Cầu Nhơn Trạch", c: GREEN, a: 20.0, b: 22.0, h: true },
  { at: R.at(D_TV), t: "Tân Vạn", c: GOLD, a: 27.0, b: 31.0, k: "17 km đầu tiên" },
  { at: QL1.at(QL1.total * 0.55), t: "Quốc lộ 1, Xa lộ Hà Nội", c: RED, a: 35.7, b: 37.3, k: "Trục đang gánh" },
  { at: R.at(D_GC), t: "Nút giao Gò Công", c: GOLD, a: 42.6, b: 46.0, k: "Vừa duyệt", h: true },
  { at: NOI.at(0), t: "Xa lộ Hà Nội", c: WHITE, a: 44.4, b: 46.2 },
];

/* ---------- cụm chữ bạc 3D ---------- */
const CUM: Cum[] = [
  { tren: [["Ngay ngày mai", -2], ["17 km trên cao", -2]], khoi: "VÀNH ĐAI 3", tk: -1.2, manh: "dự kiến", tm: 3.2, tay: "thông xe", tt: 3.6 },
  { tren: [["Từ Bình Dương", 4.46], ["ra Long Thành", 4.95]], khoi: "ĐI THẲNG", tk: 6.4, manh: "thêm", tm: 6.0, tay: "một đường", tt: 6.7 },
  { tren: [["Vậy", 7.22], ["đoạn này chạy", 7.48]], khoi: "QUA ĐÂU?", tk: 7.95 },
  { tren: [["Từ Mỹ Phước", 8.82], ["Tân Vạn lên", 9.9]], khoi: "NÚT TÂN VẠN", tk: 10.75, manh: "nơi gặp", tm: 11.76, tay: "Quốc lộ 1", tt: 11.95 },
  { tren: [["Từ đây", 12.76], ["đường đi hẳn", 13.28]], khoi: "TRÊN CAO", tk: 13.85, manh: "qua khu", tm: 14.55, tay: "Thủ Đức cũ", tt: 14.9 },
  { tren: [["Ngang khu đô thị", 15.76], ["Vinhomes", 16.3]], khoi: "GRAND PARK", tk: 16.6 },
  { tren: [["Xuống tới", 17.2], ["cao tốc", 17.6]], khoi: "LONG THÀNH", tk: 18.7, manh: "tới", tm: 18.95, tay: "Dầu Giây", tt: 19.05 },
  { tren: [["Đi tiếp", 19.8], ["là cầu", 20.2]], khoi: "NHƠN TRẠCH", tk: 20.5, manh: "sang", tm: 20.9, tay: "Đồng Nai", tt: 21.12 },
  { tren: [["Đường có", 21.94], ["cao tốc", 22.9]], khoi: "4 LÀN", tk: 22.5, manh: "thiết kế", tm: 23.5, tay: "100 km/h", tt: 24.3 },
  { tren: [["Đoạn đầu tiên", 25.94], ["trong hơn", 26.82]], khoi: "76 KM", tk: 27.2, manh: "được đưa vào", tm: 28.6, tay: "khai thác", tt: 29.05, gon: true },
  { tren: [["Ai được", 31.32], ["lợi trước?", 31.6]], khoi: "BÌNH DƯƠNG", tk: 32.45, manh: "đi", tm: 32.95, tay: "Long Thành, Nhơn Trạch", tt: 33.05 },
  { tren: [["Không phải", 34.88], ["dồn hết ra", 35.2]], khoi: "QUỐC LỘ 1", tk: 35.7, manh: "và", tm: 36.2, tay: "Xa lộ Hà Nội", tt: 36.35 },
  { tren: [["Khu Đông, Bình Dương", 37.28], ["Đồng Nai", 38.5]], khoi: "GẦN NHAU HƠN", tk: 39.1 },
  { tren: [["Chưa hết", 40.28], ["vừa duyệt nút", 41.1]], khoi: "GÒ CÔNG", tk: 41.95, manh: "đường nối", tm: 42.75, tay: "gần 6 km", tt: 43.2, gon: true },
  { tren: [["Ngày thông xe", 46.58], ["dự kiến", 46.9]], khoi: "26/12", tk: 47.45, manh: "chờ", tm: 48.5, tay: "thông báo chính thức", tt: 48.7, gon: true },
  { tren: [["Thông xe rồi", 49.6], ["bạn sẽ", 50.55]], khoi: "CHẠY THỬ", tk: 50.8, manh: "đoạn nào", tm: 51.0, tay: "trước?", tt: 51.3 },
  { tren: [["Bình luận nhé", 51.86], ["theo dõi", 52.6]], khoi: "CHUYỆN BĐS", tk: 52.95, manh: "cập nhật", tm: 53.7, tay: "hạ tầng mỗi ngày", tt: 54.1 },
];
/* ---------- báo chí ---------- */
const v = (x0: number, y0: number, x1: number, y1: number, w: number, a: number): [number, number, number, number, number] => [x0 / w, y0 / w, x1 / w, y1 / w, a];
const DOCS: Doc[] = [
  { src: "cbds_vd3b/doc/tt1.jpg", ar: 1440 / 1550, a: 29.15, b: 31.3, rot: -0.8, tag: "Báo Tuổi Trẻ, 23/12/2026", cam: [[29.15, 0.5, 0.42, 1.0], [31.3, 0.5, 0.45, 0.95]], marks: [v(474, 426, 621, 448, 775, 29.9), v(33, 503, 287, 525, 775, 30.4)] },
  { src: "cbds_vd3b/doc/tt2.jpg", ar: 3600 / 1550, a: 40.75, b: 42.75, rot: 0.8, tag: "Báo Tuổi Trẻ, 23/12/2026", cam: [[40.75, 0.5, 0.43, 1.0], [41.3, 0.5, 0.43, 1.0], [42.7, 0.5, 0.75, 1.0]], marks: [v(24, 110, 356, 148, 775, 41.25)] },
  { src: "cbds_vd3b/doc/kt.jpg", ar: 1960 / 1582, a: 46.45, b: 48.35, rot: -0.8, tag: "Báo Kiến Thức, 23/12/2026", cam: [[46.45, 0.5, 0.42, 1.0], [48.3, 0.5, 0.41, 0.96]], marks: [v(112, 66, 668, 111, 791, 46.85), v(595, 367, 651, 392, 791, 47.5)] },
];

/** Tiếng: giọng đọc giữ nguyên, hiệu ứng rất nhỏ (góp ý anh Hoàng 24/12) */
const NHO = 0.3;
const Tieng: React.FC<{ q: number; f: string; v: number; d?: number }> = ({ q, f, v: vol, d = 40 }) => <Sequence from={Math.max(0, Math.round(q * FPS))} durationInFrames={d}><Audio src={staticFile(`audio/${f}.wav`)} volume={vol * NHO} /></Sequence>;
export const TiengVd3b: React.FC<{ sfx?: boolean }> = ({ sfx = true }) => <>
  <Audio src={staticFile("cbds_vd3b/voice.wav")} />
  {sfx && <>
    <Tieng q={0} f="cs_cut/hit" v={0.6} />
    {CUM.filter((c) => c.tk > 0).map((c) => <Tieng key={c.tk} q={c.tk} f="cs_cut/snap" v={0.5} d={20} />)}
    {[4.4, 8.7, 21.9, 26.0, 31.3, 34.85, 37.2, 49.5].map((q) => <Tieng key={"s" + q} q={q - 0.2} f="cs_cut/swoosh" v={0.6} />)}
    {[...DOCS.map((d) => d.a), 48.2].map((q) => <Tieng key={"d" + q} q={q} f="cs_foley/paper_slide" v={0.7} />)}
    {DOCS.flatMap((d) => d.marks).map((m) => <Tieng key={"m" + m[4]} q={m[4]} f="cs_foley/pencil" v={0.45} d={14} />)}
    <Tieng q={49.0} f="cs_foley/desk_thock" v={1} />
    {[...LABELS.map((L) => L.a), ...ZONES.flatMap((z) => z.wins.filter((w) => w.name).map((w) => w.a))].map((q, i) => <Tieng key={"l" + i} q={q} f="cs_cut/tick" v={0.35} d={20} />)}
  </>}
</>;

export const CBDSVd3b: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; at?: number; quay?: (c: Cam3) => Cam3; net?: number }> = ({ safeCheck = false, sfx = true, bare = false, at, quay, net }) => {
  const f0 = useCurrentFrame(), f = at ?? f0, t = f / FPS, chuSan = useChuSan(); useSafeCheck(safeCheck, f0);
  const cam = quay ? quay(camVd3b(t)) : camVd3b(t);
  const docCur = DOCS.filter((q) => t > q.a && t < q.b), docDim = Math.max(0, ...DOCS.map((q) => win(t, q.a, q.b, 0.35)), win(t, 48.1, 49.7, 0.3));
  const ve = (b: But3D) => {
    ZONES.forEach((z) => veVung(b, z, t));
    const st = Math.max(4, 10 / cam.s);
    // Bình Dương → Long Thành: một đường đi thẳng
    [[4.5, 6.6, 7.6], [32.4, 34.2, 35.2]].forEach(([a, c, e]) => { const op = win(t, a, e, 0.4), d = THANG.total * mo(t, a, c); if (op > 0) { veDuong(b, doan(THANG, 0, Math.max(5, d), st * 1.3), ORANGE, 9, op, 0); if (d < THANG.total) veDau(b, THANG.at(d), ORANGE); } });
    const mp = win(t, 8.5, 12.6, 0.4); if (mp > 0) { veDuong(b, doan(MPTV, 0, MPTV.total, st), ORANGE, 12, mp); veLuong(b, MPTV, t, "#FFF3C8", mp, 8); }
    const q1 = win(t, 11.4, 13.8, 0.4), ct = win(t, 17.5, 20.2, 0.4), tac = win(t, 35.0, 37.4, 0.35), nk = mo(t, 42.7, 45.2) * (t < 46.4 ? 1 : 0);
    if (q1 > 0) veDuong(b, doan(QL1, 0, QL1.total, st), "#E8EEF2", 11, q1);
    if (ct > 0) veDuong(b, doan(CT, 0, CT.total * 0.6, st), CYAN, 11, ct);
    if (tac > 0) { veDuong(b, doan(QL1, 0, QL1.total, st), RED, 16, tac); for (let i = 0; i < 70; i++) { const d = ((i * 9.1 + t * 5) % QL1.total), p = QL1.at(d), q = QL1.at(d + 3), g = Math.atan2(q[1] - p[1], q[0] - p[0]), w = b.w(p) * 5 * (i % 2 ? 1 : -1); b.dat(oTo(MX[i % 7]), [p[0] - Math.sin(g) * w, p[1] + Math.cos(g) * w], 0.2, g, 9.5 * b.w(p), 34); } }
    // vòng 76 km: nét xám mọc vòng quanh, 17 km sáng vàng
    const v7 = win(t, 25.9, 31.5, 0.4); if (v7 > 0) { const d = V76.total * mo(t, 26.1, 28.6); veDuong(b, doan(V76, 0, Math.max(10, d), st), "#C9D3DA", 9, v7); if (d < V76.total) veDau(b, V76.at(d), WHITE); }
    if (nk > 0) { const op = interpolate(t, [46.0, 46.4], [1, 0], clamp); veDuong(b, doan(NOI, 0, NOI.total * nk, st), GREEN, 18, op); if (nk < 1) veDau(b, NOI.at(NOI.total * nk), GREEN); else veLuong(b, NOI, t, "#EFFFF8", op, 8); if (t > 44.2) veDuong(b, doan(QL1, 0, QL1.total, st), "#E8EEF2", 9, op * mo(t, 44.2, 44.7)); }
    const toi = t < 4.3 ? dMo(t) : t < 8.7 ? D_HLD : t < 21.95 ? Math.max(D0, muot(t)) : D_HLD, theo = t > 8.7 && t < 21.95;
    veDuongCao(b, t, [D0, toi]); veXe(b, t, R.distOf([cam.cx, cam.cy]));
    if (t < 3.7 || (theo && t < 21.7)) { const d = Math.max(20, t < 3.7 ? toi : muot(t)); veDau(b, R.at(d), GOLD, caoTai(b, d) + b.w(R.at(d)) * 3); }
    b.nha(NHA as unknown as [number, Pt[], number][], (KM / 1000) * 1.3, () => 1, 0);
  };
  return <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
    <BanDo3D cam={cam} khung={f0} muMo={[0.96, 3]} nen={[{ src: "cbds_ttlt/z12.jpg", rect: TTLT.lop.z12, lop: 0 }, { src: "cbds_ttlt/z14.jpg", rect: TTLT.lop.z14, lop: 1, mep: 260 }]} o={O3D as unknown as ORieng[]} thuMucO="cbds_vd3b/o3d" moO={moO} dem={0} ve={ve} net={net} />
    {!bare && <>
      {ZONES.flatMap((z) => z.wins.filter((w) => w.name && t > w.a && t < w.b).map((w) => ({ z, w }))).map(({ z, w }) => {
        const a = win(t, w.a + 0.2, w.b, 0.35), q = chieu(cam, cho[z.key] ?? centroid(z.ring)), hw = (w.name!.length * 21 + 56) / 2; if (a <= 0 || q.k <= 0) return null;
        const x = Math.max(SAFE.l + 8 + hw, Math.min(SAFE.r - 8 - hw, q.x)), y = Math.max(600, Math.min(1500, q.y));
        return <div key={z.key + w.a} style={{ position: "absolute", left: 0, top: 0, transform: `translate(${x}px, ${y}px)`, opacity: a }}><div style={{ position: "absolute", transform: "translateX(-50%)", ...GLASS, borderTop: `4px solid ${z.color}`, padding: "10px 24px 12px", fontFamily: F, fontWeight: 700, fontSize: 27, letterSpacing: 2, color: WHITE, textTransform: "uppercase", whiteSpace: "nowrap" }}>{w.name}</div></div>;
      })}
      {LABELS.map((L, i) => {
        const a = interpolate(t, [L.a, L.a + 0.25, L.b - 0.35, L.b], [0, 1, 1, 0], clamp); if (a <= 0) return null;
        const kk = interpolate(t, [L.a, L.a + 0.9], [0, 1], { ...clamp, easing: ease }), h = (c: Cam3) => (L.h ? 17 / c.s : 0), c1 = camVd3b((L.a + L.b) / 2), q1 = chieu(c1, L.at, h(c1)), q = chieu(cam, L.at, h(cam)), wpx = lblW(L.t, L.k), hpx = L.k ? 84 : 62;
        if (q.k <= 0) return null; const right = q1.x + wpx < SAFE.r - 8 ? true : q1.x - wpx > SAFE.l + 8 ? false : q1.x < W / 2, up = !L.down, bx = right ? q.x + wpx / 2 : q.x - wpx / 2, by = up ? q.y - 58 - hpx / 2 : q.y + 58 + hpx / 2, fa = a * inSafe(bx, by + hpx / 2, wpx / 2 + 6, hpx);
        return fa <= 0.01 ? null : <Callout key={i} at={[q.x, q.y]} title={L.t} kicker={L.k} color={L.c} a={fa} k={kk} right={right} upward={up} pin={1} />;
      })}
      <AbsoluteFill style={{ background: "#05080A", opacity: 0.42 * docDim }} />
      {docCur.map((q) => <DocCard key={q.a} d={q} t={t} last />)}
      <ToLich t={t} a={48.2} b={49.5} ngay="26" thang="Tháng 12/2026" at={[540, 975]} rong={600} />
      <ConDau t={t} a={49.0} b={49.5} chu="DỰ KIẾN" at={[540, 1246]} co={70} />
      {chuSan && CUM.map((c, i) => t >= c.tren[0][1] && (i + 1 === CUM.length || t < CUM[i + 1].tren[0][1] + 0.1) ? <CumChu key={i} t={t} ra={i + 1 < CUM.length ? CUM[i + 1].tren[0][1] - 0.28 : undefined} tren={c.tren} khoi={c.khoi} tk={c.tk} co={c.gon ? 128 : 210} manh={c.manh} tm={c.tm} tay={c.tay} tt={c.tt} coTay={c.gon ? 104 : (c.tay ?? "").length > 14 ? 96 : 126} mau={MAU.bac} y={c.gon ? 154 : 160} /> : null)}
      <DayThe t={t} ra={25.6} mau={MAU.bac} y={1450} w={414} h={142} the={[["Quy mô", "4 LÀN CAO TỐC", 22.7], ["Vận tốc thiết kế", "100 KM/H", 24.3]]} />
      <DayThe t={t} ra={46.0} mau={MAU.bac} y={1450} w={414} h={142} the={[["Đường nối dài", "GẦN 6 KM", 43.4], ["Từ Xa lộ Hà Nội", "RA VÀNH ĐAI 3", 44.6]]} />
      {t > 52.5 && <div style={{ position: "absolute", left: 108, top: 1560, width: 864, display: "flex", justifyContent: "center", opacity: prog(t * FPS, 52.8 * FPS, 10) }}><div style={{ fontFamily: F, fontWeight: 800, fontSize: 42, color: WHITE, ...GLASS, padding: "16px 36px" }}>Theo dõi @chuyen..bds</div></div>}
      <div style={{ position: "absolute", left: 108, top: 1712, width: 864, textAlign: "center", fontFamily: F, fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.85)", textShadow: shadow }}>Hình minh họa. Ngày thông xe là dự kiến, chờ thông báo chính thức</div>
      <div data-nosafe style={{ position: "absolute", left: 0, top: 1884, width: W, textAlign: "center", fontFamily: F, fontWeight: 500, fontSize: 17, color: "rgba(255,255,255,0.7)" }}>Nguồn: Tuổi Trẻ, Kiến Thức</div>
      <TiengVd3b sfx={sfx} />
    </>}
  </AbsoluteFill>;
};
