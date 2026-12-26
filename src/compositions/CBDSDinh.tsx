import React from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { CumChu, DayThe, MAU, useChuSan } from "../components/CumChu";
import { BanDo3D, But3D, Cam3, ORieng, chieu, oTo, toaTau } from "../components/BanDo3D";
import { Callout, Cum, GLASS, Pt, doan, herm, huong, inSafe, lblW, mkRoute, prog, shadow, useSafeCheck, win } from "./CBDSMetroTTLT";
import { chayTau, veTuyen } from "./CBDS3Metro";
import HINH from "./CBDSDinhHinh.json";
import O3D from "./CBDSDinhO3D.json";

/**
 * Chuyện BĐS: "Nhà bạn có dính metro Thủ Dầu Một không?" (dọc 1080×1920). Kịch bản: docs/kich-ban/18-nha-ban-co-dinh-khong.md.
 * Hai cảnh 3D thay nhau: "thửa đất" (hình minh họa, đơn vị mét, mặt đất vẽ bằng tools/dinh-metro/mat-dat.py) và bản đồ vệ tinh (px z14, góc trên trái 106.52 / 11.10).
 * Xuất phải có --gl=swangle; ô ảnh nét: python3 tools/tai-o-3d.py public/cbds_dinh/tuyen.json public/cbds_dinh/o3d. Mốc là giây thật của voice.wav.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", WHITE = "#fff", RED = "#FF4D45", GREEN = "#34E3A6", CAM = "#FF9D42";
const FPS = 30, W = 1080, SAFE = { l: 108, r: 972 }, HET = 69.15;
export const CBDS_DINH_FRAMES = Math.round((HET + 1.2) * FPS);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1), inout = Easing.bezier(0.45, 0, 0.55, 1);
const P = (L: unknown) => L as Pt[];
const mo = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: inout });
const k = (t: number, x: number, y: number, s: number, tilt: number, head: number) => [t, x, y, Math.log(s), tilt, head];
const quayTheo = (K: number[][], t: number): Cam3 => { const [cx, cy, ls, tilt, head] = herm(K, t); return { cx, cy, s: Math.exp(ls), tilt: Math.max(1, Math.min(50, tilt)), head }; };

/* ================= cảnh 1: năm thửa đất (đơn vị mét) ================= */
const THUA_A = 7.55, THUA_B: [number, number] = [49.6, 59.3];
export const laThua = (t: number) => t < THUA_A || (t >= THUA_B[0] && t < THUA_B[1]);
const CAT = -8; // dải metro lấn vào tới y = -8
type Thua = { x0: number; x1: number; sau: number; cao: number; mau: string; mai: string };
const THUA: Thua[] = [
  { x0: -23.5, x1: -14.6, sau: -21, cao: 10.5, mau: "#F3E7D2", mai: "#B4553C" },
  { x0: -14.1, x1: -5.2, sau: -21, cao: 7.2, mau: "#DCE8EE", mai: "#8E979E" },
  { x0: -4.7, x1: 4.7, sau: -21, cao: 13.6, mau: "#FFF6E4", mai: "#A8482F" },
  { x0: 5.2, x1: 14.1, sau: -21, cao: 9.2, mau: "#E9DECB", mai: "#6F7C86" },
  { x0: 14.6, x1: 23.5, sau: -8, cao: 7.0, mau: "#F0D9C6", mai: "#BB6246" },
];
const hcn = (a: number, b: number, c: number, d: number): Pt[] => [[a, b], [c, b], [c, d], [a, d]];
// nhà hàng xóm, đặt cố định theo số giả ngẫu nhiên
const ngau = (i: number) => { const x = Math.sin(i * 91.7 + 4.3) * 43758.5453; return x - Math.floor(x); };
const HX: { r: Pt[]; h: number; m: string; n: string }[] = [];
([[-47, -28], [-72, -53], [27, 46], [54, 72]] as [number, number][]).forEach(([y0, y1], h) => { for (let x = -78, i = 0; x < 74; i++) { const w = 7 + ngau(i + h * 40) * 6, q = i + h * 40; HX.push({ r: hcn(x + 0.4, y0 + ngau(q + 9) * 3, x + w - 0.4, y1 - ngau(q + 5) * 3), h: 5 + ngau(q + 2) * 9, m: ["#EFE6D6", "#DDE5E8", "#F4EEE2", "#E3D5C2"][q % 4], n: ["#A9523B", "#87919A", "#B8674B", "#76828B"][(q * 3) % 4] }); x += w; } });
[-1, 1].forEach((s) => { for (let i = 0; i < 6; i++) { const a = 24.5 + i * 9.2; HX.push({ r: hcn(s > 0 ? a : -a - 8.6, -20 + ngau(i + 300) * 2, s > 0 ? a + 8.6 : -a, -1.5), h: 6 + ngau(i * 3 + s + 400) * 7, m: ["#EFE6D6", "#DDE5E8", "#F4EEE2"][i % 3], n: ["#A9523B", "#87919A", "#B8674B"][(i + (s > 0 ? 1 : 0)) % 3] }); } });
// phần đất sau lưng thửa số 5 là nhà khác
HX.push({ r: hcn(15, -20.8, 23.2, -14.5), h: 3.4, m: "#E6E9E4", n: "#7D8891" });
const KA = [k(-0.5, 2, 1, 16.2, 22, -10), k(1.6, 1, 2, 17.2, 30, -5), k(3.4, 0, 0, 18.2, 24, 0), k(5.0, 0, -3, 18.6, 18, 0), k(7.7, 0, -5, 19.4, 28, 6)];
const KB = [k(49.5, -1, -6, 21, 40, 10), k(51.9, 0, -9, 31, 40, 6), k(53.6, 0, -11, 36, 26, 0), k(56.2, 0, -11, 35, 24, -2), k(59.4, 0, -9, 29, 40, -8)];
export const camThua = (t: number) => quayTheo(t < 20 ? KA : KB, t);
const quet = (t: number) => (t > 20 ? 1 : mo(t, 0.75, 2.35)); // dải metro quét từ trái sang phải
const nhaMau = (b: But3D, r: Pt[], h: number, m: string, n: string, q = 1) => { if (h * q < 0.2) return; b.nha([[h * q, r, 0]], 1, () => 1, 0, m); b.nha([[h * q + 0.45, r.map(([x, y]): Pt => [x + (x < (r[0][0] + r[1][0]) / 2 ? -0.3 : 0.3), y]), h * q]], 1, () => 1, 0, n); };
const veThua = (t: number) => (b: But3D) => {
  const u = quet(t), xq = -80 + 160 * u, B = t > 20, het = B ? mo(t, 57.0, 57.9) : 0;
  HX.forEach((q) => nhaMau(b, q.r, q.h, q.m, q.n));
  // xe chạy dưới đường
  for (let i = 0; i < 12; i++) { const di = i % 2 === 0, y = di ? [7.6, 4.9][(i >> 1) % 2] : [18.4, 21.1][(i >> 1) % 2], v = 9 + ngau(i) * 4, x = ((((i * 27 + t * v) % 160) + 160) % 160) - 80; b.dat(oTo(["#E8ECEE", "#C8372D", "#22303B", "#D9A441", "#3E6C9A"][i % 5]), [di ? -x : x, y], 0, di ? Math.PI : 0, 4.3, 33); }
  // dải đất metro cần
  if (u > 0) { const nhip = 0.32 + 0.05 * Math.sin(t * 4); b.vung(hcn(-80, CAT, xq, 0.2), RED, nhip + 0.12); b.dai([[-80, CAT], [xq, CAT]], { px: 6, color: RED, op: 1, z: 25 }); b.dai([[-80, CAT], [xq, CAT]], { px: 26, color: RED, op: 0.6, cong: true, z: 24 }); if (u < 1) b.dai([[xq, CAT], [xq, 13]], { px: 34, color: "#FFD0C8", op: 0.9, cong: true, z: 26 }); }
  THUA.forEach((q, i) => {
    const qua = mo(xq, q.x0 - 1, q.x1 + 1), so5 = i === 4, giua = i === 2, sang = B ? (giua ? 1 : 0.15) : 1, matThem = giua ? het : 0;
    // ranh thửa
    const R = hcn(q.x0, q.sau, q.x1, 0); b.dai([...R, R[0]], { px: 4.5, color: WHITE, op: 0.95 * sang, z: 26 });
    if (!so5) { const L = mo(t, B ? 51.9 : 6.2, B ? 52.4 : 6.8) * sang * qua; if (L > 0) { const G = hcn(q.x0, q.sau, q.x1, CAT), m = matThem > 0 ? GOLD : GREEN; b.vung(G, m, (0.34 + 0.08 * Math.sin(t * 5)) * L); b.dai([...G, G[0]], { px: 7, color: m, op: L, z: 27 }); b.dai([...G, G[0]], { px: 30, color: m, op: 0.6 * L, cong: true, z: 26 }); } }
    // nhà: phần nằm trong dải bị cắt đi
    const truoc = -1.4 + (CAT - 0.6 + 1.4) * qua; if (so5) nhaMau(b, hcn(q.x0 + 0.6, q.sau + 0.5, q.x1 - 0.6, -1.4), q.cao, q.mau, q.mai, 1 - qua); else nhaMau(b, hcn(q.x0 + 0.6, q.sau + 1, q.x1 - 0.6, truoc), q.cao * (B && giua ? interpolate(t, [51.7, 52.5], [1, 0.12], clamp) : 1), q.mau, q.mai, 1 - matThem);
  });
  // cầu cạn và tàu ở giữa đường
  if (u > 0) {
    const L: Pt[] = []; for (let x = -80; x <= xq; x += 4) L.push([x, 13]);
    if (L.length > 1) b.cau(L, L.map(() => 8.5), { px: 8.6 * b.cam.s, color: GOLD, op: 1, nhip: 24, that: 0.75 });
    const d = B ? ((t - 49) * 17) % 230 - 40 : (t - 2.1) * 26 - 40; for (let i = 0; i < 4; i++) { const x = d - i * 15.6; if (x > -78 && x < Math.min(xq, 78)) b.dat(toaTau(i === 0 || i === 3, false, 0, i === 3), [-80 + ((x + 80) % 160), 14.8], 8.7, i === 3 ? Math.PI : 0, 15, 36); }
  }
};
export const TheThua: React.FC<{ t: number; cam: Cam3 }> = ({ t, cam }) => <>{t < 20 && THUA.map((q, i) => {
  const a = i === 4 ? 3.15 : 3.84 + i * 0.13, op = win(t, a, 7.5, 0.22); if (op <= 0) return null; const p = chieu(cam, [(q.x0 + q.x1) / 2, i === 4 ? -4 : -14], i === 4 ? 0 : q.cao + 1);
  return <div key={i} style={{ position: "absolute", left: Math.max(196, Math.min(884, p.x)), top: p.y, opacity: op, transform: `translate(-50%, ${-50 + (1 - Math.min(1, op)) * 30}%)`, background: i === 4 ? RED : GREEN, padding: "6px 12px 9px", boxShadow: "0 8px 22px rgba(0,0,0,.55)", fontFamily: F, fontWeight: 800, fontSize: 27, lineHeight: 1.12, textAlign: "center", whiteSpace: "nowrap", color: i === 4 ? WHITE : "#06211A" }}>{i === 4 ? <>Mất<br />hết</> : <>Mất<br />một phần</>}</div>;
})}
{(() => { const op = win(t, 52.7, 57.0, 0.3); if (op <= 0) return null; const p = chieu(cam, [0, (THUA[2].sau + CAT) / 2], 1.6), z = 1 + 0.05 * Math.sin(t * 5); return <div style={{ position: "absolute", left: p.x, top: p.y, opacity: op, transform: `translate(-50%,-50%) scale(${z})`, fontFamily: F, fontWeight: 800, fontSize: 104, color: WHITE, whiteSpace: "nowrap", textShadow: shadow }}>? m²</div>; })()}
{([[52.0, 57.0, -14.5, "Phần còn lại", GREEN, "#06211A"], [50.0, 59.0, -4, "Phần metro lấy", RED, WHITE], [57.5, 59.2, -14.5, "Thu hồi luôn", GOLD, "#231A00"]] as [number, number, number, string, string, string][]).map(([a, b, y, c, m, chu]) => { const op = win(t, a, b, 0.25); if (op <= 0) return null; const p = chieu(cam, [4.7, y]); return <div key={c} style={{ position: "absolute", left: Math.min(p.x + 18, 972 - 262), top: p.y, opacity: op, transform: "translateY(-50%)", background: m, color: chu, padding: "8px 16px 11px", fontFamily: F, fontWeight: 800, fontSize: 32, whiteSpace: "nowrap", boxShadow: "0 8px 22px rgba(0,0,0,.55)" }}>{c}</div>; })}</>;

