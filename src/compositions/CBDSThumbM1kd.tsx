import React from "react";
import { AbsoluteFill, Freeze } from "remotion";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadScript } from "@remotion/google-fonts/DancingScript";
import { CBDSMetro1KD } from "./CBDSMetro1KD";

/** Ảnh bìa video "Metro số 1 kéo dài lên Thành phố mới Bình Dương" (kênh Chuyện BĐS).
 * Nền: khung bản đồ vệ tinh của video (cảnh tốc độ: cả tuyến + metro số 1 hiện hữu).
 * Chữ theo docs/feedback-cover-thumbnail-style.md: vàng kim loại có viền, dải cọ, chữ script trắng, CTA đáy.
 * wide=true → bản ngang 1280×720 cho YouTube.
 */
const { fontFamily: SANS } = loadMont("normal", { weights: ["700", "800", "900"], subsets: ["vietnamese", "latin"] });
const { fontFamily: SCRIPT } = loadScript("normal", { weights: ["700"], subsets: ["vietnamese", "latin"] });

const GOLD_TEXT = "linear-gradient(180deg, #FFF6D2 0%, #F7D980 30%, #D59B2E 55%, #F3CF73 75%, #FFF0B8 100%)";
const NAVY = "#0D2446", GOLDB = "#F2C230", CYAN = "#5FE3FF";
const CREDIT = "Ảnh vệ tinh: Sentinel-2 cloudless 2016 by EOX (Copernicus Sentinel data 2016) · Tuyến: © OpenStreetMap contributors";
const MAP_FRAME = 1400; // cảnh tốc độ: cả tuyến + metro số 1 hiện hữu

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
    <div style={{ width: 150 * scale, height: 150 * scale, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, #1E3A5C, #081428 75%)", border: `${6 * scale}px solid ${c}`, boxShadow: `0 0 ${24 * scale}px ${c}88, 0 10px 24px rgba(0,0,0,0.6)`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SANS, fontWeight: 900, fontSize: 46 * scale, color: "#fff" }}>{big}</div>
    <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 28 * scale, color: "#fff", textShadow: "0 3px 10px rgba(0,0,0,0.9)", whiteSpace: "nowrap" }}>{small}</div>
  </div>
);

const MapBg: React.FC<{ wide?: boolean }> = ({ wide }) => (
  <div style={{ position: "absolute", inset: 0, filter: "saturate(1.4) contrast(1.12) brightness(1.2)" }}>
    {wide ? (
      <div style={{ position: "absolute", right: -150, top: -620, width: 1080, height: 1920, transform: "scale(1.05)", transformOrigin: "50% 50%" }}>
        <Freeze frame={MAP_FRAME}><CBDSMetro1KD bare sfx={false} noCredit /></Freeze>
      </div>
    ) : (
      <div style={{ position: "absolute", left: 0, top: 330, width: 1080, height: 1920, transform: "scale(1.18)", transformOrigin: "50% 40%" }}>
        <Freeze frame={MAP_FRAME}><CBDSMetro1KD bare sfx={false} noCredit /></Freeze>
      </div>
    )}
  </div>
);

