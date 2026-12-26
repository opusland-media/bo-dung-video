import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";
import { Cam3 } from "../components/BanDo3D";
import { Brush, GoldText } from "./CBDSThumbMetroTTLT";
import { CBDSDinh, TheThua } from "./CBDSDinh";

/** Ảnh bìa dọc video "Nhà bạn có dính metro Thủ Dầu Một không?". Nền là cảnh năm thửa đất của video, lớp mờ nhẹ trên và dưới. */
const { fontFamily: SANS } = loadMont("normal", { weights: ["700", "900"], subsets: ["vietnamese", "latin"] });
const GOLDB = "#F2C230", AT = 198, giua: React.CSSProperties = { position: "absolute", left: 0, right: 0, display: "flex", justifyContent: "center" };
const QUAY: Cam3 = { cx: 0, cy: -3.5, s: 18.2, tilt: 30, head: -4 };
export const CBDSThumbDinh: React.FC = () => <AbsoluteFill style={{ background: "#06101C", overflow: "hidden" }}>
  <div style={{ position: "absolute", inset: 0, filter: "saturate(1.2) contrast(1.06) brightness(1.14)" }}><CBDSDinh bare sfx={false} at={AT} quay={QUAY} net={1.6} /></div>
  <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,12,26,0.9) 0%, rgba(4,12,26,0.68) 24%, rgba(4,12,26,0) 36%, rgba(4,12,26,0) 72%, rgba(4,12,26,0.7) 84%, rgba(4,12,26,0.92) 100%)" }} />
  <TheThua t={AT / 30} cam={QUAY} />
  <div style={{ ...giua, top: 150 }}><Brush color={GOLDB} w={800} h={92} rot={-2} seed={4}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 46, color: "#111", letterSpacing: 1 }}>METRO THỦ DẦU MỘT</div></Brush></div>
  <div style={{ ...giua, top: 262 }}><GoldText size={104}>NHÀ BẠN</GoldText></div>
  <div style={{ ...giua, top: 396 }}><GoldText size={90}>CÓ DÍNH KHÔNG?</GoldText></div>
  <div style={{ ...giua, top: 1530 }}><Brush color={GOLDB} w={860} h={112} rot={-2} seed={9}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 50, color: "#111" }}>TRẢ LỜI TỪNG ĐƯỜNG</div></Brush></div>
  <div style={{ position: "absolute", left: 108, right: 108, top: 1700, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 20, color: "#fff", textShadow: "0 2px 6px #000" }}>Hình minh họa, không phải ranh thu hồi thật</div>
</AbsoluteFill>;
