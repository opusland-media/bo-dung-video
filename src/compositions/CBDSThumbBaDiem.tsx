import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";
import { Brush, GoldText } from "./CBDSThumbMetroTTLT";
import { CBDSBaDiem } from "./CBDSBaDiem";

/** Ảnh bìa dọc video khu nhà ở xã hội Bà Điểm. Nền là cảnh 3D của video, chữ vàng kim loại. */
const { fontFamily: SANS } = loadMont("normal", { weights: ["700", "800", "900"], subsets: ["vietnamese", "latin"] });
const VANG = "#F2C230", giua: React.CSSProperties = { position: "absolute", left: 0, right: 0, display: "flex", justifyContent: "center" };
export const CBDSThumbBaDiem: React.FC = () => <AbsoluteFill style={{ background: "#06101C", overflow: "hidden" }}>
  <div style={{ position: "absolute", inset: 0, filter: "saturate(1.3) contrast(1.08) brightness(1.12)" }}><CBDSBaDiem bare sfx={false} at={3.2} /></div>
  <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,12,26,0.85) 0%, rgba(4,12,26,0.6) 24%, rgba(4,12,26,0) 40%, rgba(4,12,26,0) 72%, rgba(4,12,26,0.75) 88%, rgba(4,12,26,0.9) 100%)" }} />
  <div style={{ ...giua, top: 168 }}><Brush color={VANG} w={820} h={84} rot={-2} seed={4}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 44, color: "#111", letterSpacing: 1 }}>VỢ CHỒNG THU NHẬP</div></Brush></div>
  <div style={{ ...giua, top: 268 }}><GoldText size={150}>55 TRIỆU</GoldText></div>
  <div style={{ ...giua, top: 470, fontFamily: SANS, fontWeight: 900, fontSize: 56, color: "#fff", textShadow: "0 4px 14px rgba(0,0,0,.8)" }}>CÓ THỂ MUA NHÀ NÀY?</div>
  <div style={{ ...giua, top: 1530 }}><Brush color={VANG} w={840} h={112} rot={-2} seed={9}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 48, color: "#111" }}>NHÀ Ở XÃ HỘI BÀ ĐIỂM</div></Brush></div>
  <div style={{ position: "absolute", left: 108, right: 108, top: 1690, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 22, color: "rgba(255,255,255,0.88)" }}>Mô hình minh họa · Điều kiện thu nhập theo quy định TP.HCM</div>
</AbsoluteFill>;
