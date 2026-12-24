import React from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig, cancelRender } from "remotion";
import { KhuDoThi, type DuLieu, type TrangThai } from "../components/KhuDoThi3D";
import { CumChu, MAU, useChuSan } from "../components/CumChu";

/** Clip thử (chưa có giọng): vệ tinh, ranh đất, hồ và nhà mọc lên, bay quanh hồ, lên đèn. Khu nhà ở xã hội Bà Điểm. */
export const BD_THU_GIAY = 16;
const kep = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** [giây, nhìn x, nhìn z, nhìn cao, khoảng cách, độ cúi, hướng (0 = nhìn về bắc)] */
const MAY: number[][] = [
  [0, 0, 60, 0, 8600, 84, 0], [2.6, 0, 40, 0, 3900, 66, -4], [4.4, 40, 60, 0, 2900, 44, -14], [7.6, 60, 60, 20, 1950, 25, -24], [10.2, 50, 0, 75, 1080, 13, -8], [12.8, 90, -10, 85, 960, 11, 13], [16, 40, 60, 60, 1560, 16, 22]];
const noi = (t: number, c: number) => {
  const n = MAY.length; let i = 0; while (i < n - 2 && t > MAY[i + 1][0]) i++;
  const f = (v: number) => (c === 4 ? Math.log(v) : v), T = (j: number) => MAY[j][0], V = (j: number) => f(MAY[j][c]), dh = (j: number) => { if (j === 0 || j === n - 1) return 0; const a = (V(j) - V(j - 1)) / (T(j) - T(j - 1)), b = (V(j + 1) - V(j)) / (T(j + 1) - T(j)); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const h = T(i + 1) - T(i), s = Math.min(1, Math.max(0, (t - T(i)) / h)), r = (2 * s ** 3 - 3 * s ** 2 + 1) * V(i) + (s ** 3 - 2 * s ** 2 + s) * h * dh(i) + (-2 * s ** 3 + 3 * s ** 2) * V(i + 1) + (s ** 3 - s ** 2) * h * dh(i + 1); return c === 4 ? Math.exp(r) : r;
};
export const trangThai = (t: number): TrangThai => {
  const [x, z, y, kc, cui, huong] = [1, 2, 3, 4, 5, 6].map((c) => noi(t, c)), p = (cui * Math.PI) / 180, h = (huong * Math.PI) / 180, nhin = new THREE.Vector3(x, y, z);
  return { t, nhin, mat: new THREE.Vector3(x - Math.sin(h) * Math.cos(p) * kc, y + Math.sin(p) * kc, z + Math.cos(h) * Math.cos(p) * kc), fov: 46, lan: interpolate(t, [2.9, 6.2], [-40, 1600], kep), moc: t - 3.6, ranh: interpolate(t, [0.7, 2.7], [0, 1], kep), ranhMo: interpolate(t, [5.6, 6.6], [1, 0], kep), toi: interpolate(t, [11, 14.6], [0, 0.86], kep) };
};
const Canh: React.FC<{ t: number }> = ({ t }) => {
  const { width, height } = useVideoConfig(), net = typeof window === "undefined" ? 1 : Math.min(2, window.devicePixelRatio || 1), cv = React.useRef<HTMLCanvasElement>(null), lo = React.useRef<HTMLCanvasElement>(null), [k, dat] = React.useState<KhuDoThi | null>(null), [cho] = React.useState(() => delayRender("dựng cảnh 3D", { timeoutInMilliseconds: 240000 }));
  React.useEffect(() => { (async () => {
    const f = (n: string) => staticFile(`cbds_bd/${n}`), L = new THREE.TextureLoader(), [d, a, b, c, v, e, g] = await Promise.all([fetch(f("du-lieu.json")).then((r) => r.json()), L.loadAsync(f("mat-dat.jpg")), L.loadAsync(f("sat17.jpg")), L.loadAsync(f("sat13.jpg")), L.loadAsync(f("sat16.jpg")), L.loadAsync(f("den-dat.jpg")), L.loadAsync(f("sat18.jpg"))]);
    dat(new KhuDoThi(cv.current!, Math.round(width * net), Math.round(height * net), d as DuLieu, { dat: a, den: e, gan: g, sat: b, vua: v, rong: c })); })().catch(cancelRender); }, []);
  React.useLayoutEffect(() => { if (!k) return; const s = trangThai(t); k.ve(s); const g = lo.current!.getContext("2d")!; g.clearRect(0, 0, 270, 480); if (s.toi > 0.3) { g.filter = "brightness(.56) contrast(2.8) blur(4px)"; g.drawImage(cv.current!, -20, -20, 310, 520); g.drawImage(cv.current!, 0, 0, 270, 480); } continueRender(cho); }, [k, t]);
  const S: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };
  return <><canvas ref={cv} style={S} /><canvas ref={lo} width={270} height={480} style={{ ...S, mixBlendMode: "screen", opacity: interpolate(t, [11.8, 14.4], [0, 0.5], kep) }} /></>;
};
export const CBDSBaDiemThu: React.FC<{ chu?: boolean }> = ({ chu = true }) => {
  const t = useCurrentFrame() / useVideoConfig().fps; useChuSan();
  return <AbsoluteFill style={{ background: "#9db4c4" }}>
    <Canh t={t} />
    {chu && <>
      <CumChu t={t} ra={3.1} tren={[["KHU NHÀ Ở XÃ HỘI", 0.5]]} khoi="BÀ ĐIỂM" tk={0.8} mau={MAU.bac} y={190} />
      <CumChu t={t} ra={7.4} tren={[["QUY MÔ GẦN", 3.7]]} khoi="192 HA" tk={4} mau={MAU.bac} y={190} />
      <CumChu t={t} ra={11.2} tren={[["MẶT HỒ HƠN", 7.9]]} khoi="45 HA" tk={8.2} mau={MAU.bac} y={190} />
      <CumChu t={t} tren={[["KHOẢNG", 12.6]]} khoi="45.000 CĂN" tk={12.9} mau={MAU.bac} y={190} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 1722, textAlign: "center", color: "#fff", font: "600 28px 'Be Vietnam Pro', sans-serif", textShadow: "0 1px 3px rgba(0,0,0,.8), 0 0 12px rgba(0,0,0,.5)", opacity: interpolate(t, [3.4, 4], [0, 1], kep) }}>Mô hình minh họa theo quy hoạch 1/500</div>
    </>}
  </AbsoluteFill>;
};