/* ================= cảnh 2: bản đồ vệ tinh ================= */
const Z12 = [-3728.3, -3563.7, 11884, 13048];
const M2 = mkRoute([...P(HINH.m2cao), ...P(HINH.m2ngam).slice(1)]), D2 = mkRoute(P(HINH.m2cao)).total;
const D_PNT = [M2.distOf([1823, 1024]), M2.distOf([1583.5, 1249])], D_DL = [M2.distOf([1597.5, 1258]), M2.distOf([1899.4, 1586.7])];
const DLBD = doan(M2, D_DL[0], D_DL[1], 4), PNT = P(HINH.pnt), PNT_M = doan(M2, D_PNT[0], D_PNT[1], 4);
type Duong = { key: string; ten: string; phu?: string; L: Pt[][]; c: string; a: number; den: number; sang?: [number, number][]; nhan: [Pt, number, number, boolean?]; dut?: boolean };
const DUONG: Duong[] = [
  { key: "yer", ten: "Bác sĩ Yersin", L: [P(HINH.yersin)], c: GOLD, a: 11.7, den: 22.9, nhan: [[1613, 1396], 11.8, 14.0] },
  { key: "tqd", ten: "Thích Quảng Đức", L: HINH.tqd.map(P), c: GOLD, a: 12.45, den: 22.9, nhan: [[1660, 1444], 12.5, 14.4, true] },
  { key: "lhp", ten: "Lê Hồng Phong", L: [P(HINH.lhp)], c: CAM, a: 14.9, den: 22.9, nhan: [[1760, 1690], 14.95, 18.2, true] },
  { key: "ngt", ten: "Ngô Gia Tự", L: [P(HINH.ngt)], c: CAM, a: 15.6, den: 22.9, nhan: [[1690, 1498], 15.65, 18.2, true] },
  { key: "dl", ten: "Đại lộ Bình Dương", L: [DLBD], c: CAM, a: 16.2, den: 22.9, nhan: [[1668, 1300], 16.25, 18.2] },
  { key: "pnt", ten: "Phạm Ngọc Thạch", L: [PNT], c: CYAN, a: 23.5, den: 31.9, sang: [[30.05, 30.75]], nhan: [[1700, 1138], 23.6, 26.6] },
  { key: "dl2", ten: "Đại lộ Bình Dương", L: [DLBD], c: CYAN, a: 30.7, den: 31.9, nhan: [[1730, 1455], 30.72, 31.9] },
  { key: "n1", ten: "Nguyễn Chí Thanh", phu: "Thủ Dầu Một cũ", L: [P(HINH.nct1)], c: CAM, a: 32.2, den: 38.9, nhan: [[1430, 1060], 32.3, 38.7], dut: true },
  { key: "n2", ten: "Nguyễn Chí Thanh", phu: "Thuận An cũ", L: HINH.nct2.map(P), c: CAM, a: 32.4, den: 38.9, nhan: [[2000, 1990], 32.6, 38.7, true], dut: true },
  { key: "d22", ten: "Đường 22 tháng 12", phu: "Thuận An cũ", L: HINH.d22.map(P), c: CYAN, a: 33.0, den: 38.9, nhan: [[2330, 1772], 33.1, 38.7], dut: true },
];
const VUNG: { r: Pt[]; c: string; a: number; b: number; ten: string }[] = [
  { r: P(HINH.tdm), c: GOLD, a: 18.5, b: 22.9, ten: "PHƯỜNG THỦ DẦU MỘT" },
  { r: P(HINH.pl), c: CYAN, a: 27.3, b: 31.9, ten: "PHƯỜNG PHÚ LỢI" },
];
const KEYS = [
  k(7.4, 1760, 1480, 0.78, 8, 0), k(9.2, 1740, 1440, 0.86, 14, -3), k(10.9, 1690, 1420, 1.3, 26, -3),
  k(12.0, 1620, 1398, 3.3, 40, -8), k(13.2, 1672, 1440, 2.9, 40, 4), k(14.3, 1700, 1440, 2.2, 28, 3), k(16.4, 1745, 1500, 1.62, 8, 0), k(17.9, 1745, 1510, 1.6, 5, 0),
  k(19.6, 1640, 1545, 1.22, 6, 0), k(21.2, 1640, 1545, 1.25, 12, 0), k(22.7, 1700, 1400, 1.5, 20, 4),
  k(23.9, 1745, 1105, 2.7, 40, 10), k(25.6, 1685, 1155, 3.0, 43, 14), k(26.9, 1655, 1185, 2.6, 34, 8),
  k(28.2, 1812, 1330, 1.16, 6, 0), k(29.7, 1812, 1330, 1.18, 6, 0), k(31.5, 1770, 1320, 1.32, 22, -4),
  k(33.0, 1906, 1500, 0.64, 4, 0), k(36.2, 1906, 1500, 0.645, 5, 0), k(38.6, 1890, 1480, 0.67, 18, -4),
  k(40.5, 1720, 1400, 1.25, 30, -6), k(45.0, 1800, 1520, 1.35, 34, 2), k(49.7, 1900, 1590, 1.45, 34, 8),
  k(59.2, 1740, 1390, 1.55, 42, -10), k(61.2, 2080, 1720, 1.15, 40, 4), k(63.0, 2215, 2060, 0.8, 26, 4), k(65.4, 2070, 2360, 0.4, 5, 0), k(68.2, 2080, 2380, 0.385, 6, 0), k(HET + 1.2, 2080, 2360, 0.4, 16, 4),
];
export const camMap = (t: number) => quayTheo(KEYS, t);
const veMap = (t: number) => (b: But3D) => {
  const s = b.cam.s, buoc = Math.max(3, 5 / s);
  VUNG.forEach((v) => { const op = win(t, v.a, v.b, 0.4); if (op <= 0) return; const u = mo(t, v.a, v.a + 1.1), R = [...v.r, v.r[0]]; b.vung(v.r, v.c, (0.14 + 0.03 * Math.sin(t * 4)) * op * u); const L = R.slice(0, Math.max(2, Math.ceil(R.length * u))); b.dai(L, { px: 18, color: v.c, op: 0.45 * op, cong: true, z: 13 }); b.dai(L, { px: 3.2, color: v.c, op, z: 13 }); });
  // tuyến metro
  const chinh = Math.max(win(t, 23.0, 31.9, 0.5), t > 59 ? 1 : 0), op = 0.55 + 0.45 * chinh, px = 9 + 2 * chinh;
  veTuyen(b, doan(M2, 0, D2, buoc), GOLD, px, op, chinh * 0.6, false, t); veTuyen(b, doan(M2, D2, M2.total, buoc), GOLD, px, op, chinh * 0.6, true, t);
  DUONG.forEach((d) => {
    const o = win(t, d.a, d.den, 0.3); if (o <= 0) return; const n = Math.max(0, ...(d.sang ?? []).map(([x, y]) => win(t, x, y, 0.2))), u = mo(t, d.a, d.a + 0.75);
    d.L.forEach((L0) => { const r = mkRoute(L0), L = doan(r, 0, r.total * u, buoc); if (L.length < 2) return;
      b.dai(L, { px: 44 + 26 * n, color: d.c, op: 0.55 * o, cong: true, z: 26 }); b.dai(L, { px: 17, color: "#05090B", op: 0.6 * o, z: 27 }); b.dai(L, { px: 11, color: d.dut ? d.c : WHITE, op: o, z: 28, ...(d.dut ? { dash: [15 / s, 11 / s, 0] as [number, number, number] } : {}) }); if (!d.dut) b.dai(L, { px: 7, color: d.c, op: o, z: 29 });
      if (u < 1) { const p = r.at(r.total * u); b.quang(p, 50 * b.w(p), d.c, 0.9, 0.1, false, 41); } });
  });
  // tàu chạy giữa đường Phạm Ngọc Thạch
  if (t > 23.4 && t < 27.6) chayTau(b, M2, interpolate(t, [23.4, 27.6], [D_PNT[0] + 40, D_PNT[1] - 10], clamp), false, 74);
  if (t > 59) [0, 1].forEach((i) => chayTau(b, M2, interpolate(t, [59, 65], [D_DL[0] + 90 + i * 420, D_DL[0] + 760 + i * 620], clamp), false, 60));
  // điểm rơi của bình luận
  BL.forEach((q) => { const o = win(t, q.b + 0.45, 11.9, 0.25); if (o > 0) { const p = q.at, w = b.w(p), v = ((t - q.b) % 1 + 1) % 1; b.quang(p, 26 * w, CYAN, o, 0.1, false, 40); b.quang(p, (20 + 60 * v) * w, CYAN, o * (1 - v), 0.1, true, 40); } });
};
const PHU: Pt[][] = [doan(M2, 0, M2.distOf([2231, 2352]), 12), P(HINH.yersin), ...HINH.tqd.map(P), P(HINH.ngt), P(HINH.lhp), PNT].filter((L) => L.length > 1), PHU_R = PHU.map((L) => mkRoute(L));
const nho = new Map<string, number>();
const moO = (x: number, y: number, z: number) => { const c = `${z}_${x}_${y}`; let v = nho.get(c); if (v === undefined) { const d = Math.min(...PHU_R.map((r) => { const p = r.at(r.distOf([x, y])); return Math.hypot(p[0] - x, p[1] - y); })); v = Math.max(0, Math.min(1, z >= 17 ? (46 - d) / 26 : (185 - d) / 70)); nho.set(c, v); } return v; };

