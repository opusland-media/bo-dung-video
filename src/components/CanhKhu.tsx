import React from "react";
import * as THREE from "three";
import { cancelRender, continueRender, delayRender, interpolate, staticFile, useVideoConfig } from "remotion";
import { KhuDoThi, type DuLieu, type TrangThai, type ViTri } from "./KhuDoThi3D";

/** Khung vẽ cảnh khu Bà Điểm 3D theo trạng thái `s`; tối thì thêm quầng sáng đèn. */
export const CanhKhu: React.FC<{ t: number; s: TrangThai }> = ({ t, s }) => {
  const { width, height } = useVideoConfig(), net = typeof window === "undefined" ? 1 : Math.min(2, window.devicePixelRatio || 1), cv = React.useRef<HTMLCanvasElement>(null), lo = React.useRef<HTMLCanvasElement>(null), [k, dat] = React.useState<KhuDoThi | null>(null), [cho] = React.useState(() => delayRender("dựng cảnh 3D", { timeoutInMilliseconds: 240000 }));
  React.useEffect(() => { (async () => {
    const f = (n: string) => staticFile(`cbds_bd/${n}`), L = new THREE.TextureLoader(), J = (n: string) => fetch(f(n)).then((r) => r.json()), [d, vt, a, b, c, v, e, g, s15] = await Promise.all([J("du-lieu.json"), J("vi-tri.json"), ...["mat-dat", "sat17", "sat13", "sat16", "den-dat", "sat18", "sat15"].map((n) => L.loadAsync(f(n + ".jpg")))]) as [DuLieu, ViTri, ...THREE.Texture[]];
    dat(new KhuDoThi(cv.current!, Math.round(width * net), Math.round(height * net), d, vt, { dat: a, den: e, gan: g, s15, sat: b, vua: v, rong: c })); })().catch(cancelRender); }, []);
  React.useLayoutEffect(() => { if (!k) return; k.ve(s); const g = lo.current!.getContext("2d")!; g.clearRect(0, 0, 270, 480); if (s.toi > 0.2) { g.filter = "brightness(.56) contrast(2.8) blur(4px)"; g.drawImage(cv.current!, -20, -20, 310, 520); g.drawImage(cv.current!, 0, 0, 270, 480); } continueRender(cho); }, [k, t]);
  const S: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };
  return <><canvas ref={cv} style={S} /><canvas ref={lo} width={270} height={480} style={{ ...S, mixBlendMode: "screen", opacity: interpolate(s.toi, [0.2, 0.86], [0, 0.5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }} /></>;
};
