import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadScript } from "@remotion/google-fonts/DancingScript";
import type { Cam3 } from "../components/BanDo3D";
import { Brush, Chip, GoldText } from "./CBDSThumbMetroTTLT";
import { CBDSVd3b } from "./CBDSVd3b";

/** Ảnh bìa dọc video "Vành đai 3: 17 km trên cao dự kiến thông xe 26/12". Nền là cảnh 3D của video, chữ vàng kim loại. */
const { fontFamily: SANS } = loadMont("normal", { weights: ["700", "800", "900"], subsets: ["vietnamese", "latin"] });
const { fontFamily: SCRIPT } = loadScript("normal", { weights: ["700"], subsets: ["vietnamese", "latin"] });
const GOLDB = "#F2C230", giua: React.CSSProperties = { position: "absolute", left: 0, right: 0, display: "flex", justifyContent: "center" };
const quay = (c: Cam3): Cam3 => ({ ...c, s: 3.1, tilt: 64, head: 170 });

export const CBDSThumbVd3b: React.FC = () => <AbsoluteFill style={{ background: "#06101C", overflow: "hidden" }}>
  <div style={{ position: "absolute", inset: 0, filter: "saturate(1.3) contrast(1.1) brightness(1.15)" }}><div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: "translate(0px, 40px) scale(2.3)" }}><CBDSVd3b bare sfx={false} at={765} quay={quay} net={2.3} /></div></div>
  <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,12,26,0.9) 0%, rgba(4,12,26,0.72) 30%, rgba(4,12,26,0) 42%, rgba(4,12,26,0) 68%, rgba(4,12,26,0.7) 82%, rgba(4,12,26,0.92) 100%)" }} />
  <div style={{ ...giua, top: 168 }}><Brush color={GOLDB} w={820} h={78} rot={-2} seed={4}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 40, color: "#111", letterSpacing: 1 }}>17 KM TRÊN CAO ĐẦU TIÊN</div></Brush></div>
  <div style={{ ...giua, top: 262 }}><GoldText size={134}>VÀNH ĐAI 3</GoldText></div>
  <div style={{ ...giua, top: 440 }}><div style={{ fontFamily: SCRIPT, fontWeight: 700, fontSize: 90, color: "#fff", transform: "rotate(-4deg)", textShadow: "0 4px 16px rgba(0,0,0,0.95)" }}>dự kiến thông xe</div></div>
  <div style={{ ...giua, top: 600 }}><Brush color="#B3261E" w={560} h={130} rot={-1.5} seed={7}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 104, color: "#fff" }}>26/12</div></Brush></div>
  <div style={{ ...giua, top: 1310, gap: 56 }}><Chip big="17" small="km trên cao" /><Chip big="4" small="làn cao tốc" c="#5FE3FF" /><Chip big="100" small="km/h thiết kế" /></div>
  <div style={{ ...giua, top: 1590 }}><Brush color={GOLDB} w={820} h={108} rot={-2} seed={9}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 50, color: "#111" }}>CHẠY QUA NHỮNG ĐÂU?</div></Brush></div>
  <div style={{ position: "absolute", left: 108, right: 108, top: 1740, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 16, color: "rgba(255,255,255,0.8)" }}>Hình minh họa · Chờ thông báo chính thức · Nguồn: Tuổi Trẻ, Kiến Thức</div>
</AbsoluteFill>;