/* ---------- bình luận thật dưới video trước (không hiện tên người viết) ---------- */
const BL: { c: string; x: number; y: number; a: number; b: number; at: Pt }[] = [
  { c: "Nhà mình ở hẻm đường Yersin có dính không bạn?", x: 108, y: 520, a: 7.75, b: 9.5, at: [1613, 1396] },
  { c: "Đường Thích Quảng Đức có biết khu vực nào giải tỏa?", x: 252, y: 706, a: 8.05, b: 9.7, at: [1660, 1444] },
  { c: "Phạm Ngọc Thạch đi ngang giữa con lươn nên ko dính", x: 108, y: 892, a: 8.35, b: 9.9, at: [1700, 1138] },
  { c: "Đường Nguyễn Chí Thanh, phường Phú An", x: 252, y: 1078, a: 8.65, b: 10.1, at: [1430, 1060] },
  { c: "Đường 22/12 Thuận Giao", x: 108, y: 1264, a: 8.9, b: 10.3, at: [2330, 1790] },
];
const The: React.FC<{ c: string; w?: number }> = ({ c, w = 720 }) => <div style={{ width: w, boxSizing: "border-box", background: "#F7F9FA", borderLeft: `9px solid ${CYAN}`, padding: "18px 26px 22px", boxShadow: "0 16px 40px rgba(0,0,0,.55)", fontFamily: F }}><div style={{ fontWeight: 600, fontSize: 23, color: "#5C6B75" }}>Bình luận của người xem (rút gọn)</div><div style={{ fontWeight: 700, fontSize: 36, lineHeight: 1.22, color: "#10181D", marginTop: 4 }}>{c}</div></div>;
const BinhLuan: React.FC<{ t: number; cam: Cam3 }> = ({ t, cam }) => <>
  {BL.map((q) => { if (t < q.a || t > q.b + 0.55) return null; const v = interpolate(t, [q.a, q.a + 0.4], [0, 1], { ...clamp, easing: ease }), u = interpolate(t, [q.b, q.b + 0.55], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) }), p = chieu(cam, q.at), cx = q.x + 360, cy = q.y + 85, z = 1 - 0.93 * u;
    return <div key={q.c} data-nosafe={u > 0 ? true : undefined} style={{ position: "absolute", left: 0, top: 0, opacity: v * (1 - Math.max(0, u - 0.7) / 0.3), transform: `translate(${cx + (p.x - cx) * u - 360}px, ${cy + (p.y - cy) * u - 85 + (1 - v) * 70}px) scale(${z})`, transformOrigin: "360px 85px" }}><The c={q.c} /></div>; })}
  {(() => { const o = win(t, 24.4, 27.5, 0.3); if (o <= 0) return null; const g = interpolate(t, [26.85, 27.15], [0, 1], { ...clamp, easing: ease }); return <div style={{ position: "absolute", left: 108, top: 1430, opacity: o }}><The c={"“Phạm Ngọc Thạch đi ngang giữa con lươn nên ko dính”"} w={864} />{g > 0 && <div style={{ position: "absolute", right: 84, top: -34, background: RED, color: WHITE, fontFamily: F, fontWeight: 800, fontSize: 38, padding: "8px 22px 12px", opacity: g, transform: `scale(${2 - g}) rotate(-4deg)`, boxShadow: "0 10px 26px rgba(0,0,0,.5)" }}>Chưa chắc</div>}</div>; })()}
