import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { BanDoDem, ChongDienTich, ConDau, LopNam, NhanNam, Pt, ToLich, VeTinhQuaNam, dienTichHa, tyLeThat } from "../components/BanDoFX";
import { FX } from "./BanDoFXData";

/** Video mẫu 4 hiệu ứng bản đồ duyệt 23/12/2026. Chỉ để xem thử, không đăng. */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const FPS = 30, W = 1398, H = 2135;
export const BDFX_FRAMES = 22 * FPS;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const LT = FX.lt as Pt[], TSN = FX.tsn as Pt[];
const oLT = { lat: 10.78, z: 14 }, oTSN = { lat: 10.82, z: 15 };
const LAN = Math.round(dienTichHa(LT, oLT) / dienTichHa(TSN, oTSN) * 10) / 10;

const NAM: LopNam[] = [
  { src: "bando_fx/2018.jpg", nam: "2018", ghi: "Còn là rừng cao su", a: 0 },
  { src: "bando_fx/2023.jpg", nam: "2023", ghi: "Đang san nền", a: 1.8 },
  { src: "bando_fx/2026.jpg", nam: "2026", ghi: "Đã thấy rõ nhà ga", a: 4.0 },
];
// máy quay: [giây, tâm x, tâm y, phóng]
const CAM = [[0, 690, 1130, 0.95], [6, 690, 1130, 1.04], [7, 680, 1080, 1.0], [12, 680, 1080, 1.04], [17, 700, 1080, 1.0], [22, 700, 1068, 0.92]];
const cam = (t: number, i: number) => interpolate(t, CAM.map((c) => c[0]), CAM.map((c) => c[i]), { ...clamp, easing: Easing.inOut(Easing.sin) });
const hien = (t: number, a: number, b: number) => interpolate(t, [a, a + 0.35, b - 0.35, b], [0, 1, 1, 0], clamp);

const Chu: React.FC<{ o: number; lon: string; nho: string }> = ({ o, lon, nho }) => (
  <div style={{ position: "absolute", left: 108, width: 864, top: 190, opacity: o, fontFamily: F, color: "#fff", textShadow: "0 3px 16px rgba(0,0,0,0.85)" }}>
    <div style={{ fontWeight: 800, fontSize: 68, lineHeight: 1.14, letterSpacing: -1.5 }}>{lon}</div>
    <div style={{ fontWeight: 600, fontSize: 38, lineHeight: 1.35, marginTop: 14 }}>{nho}</div>
  </div>
);
const Tieng: React.FC<{ s: number; f: string; v?: number }> = ({ s, f, v = 0.8 }) => <Sequence from={Math.round(s * FPS)}><Audio src={staticFile("audio/" + f)} volume={v} /></Sequence>;

export const BanDoFXDemo: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  const s = cam(t, 3), tx = 540 - cam(t, 1) * s, ty = 960 - cam(t, 2) * s;
  const d = "M" + LT.map((p) => p.join(" ")).join("L") + "Z";
  const ve = interpolate(t, [6.2, 7.6], [0, 1], clamp), dem = interpolate(t, [17, 18], [0, 1], clamp);
  const toi = hien(t, 12, 17) * 0.45;
  return (
    <AbsoluteFill style={{ background: "#060A14", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${s})` }}>
        <VeTinhQuaNam t={t} lop={NAM} w={W} h={H} filter="saturate(0.95) brightness(0.86)" khung={[-tx / s, (1080 - tx) / s]} />
        <BanDoDem t={t} src="bando_fx/dem.jpg" w={W} h={H} a={17} tam={[700, 1130]} />
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <path d={d} fill="#F4C542" fillOpacity={0.13 * ve * (1 - dem)} stroke="#F4C542" strokeWidth={2} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ve} />
        </svg>
        <ChongDienTich t={t} src="bando_fx/tsn.jpg" wh={FX.tsnWH as [number, number]} ring={TSN} tyLe={tyLeThat(oTSN, oLT)} tu={[330, 760]} den={[620, 1130]} xoay={-24} a={7.8} dap={9.8} b={11.8} />
      </div>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,8,12,0.72) 0%, rgba(4,8,12,0) 32%, rgba(4,8,12,0) 82%, rgba(4,8,12,0.6) 100%)" }} />
      <AbsoluteFill style={{ background: "#05080C", opacity: toi }} />
      <div style={{ opacity: interpolate(t, [5.9, 6.2], [1, 0], clamp) }}><NhanNam t={t} lop={NAM} top={180} /></div>
      <Chu o={hien(t, 7.4, 12)} lon={`Rộng gấp khoảng ${String(LAN).replace(".", ",")} lần`} nho="Sân bay Tân Sơn Nhất đặt vào khu đang xây của sân bay Long Thành" />
      <ToLich t={t} a={12.4} b={16.6} thang="Tháng 12, 2026" ngay="23" at={[540, 900]} rong={480} />
      <ConDau t={t} a={14.2} b={16.6} chu="ĐÃ DUYỆT" at={[600, 1075]} co={92} />
      <Chu o={hien(t, 18.2, 23)} lon="Khi cả vùng lên đèn" nho="Dùng cho đoạn kết, nói về tương lai" />
      <div style={{ position: "absolute", left: 108, right: 108, bottom: 158, fontFamily: F, fontWeight: 500, fontSize: 24, color: "rgba(255,255,255,0.75)", textAlign: "center" }}>
        {t < 17 ? "Ảnh vệ tinh: Esri, Maxar. Ranh: OpenStreetMap" : "Minh họa. Đường: OpenStreetMap"}
      </div>
      <Tieng s={2.1} f="cs_cut/swoosh.wav" v={0.5} /><Tieng s={4.3} f="cs_cut/swoosh.wav" v={0.5} />
      <Tieng s={7.4} f="cs_cut/snap.wav" /><Tieng s={9.8} f="cs_foley/desk_thock.wav" v={1} />
      <Tieng s={12.65} f="cs_foley/paper_slide.wav" /><Tieng s={14.2} f="cs_foley/desk_thock.wav" v={1} />
      <Tieng s={17.3} f="cs_cut/swoosh.wav" v={0.5} />
    </AbsoluteFill>
  );
};
