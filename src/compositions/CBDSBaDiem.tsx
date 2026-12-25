import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as fB } from "@remotion/google-fonts/BricolageGrotesque";
import { loadFont as fV } from "@remotion/google-fonts/BeVietnamPro";
import { type TrangThai, type ViTri } from "../components/KhuDoThi3D";
import { CanhKhu } from "../components/CanhKhu";
import { CumChu, DayThe, MAU, useChuSan } from "../components/CumChu";
import VT_ from "../../public/cbds_bd/vi-tri.json";

/** "Vợ chồng thu nhập 55 triệu": khu nhà ở xã hội Bà Điểm (kịch bản 12). Vệ tinh → vị trí → mô hình 3D mọc lên → ai mua được. */
const VT = VT_ as unknown as ViTri, FPS = 30, W = 1080, H = 1920;
export const BD_GIAY = 64.4;
const { fontFamily: B } = fB("normal", { weights: ["700", "800"], subsets: ["vietnamese", "latin"] }), { fontFamily: V } = fV("normal", { weights: ["500", "600", "700"], subsets: ["vietnamese", "latin"] });
const kep = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const, em = Easing.bezier(0.16, 1, 0.3, 1);
const mo = (t: number, a: number, b: number) => interpolate(t, [a, b], [0, 1], { ...kep, easing: Easing.inOut(Easing.cubic) });
const win = (t: number, a: number, b: number, d = 0.35) => (t <= a || t >= b ? 0 : Math.min(1, (t - a) / d, (b - t) / d));