</>;

/* ---------- trích báo ---------- */
type Trich = { src: "a" | "b" | "c"; a: number; b: number; tm: number; tag: string };
export const TRICH: Trich[] = [
  { src: "a", a: 20.55, b: 22.95, tm: 21.7, tag: "Sài Gòn Giải Phóng, 25/12/2026" },
  { src: "b", a: 28.1, b: 29.95, tm: 28.6, tag: "Sài Gòn Giải Phóng, 20/11/2026" },
  { src: "c", a: 50.2, b: 51.95, tm: 50.75, tag: "Sài Gòn Giải Phóng, 20/11/2026" },
];
const DO = HINH.trich;
const TheTrich: React.FC<{ q: Trich; t: number }> = ({ q, t }) => {
  if (t < q.a || t > q.b) return null; const d = DO[q.src], w = 864, v = interpolate(t, [q.a, q.a + 0.4], [0, 1], { ...clamp, easing: ease }), r = interpolate(t, [q.b - 0.3, q.b], [0, 1], { ...clamp, easing: inout }), h = w * d.ar + 58;
  return <div data-nosafe={v < 0.97 ? true : undefined} style={{ position: "absolute", left: 108, top: Math.max(520, 1000 - h / 2), width: w, height: h, background: "#fff", boxShadow: "0 22px 60px rgba(0,0,0,.65)", opacity: 1 - r, transform: `translateY(${(1 - v) * 1200 - r * 120}px) rotate(${(1 - v) * 3 - 0.5}deg)` }}>
    <Img src={staticFile(`cbds_dinh/doc/${q.src}.jpg`)} style={{ width: w, height: w * d.ar, display: "block", maxWidth: "none" }} />
    {d.m.map((m, i) => { const n = d.m.length, g = interpolate(t, [q.tm + (i / n) * 0.45, q.tm + ((i + 1) / n) * 0.45], [0, 1], clamp); return g <= 0 ? null : <div key={i} style={{ position: "absolute", left: m[0] * w - 4, top: m[1] * w, width: ((m[2] - m[0]) * w + 8) * g, height: (m[3] - m[1]) * w, background: "rgba(255,205,20,.5)" }} />; })}
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 58, lineHeight: "56px", padding: "0 48px", background: "#0D1518", fontFamily: F, fontWeight: 600, fontSize: 25, color: WHITE }}>Trích báo {q.tag}</div>
  </div>;
};

