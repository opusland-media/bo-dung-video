import React from "react";
import { AbsoluteFill, Easing, continueRender, delayRender, interpolate, useCurrentFrame } from "remotion";
import { loadFont as fSerif } from "@remotion/google-fonts/NotoSerifDisplay";
import { loadFont as fArch } from "@remotion/google-fonts/Archivo";
import { loadFont as fMan } from "@remotion/google-fonts/Manrope";
import { loadFont as fMont } from "@remotion/google-fonts/Montserrat";
import { BanDo3D, But3D, Cam3, ORieng, chieu, oTo } from "../components/BanDo3D";
import { CumChu, DayThe, MAU } from "../components/CumChu";
import { TTLT } from "./CBDSMetroTTLTData";
import O3D from "./CBDSVd3bO3D.json";
import NHA from "./CBDSVd3bNha.json";
import TUYEN from "./CBDSVd3bTuyen.json";

/** Thử kiểu chữ mới cho kênh (24/12/2026), bản đồ giữ màu cũ, không lớp mờ trên dưới. Khung 2k = mở đầu, 2k+1 = số liệu; k: 0 tạp chí, 1 dải vuông, 2 chữ đứng trong cảnh. */
type Pt = [number, number];
const R = TUYEN.pts as Pt[];
const cum = R.reduce<number[]>((a, p, i) => [...a, i ? a[i - 1] + Math.hypot(p[0] - R[i - 1][0], p[1] - R[i - 1][1]) : 0], []);
const at = (d: number): Pt => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const u = (d - cum[i - 1]) / (cum[i] - cum[i - 1]); return [R[i - 1][0] + (R[i][0] - R[i - 1][0]) * u, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * u]; };
const KM = 106.52, D0 = cum[R.findIndex((p) => p[0] === 1773.8)];
const doan = (a: number, b: number, st = 4) => Array.from({ length: Math.ceil((b - a) / st) + 1 }, (_, i) => at(Math.min(b, a + i * st)));
const kc = (x: number, y: number) => R.reduce((b, p) => Math.min(b, Math.hypot(p[0] - x, p[1] - y)), 1e9);

const { fontFamily: SE } = fSerif("normal", { weights: ["500", "600", "700"], subsets: ["vietnamese", "latin"] });
const { fontFamily: SEI } = fSerif("italic", { weights: ["500"], subsets: ["vietnamese", "latin"] });
const { fontFamily: AR } = fArch("normal", { weights: ["500", "700", "800"], subsets: ["vietnamese", "latin"] });
const { fontFamily: MA } = fMan("normal", { weights: ["500", "700", "800"], subsets: ["vietnamese", "latin"] });

const { fontFamily: MO } = fMont("normal", { weights: ["700", "800", "900"], subsets: ["vietnamese", "latin"] });
const NGA = "#FFFAF0", DEN = "#101312", CAM = "#FF5A2B", CHANH = "#DDFF55", SAMPANH = "#FFE2A6";
const HEAD = 165, H = (HEAD * Math.PI) / 180;
const CAM_A: Cam3 = { cx: 2085, cy: 740, s: 3.3, tilt: 60, head: HEAD }, CAM_B: Cam3 = { cx: 2062, cy: 1010, s: 6.2, tilt: 58, head: HEAD };
const GP = at(D0 + 8.0 * KM);

const chu = (dong: string[], font: string, mau: string, w: number, co: number, gian = 1) => {
  const c = document.createElement("canvas"); c.width = w; c.height = dong.length * co * gian + co * 0.35; const x = c.getContext("2d")!; x.fillStyle = mau; x.textAlign = "center"; x.font = font.replace("$", String(co));
  x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = co * 0.09; dong.forEach((t, i) => x.fillText(t, w / 2, co * 1.05 + i * co * gian, w - 20)); return c;
};

