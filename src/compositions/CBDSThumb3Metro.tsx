import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";
import { Cam3 } from "../components/BanDo3D";
import { Brush, GoldText } from "./CBDSThumbMetroTTLT";
import { CBDS3Metro, Ghim3 } from "./CBDS3Metro";

/** Ảnh bìa dọc video "3 tuyến metro khởi công 4/1". Nền là bản đồ của video, lớp mờ nhẹ trên và dưới. */
const { fontFamily: SANS } = loadMont("normal", { weights: ["700", "900"], subsets: ["vietnamese", "latin"] });
const GOLDB = "#F2C230", AT = 1565, giua: React.CSSProperties = { position: "absolute", left: 0, right: 0, display: "flex", justifyContent: "center" };
const QUAY: Cam3 = { cx: 2330, cy: 2330, s: 0.335, tilt: 3, head: 0 };
export const CBDSThumb3Metro: React.FC = () => <AbsoluteFill style={{ background: "#06101C", overflow: "hidden" }}>
  <div style={{ position: "absolute", inset: 0, filter: "saturate(1.25) contrast(1.06) brightness(1.18)" }}><CBDS3Metro bare sfx={false} at={AT} quay={() => QUAY} net={1.6} /></div>
  <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,12,26,0.88) 0%, rgba(4,12,26,0.6) 22%, rgba(4,12,26,0) 34%, rgba(4,12,26,0) 72%, rgba(4,12,26,0.7) 84%, rgba(4,12,26,0.92) 100%)" }} />
  <Ghim3 t={AT / 30} cam={QUAY} />
  <div style={{ ...giua, top: 150 }}><Brush color={GOLDB} w={800} h={92} rot={-2} seed={4}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 48, color: "#111", letterSpacing: 1 }}>4/1 LÀM LỄ KHỞI CÔNG</div></Brush></div>
  <div style={{ ...giua, top: 262 }}><GoldText size={104}>3 TUYẾN METRO</GoldText></div>
  <div style={{ ...giua, top: 410, fontFamily: SANS, fontWeight: 900, fontSize: 46, color: "#fff", textShadow: "0 3px 10px #000, 0 0 22px #000" }}>TP.HCM DỰ KIẾN ĐẦU NĂM 2027</div>
  <div style={{ ...giua, top: 1560 }}><Brush color={GOLDB} w={840} h={112} rot={-2} seed={9}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 54, color: "#111" }}>BAO GIỜ THI CÔNG?</div></Brush></div>
  <div style={{ position: "absolute", left: 108, right: 108, top: 1710, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 20, color: "#fff", textShadow: "0 2px 6px #000" }}>Hướng tuyến minh họa. Nguồn: Thanh Niên, Dân trí</div>
</AbsoluteFill>;
