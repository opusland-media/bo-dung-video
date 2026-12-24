import React from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame } from "remotion";
import { loadFont as fSaira } from "@remotion/google-fonts/SairaCondensed";
import { loadFont as fPhudu } from "@remotion/google-fonts/Phudu";
import { loadFont as fPlay } from "@remotion/google-fonts/Playfair";
import { BanDo3D, But3D, Cam3, Nhuom, ORieng, oTo } from "../components/BanDo3D";
import { TTLT } from "./CBDSMetroTTLTData";
import O3D from "./CBDSVd3bO3D.json";
import NHA from "./CBDSVd3bNha.json";
import TUYEN from "./CBDSVd3bTuyen.json";

/** Khung thử phong cách riêng của kênh (24/12/2026), cùng một cảnh Vành đai 3 trên cao. Khung 0 = cột cây số, 1 = sơn mài, 2 = biển hiệu + gạch bông. */
type Pt = [number, number];
const R = TUYEN.pts as Pt[];
const cum = R.reduce<number[]>((a, p, i) => [...a, i ? a[i - 1] + Math.hypot(p[0] - R[i - 1][0], p[1] - R[i - 1][1]) : 0], []);
const at = (d: number): Pt => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const u = (d - cum[i - 1]) / (cum[i] - cum[i - 1]); return [R[i - 1][0] + (R[i][0] - R[i - 1][0]) * u, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * u]; };
const KM = 106.52, D0 = cum[R.findIndex((p) => p[0] === 1773.8)]; // nút Tân Vạn
const doan = (a: number, b: number, st = 4) => Array.from({ length: Math.ceil((b - a) / st) + 1 }, (_, i) => at(Math.min(b, a + i * st)));
const kc = (x: number, y: number) => R.reduce((b, p) => Math.min(b, Math.hypot(p[0] - x, p[1] - y)), 1e9);

const { fontFamily: SA } = fSaira("normal", { weights: ["600", "700", "800"], subsets: ["vietnamese", "latin"] });
const { fontFamily: PH } = fPhudu("normal", { weights: ["600", "800", "900"], subsets: ["vietnamese", "latin"] });
const { fontFamily: PF } = fPlay("normal", { weights: ["700", "900"], subsets: ["vietnamese", "latin"] });

const chu = (dong: string[], font: string, mau: string, mon: number, w = 1600, co = 300) => {
  const c = document.createElement("canvas"); c.width = w; c.height = dong.length * co * 1.12 + 40; const x = c.getContext("2d")!; x.fillStyle = mau; x.textAlign = "center"; x.font = font.replace("$", String(co));
  dong.forEach((t, i) => x.fillText(t, w / 2, co * 0.98 + i * co * 1.12, w - 40));
  if (mon) { x.globalCompositeOperation = "destination-out"; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < mon; i++) { x.globalAlpha = 0.25 + r() * 0.6; x.beginPath(); x.ellipse(r() * w, r() * c.height, 1 + r() * 9, 1 + r() * 4, r() * 3, 0, 7); x.fill(); } }
  return c;
};

const Kieu: { nhuom: Nhuom; cam: Cam3 }[] = [
  { nhuom: { mau: ["#22302B", "#8C9384", "#F6F1E4"], muc: 0.42, tu: 0.06, den: 0.72, suong: "#D9E0DC" }, cam: { cx: 2085, cy: 775, s: 3.0, tilt: 62, head: 165 } },
  { nhuom: { mau: ["#130706", "#7E1510", "#F0BD55"], muc: 0.96, tu: 0.1, den: 0.78, suong: "#190806" }, cam: { cx: 2085, cy: 775, s: 3.0, tilt: 62, head: 165 } },
  { nhuom: { mau: ["#0E5A54", "#6FB3A2", "#FBF0D3"], muc: 0.9, tu: 0.08, den: 0.7, suong: "#FBE9C6" }, cam: { cx: 2085, cy: 775, s: 3.0, tilt: 62, head: 165 } },
];