/** chỗ dựng bảng chữ: giữa khung theo chiều ngang, chân chữ ở độ cao màn hình y, rộng rong px */
const cho = (c: Cam3, y: number, rong: number, lech = 0): [Pt, number] => { const f: Pt = [Math.sin(H), -Math.cos(H)]; let a = 0, b = 3000; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (chieu(c, [c.cx + f[0] * m, c.cy + f[1] * m]).y > y) a = m; else b = m; } const p: Pt = [c.cx + f[0] * a, c.cy + f[1] * a]; const w = 1 / (c.s * chieu(c, p).k); return [[p[0] + Math.cos(H) * lech * w, p[1] + Math.sin(H) * lech * w], rong * w]; };

/** mặt đường trên cao, nhà, xe chạy theo giây t */
const duong = (b: But3D, px: number, t: number) => {
  const h = (d: number) => 17 * b.w(at(d)), a0 = D0 - 250, Q = doan(a0, cum[cum.length - 1]), hs = Q.map((_, i) => h(a0 + i * 4));
  b.cau(Q, hs, { px, color: "#FFFFFF", op: 1, nhip: 9, that: 0 });
  b.dai(Q, { px: px * 0.74, color: "#34383B", h: (i) => hs[i] + 0.4, z: 33 });
  b.dai(Q, { px: px * 0.045, color: "#fff", h: (i) => hs[i] + 0.5, z: 33 }); [-0.185, 0.185].forEach((u) => b.dai(Q, { px: px * 0.03, color: "#fff", ngang: px * u, h: (i) => hs[i] + 0.5, z: 33, dash: [5, 6, 0] }));
  b.nha(NHA as unknown as [number, Pt[], number][], (KM / 1000) * 1.3, () => 1, 0);
  const xe = ["#F2F4F5", "#C9CED1", "#8E1B1F", "#2B4C7E", "#1F2327"];
  for (let i = 0; i < 44; i++) { const u = i % 2 ? 1 : -1, lan = i % 4 < 2, d = D0 + 60 + ((((i * 32 + (lan ? 0 : 9) + u * t * (lan ? 13 : 10)) % 1408) + 1408) % 1408), p = at(d), q = at(d + 3), g = Math.atan2(q[1] - p[1], q[0] - p[0]), n: Pt = [-Math.sin(g), Math.cos(g)], w = b.w(p) * px * (lan ? 0.09 : 0.275); b.dat(oTo(xe[i % 5]), [p[0] + n[0] * u * w, p[1] + n[1] * u * w], h(d) + 0.5, g + (u < 0 ? Math.PI : 0), Math.min(14, px * 0.36) * b.w(p), 34); }
};

const veCanh = (k: number, b2: boolean) => (b: But3D) => {
  const h = (d: number) => 17 * b.w(at(d)), a0 = D0 - 250, Q = doan(a0, cum[cum.length - 1]), hs = Q.map((_, i) => h(a0 + i * 4)), px = b2 ? 56 : 36;
  if (k === 2 && !b2) b.bang(chu(["VÀNH ĐAI 3"], `800 $px ${MA}`, NGA, 1560, 270), ...cho(CAM_A, 545, 800, -48), H);
  if (k === 2 && b2) b.bang(chu(["17 KM"], `800 $px ${MA}`, CHANH, 960, 300), ...cho(CAM_B, 640, 850), H);
  b.cau(Q, hs, { px, color: "#FFFFFF", op: 1, nhip: 9, that: 0 });
  b.dai(Q, { px: px * 0.74, color: "#34383B", h: (i) => hs[i] + 0.4, z: 33 });
  b.dai(Q, { px: px * 0.045, color: "#fff", h: (i) => hs[i] + 0.5, z: 33 }); [-0.185, 0.185].forEach((u) => b.dai(Q, { px: px * 0.03, color: "#fff", ngang: px * u, h: (i) => hs[i] + 0.5, z: 33, dash: [5, 6, 0] }));
  b.nha(NHA as unknown as [number, Pt[], number][], (KM / 1000) * 1.3, () => 1, 0);
  const xe = ["#F2F4F5", "#C9CED1", "#8E1B1F", "#2B4C7E", "#1F2327"], L = b2 ? 13 : 15;
  for (let i = 0; i < 30; i++) { const d = D0 + 3 * KM + i * 27 + (i % 3) * 5, p = at(d), q = at(d + 3), g = Math.atan2(q[1] - p[1], q[0] - p[0]), n: Pt = [-Math.sin(g), Math.cos(g)], u = i % 2 ? 1 : -1, w = b.w(p) * px * (i % 4 < 2 ? 0.09 : 0.275); b.dat(oTo(xe[i % 5]), [p[0] + n[0] * u * w, p[1] + n[1] * u * w], h(d) + 0.5, g + (u < 0 ? Math.PI : 0), Math.min(L, px * 0.36) * b.w(p), 34); }
};

