import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadScript } from "@remotion/google-fonts/DancingScript";
import type { Cam3 } from "../components/BanDo3D";
import { CumChu, MAU, useChuSan } from "../components/CumChu";
import { CBDSMetroTTLT } from "./CBDSMetroTTLT";

/** Ảnh bìa dọc video "Metro Thủ Thiêm – Long Thành: sao chưa khởi công?" (kênh Chuyện BĐS).
 * Nền: cảnh 3D quay gần tàu metro của video, máy quay riêng cho bìa (`quay`).
 * Chữ theo docs/feedback-cover-thumbnail-style.md: vàng kim loại có viền, dải cọ, chữ script trắng, CTA đáy.
 */
const { fontFamily: SANS } = loadMont("normal", { weights: ["700", "800", "900"], subsets: ["vietnamese", "latin"] });
const { fontFamily: SCRIPT } = loadScript("normal", { weights: ["700"], subsets: ["vietnamese", "latin"] });

const GOLD_TEXT = "linear-gradient(180deg, #FFF6D2 0%, #F7D980 30%, #D59B2E 55%, #F3CF73 75%, #FFF0B8 100%)";
const GOLDB = "#F2C230", CYAN = "#5FE3FF";
const CREDIT = "Hướng tuyến theo phương án nghiên cứu, có thể điều chỉnh · Nguồn: Dân trí, Thanh Niên";
const MAP_FRAME = 773; // tàu trên cao chạy về phía sân bay
const quay = (c: Cam3): Cam3 => ({ ...c, s: 2.3, tilt: 66, head: 128.04 + 156 });

export const Brush: React.FC<{ color: string; w: number; h: number; rot?: number; seed?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ color, w, h, rot = -2, seed = 3, children, style }) => (
  <div style={{ position: "relative", width: w, height: h, transform: `rotate(${rot}deg)`, display: "flex", alignItems: "center", justifyContent: "center", ...style }}>
    <svg width={w + 60} height={h + 40} style={{ position: "absolute", left: -30, top: -20, overflow: "visible" }}>
      <defs>
        <filter id={`b${seed}`} x="-10%" y="-30%" width="120%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.22" numOctaves="3" seed={seed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id={`s${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.004 0.6" numOctaves="2" seed={seed + 5} /><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.16 0" /></filter>
      </defs>
      <g filter={`url(#b${seed})`}>
        <path d={`M30 24 Q ${(w + 60) / 2} 6 ${w + 36} 22 L ${w + 50} ${h + 18} Q ${(w + 60) / 2} ${h + 34} 14 ${h + 16} Z`} fill={color} />
      </g>
    </svg>
    <div style={{ position: "relative", whiteSpace: "nowrap" }}>{children}</div>
  </div>
);

export const GoldText: React.FC<{ size: number; children: React.ReactNode; ls?: number }> = ({ size, children, ls = 0 }) => (
  <div style={{ filter: "drop-shadow(3px 0 0 #3A2406) drop-shadow(-3px 0 0 #3A2406) drop-shadow(0 3px 0 #3A2406) drop-shadow(0 -3px 0 #3A2406) drop-shadow(0 7px 0 #2A1804) drop-shadow(0 16px 28px rgba(0,0,0,0.7))" }}>
    <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: size, lineHeight: 0.95, letterSpacing: ls, backgroundImage: GOLD_TEXT, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", padding: "0.2em 0.03em 0.05em", whiteSpace: "nowrap" }}>{children}</div>
  </div>
);

export const Chip: React.FC<{ big: string; small: string; c?: string; scale?: number }> = ({ big, small, c = GOLDB, scale = 1 }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 * scale }}>
    <div style={{ width: 150 * scale, height: 150 * scale, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, #1E3A5C, #081428 75%)", border: `${6 * scale}px solid ${c}`, boxShadow: `0 0 ${24 * scale}px ${c}88, 0 10px 24px rgba(0,0,0,0.6)`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 900, fontSize: (big.length > 3 ? 40 : 46) * scale, color: "#fff" }}>{big}</div>
    <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 28 * scale, color: "#fff", textShadow: "0 3px 10px rgba(0,0,0,0.9)", whiteSpace: "nowrap" }}>{small}</div>
  </div>
);

export const CBDSThumbMetroTTLT: React.FC = () => (
  <AbsoluteFill style={{ background: "#06101C", overflow: "hidden" }}>
    <div style={{ position: "absolute", inset: 0, filter: "saturate(1.3) contrast(1.12) brightness(1.15)" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: "translate(-170px, 60px) scale(2.6)", transformOrigin: "50% 50%" }}><CBDSMetroTTLT bare sfx={false} noCredit at={MAP_FRAME} quay={quay} net={2.6} /></div>
    </div>
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,12,26,0.95) 0%, rgba(4,12,26,0.85) 28%, rgba(4,12,26,0.05) 42%, rgba(4,12,26,0.05) 66%, rgba(4,12,26,0.8) 80%, rgba(4,12,26,0.95) 100%)" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 168, display: "flex", justifyContent: "center" }}>
      <Brush color={GOLDB} w={820} h={78} rot={-2} seed={4}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 40, color: "#111", letterSpacing: 1 }}>THỦ THIÊM → LONG THÀNH</div></Brush>
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 262, display: "flex", justifyContent: "center" }}><GoldText size={113}>METRO 46 KM</GoldText></div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 424, display: "flex", justifyContent: "center" }}>
      <div style={{ fontFamily: SCRIPT, fontWeight: 700, fontSize: 86, color: "#fff", transform: "rotate(-4deg)", textShadow: "0 4px 16px rgba(0,0,0,0.95)" }}>ra thẳng sân bay</div>
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 580, display: "flex", justifyContent: "center" }}>
      <Brush color="#B3261E" w={820} h={104} rot={-1.5} seed={7}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 56, color: "#fff" }}>SAO CHƯA KHỞI CÔNG?</div></Brush>
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 1280, display: "flex", justifyContent: "center", gap: 56 }}>
      <Chip big="18" small="nhà ga" /><Chip big="14" small="ga làm trước" c={CYAN} /><Chip big="2030" small="mục tiêu xong" />
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 1580, display: "flex", justifyContent: "center" }}>
      <Brush color={GOLDB} w={820} h={108} rot={-2} seed={9}><div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 50, color: "#111" }}>VƯỚNG Ở ĐÂU?</div></Brush>
    </div>
    <div style={{ position: "absolute", left: 108, right: 108, top: 1738, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 16, color: "rgba(255,255,255,0.75)" }}>{CREDIT}</div>
  </AbsoluteFill>
);