/* ---------- tờ thông báo mẫu ---------- */
const DongGiay: React.FC<{ a: string; b: string; sang: number }> = ({ a, b, sang }) => <div style={{ display: "flex", alignItems: "center", gap: 16, height: 74, position: "relative" }}><div style={{ position: "absolute", left: -18, right: -18, top: 4, bottom: 4, background: "rgba(255,205,20,.55)", transformOrigin: "left", transform: `scaleX(${sang})` }} /><span style={{ position: "relative", fontWeight: 600, fontSize: 33 }}>{a}</span><span style={{ position: "relative", flex: 1, borderBottom: "3px dotted #8B959B", height: 40 }} /><span style={{ position: "relative", fontWeight: 800, fontSize: 33 }}>{b}</span></div>;
const Giay: React.FC<{ t: number }> = ({ t }) => {
  const v = interpolate(t, [40.5, 41.1], [0, 1], { ...clamp, easing: ease }), r = interpolate(t, [49.42, 49.6], [0, 1], { ...clamp, easing: inout }); if (v <= 0 || r >= 1) return null; const g = (a: number) => interpolate(t, [a, a + 0.35], [0, 1], { ...clamp, easing: ease }), p = interpolate(t, [44.7, 45.6], [0, 94], { ...clamp, easing: ease }), bar = prog(t * FPS, 43.5 * FPS, 10) * (1 - prog(t * FPS, 46.0 * FPS, 8));
  return <>
    <div data-nosafe={v < 0.97 ? true : undefined} style={{ position: "absolute", left: 160, top: 545, width: 760, height: 790, background: "linear-gradient(170deg,#FFFFFF,#F1F0EA)", boxShadow: "0 30px 80px rgba(0,0,0,.65)", opacity: 1 - r, transform: `perspective(2200px) translateY(${(1 - v) * 1300 - r * 90}px) rotateX(${interpolate(t, [40.5, 49.6], [13, 3], clamp)}deg) rotateZ(${interpolate(t, [40.5, 49.6], [-3, 0.6], clamp)}deg)`, padding: "44px 60px", boxSizing: "border-box", fontFamily: F, color: "#141C20" }}>
      <div style={{ display: "inline-block", background: "#0D1518", color: WHITE, fontWeight: 700, fontSize: 25, padding: "5px 16px 8px" }}>Mẫu minh họa</div>
      <div style={{ fontWeight: 800, fontSize: 50, lineHeight: 1.15, margin: "26px 0 22px", letterSpacing: -1 }}>THÔNG BÁO<br />THU HỒI ĐẤT</div>
      <DongGiay a="Người sử dụng đất" b="" sang={0} /><DongGiay a="Tờ bản đồ số" b="?" sang={g(48.5)} /><DongGiay a="Thửa đất số" b="?" sang={g(48.95)} /><DongGiay a="Diện tích thu hồi" b="? m²" sang={0} />
      {[0.94, 0.86, 0.6].map((x) => <div key={x} style={{ height: 12, width: `${x * 100}%`, background: "#D5D8D8", marginTop: 20 }} />)}
    </div>
    {bar > 0 && <div style={{ position: "absolute", left: 108, top: 1420, width: 864, boxSizing: "border-box", ...GLASS, padding: "22px 32px 28px", opacity: bar, fontFamily: F, color: WHITE }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}><span style={{ fontWeight: 600, fontSize: 30 }}>Đã ban hành thông báo thu hồi đất</span><span style={{ fontWeight: 800, fontSize: 58, color: GOLD }}>≈ {Math.round(p)}%</span></div>
      <div style={{ height: 26, marginTop: 10, background: "rgba(255,255,255,.16)" }}><div style={{ height: "100%", width: `${p}%`, background: "linear-gradient(90deg,#B98A1C,#F4C542 70%,#FFE9A6)" }} /></div>
      <div style={{ fontWeight: 500, fontSize: 24, marginTop: 12, color: "rgba(255,255,255,.85)" }}>Metro số 2, khu vực Bình Dương cũ, tính tới 6/12/2026</div>
    </div>}
  </>;
};