const BONG = "0 0 3px rgba(0,0,0,.7), 0 0 10px rgba(0,0,0,.55), 0 2px 22px rgba(0,0,0,.5)";
const A: React.CSSProperties = { position: "absolute" };
const Nguon: React.FC<{ font: string }> = ({ font }) => <div style={{ ...A, left: 108, top: 1716, fontFamily: font, fontWeight: 700, fontSize: 28, color: NGA, textShadow: BONG }}>Nguồn: Tuổi Trẻ</div>;

/* 1. Tạp chí: không khung, chữ có chân mảnh, vạch kẻ như trang bìa */
const TapChi: React.FC<{ b2: boolean; q: { x: number; y: number } }> = ({ b2, q }) => !b2 ? <>
  <div style={{ ...A, left: 100, top: 160, fontFamily: SE, fontWeight: 600, fontSize: 176, lineHeight: 1.02, letterSpacing: -5, color: NGA, textShadow: BONG, whiteSpace: "nowrap" }}>Vành đai 3</div>
  <div style={{ ...A, left: 108, top: 366, fontFamily: SEI, fontStyle: "italic", fontWeight: 500, fontSize: 92, lineHeight: 1.1, letterSpacing: -2, color: SAMPANH, textShadow: BONG }}>sắp thông xe</div>
  <div style={{ ...A, left: 108, top: 1500, width: 864, borderTop: `3px solid ${NGA}`, paddingTop: 22, fontFamily: MA, fontWeight: 700, fontSize: 52, lineHeight: 1.24, letterSpacing: -1.5, color: NGA, textShadow: BONG }}>Từ Bình Dương ra Long Thành,<br />thêm một đường đi thẳng</div>
  <Nguon font={MA} />
</> : <>
  <div style={{ ...A, left: 96, top: 130, display: "flex", alignItems: "flex-end", color: NGA, textShadow: BONG }}><span style={{ fontFamily: SE, fontWeight: 500, fontSize: 400, lineHeight: 0.95, letterSpacing: -18 }}>17</span><span style={{ fontFamily: SEI, fontStyle: "italic", fontWeight: 500, fontSize: 100, color: SAMPANH, marginLeft: 34, marginBottom: 52 }}>km</span></div>
  <div style={{ ...A, left: 108, top: 548, fontFamily: MA, fontWeight: 700, fontSize: 48, letterSpacing: -1.5, lineHeight: 1.22, color: NGA, textShadow: BONG }}>trên cao, đoạn đầu tiên<br />được đưa vào khai thác</div>
  <svg width={1080} height={1920} style={A}><path d={`M${q.x} ${q.y} V${q.y + 190} H972`} fill="none" stroke={NGA} strokeWidth={3} /><circle cx={q.x} cy={q.y} r={9} fill={NGA} /></svg>
  <div style={{ ...A, right: 108, top: q.y + 116, fontFamily: MA, fontWeight: 700, fontSize: 42, letterSpacing: -1, color: NGA, textShadow: BONG }}>Vinhomes Grand Park</div>
  <div style={{ ...A, left: 108, top: 1500, width: 864, borderTop: `3px solid ${NGA}`, paddingTop: 22, fontFamily: MA, fontWeight: 700, fontSize: 52, lineHeight: 1.24, letterSpacing: -1.5, color: NGA, textShadow: BONG }}>4 làn cao tốc, thiết kế <span style={{ color: SAMPANH }}>100 km/h</span></div>
  <Nguon font={MA} />