/* ---------- máy quay: [giây, nhìn x, nhìn z, nhìn cao, khoảng cách, độ cúi, hướng (0 = nhìn về bắc)], mỗi mảng là một cảnh ---------- */
const CANH: number[][][] = [
  [[0, 30, 60, 50, 1650, 21, -18], [2, 50, 40, 60, 1250, 16, -9], [3.95, 70, 10, 70, 1040, 13, 0]],
  [[3.95, 0, 500, 0, 10500, 82, 0], [6.0, 20, 420, 0, 5000, 62, -3], [9, 20, 330, 0, 4500, 52, -10], [11.7, 20, 330, 0, 5000, 54, -8], [13.1, 3400, 700, 0, 21500, 66, 0], [14.5, 3400, 700, 0, 21000, 64, 1], [15.8, -380, 420, 0, 6600, 54, -7], [18.2, -280, 200, 0, 5900, 48, -12], [19.5, 3650, -100, 0, 25500, 62, 0], [22.4, 3650, 100, 0, 24500, 59, 3],
    [24.1, 20, 120, 0, 5250, 45, -8], [27.0, 25, 90, 10, 4700, 38, -15], [29.3, 50, 60, 30, 2700, 27, -21], [31.2, 70, 20, 60, 1400, 15, -12], [33.0, 90, 0, 65, 1120, 12, 4], [34.4, 300, 200, 40, 1100, 18, 12], [35.9, 560, 440, 10, 700, 27, 14], [37.6, 590, 455, 10, 600, 25, 4], [38.7, 640, 505, 10, 600, 25, -4], [40.3, 645, 505, 12, 540, 23, -12]],
  [[41.8, 0, 60, 60, 1350, 14, -20], [46, 60, 0, 72, 1120, 11.5, -5], [50, 80, 20, 72, 1220, 12.5, 12], [53.8, 60, 60, 60, 1750, 17, 20], [57, 30, 90, 50, 2600, 24, 10], [60.5, 20, 100, 30, 4100, 33, 0], [64.6, 20, 60, 20, 4850, 39, -7]],
];
const noi = (M: number[][], t: number, c: number) => {
  const n = M.length; let i = 0; while (i < n - 2 && t > M[i + 1][0]) i++;
  const f = (v: number) => (c === 4 ? Math.log(v) : v), T = (j: number) => M[j][0], Q = (j: number) => f(M[j][c]), dh = (j: number) => { if (j === 0 || j === n - 1) return 0; const a = (Q(j) - Q(j - 1)) / (T(j) - T(j - 1)), b = (Q(j + 1) - Q(j)) / (T(j + 1) - T(j)); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const h = T(i + 1) - T(i), s = Math.min(1, Math.max(0, (t - T(i)) / h)), r = (2 * s ** 3 - 3 * s ** 2 + 1) * Q(i) + (s ** 3 - 2 * s ** 2 + s) * h * dh(i) + (-2 * s ** 3 + 3 * s ** 2) * Q(i + 1) + (s ** 3 - s ** 2) * h * dh(i + 1); return c === 4 ? Math.exp(r) : r;
};
export const trangThaiBD = (t: number): TrangThai => {
  const M = CANH[t < 3.95 ? 0 : t < 41.8 ? 1 : 2], [x, z, y, kc, cui, huong] = [1, 2, 3, 4, 5, 6].map((c) => noi(M, t, c)), p = (cui * Math.PI) / 180, h = (huong * Math.PI) / 180;
  const xong = t < 3.95 || t > 41.8;
  return { t, nhin: new THREE.Vector3(x, y, z), mat: new THREE.Vector3(x - Math.sin(h) * Math.cos(p) * kc, y + Math.sin(p) * kc, z + Math.cos(h) * Math.cos(p) * kc), fov: 46, lan: xong ? 1700 : interpolate(t, [23.1, 26.3], [-40, 1700], kep), moc: t < 3.95 ? (t + 0.55) * 2.1 : xong ? 99 : (t - 24.4) * 1.12,
    ranh: t < 3.95 ? 0 : interpolate(t, [5.2, 6.9], [0, 1], kep), ranhMo: xong ? 0 : interpolate(t, [25.6, 26.8], [1, 0], kep), toi: t < 3.95 ? 0.3 : t < 41.8 ? 0 : interpolate(t, [41.8, 45.5, 56.2, 60.2], [0.4, 0.86, 0.86, 0.1], kep) };
};
/** chiếu điểm mặt đất ra màn hình, cùng máy quay với cảnh 3D */
const mayChieu = (s: TrangThai) => { const c = new THREE.PerspectiveCamera(s.fov, W / H, 10, 90000); c.position.copy(s.mat); c.lookAt(s.nhin); c.updateMatrixWorld(); c.updateProjectionMatrix(); return (x: number, z: number, y = 0): [number, number, boolean] => { const v = new THREE.Vector3(x, y, z), tr = v.clone().applyMatrix4(c.matrixWorldInverse).z < -20; v.project(c); return [((v.x + 1) * W) / 2, ((1 - v.y) * H) / 2, tr]; }; };
type Chieu = ReturnType<typeof mayChieu>;
const daiDuong = (P: number[][], k: number) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const D = L[L.length - 1] * k, R: number[][] = []; for (let i = 0; i < P.length; i++) { if (L[i] <= D) R.push(P[i]); else { const q = (D - L[i - 1]) / (L[i] - L[i - 1]); R.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * q, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * q]); break; } } return R; };
const net = (P: number[][], c: Chieu) => { let d = "", b = true; for (const [x, z] of P) { const [a, e, ok] = c(x, z); if (!ok) { b = true; continue; } d += `${b ? "M" : "L"}${a.toFixed(1)} ${e.toFixed(1)}`; b = false; } return d; };
const Tuyen: React.FC<{ P: number[][]; c: Chieu; k: number; op: number; mau: string; w?: number }> = ({ P, c, k, op, mau, w = 9 }) => { if (op <= 0 || k <= 0) return null; const d = net(daiDuong(P, k), c); return <g opacity={op} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={mau} strokeWidth={w * 3.2} opacity={0.22} /><path d={d} stroke="rgba(0,0,0,.45)" strokeWidth={w + 5} /><path d={d} stroke={mau} strokeWidth={w} /><path d={d} stroke="#fff" strokeWidth={w * 0.28} opacity={0.75} /></g>; };
const BONG = "0 2px 3px rgba(0,0,0,.8), 0 3px 14px rgba(0,0,0,.65), 0 0 30px rgba(0,0,0,.5)";
/** nhãn ghim: chấm trên đất, nét mảnh, chữ đậm và vạch màu */
const Nhan: React.FC<{ t: number; a: number; b: number; at: [number, number, number?]; c: Chieu; chu: string; phu?: string; mau: string; len?: number; lech?: number }> = ({ t, a, b, at, c, chu, phu, mau, len = 120, lech = 0 }) => {
  const o = win(t, a, b, 0.25); if (o <= 0) return null; const [x, y, ok] = c(at[0], at[1], at[2] ?? 0); if (!ok || x < 60 || x > 1020 || y < 420 || y > 1690) return null;
  const k = interpolate(t, [a, a + 0.5], [0, 1], { ...kep, easing: em }), rong = Math.max(chu.length * 28, (phu ?? "").length * 15), tx = Math.max(116 + rong / 2, Math.min(964 - rong / 2, x + lech)), ty = y - len * k;
  return <div style={{ opacity: o }}><svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}><line x1={x} y1={y} x2={tx} y2={ty} stroke="#fff" strokeWidth={3} style={{ filter: "drop-shadow(0 1px 3px rgba(0,0,0,.8))" }} /><circle cx={x} cy={y} r={9 + 13 * ((t * 1.1) % 1)} fill="none" stroke={mau} strokeWidth={3} opacity={1 - ((t * 1.1) % 1)} /><circle cx={x} cy={y} r={9} fill="#fff" stroke={mau} strokeWidth={5} /></svg>
    <div style={{ position: "absolute", left: tx, top: ty, transform: len > 0 ? "translate(-50%,-100%)" : "translate(-50%,8px)", textAlign: "center", whiteSpace: "nowrap", color: "#fff", textShadow: BONG, paddingBottom: 10 }}>{phu && <div style={{ fontFamily: V, fontWeight: 600, fontSize: 28, lineHeight: 1.2 }}>{phu}</div>}<div style={{ fontFamily: B, fontWeight: 800, fontSize: 46, lineHeight: 1.1, letterSpacing: -1 }}>{chu}</div><div style={{ height: 6, background: mau, transform: `scaleX(${k})`, marginTop: 6, boxShadow: "0 2px 8px rgba(0,0,0,.6)" }} /></div></div>;
};
/** ảnh bài báo / ảnh lễ khởi công: lật từ dưới lên, nghiêng nhẹ, trôi chậm */
const AnhTin: React.FC<{ t: number; a: number; b: number; src: string; w: number; h: number; y: number; ghi: string; to?: [number, number, number, number, number] }> = ({ t, a, b, src, w, h, y, ghi, to }) => {
  if (t < a || t > b) return null; const k = interpolate(t, [a, a + 0.55], [0, 1], { ...kep, easing: em }), r = interpolate(t, [b - 0.3, b], [0, 1], { ...kep, easing: Easing.in(Easing.cubic) }), q = (t - a) / (b - a);
  return <div style={{ position: "absolute", left: (W - w) / 2, top: y, width: w, opacity: Math.min(1, k * 1.6) * (1 - r), transform: `perspective(1600px) translateY(${(1 - k) * 260 + r * 80}px) rotateX(${(1 - k) * 38 + 5 - q * 5}deg) rotateY(${-7 + q * 9}deg) scale(${0.97 + 0.04 * q})` }}>
    <div style={{ position: "relative", width: w, height: h, overflow: "hidden", boxShadow: "0 30px 70px rgba(0,0,0,.6), 0 4px 12px rgba(0,0,0,.5)", border: "4px solid #fff", boxSizing: "border-box" }}><Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      {to && <div style={{ position: "absolute", left: to[0], top: to[1], width: to[2] * interpolate(t, [to[4], to[4] + 0.45], [0, 1], kep), height: to[3], background: "#FFE04A", mixBlendMode: "multiply" }} />}</div>
    <div style={{ fontFamily: V, fontWeight: 600, fontSize: 24, color: "#fff", textShadow: BONG, marginTop: 12, marginRight: 24, textAlign: "right" }}>{ghi}</div></div>;
};