/* ---------- chữ ---------- */
const CUM: Cum[] = [
  { tren: [["Cứ 5 trường hợp", -2], ["dính metro,", -2]], khoi: "4 MẤT 1 PHẦN", tk: -1.2, manh: "không", tm: 3.0, tay: "mất hết đất", tt: 3.2 },
  { tren: [["Vậy", 4.88], ["nhà bạn", 5.0]], khoi: "CÓ DÍNH KHÔNG?", tk: 5.34, manh: "phần đất", tm: 6.3, tay: "còn lại?", tt: 6.6 },
  { tren: [["Bạn hỏi", 7.72], ["từng con đường", 8.46]], khoi: "TRẢ LỜI LUÔN", tk: 10.5 },
  { tren: [["Yersin,", 11.8], ["Thích Quảng Đức", 12.42]], khoi: "CÓ DÍNH", tk: 13.36 },
  { tren: [["5 đường này", 14.0], ["đã có giá", 17.12]], khoi: "BỒI THƯỜNG", tk: 17.5, manh: "bản", tm: 17.8, tay: "dự thảo", tt: 17.95 },
  { tren: [["Không phải", 18.76], ["nhà nào", 19.14]], khoi: "CŨNG DÍNH", tk: 19.74 },
  { tren: [["Cả phường Thủ Dầu Một", 20.4], ["khoảng", 21.36]], khoi: "274 TRƯỜNG HỢP", tk: 21.68 },
  { tren: [["Còn đường", 23.0]], khoi: "PHẠM NGỌC THẠCH", tk: 23.5 },
  { tren: [["Tàu chạy giữa đường,", 24.84], ["không dính?", 26.1]], khoi: "CHƯA CHẮC", tk: 26.78 },
  { tren: [["Phường Phú Lợi", 27.5], ["có gần", 28.16]], khoi: "150 TRƯỜNG HỢP", tk: 28.6, manh: "nằm quanh", tm: 29.72, tay: "2 đường này", tt: 30.1 },
  { tren: [["Nguyễn Chí Thanh,", 32.26], ["22 tháng 12", 33.06]], khoi: "CHƯA THẤY TÊN", tk: 34.66, manh: "trong", tm: 35.3, tay: "tài liệu", tt: 35.8 },
  { tren: [["Chưa thấy tên", 36.88], ["không có nghĩa là", 37.28]], khoi: "CHẮC CHẮN THOÁT", tk: 37.82 },
  { tren: [["Muốn biết chắc,", 38.9], ["hỏi đúng 1 tờ giấy", 39.78]], khoi: "THÔNG BÁO", tk: 40.96, manh: "thu hồi", tm: 41.32, tay: "đất", tt: 41.62 },
  { tren: [["Đoạn Bình Dương cũ", 43.52], ["đã ban hành", 44.52]], khoi: "KHOẢNG 94%", tk: 44.95 },
  { tren: [["Chưa nhận được?", 46.14], ["Cầm sổ", 47.18]], khoi: "RA PHƯỜNG HỎI", tk: 47.5, manh: "dò số tờ,", tm: 48.4, tay: "số thửa", tt: 49.0 },
  { tren: [["Nếu dính,", 50.14], ["nhớ hỏi thêm", 50.8]], khoi: "PHẦN CÒN LẠI", tk: 51.92, manh: "rộng", tm: 52.78, tay: "bao nhiêu?", tt: 53.04 },
  { tren: [["Quá nhỏ,", 54.22], ["bạn đồng ý:", 55.84]], khoi: "THU HỒI LUÔN", tk: 57.08, manh: "có", tm: 58.16, tay: "bồi thường", tt: 58.36 },
  { tren: [["Nhà ai", 59.54], ["dọc Quốc lộ 13?", 59.86]], khoi: "GỬI CHO HỌ", tk: 60.8, manh: "video", tm: 61.12, tay: "này", tt: 61.3 },
  { tren: [["Chưa thấy", 62.14], ["đường nhà mình?", 62.44]], khoi: "GHI TÊN ĐƯỜNG", tk: 63.3, manh: "và", tm: 63.98, tay: "tên phường", tt: 64.16 },
  { tren: [["Theo dõi kênh", 66.1], ["có tin mới là báo", 66.35]], khoi: "CHUYỆN BĐS", tk: 66.6 },
];
const NHO = 0.3;
const Tieng: React.FC<{ q: number; f: string; v: number; d?: number }> = ({ q, f, v, d = 40 }) => <Sequence from={Math.max(0, Math.round(q * FPS))} durationInFrames={d}><Audio src={staticFile(`audio/${f}.wav`)} volume={v * NHO} /></Sequence>;
export const TiengDinh: React.FC<{ sfx?: boolean }> = ({ sfx = true }) => <>
  <Audio src={staticFile("cbds_dinh/voice.wav")} />
  {sfx && <>
    <Tieng q={0} f="cs_cut/hit" v={0.6} /><Tieng q={0.75} f="cs_cut/cam_air" v={0.6} d={50} />
    {CUM.filter((c) => c.tk > 0).map((c) => <Tieng key={c.tk} q={c.tk} f="cs_cut/snap" v={0.5} d={20} />)}
    {[THUA_A, 11.1, 22.9, 31.8, THUA_B[0], THUA_B[1]].map((q) => <Tieng key={"s" + q} q={q - 0.12} f="cs_cut/swoosh" v={0.6} />)}
    {[3.15, 3.84, 3.97, 4.1, 4.23, ...BL.map((q) => q.a), ...DUONG.map((d) => d.nhan[1])].map((q, i) => <Tieng key={"t" + i} q={q} f="cs_cut/tap" v={0.42} d={12} />)}
    {[...TRICH.map((d) => d.a), 40.5].map((q) => <Tieng key={"d" + q} q={q} f="cs_foley/paper_slide" v={0.7} />)}
    {[...TRICH.map((d) => d.tm), 48.5, 48.95].map((q) => <Tieng key={"m" + q} q={q} f="cs_foley/pencil" v={0.45} d={14} />)}
    <Tieng q={26.9} f="cs_foley/desk_thock" v={0.7} />
  </>}
