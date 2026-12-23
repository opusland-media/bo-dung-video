import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadScript } from "@remotion/google-fonts/DancingScript";
import { CBDSMetro4 } from "./CBDSMetro4";

/** Ảnh bìa dọc video "Metro số 4: 31 ga đặt ở đâu" (kênh Chuyện BĐS).
 * Nền: khung toàn cảnh tuyến của video.
 * Chữ theo docs/feedback-cover-thumbnail-style.md: vàng kim loại có viền, dải cọ, chữ script trắng, CTA đáy.
 */
const { fontFamily: SANS } = loadMont("normal", { weights: ["700", "800", "900"], subsets: ["vietnamese", "latin"] });
const { fontFamily: SCRIPT } = loadScript("normal", { weights: ["700"], subsets: ["vietnamese", "latin"] });

const GOLD_TEXT = "linear-gradient(180deg, #FFF6D2 0%, #F7D980 30%, #D59B2E 55%, #F3CF73 75%, #FFF0B8 100%)";
const NAVY = "#0D2446", GOLDB = "#F2C230", CYAN = "#5FE3FF";
const CREDIT = "Nguồn: Tuổi Trẻ";
const MAP_FRAME = 420; // toàn cảnh tuyến đã vẽ xong

const Brush: React.FC<{ color: string; w: number; h: number; rot?: number; seed?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ color, w, h, rot = -2, seed = 3, children, style }) => (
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

const GoldText: React.FC<{ size: number; children: React.ReactNode; ls?: number }> = ({ size, children, ls = 0 }) => (
  <div style={{ filter: "drop-shadow(3px 0 0 #3A2406) drop-shadow(-3px 0 0 #3A2406) drop-shadow(0 3px 0 #3A2406) drop-shadow(0 -3px 0 #3A2406) drop-shadow(0 7px 0 #2A1804) drop-shadow(0 16px 28px rgba(0,0,0,0.7))" }}>
    <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: size, lineHeight: 0.95, letterSpacing: ls, backgroundImage: GOLD_TEXT, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", padding: "0.2em 0.03em 0.05em", whiteSpace: "nowrap" }}>{children}</div>
  </div>
);

const Chip: React.FC<{ big: string; small: string; c?: string; scale?: number }> = ({ big, small, c = GOLDB, scale = 1 }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 * scale }}>
    <div style={{ width: 150 * scale, height: 150 * scale, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, #1E3A5C, #081428 75%)", border: `${6 * scale}px solid ${c}`, boxShadow: `0 0 ${24 * scale}px ${c}88, 0 10px 24px rgba(0,0,0,0.6)`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 900, fontSize: (big.length > 3 ? 40 : 46) * scale, color: "#fff" }}>{big}</div>
    <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 28 * scale, color: "#fff", textShadow: "0 3px 10px rgba(0,0,0,0.9)", whiteSpace: "nowrap" }}>{small}</div>
  </div>
);

export const CBDSThumbM4: React.FC = () => (
  <AbsoluteFill style={{ background: "#06101C", overflow: "hidden" }}>
    <div style={{ position: "absolute", inset: 0, filter: "saturate(1.4) contrast(1.12) brightness(1.25)" }}>
      <div style={{ position: "absolute", left: 0, top: 80, width: 1080, height: 1920, transform: "scale(1.12)", transformOrigin: "50% 50%" }}>
        <CBDSMetro4 bare sfx={false} noCredit at={MAP_FRAME} />
      </div>
    </div>
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,12,26,0.95) 0%, rgba(4,12,26,0.85) 30%, rgba(4,12,26,0.1) 46%, rgba(4,12,26,0.1) 64%, rgba(4,12,26,0.85) 82%, rgba(4,12,26,0.95) 100%)" }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 168, display: "flex", justifyContent: "center" }}>
      <Brush color={GOLDB} w={620} h={78} rot={-2} seed={4}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 42, color: "#111", letterSpacing: 1 }}>SOVICO ĐỀ XUẤT</div>
      </Brush>
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 262, display: "flex", justifyContent: "center" }}><GoldText size={150}>METRO</GoldText></div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 410, display: "flex", justifyContent: "center" }}><GoldText size={128}>SỐ 4</GoldText></div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 590, display: "flex", justifyContent: "center" }}>
      <div style={{ fontFamily: SCRIPT, fontWeight: 700, fontSize: 80, color: "#fff", transform: "rotate(-5deg)", textShadow: "0 4px 16px rgba(0,0,0,0.95)" }}>31 nhà ga đặt ở đâu?</div>
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 724, display: "flex", justifyContent: "center" }}>
      <Brush color={NAVY} w={820} h={100} rot={-1.5} seed={7}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 46, color: "#fff" }}><span style={{ color: GOLDB }}>ĐÔNG THẠNH</span> → <span style={{ color: CYAN }}>HIỆP PHƯỚC</span></div>
      </Brush>
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 1300, display: "flex", justifyContent: "center", gap: 70 }}>
      <Chip big="31" small="Nhà ga" />
      <Chip big="15" small="Ga ngầm" c={CYAN} />
      <Chip big="16" small="Ga trên cao" />
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 1560, display: "flex", justifyContent: "center" }}>
      <Brush color={GOLDB} w={860} h={104} rot={-2} seed={9}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 52, color: "#111" }}>NHÀ BẠN GẦN GA NÀO?</div>
      </Brush>
    </div>
    <div style={{ position: "absolute", left: 108, right: 108, top: 1722, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 16, color: "rgba(255,255,255,0.7)" }}>{CREDIT}</div>
  </AbsoluteFill>
);