const veCanh = (k: number) => (b: But3D) => {
  const h = (d: number) => 17 * b.w(at(d)), Q = doan(D0 - 250, cum[cum.length - 1]), hs = Q.map((_, i) => h(D0 - 250 + i * 4)), mau = ["#FFFFFF", "#F6EAD0", "#DB3E2B"][k];
  const nx = at(D0 + 6.2 * KM), H = 165 * Math.PI / 180;
  if (k === 0) b.tranh(chu(["17 KM"], `800 $px ${SA}`, "#FFFFFF", 1500, 900, 340), [2008, 850], 158, H, 0.95);
  if (k === 1) b.tranh(chu(["17"], `900 $px ${PF}`, "#F0BD55", 900, 520, 440), [2005, 850], 150, H, 0.95);
  if (k === 2) b.tranh(chu(["17 KM"], `900 $px ${PH}`, "#DB3E2B", 0, 900, 330), [2008, 850], 158, H, 0.96);
  b.cau(Q, hs, { px: 34, color: mau, op: 1, nhip: 9, that: 0 });
  if (k === 0) { b.dai(Q, { px: 25, color: "#3C4043", h: (i) => hs[i] + 0.4, z: 33 }); b.dai(Q, { px: 1.6, color: "#fff", h: (i) => hs[i] + 0.5, z: 33, dash: [7, 6, 0] }); }
  if (k === 2) b.dai(Q, { px: 3, color: "#FBF0D3", h: (i) => hs[i] + 0.5, z: 33 });
  b.nha(NHA as unknown as [number, Pt[], number][], KM / 1000 * 1.5, () => 1, 0, [undefined, "#E8B04A", "#FFE9BE"][k]);
  const xe = [["#D22B2B", "#F2F2F2", "#2B4C7E"], ["#F0BD55", "#F6EAD0", "#C3241B"], ["#0E5A54", "#FBF0D3", "#F2B632"]][k];
  for (let i = 0; i < 16; i++) { const d = D0 + 3.4 * KM + i * 34, p = at(d), q = at(d + 3), g = Math.atan2(q[1] - p[1], q[0] - p[0]), n: Pt = [-Math.sin(g), Math.cos(g)], u = i % 2 ? 1 : -1, w = b.w(p) * 6; b.dat(oTo(xe[i % 3]), [p[0] + n[0] * u * w, p[1] + n[1] * u * w], h(d) + 0.5, g + (u < 0 ? Math.PI : 0), 17 * b.w(p), 34); }
  if (k === 0) { const m = (d: number, l: number, so: string, ten: string, c: number) => { const p = at(d); b.cotKm([p[0] + l, p[1]], c, so, ten, SA, H); }; m(D0 + 8.6 * KM, -40, "KM 9", "GRAND|PARK", 74); void nx; }
};

const Gach: React.FC<{ y: number; h: number }> = ({ y, h }) => (
  <svg width={1080} height={h} style={{ position: "absolute", left: 0, top: y }}>
    <defs><pattern id="gb" width="120" height="120" patternUnits="userSpaceOnUse">
      <rect width="120" height="120" fill="#FBF0D3" /><path d="M60 6 L78 42 L114 60 L78 78 L60 114 L42 78 L6 60 L42 42Z" fill="#0E5A54" /><circle cx="60" cy="60" r="17" fill="#F2B632" /><circle cx="60" cy="60" r="7" fill="#DB3E2B" />
      {[[0, 0], [120, 0], [0, 120], [120, 120]].map(([a, b], i) => <g key={i}><circle cx={a} cy={b} r="33" fill="#DB3E2B" /><circle cx={a} cy={b} r="23" fill="#FBF0D3" /><circle cx={a} cy={b} r="11" fill="#0E5A54" /></g>)}
    </pattern></defs><rect width="1080" height={h} fill="url(#gb)" />
  </svg>
);