</>;

export const CBDSDinh: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; at?: number; quay?: Cam3; net?: number }> = ({ safeCheck = false, sfx = true, bare = false, at, quay, net }) => {
  const f0 = useCurrentFrame(), t = (at ?? f0) / FPS, chuSan = useChuSan(); useSafeCheck(safeCheck, f0);
  const thua = laThua(t), cam = quay ?? (thua ? camThua(t) : camMap(t)), toi = Math.max(0, ...TRICH.map((q) => win(t, q.a, q.b, 0.3) * 0.45), win(t, 40.4, 49.6, 0.4) * 0.5);
  return <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
    <BanDo3D cam={cam} khung={f0} muMo={thua ? [0.9, 2.2] : [0.96, 3]} dem={0} net={net}
      nen={thua ? [{ src: "cbds_dinh/dat.jpg", rect: [-80, -80, 160, 160], lop: 0 }] : [{ src: "cbds_7da/z12.jpg", rect: Z12, lop: 0 }, { src: "cbds_7da/z14.jpg", rect: [0, 0, 4427, 5931], lop: 1, mep: 260 }]}
      o={(!thua && cam.s > 0.6 ? O3D : []) as unknown as ORieng[]} thuMucO="cbds_dinh/o3d" moO={moO} ve={thua ? veThua(t) : veMap(t)} />
    {!bare && <>
      {thua && <TheThua t={t} cam={cam} />}
      {!thua && VUNG.map((z) => { const a = win(t, z.a + 0.4, z.b, 0.3) * (1 - Math.max(0, ...TRICH.map((q) => win(t, q.a, q.b, 0.2)))); if (a <= 0) return null; const c = z.r.reduce((s, p) => [s[0] + p[0] / z.r.length, s[1] + p[1] / z.r.length], [0, 0]) as Pt, q = chieu(cam, c), n = z.ten.length * 10.5 + 26; return <div key={z.ten} style={{ position: "absolute", left: Math.max(108 + n, Math.min(972 - n, q.x)), top: Math.max(600, Math.min(1330, q.y + 170)), opacity: a, transform: "translateX(-50%)", ...GLASS, borderTop: `4px solid ${z.c}`, padding: "10px 24px 12px", fontFamily: F, fontWeight: 700, fontSize: 27, letterSpacing: 2, color: WHITE, whiteSpace: "nowrap" }}>{z.ten}</div>; })}
      {!thua && DUONG.map((d) => {
        const [at0, A, B, duoi] = d.nhan, a = interpolate(t, [A, A + 0.25, B - 0.3, B], [0, 1, 1, 0], clamp); if (a <= 0) return null;
        const kk = interpolate(t, [A, A + 0.8], [0, 1], { ...clamp, easing: ease }), q1 = chieu(camMap((A + B) / 2), at0), q = chieu(cam, at0), wpx = lblW(d.ten, d.phu), hpx = d.phu ? 84 : 62; if (q.k <= 0) return null;
        const right = q1.x + wpx < SAFE.r - 8 ? true : q1.x - wpx > SAFE.l + 8 ? false : q1.x < W / 2, bx = right ? q.x + wpx / 2 : q.x - wpx / 2, by = duoi ? q.y + 58 + hpx / 2 : q.y - 58 - hpx / 2, fa = a * inSafe(bx, by + hpx / 2, wpx / 2 + 6, hpx);
        return fa <= 0.01 ? null : <Callout key={d.key} at={[q.x, q.y]} title={d.ten} kicker={d.phu} color={d.c} a={fa} k={kk} right={right} upward={!duoi} pin={1} />;
      })}
      {toi > 0 && <AbsoluteFill style={{ background: `rgba(5,8,10,${toi.toFixed(3)})` }} />}
      {!thua && <BinhLuan t={t} cam={cam} />}
      <Giay t={t} />
      {TRICH.map((q) => <TheTrich key={q.src} q={q} t={t} />)}
      {chuSan && CUM.map((c, i) => t >= c.tren[0][1] && (i + 1 === CUM.length || t < CUM[i + 1].tren[0][1] + 0.1) ? <CumChu key={i} t={t} ra={i + 1 < CUM.length ? CUM[i + 1].tren[0][1] - 0.28 : undefined} tren={c.tren} khoi={c.khoi} tk={c.tk} co={190} manh={c.manh} tm={c.tm} tay={c.tay} tt={c.tt} coTay={118} mau={MAU.bac} y={160} /> : null)}
      <DayThe t={t} ra={22.7} mau={MAU.bac} y={1510} w={864} h={142} the={t > 18 ? [["Cả phường Thủ Dầu Một", "khoảng 274 trường hợp", 21.7]] : [["", "", 1e9]]} />
      <DayThe t={t} ra={59.1} mau={MAU.bac} y={1510} w={414} h={142} the={[["Phần còn lại nhỏ hơn", "mức tối thiểu", 54.3], ["Và phải được", "bạn đồng ý", 55.7]]} />
      {t > 65.9 && <div style={{ position: "absolute", left: 108, top: 1570, width: 864, display: "flex", justifyContent: "center", opacity: prog(t * FPS, 66.3 * FPS, 10) }}><div style={{ fontFamily: F, fontWeight: 800, fontSize: 42, color: WHITE, ...GLASS, padding: "16px 40px 20px" }}>Theo dõi @chuyen..bds</div></div>}
      <div style={{ position: "absolute", left: 108, top: 1716, width: 864, textAlign: "center", fontFamily: F, fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.95)", textShadow: shadow }}><span style={{ background: thua ? "rgba(5,8,10,.62)" : undefined, padding: "5px 14px 7px" }}>{thua ? "Hình minh họa, không phải ranh thu hồi thật" : "Hướng tuyến minh họa. Ranh chính thức: xem thông báo thu hồi đất"}</span></div>
      <div data-nosafe style={{ position: "absolute", left: 0, top: 1884, width: W, textAlign: "center", fontFamily: F, fontWeight: 500, fontSize: 17, color: "rgba(255,255,255,0.85)", textShadow: shadow }}><span style={{ background: thua ? "rgba(5,8,10,.62)" : undefined, padding: "3px 10px 4px" }}>{t > 53.5 && t < 59.3 ? "Nguồn: Khoản 7 Điều 91 Luật Đất đai 2024" : "Nguồn: Sài Gòn Giải Phóng, Tuổi Trẻ, Thanh Niên, Dân trí, Báo Xây dựng"}</span></div>
      <TiengDinh sfx={sfx} />
    </>}
  </AbsoluteFill>;
};