type Cum = { tren: [string, number][]; khoi: string; tk: number; tay?: string; tt?: number };
const CUM: Cum[] = [
  { tren: [["VỢ CHỒNG THU NHẬP", 0]], khoi: "55 TRIỆU", tk: 0.12, tay: "một tháng", tt: 1.35 },
  { tren: [["VẪN CÓ THỂ MUA", 2.1]], khoi: "NHÀ Ở XÃ HỘI", tk: 2.65 },
  { tren: [["MỘT TRONG NHỮNG KHU", 3.98]], khoi: "LỚN NHẤT CẢ NƯỚC", tk: 4.6 },
  { tren: [["KHOẢNG", 6.62]], khoi: "45.000 CĂN", tk: 6.88 },
  { tren: [["KHU NHÀ Ở XÃ HỘI", 8.25]], khoi: "BÀ ĐIỂM", tk: 9.04, tay: "Happy Home", tt: 10.7 },
  { tren: [["DỰ ÁN NẰM Ở ĐÂU?", 12.1]], khoi: "XÃ BÀ ĐIỂM", tk: 13.05 },
  { tren: [["ĐANG XÂY, CHẠY XUYÊN QUA KHU", 16.1]], khoi: "VÀNH ĐAI 3", tk: 16.3 },
  { tren: [["RA QUỐC LỘ 22 VÀ", 18.5]], khoi: "BẾN XE AN SƯƠNG", tk: 19.45 },
  { tren: [["TƯƠNG LAI, THEO QUY HOẠCH", 20.75]], khoi: "METRO SỐ 9", tk: 21.35 },
  { tren: [["GIỜ XEM DỰ ÁN", 22.7]], khoi: "MỌC LÊN", tk: 23.4 },
  { tren: [["QUY MÔ GẦN", 24.35]], khoi: "192 HA", tk: 24.6 },
  { tren: [["CĂN HỘ CAO TỐI ĐA", 26.1]], khoi: "30 TẦNG", tk: 27.1 },
  { tren: [["MẬT ĐỘ XÂY DỰNG KHOẢNG", 29.35]], khoi: "20%", tk: 30.2 },
  { tren: [["MẶT HỒ HƠN", 31.1]], khoi: "45 HA", tk: 31.85 },
  { tren: [["CÔNG VIÊN GẦN", 32.85]], khoi: "30 HA", tk: 33.35 },
  { tren: [["CON HỌC NGAY TRONG KHU", 34.6]], khoi: "13 TRƯỜNG", tk: 35.85 },
  { tren: [["4 TRẠM Y TẾ VÀ", 38.1]], khoi: "1 BỆNH VIỆN", tk: 38.35 },
  { tren: [["CÓ SẴN TRONG KHU", 40.1]], khoi: "MUA SẮM, THỂ THAO", tk: 40.3 },
  { tren: [["THEO QUY ĐỊNH MỚI NHẤT", 41.95]], khoi: "AI MUA ĐƯỢC?", tk: 42.15 },
  { tren: [["ĐỘC THÂN, THU NHẬP TỚI", 44.75]], khoi: "27,5 TRIỆU", tk: 45.75 },
  { tren: [["VỢ CHỒNG CỘNG LẠI TỚI", 47.2]], khoi: "55 TRIỆU", tk: 48.1 },
  { tren: [["TỪ 3 NGƯỜI PHỤ THUỘC, TỚI", 50.1]], khoi: "60 TRIỆU", tk: 52.65 },
  { tren: [["ĐÃ KHỞI CÔNG", 53.9]], khoi: "19/11/2026", tk: 54.75 },
  { tren: [["NHÀ Ở XÃ HỘI PHẤN ĐẤU XONG", 55.85]], khoi: "NĂM 2028", tk: 57.05 },
  { tren: [["GIÁ BÁN, NGÀY NHẬN HỒ SƠ", 58.55]], khoi: "CHƯA CÔNG BỐ", tk: 59.7 },
  { tren: [["THEO DÕI", 60.7]], khoi: "CHUYỆN BẤT ĐỘNG SẢN", tk: 61.0 },
];
const CAM = "#FF8A1F", LAM = "#35D0FF", LUC = "#4BE38A", TRANG = "#F4F7FA", VANG = "#FFD65C";
const Tieng: React.FC<{ q: number; f: string; v: number; d?: number }> = ({ q, f, v, d = 40 }) => <Sequence from={Math.max(0, Math.round(q * FPS))} durationInFrames={d}><Audio src={staticFile(`audio/${f}.wav`)} volume={v * 0.55} /></Sequence>;
const TiengBD: React.FC<{ sfx: boolean }> = ({ sfx }) => <><Audio src={staticFile("cbds_bd/voice.wav")} />{sfx && <>
  <Tieng q={0} f="cs_cut/hit" v={0.7} />{CUM.slice(1).map((c) => <Tieng key={c.tk} q={c.tk} f="cs_cut/snap" v={0.5} d={20} />)}
  {[3.95, 12.2, 15.1, 18.7, 22.9, 41.8, 57.5].map((q) => <Tieng key={"s" + q} q={q - 0.15} f="cs_cut/swoosh" v={0.6} />)}
  <Tieng q={24.4} f="cs_cut/rise" v={0.5} d={60} /><Tieng q={0.05} f="cs_cut/rise" v={0.4} d={60} /><Tieng q={29.2} f="cs_cut/low_hit" v={0.6} />
  <Tieng q={4.15} f="cs_foley/paper_slide" v={0.7} /><Tieng q={4.75} f="cs_foley/pencil" v={0.45} d={14} /><Tieng q={39.95} f="cs_foley/shutter" v={0.5} /><Tieng q={53.95} f="cs_foley/paper_slide" v={0.7} />
  {[13.2, 14.95, 16.3, 18.7, 19.5, 21.4, 35.9, 38.4].map((q) => <Tieng key={"t" + q} q={q} f="cs_cut/tick" v={0.4} d={20} />)}
</>}</>;
/** báo chữ nằm ngoài vùng an toàn TikTok */
const useSoat = (bat: boolean, f: number) => React.useEffect(() => {
  if (!bat) return; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), x: string[] = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) { const c = (n.textContent ?? "").trim(), e = n.parentElement; if (!c || !e || e.closest("[data-nosafe],style,script")) continue; let an = false; for (let p: HTMLElement | null = e; p; p = p.parentElement) if (parseFloat(getComputedStyle(p).opacity) < 0.05) an = true; if (an) continue; const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (r.width < 1 || r.top < -5000) continue; if (r.left < 107.5 || r.right > 972.5 || r.top < 150 || r.bottom > 1770) x.push(`"${c}" [${[r.left, r.top, r.right, r.bottom].map(Math.round)}]`); }
  if (x.length) console.log(`SAFE_FAIL f=${f} :: ${x.join(" | ")}`);
});