</>;

/* 2. Dải vuông: chữ đen trên dải ngà ôm sát từng dòng, một dải cam làm điểm nhấn */
const Dai: React.FC<{ c?: string; m?: string; s: number; w?: number; children: React.ReactNode; ls?: number }> = ({ c = NGA, m = DEN, s, w = 800, ls = -0.035, children }) =>
  <div style={{ width: "fit-content", background: c, color: m, fontFamily: AR, fontWeight: w, fontSize: s, lineHeight: s > 200 ? 0.92 : 1.18, letterSpacing: s * ls, padding: s > 200 ? "14px 30px 26px 22px" : `${s * 0.02}px ${s * 0.2}px ${s * 0.05}px`, whiteSpace: "nowrap" }}>{children}</div>;
const DaiVuong: React.FC<{ b2: boolean; q: { x: number; y: number } }> = ({ b2, q }) => !b2 ? <>
  <div style={{ ...A, left: 108, top: 170 }}><Dai s={158}>Vành đai 3</Dai><Dai s={100} c={CAM} m={DEN}>sắp thông xe</Dai></div>
  <div style={{ ...A, left: 108, top: 1500 }}><Dai s={58} w={700}>Từ Bình Dương ra Long Thành</Dai><Dai s={58} w={700}>thêm một đường đi thẳng</Dai></div>
  <Nguon font={AR} />
</> : <>
  <div style={{ ...A, left: 108, top: 170 }}><Dai s={270} c={CAM}>17 km</Dai><Dai s={56} w={700}>trên cao, đoạn đầu tiên</Dai><Dai s={56} w={700}>được đưa vào khai thác</Dai></div>
  <svg width={1080} height={1920} style={A}><path d={`M${q.x} ${q.y} V${q.y + 170}`} stroke={NGA} strokeWidth={5} /><rect x={q.x - 11} y={q.y - 11} width={22} height={22} fill={CAM} stroke={NGA} strokeWidth={5} /></svg>
  <div style={{ ...A, left: q.x - 2, top: q.y + 170 }}><Dai s={42} w={700}>Vinhomes Grand Park</Dai></div>
  <div style={{ ...A, left: 108, top: 1500 }}><Dai s={58} w={700}>4 làn cao tốc</Dai><Dai s={58} w={700}>thiết kế 100 km/h</Dai></div>
  <Nguon font={AR} />
</>;

/* 3. Chữ đứng trong cảnh: tiêu đề và con số là vật thể 3D sau nhà, sau cầu */
const TrongCanh: React.FC<{ b2: boolean; q: { x: number; y: number } }> = ({ b2, q }) => <>
  {!b2 && <div style={{ ...A, left: 108, top: 170, fontFamily: MA, fontWeight: 800, fontSize: 104, lineHeight: 1.1, letterSpacing: -4, color: CHANH, textShadow: BONG }}>Sắp thông xe</div>}
  {b2 && <div style={{ ...A, left: 108, top: 170, fontFamily: MA, fontWeight: 800, fontSize: 60, lineHeight: 1.14, letterSpacing: -2, color: NGA, textShadow: BONG }}>Trên cao, đoạn đầu tiên<br />được đưa vào khai thác</div>}
  {b2 && <><svg width={1080} height={1920} style={A}><path d={`M${q.x} ${q.y} L${q.x + 60} ${q.y + 150} H972`} fill="none" stroke={CHANH} strokeWidth={4} /></svg><div style={{ ...A, right: 108, top: q.y + 90, fontFamily: MA, fontWeight: 800, fontSize: 42, letterSpacing: -1, color: NGA, textShadow: BONG }}>Vinhomes Grand Park</div></>}
  <div style={{ ...A, left: 108, top: 1510, width: 864, fontFamily: MA, fontWeight: 800, fontSize: 60, lineHeight: 1.2, letterSpacing: -2, color: NGA, textShadow: BONG }}>{b2 ? <>4 làn cao tốc,<br />thiết kế <span style={{ color: CHANH }}>100 km/h</span></> : <>Từ <span style={{ color: CHANH }}>Bình Dương</span> ra <span style={{ color: CHANH }}>Long Thành</span>, thêm một đường đi thẳng</>}</div>
  <Nguon font={MA} />