const Lop: React.FC<{ k: number }> = ({ k }) => {
  if (k === 0) return <>
    <div style={{ position: "absolute", left: 0, right: 0, top: 205, height: 26, background: "linear-gradient(#E3E6E6,#8E9596)" }} /><div style={{ position: "absolute", left: 0, right: 0, top: 330, height: 26, background: "linear-gradient(#E3E6E6,#8E9596)" }} />
    <div style={{ position: "absolute", left: 108, right: 108, top: 165, background: "#0B4EA2", border: "8px solid #fff", outline: "8px solid #0B4EA2", borderRadius: 18, padding: "26px 36px 34px", boxSizing: "border-box", color: "#fff", fontFamily: SA, fontWeight: 800, fontSize: 138, lineHeight: 1.0, textAlign: "center", boxShadow: "0 22px 40px rgba(0,0,0,.45)" }}>Vành đai 3<div style={{ fontWeight: 700, fontSize: 84 }}>sắp thông xe</div></div>
    <div style={{ position: "absolute", left: 108, right: 108, top: 1440, background: "#F7F5EE", border: "7px solid #15181A", outline: "7px solid #F7F5EE", padding: "20px 34px 26px", color: "#15181A", fontFamily: SA, fontWeight: 700, fontSize: 78, lineHeight: 1.1, whiteSpace: "nowrap" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span>Bình Dương</span><svg width="130" height="60"><path d="M0 30H110M84 6L112 30L84 54" fill="none" stroke="#D22B2B" strokeWidth="13" /></svg><span>Long Thành</span></div>
    </div>
    <div style={{ position: "absolute", left: 108, top: 1640, fontFamily: SA, fontWeight: 600, fontSize: 30, color: "#fff", textShadow: "0 1px 6px #000" }}>Nguồn: Tuổi Trẻ</div>
  </>;
  if (k === 1) return <>
    <div style={{ position: "absolute", left: 108, top: 170, bottom: 700, width: 176, background: "#A3150F", borderTop: "10px solid #F0BD55", borderBottom: "10px solid #F0BD55", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-evenly", fontFamily: PF, fontWeight: 900, fontSize: 86, lineHeight: 1, color: "#F6EAD0" }}>{["Vành", "đai", "ba", "sắp", "thông", "xe"].map((q) => <span key={q} style={{ fontSize: q.length > 4 ? 66 : q.length > 3 ? 74 : 86 }}>{q}</span>)}</div>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 500, boxSizing: "border-box", background: "rgba(94,13,10,.985)", borderTop: "10px solid #F0BD55", padding: "44px 108px", fontFamily: PF, fontWeight: 700, fontSize: 60, lineHeight: 1.15, color: "#F6EAD0" }}>Từ Bình Dương ra Long Thành,<br />thêm một đường đi thẳng</div>
    <div style={{ position: "absolute", left: 108, top: 1650, fontFamily: PF, fontWeight: 700, fontSize: 28, color: "#F0BD55" }}>Nguồn: Tuổi Trẻ</div>
  </>;
  return <>
    <div style={{ position: "absolute", left: 108, top: 170, fontFamily: PH, fontWeight: 900, fontSize: 142, lineHeight: 0.98, color: "#DB3E2B", textShadow: "5px 5px 0 #FBF0D3, 11px 11px 0 #0E5A54", textTransform: "uppercase" }}>Vành đai 3<br /><span style={{ color: "#0E5A54", textShadow: "5px 5px 0 #FBF0D3, 11px 11px 0 #F2B632", fontSize: 112 }}>sắp thông xe</span></div>
    <Gach y={1680} h={240} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 1430, height: 250, background: "#FBF0D3", borderTop: "12px solid #DB3E2B", padding: "26px 108px", boxSizing: "border-box", fontFamily: PH, fontWeight: 800, fontSize: 60, lineHeight: 1.12, color: "#0E5A54" }}>Từ Bình Dương ra Long Thành,<br />thêm một đường đi thẳng<div style={{ fontSize: 28, fontWeight: 600, marginTop: 10 }}>Nguồn: Tuổi Trẻ</div></div>
  </>;
};

export const PhongCachThu: React.FC = () => {
  const k = Math.min(2, useCurrentFrame()), [ok, dat] = React.useState(false), [tay] = React.useState(() => delayRender("phông chữ"));
  React.useEffect(() => { Promise.all([`800 60px ${SA}`, `900 60px ${PF}`, `900 60px ${PH}`].map((f) => document.fonts.load(f, "17 KM Đường GRAND PARK"))).then(() => { dat(true); continueRender(tay); }); }, [tay]);
  if (!ok) return null;
  const q = Kieu[k];
  return <AbsoluteFill style={{ background: "#000" }}>
    <BanDo3D cam={q.cam} khung={k} nen={[{ src: "cbds_ttlt/z12.jpg", rect: TTLT.lop.z12, lop: 0 }, { src: "cbds_ttlt/z14.jpg", rect: TTLT.lop.z14, lop: 1, mep: 260 }]} o={O3D as unknown as ORieng[]} thuMucO="cbds_vd3b/o3d" moO={(x, y, z) => Math.max(0, Math.min(1, ((z >= 17 ? 75 : 290) - kc(x, y)) / (z >= 17 ? 25 : 90)))} dem={0} ve={veCanh(k)} nhuom={q.nhuom} />
    <Lop k={k} />
  </AbsoluteFill>;
};