export const CBDSBaDiem: React.FC<{ sfx?: boolean; bare?: boolean; at?: number; safeCheck?: boolean; khong3D?: boolean }> = ({ sfx = true, bare = false, at, safeCheck = false, khong3D = false }) => {
  const f = useCurrentFrame(), { fps } = useVideoConfig(), t = at ?? f / fps, san = useChuSan(), s = trangThaiBD(t), c = mayChieu(s); useSoat(safeCheck, f);
  const xa = win(t, 13.0, 15.2), kenh = win(t, 14.8, 18.4), v3 = win(t, 16.1, 22.6), ql = win(t, 18.5, 22.6), pc = win(t, 39.95, 42.0, 0.3), khung = [[-709.6, -694.4], [975.9, -436.3], [742.5, 713.1], [-917.2, 381.2], [-709.6, -694.4]];
  const mt = t > 23.5 || t < 3.95;
  return <AbsoluteFill style={{ background: "#9db4c4", overflow: "hidden" }}>
    {!khong3D && !(t > 40.3 && t < 41.7) && <CanhKhu t={t} s={s} />}
    {!bare && <>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {xa > 0 && <g opacity={xa}><path d={net(VT.xa, c) + "Z"} fill={LUC} opacity={0.16 * mo(t, 13.4, 14)} /><Tuyen P={VT.xa} c={c} k={mo(t, 13.0, 14.0)} op={1} mau={LUC} w={5} /></g>}
        {t > 12.4 && t < 22.8 && <path d={net(khung, c)} fill="rgba(255,255,255,.22)" stroke="#fff" strokeWidth={5} opacity={win(t, 12.4, 22.8)} />}
        <Tuyen P={VT.kah} c={c} k={mo(t, 14.6, 15.9)} op={kenh} mau={LAM} w={10} />
        <Tuyen P={VT.vd3} c={c} k={mo(t, 16.1, 17.8)} op={v3} mau={CAM} w={t < 19 ? 12 : 9} />
        <Tuyen P={[...VT.ql22].reverse()} c={c} k={mo(t, 18.5, 19.8)} op={ql} mau={TRANG} w={9} />
      </svg>
      <Nhan t={t} a={13.2} b={14.9} at={[0, 0]} c={c} chu="DỰ ÁN" mau={VANG} len={150} />
      <Nhan t={t} a={14.95} b={18.2} at={[-1010, 300]} c={c} chu="KÊNH AN HẠ" phu="Phía tây" mau={LAM} len={-190} lech={60} />
      <Nhan t={t} a={16.4} b={18.4} at={[-170, -800]} c={c} chu="VÀNH ĐAI 3" phu="Đang xây" mau={CAM} len={110} lech={140} />
      <Nhan t={t} a={19.2} b={22.4} at={[0, 0]} c={c} chu="DỰ ÁN" mau={VANG} len={-170} />
      <Nhan t={t} a={18.9} b={20.7} at={[4900, -3130]} c={c} chu="QUỐC LỘ 22" mau={TRANG} len={90} lech={40} />
      <Nhan t={t} a={19.5} b={22.4} at={[8006, 1668]} c={c} chu="BẾN XE AN SƯƠNG" mau={VANG} len={-150} lech={-60} />
      <Nhan t={t} a={35.9} b={37.9} at={[629, 455, 18]} c={c} chu="TRƯỜNG HỌC" mau={VANG} len={150} />
      <Nhan t={t} a={38.4} b={39.95} at={[645, 590, 30]} c={c} chu="BỆNH VIỆN" mau={LUC} len={140} />
      {pc > 0 && <AbsoluteFill style={{ opacity: pc, overflow: "hidden", background: "#000" }}><Img src={staticFile("cbds_bd/phoi-canh.jpg")} style={{ position: "absolute", height: H * 1.06, top: -50, left: interpolate(t, [39.9, 42], [-760, -1560], kep), maxWidth: "none" }} /></AbsoluteFill>}
      <AnhTin t={t} a={4.15} b={6.75} src="cbds_bd/bao.jpg" w={800} h={520} y={1150} ghi="VnExpress, 19/11/2026" to={[110, 422, 366, 58, 4.7]} />
      <AnhTin t={t} a={53.95} b={57.2} src="cbds_bd/khoi-cong.jpg" w={860} h={390} y={1240} ghi="Lễ khởi công 19/11/2026. Ảnh: VnExpress" />
      {san && CUM.map((q, i) => { const cuoi = i + 1 === CUM.length, ra = cuoi ? undefined : CUM[i + 1].tren[0][1] - 0.26; return t >= q.tren[0][1] && (cuoi || t < CUM[i + 1].tren[0][1] + 0.1) ? <CumChu key={i} t={i === 0 ? t + 0.3 : t} ra={i === 0 ? ra! + 0.3 : ra} tren={q.tren} khoi={q.khoi} tk={q.tk} tay={q.tay} tt={(q.tt ?? 0) + (i === 0 ? 0.3 : 0)} manh="" tm={0} mau={MAU.bac} y={198} /> : null; })}
      <DayThe t={t} ra={53.6} mau={MAU.bac} y={1440} w={270} h={142} the={[["Độc thân", "27,5 TRIỆU", 45.9], ["Vợ chồng", "55 TRIỆU", 48.3], ["Từ 3 phụ thuộc", "60 TRIỆU", 52.75]]} />
      {t > 44.9 && t < 53.7 && <div style={{ position: "absolute", left: 108, width: 864, top: 1618, textAlign: "center", fontFamily: V, fontWeight: 600, fontSize: 30, color: "#fff", textShadow: BONG, opacity: win(t, 44.9, 53.7) }}>Mức thu nhập tối đa mỗi tháng tại TP.HCM</div>}
      {mt && <div style={{ position: "absolute", left: 108, width: 864, top: 1712, textAlign: "center", fontFamily: V, fontWeight: 600, fontSize: 26, color: "#fff", textShadow: BONG, opacity: t < 3.95 ? 1 : mo(t, 23.5, 24) }}>{pc > 0.5 ? "Phối cảnh dự án của chủ đầu tư" : t > 41.8 && t < 53.8 ? "Mô hình minh họa. Còn xét điều kiện đối tượng và nhà ở" : "Mô hình minh họa theo quy hoạch 1/500"}</div>}
      <div data-nosafe style={{ position: "absolute", left: 0, top: 1884, width: W, textAlign: "center", fontFamily: V, fontWeight: 500, fontSize: 17, color: "rgba(255,255,255,.75)", textShadow: "0 1px 4px rgba(0,0,0,.7)" }}>Nguồn: VnExpress, Vietstock, Tuổi Trẻ, CafeF</div>
      <TiengBD sfx={sfx} />
    </>}
  </AbsoluteFill>;
};