/** Bìa chữ bạc 3D, cùng kiểu chữ với video (bản A sáng trên, anh Hoàng chốt 24/12) */
export const CBDSThumbMetroTTLTBac: React.FC = () => {
  const san = useChuSan(), the: [string, string][] = [["Toàn tuyến", "18 NHÀ GA"], ["Làm trước", "14 GA"], ["Mục tiêu xong", "2030"]];
  return <AbsoluteFill style={{ background: "#06101C", overflow: "hidden" }}>
    <div style={{ position: "absolute", inset: 0, filter: "saturate(1.2) contrast(1.08) brightness(1.1)" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: "translate(-170px, 60px) scale(2.6)", transformOrigin: "50% 50%" }}><CBDSMetroTTLT bare sfx={false} noCredit at={MAP_FRAME} quay={quay} net={2.6} /></div>
    </div>
    {san && <>
      <CumChu t={2} tren={[["Thủ Thiêm", -9], ["Long Thành", -9]]} khoi="METRO 46 KM" tk={-1.6} manh="ra thẳng" tm={-9} tay="sân bay" tt={-9} coTay={150} mau={MAU.bac} y={170} />
      <CumChu t={2} tren={[["Vì sao", -9], ["tới giờ", -9]]} khoi="CHƯA KHỞI CÔNG?" tk={-1.6} mau={MAU.bac} y={1235} />
    </>}
    <div style={{ position: "absolute", left: 108, top: 1520, width: 864, display: "flex", justifyContent: "space-between" }}>{the.map(([a, b]) => <div key={a} style={{ width: 272, height: 142, boxSizing: "border-box", background: MAU.bac.the, border: `3px solid ${MAU.bac.vien}`, boxShadow: "0 12px 30px rgba(0,0,0,.55)", textAlign: "center", color: "#fff", fontFamily: SANS, paddingTop: 22 }}><div style={{ fontWeight: 700, fontSize: 27 }}>{a}</div><div style={{ fontWeight: 900, fontSize: 40, marginTop: 6, whiteSpace: "nowrap" }}>{b}</div></div>)}</div>
    <div style={{ position: "absolute", left: 108, right: 108, top: 1738, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 16, color: "#fff", textShadow: "0 1px 4px #000" }}>{CREDIT}</div>
  </AbsoluteFill>;
};
