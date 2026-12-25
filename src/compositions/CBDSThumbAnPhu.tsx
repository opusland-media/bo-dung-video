import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";
import { Cam3, chieu } from "../components/BanDo3D";
import { Brush, GoldText } from "./CBDSThumbMetroTTLT";
import { CBDSAnPhu, camAnPhu } from "./CBDSAnPhu";

/** Ảnh bìa dọc video "Nút giao An Phú: N1.1 dự kiến kịp Tết, N1.2 thì chưa". Nền là cảnh 3D của video, chữ vàng kim loại. */
const { fontFamily: SANS } = loadMont("normal", { weights: ["700", "800", "900"], subsets: ["vietnamese", "latin"] });
const GOLDB = "#F2C230", AT = 1690, giua: React.CSSProperties = { position: "absolute", left: 0, right: 0, display: "flex", justifyContent: "center" };
const quay = (c: Cam3): Cam3 => ({ ...c, cx: 1074, cy: 1624, s: 17, tilt: 48, head: -8 });
const The: React.FC<{ p: [number, number]; dx: number; dy: number; mau: string; a: string; b: string }> = ({ p, dx, dy, mau, a, b }) => {
  const q = chieu(quay(camAnPhu(AT / 30)), p, 1.9), x = Math.max(108, Math.min(612, q.x + dx)), y = q.y + dy;
  return <><svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}><path d={`M${q.x} ${q.y} L${x + 180} ${y + 70}`} stroke="#fff" strokeWidth={5} /><circle cx={q.x} cy={q.y} r={13} fill={mau} stroke="#fff" strokeWidth={5} /></svg>
    <div style={{ position: "absolute", left: x, top: y, width: 360, background: mau, color: "#111", fontFamily: SANS, textAlign: "center", padding: "8px 0 12px", border: "5px solid #fff", boxSizing: "border-box", boxShadow: "0 16px 40px rgba(0,0,0,.6)" }}><div style={{ fontWeight: 900, fontSize: 84, lineHeight: 1 }}>{a}</div><div style={{ fontWeight: 800, fontSize: 36 }}>{b}</div></div></>;
};
export const CBDSThumbAnPhu: React.FC = () => <AbsoluteFill style={{ background: "#06101C", overflow: "hidden" }}>
  <div style={{ position: "absolute", inset: 0, filter: "saturate(1.25) contrast(1.06) brightness(1.18)" }}><CBDSAnPhu bare sfx={false} at={AT} quay={quay} net={1.6} /></div>
  {/* mờ nhẹ trên và dưới cho chữ nổi: anh Hoàng dặn 25/12/2026, áp dụng cho mọi ảnh bìa */}
  <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,12,26,0.88) 0%, rgba(4,12,26,0.6) 22%, rgba(4,12,26,0) 34%, rgba(4,12,26,0) 68%, rgba(4,12,26,0.7) 82%, rgba(4,12,26,0.92) 100%)" }} />
  <div style={{ ...giua, top: 160 }}><Brush color={GOLDB} w={700} h={96} rot={-2} seed={4}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 52, color: "#111", letterSpacing: 1 }}>NÚT GIAO AN PHÚ</div></Brush></div>
  <div style={{ ...giua, top: 270 }}><GoldText size={132}>THÊM 1 CẦU</GoldText></div>
  <The p={[1090, 1629]} dx={60} dy={-330} mau={GOLDB} a="N1.1" b="Dự kiến 27 Tết" /><The p={[1052, 1637]} dx={-260} dy={190} mau="#FF9F43" a="N1.2" b="Chưa kịp" />
  <div style={{ ...giua, top: 1560 }}><Brush color={GOLDB} w={840} h={112} rot={-2} seed={9}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 54, color: "#111" }}>TẾT NÀY ĐI HƯỚNG NÀO?</div></Brush></div>
  <div style={{ position: "absolute", left: 108, right: 108, top: 1716, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 20, color: "#fff", textShadow: "0 2px 6px #000" }}>Cầu 3D là hình minh họa. Các mốc là dự kiến. Nguồn: Báo Xây dựng</div>
</AbsoluteFill>;