</>;

/* 4, 5. Chữ khối kim loại: chữ hoa hình học rất đậm, chuyển sắc như kim loại, thành chữ dày, đặt giữa; biển vát góc thay thẻ bo tròn */
const VANG = "linear-gradient(180deg,#FFF6CF 0%,#FFE08A 30%,#FFC533 52%,#E8960C 78%,#FFD873 100%)", BAC = "linear-gradient(180deg,#FFFFFF 0%,#FFFFFF 46%,#DCE3E8 60%,#FFFFFF 100%)";
const Khoi: React.FC<{ s: number; nen: string; thanh: string; ls?: number; children: React.ReactNode }> = ({ s, nen, thanh, ls = -0.02, children }) => {
  const d = Math.max(3, Math.round(s * 0.035)), bong = Array.from({ length: d }, (_, i) => `0 ${i + 1}px 0 ${thanh}`).join(","), c: React.CSSProperties = { fontFamily: MO, fontWeight: 900, fontSize: s, lineHeight: 1.16, letterSpacing: s * ls, textTransform: "uppercase", whiteSpace: "nowrap", padding: ".2em .08em .1em" };
  return <div style={{ position: "relative", width: "fit-content", margin: `${-s * 0.2}px auto ${-s * 0.1}px` }}>
    <div style={{ ...c, color: thanh, WebkitTextStroke: `${Math.max(3, s * 0.02)}px ${thanh}`, textShadow: `${bong}, 0 ${d + 6}px 16px rgba(0,0,0,.75), 0 ${d + 10}px 44px rgba(0,0,0,.6)` }}>{children}</div>
    <div style={{ ...c, position: "absolute", left: 0, top: 0, right: 0, background: nen, WebkitBackgroundClip: "text", color: "transparent" }}>{children}</div>
  </div>;
};
const Bien: React.FC<{ s: number; children: React.ReactNode }> = ({ s, children }) => <div style={{ width: "fit-content", margin: "0 auto", filter: "drop-shadow(0 6px 14px rgba(0,0,0,.6))" }}><div style={{ background: VANG, clipPath: "polygon(16px 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%,0 16px)", padding: 3 }}><div style={{ background: "#17120A", clipPath: "polygon(15px 0,100% 0,100% calc(100% - 15px),calc(100% - 15px) 100%,0 100%,0 15px)", padding: `${s * 0.26}px ${s * 0.75}px ${s * 0.3}px`, fontFamily: MO, fontWeight: 800, fontSize: s, lineHeight: 1.15, letterSpacing: s * 0.05, textTransform: "uppercase", whiteSpace: "nowrap", color: "#FFE3A0" }}>{children}</div></div></div>;
const KimLoai = (dao: boolean): React.FC<{ b2: boolean; q: { x: number; y: number } }> => ({ b2, q }) => {
  const c1 = dao ? BAC : VANG, c2 = dao ? VANG : BAC, t1 = dao ? "#3A4249" : "#6B3A00", t2 = dao ? "#6B3A00" : "#3A4249", P: React.CSSProperties = { ...A, left: 60, width: 960, textAlign: "center" };
  return <>
    {!b2 ? <div style={{ ...P, top: 176 }}><Bien s={36}>Dự kiến 26/12</Bien><div style={{ height: 14 }} /><Khoi s={138} nen={c1} thanh={t1}>Vành đai 3</Khoi><div style={{ marginTop: 4 }}><Khoi s={94} nen={c2} thanh={t2}>sắp thông xe</Khoi></div></div>
      : <div style={{ ...P, top: 150 }}><div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 18 }}><div><Khoi s={300} nen={c1} thanh={t1} ls={-0.045}>17</Khoi></div><div style={{ marginBottom: 42 }}><Khoi s={118} nen={c1} thanh={t1}>km</Khoi></div></div><div style={{ marginTop: -26 }}><Khoi s={62} nen={c2} thanh={t2} ls={0}>đường trên cao</Khoi></div></div>}
    {b2 && <><svg width={1080} height={1920} style={A}><path d={`M${q.x} ${q.y} V${q.y + 130}`} stroke="#FFD25A" strokeWidth={5} /><path d={`M${q.x} ${q.y - 15}l15 15l-15 15l-15 -15z`} fill="#FFD25A" stroke="#17120A" strokeWidth={4} /></svg><div style={{ ...A, left: q.x - 60, top: q.y + 126 }}><Bien s={34}>Vinhomes Grand Park</Bien></div></>}
    <div style={{ ...P, top: 1480, fontFamily: MO, fontWeight: 800, fontSize: 56, lineHeight: 1.25, letterSpacing: -1, color: "#fff", WebkitTextStroke: "9px rgba(12,10,6,.92)", paintOrder: "stroke fill", textShadow: "0 6px 20px rgba(0,0,0,.6)" }}>{b2 ? <>4 làn cao tốc,<br />thiết kế <span style={{ color: "#FFD25A" }}>100 km/h</span></> : <>Từ <span style={{ color: "#FFD25A" }}>Bình Dương</span> ra <span style={{ color: "#FFD25A" }}>Long Thành</span><br />thêm một đường đi thẳng</>}</div>
    <div style={{ ...P, top: 1716, fontFamily: MO, fontWeight: 700, fontSize: 26, color: "#fff", textShadow: BONG }}>Nguồn: Tuổi Trẻ</div>
  </>;
};
const KL4 = KimLoai(false), KL5 = KimLoai(true);

