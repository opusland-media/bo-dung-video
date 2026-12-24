import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";
import type { Cam3 } from "../components/BanDo3D";
import { Brush, GoldText } from "./CBDSThumbMetroTTLT";
import { CBDSVd3b } from "./CBDSVd3b";

/** Ảnh bìa dọc video "Vành đai 3: 17 km trên cao dự kiến thông xe 26/12". Nền là cảnh 3D của video, chữ vàng kim loại. */
const { fontFamily: SANS } = loadMont("normal", { weights: ["700", "800", "900"], subsets: ["vietnamese", "latin"] });
const GOLDB = "#F2C230", giua: React.CSSProperties = { position: "absolute", left: 0, right: 0, display: "flex", justifyContent: "center" };
const quay = (c: Cam3): Cam3 => ({ ...c, s: 4.6, tilt: 62, head: -5 });

export const CBDSThumbVd3b: React.FC = () => <AbsoluteFill style={{ background: "#06101C", overflow: "hidden" }}>
  <div style={{ position: "absolute", inset: 0, filter: "saturate(1.3) contrast(1.1) brightness(1.15)" }}><div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: "translate(-42px, 130px) scale(1.55)" }}><CBDSVd3b bare sfx={false} at={1440} quay={quay} net={1.6} /></div></div>
  <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,12,26,0.88) 0%, rgba(4,12,26,0.6) 22%, rgba(4,12,26,0) 34%, rgba(4,12,26,0) 68%, rgba(4,12,26,0.7) 82%, rgba(4,12,26,0.92) 100%)" }} />
  <div style={{ ...giua, top: 168 }}><Brush color={GOLDB} w={820} h={78} rot={-2} seed={4}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 40, color: "#111", letterSpacing: 1 }}>17 KM TRÊN CAO ĐẦU TIÊN</div></Brush></div>
  <div style={{ ...giua, top: 262 }}><GoldText size={134}>VÀNH ĐAI 3</GoldText></div>
  <div style={{ ...giua, top: 1590 }}><Brush color={GOLDB} w={820} h={108} rot={-2} seed={9}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 50, color: "#111" }}>CHẠY QUA NHỮNG ĐÂU?</div></Brush></div>
  <div style={{ position: "absolute", left: 108, right: 108, top: 1740, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 16, color: "rgba(255,255,255,0.8)" }}>Hình minh họa · Chờ thông báo chính thức · Nguồn: Tuổi Trẻ, Kiến Thức</div>
</AbsoluteFill>;