export const CBDSThumbM1kd: React.FC<{ wide?: boolean }> = ({ wide = false }) => {
  if (wide) {
    return (
      <AbsoluteFill style={{ background: "#06101C", overflow: "hidden" }}>
        <MapBg wide />
        <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(4,12,26,0.96) 0%, rgba(4,12,26,0.85) 40%, rgba(4,12,26,0.1) 66%, rgba(4,12,26,0) 100%)" }} />
        <div style={{ position: "absolute", left: 56, top: 40 }}>
          <Brush color={GOLDB} w={520} h={62} rot={-2} seed={4}>
            <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 30, color: "#111", letterSpacing: 1 }}>DỰ KIẾN KHỞI CÔNG 12/2026</div>
          </Brush>
        </div>
        <div style={{ position: "absolute", left: 44, top: 108 }}><GoldText size={104}>METRO SỐ 1</GoldText></div>
        <div style={{ position: "absolute", left: 44, top: 214 }}><GoldText size={78}>LÊN BÌNH DƯƠNG</GoldText></div>
        <div style={{ position: "absolute", left: 66, top: 346, fontFamily: SCRIPT, fontWeight: 700, fontSize: 62, color: "#fff", transform: "rotate(-4deg)", textShadow: "0 4px 14px rgba(0,0,0,0.9)" }}>nhà gần ga hưởng lợi?</div>
        <div style={{ position: "absolute", left: 70, top: 440 }}>
          <Brush color={NAVY} w={600} h={82} rot={-1.5} seed={7}>
            <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 42, color: "#fff" }}><span style={{ color: GOLDB }}>19 GA</span> TOÀN TUYẾN TRÊN CAO</div>
          </Brush>
        </div>
        <div style={{ position: "absolute", left: 60, top: 560, display: "flex", gap: 34 }}>
          <Chip big="30,66" small="km" scale={0.62} />
          <Chip big="19" small="ga" scale={0.62} />
          <Chip big="7" small="phường" c={CYAN} scale={0.62} />
        </div>
        <div style={{ position: "absolute", right: 40, bottom: 34 }}>
          <Brush color={GOLDB} w={500} h={70} rot={-2} seed={9}>
            <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 36, color: "#111" }}>NHÀ BẠN GẦN GA NÀO?</div>
          </Brush>
        </div>
        <div style={{ position: "absolute", left: 60, bottom: 10, fontFamily: SANS, fontWeight: 700, fontSize: 12, color: "rgba(255,255,255,0.7)" }}>{CREDIT}</div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: "#06101C", overflow: "hidden" }}>
      <MapBg />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,12,26,0.95) 0%, rgba(4,12,26,0.85) 32%, rgba(4,12,26,0.05) 50%, rgba(4,12,26,0.05) 66%, rgba(4,12,26,0.88) 86%, rgba(4,12,26,0.95) 100%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 168, display: "flex", justifyContent: "center" }}>
        <Brush color={GOLDB} w={640} h={78} rot={-2} seed={4}>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 40, color: "#111", letterSpacing: 1 }}>DỰ KIẾN KHỞI CÔNG 12/2026</div>
        </Brush>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 262, display: "flex", justifyContent: "center" }}><GoldText size={140}>METRO SỐ 1</GoldText></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 410, display: "flex", justifyContent: "center" }}><GoldText size={104}>LÊN BÌNH DƯƠNG</GoldText></div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 580, display: "flex", justifyContent: "center" }}>
        <div style={{ fontFamily: SCRIPT, fontWeight: 700, fontSize: 76, color: "#fff", transform: "rotate(-5deg)", textShadow: "0 4px 16px rgba(0,0,0,0.95)" }}>nhà gần ga hưởng lợi?</div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 712, display: "flex", justifyContent: "center" }}>
        <Brush color={NAVY} w={820} h={104} rot={-1.5} seed={7}>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 56, color: "#fff" }}><span style={{ color: GOLDB }}>19 GA</span> TOÀN TUYẾN TRÊN CAO</div>
        </Brush>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1300, display: "flex", justifyContent: "center", gap: 70 }}>
        <Chip big="30,66" small="km" />
        <Chip big="19" small="ga" />
        <Chip big="7" small="phường" c={CYAN} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1560, display: "flex", justifyContent: "center" }}>
        <Brush color={GOLDB} w={800} h={104} rot={-2} seed={9}>
          <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 58, color: "#111" }}>NHÀ BẠN GẦN GA NÀO?</div>
        </Brush>
      </div>
      <div style={{ position: "absolute", left: 108, right: 108, top: 1722, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 16, color: "rgba(255,255,255,0.7)" }}>{CREDIT}</div>
    </AbsoluteFill>
  );
};