export const PhongCachThu: React.FC = () => {
  const f = useCurrentFrame(), k = Math.floor(f / 2), b2 = f % 2 === 1, [ok, dat] = React.useState(false), [tay] = React.useState(() => delayRender("phông chữ"));
  React.useEffect(() => { document.fonts.load(`800 60px ${MA}`, "VÀNH ĐAI 3 17 KM").then(() => { dat(true); continueRender(tay); }); }, [tay]);
  if (!ok) return null;
  const cam = b2 ? CAM_B : CAM_A, q = chieu(cam, GP, 6), C = [TapChi, DaiVuong, TrongCanh, KL4, KL5][k];
  return <AbsoluteFill style={{ background: "#000" }}>
    <BanDo3D cam={cam} khung={f} muMo={[0.96, 3]} nen={[{ src: "cbds_ttlt/z12.jpg", rect: TTLT.lop.z12, lop: 0 }, { src: "cbds_ttlt/z14.jpg", rect: TTLT.lop.z14, lop: 1, mep: 260 }]} o={O3D as unknown as ORieng[]} thuMucO="cbds_vd3b/o3d" moO={(x, y, z) => Math.max(0, Math.min(1, ((z >= 17 ? 75 : 290) - kc(x, y)) / (z >= 17 ? 25 : 90)))} dem={0} ve={veCanh(k, b2)} />
    <C b2={b2} q={q} />
  </AbsoluteFill>;
};

/** Clip thử cụm chữ động (8,5 giây): mở đầu rồi máy quay lao xuống, số liệu và dãy thẻ. */
export const ThuCumChu: React.FC<{ mau?: keyof typeof MAU }> = ({ mau = "vang" }) => {
  const f = useCurrentFrame(), t = f / 30, m = MAU[mau], kep = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const k = interpolate(t, [2.7, 5.2], [0, 1], { ...kep, easing: Easing.bezier(0.6, 0, 0.2, 1) }), tr = (a: number, b: number) => a + (b - a) * k;
  const cam: Cam3 = { cx: tr(2085, 2062), cy: tr(735, 1000) + t * 3, s: 3.1 * Math.pow(6.2 / 3.1, k) * (1 + t * 0.008), tilt: tr(58, 60), head: tr(171, 163) - t * 0.9 }, q = chieu(cam, GP, 6);
  const chay = D0 - 100 + 1500 * interpolate(t, [0.2, 7.5], [0, 1], kep), g = interpolate(t, [5.0, 5.4], [0, 1], kep);
  return <AbsoluteFill style={{ background: "#000" }}>
    <BanDo3D cam={cam} khung={f} muMo={[0.96, 3]} nen={[{ src: "cbds_ttlt/z12.jpg", rect: TTLT.lop.z12, lop: 0 }, { src: "cbds_ttlt/z14.jpg", rect: TTLT.lop.z14, lop: 1, mep: 260 }]} o={O3D as unknown as ORieng[]} thuMucO="cbds_vd3b/o3d" moO={(x, y, z) => Math.max(0, Math.min(1, ((z >= 17 ? 75 : 290) - kc(x, y)) / (z >= 17 ? 25 : 90)))} dem={0}
      ve={(b) => { const px = tr(36, 56); duong(b, px, t); const Q = doan(D0 - 250, Math.max(D0 - 240, chay)); b.dai(Q, { px: px * 1.5, color: m.sang, op: 0.95, cong: true, h: (i) => 17 * b.w(Q[i]) + 0.7, z: 33, mo: (i) => Math.min(1, (Q.length - 1 - i) / 12) * Math.max(0, 1 - (Q.length - i) / 70) }); }} />
    <CumChu t={t} ra={3.0} tren={[["Chỉ còn", 0.1], ["hai ngày nữa", 0.4]]} khoi="VÀNH ĐAI 3" tk={0.8} co={168} manh="dự kiến" tm={1.4} tay="thông xe" tt={1.65} mau={m} />
    <CumChu t={t} tren={[["Trên cao", 3.7], ["đoạn đầu tiên", 3.95]]} khoi="17 KM" tk={4.25} co={330} manh="băng qua" tm={4.8} tay="Thủ Đức cũ" tt={5.0} coTay={118} mau={m} />
    {g > 0 && <><svg width={1080} height={1920} style={{ position: "absolute", opacity: g }}><path d={`M${q.x} ${q.y} V${q.y + 120 * g}`} stroke={m.sang} strokeWidth={5} /><circle cx={q.x} cy={q.y} r={11} fill="#fff" stroke={m.sang} strokeWidth={6} /></svg>
      <div style={{ position: "absolute", left: q.x - 60, top: q.y + 118, opacity: g, background: m.the, border: `3px solid ${m.vien}`, padding: "8px 22px 11px", fontFamily: MO, fontWeight: 800, fontSize: 34, color: "#fff", whiteSpace: "nowrap", boxShadow: "0 10px 26px rgba(0,0,0,.5)" }}>Vinhomes Grand Park</div></>}
    <DayThe t={t} mau={m} y={1420} the={[["Quy mô", "4 LÀN", 5.6], ["Thiết kế", "100 KM/H", 6.2], ["Dự kiến", "26/12", 6.8]]} />
    <div style={{ position: "absolute", left: 60, width: 960, textAlign: "center", top: 1716, fontFamily: MO, fontWeight: 700, fontSize: 26, color: "#fff", textShadow: BONG }}>Nguồn: Tuổi Trẻ, Kiến Thức</div>
  </AbsoluteFill>;
};
