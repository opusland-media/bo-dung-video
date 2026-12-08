import React from "react";
import { AbsoluteFill } from "remotion";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";

/** Khung viền livestream dự án AVA Center — PNG trong suốt ở giữa để camera hiện qua.
 * Không có số liệu dự án (chưa có trong docs/reference-chinh-sach-du-an.md), không tên/SĐT.
 * Phong cách: chữ vàng kim loại có viền, dải cọ (feedback-cover-thumbnail-style).
 */
const { fontFamily: SANS } = loadMont("normal", { weights: ["700", "800", "900"], subsets: ["vietnamese", "latin"] });

const GOLD_TEXT = "linear-gradient(180deg, #FFF6D2 0%, #F7D980 30%, #D59B2E 55%, #F3CF73 75%, #FFF0B8 100%)";
const GOLD_LINE = "linear-gradient(90deg, rgba(226,184,101,0) 0%, #E2B865 15%, #FFF0B8 50%, #E2B865 85%, rgba(226,184,101,0) 100%)";
const DEEP = "#0E2240";

const GoldText: React.FC<{ size: number; children: React.ReactNode; ls?: number }> = ({ size, children, ls = 0 }) => (
  <div style={{ filter: "drop-shadow(2px 0 0 #4A2E08) drop-shadow(-2px 0 0 #4A2E08) drop-shadow(0 2px 0 #4A2E08) drop-shadow(0 -2px 0 #4A2E08) drop-shadow(0 6px 0 #3A2406) drop-shadow(0 12px 22px rgba(0,0,0,0.55))" }}>
    <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: size, lineHeight: 0.95, letterSpacing: ls, backgroundImage: GOLD_TEXT, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", padding: "0.18em 0.03em 0.05em" }}>{children}</div>
  </div>
);

const Brush: React.FC<{ color: string; w: number; h: number; rot?: number; seed?: number; children: React.ReactNode }> = ({ color, w, h, rot = -2, seed = 3, children }) => (
  <div style={{ position: "relative", width: w, height: h, transform: `rotate(${rot}deg)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
    <svg width={w + 60} height={h + 40} style={{ position: "absolute", left: -30, top: -20, overflow: "visible" }}>
      <defs>
        <filter id={`ab${seed}`} x="-10%" y="-30%" width="120%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.22" numOctaves="3" seed={seed} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="26" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <g filter={`url(#ab${seed})`}>
        <path d={`M30 24 Q ${(w + 60) / 2} 6 ${w + 36} 22 L ${w + 50} ${h + 18} Q ${(w + 60) / 2} ${h + 34} 14 ${h + 16} Z`} fill={color} />
      </g>
    </svg>
    <div style={{ position: "relative" }}>{children}</div>
  </div>
);

const LivePill: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ display: "flex", alignItems: "center", gap: size * 0.4, background: "#E0262B", borderRadius: 999, padding: `${size * 0.25}px ${size * 0.7}px`, boxShadow: "0 0 0 3px #fff, 0 8px 20px rgba(0,0,0,0.45)", fontFamily: SANS, fontWeight: 900, fontSize: size, color: "#fff", letterSpacing: 2 }}>
    <div style={{ width: size * 0.55, height: size * 0.55, borderRadius: "50%", background: "#fff" }} />
    LIVE
  </div>
);

/** Viền vàng mảnh quanh khung, góc bo — chỉ nét, bên trong trong suốt */
const Border: React.FC<{ inset: number }> = ({ inset }) => (
  <div style={{ position: "absolute", left: inset, top: inset, right: inset, bottom: inset, borderRadius: 28, border: "5px solid #E2B865", boxShadow: "0 0 0 2px rgba(74,46,8,0.8), inset 0 0 0 2px rgba(74,46,8,0.8), 0 0 24px rgba(255,214,120,0.35)" }} />
);

const CTA = "BÌNH LUẬN ĐỂ ĐƯỢC TƯ VẤN TRỰC TIẾP";

/** Bản dọc 1080×1920 (TikTok / FB live) — chữ dồn lên trên đầu, phần dưới trong suốt cho người ngồi nói.
 * Chữ trong vùng an toàn x108–972, y150–1770. */
export const AvaLiveFrameDoc: React.FC = () => (
  <AbsoluteFill style={{ background: "transparent" }}>
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(8,20,40,0.92) 0%, rgba(8,20,40,0.82) 26%, rgba(8,20,40,0.35) 38%, rgba(8,20,40,0) 46%)" }} />
    <Border inset={24} />

    <div style={{ position: "absolute", left: 0, right: 0, top: 168, display: "flex", justifyContent: "center", alignItems: "center", gap: 22 }}>
      <LivePill size={30} />
      <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 44, color: "#fff", letterSpacing: 3, textShadow: `0 4px 0 ${DEEP}, 0 8px 20px rgba(0,0,0,0.6)` }}>
        DỰ ÁN <span style={{ color: "#F5D27A" }}>AVA CENTER</span>
      </div>
    </div>
    <div style={{ position: "absolute", left: 150, right: 150, top: 250, height: 4, background: GOLD_LINE }} />

    <div style={{ position: "absolute", left: 0, right: 0, top: 300, display: "flex", justifyContent: "center" }}>
      <Brush color="#E0262B" w={700} h={130} rot={-2.5} seed={7}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 96, color: "#fff", letterSpacing: 1, textShadow: "0 4px 0 #7A0E10" }}>MUA NHÀ</div>
      </Brush>
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 440, display: "flex", justifyContent: "center" }}>
      <GoldText size={204} ls={-6}>0 ĐỒNG</GoldText>
    </div>
  </AbsoluteFill>
);

/** Bản ngang 1920×1080 (YouTube / FB live qua OBS) */
export const AvaLiveFrameNgang: React.FC = () => (
  <AbsoluteFill style={{ background: "transparent" }}>
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(8,20,40,0.85) 0%, rgba(8,20,40,0.55) 12%, rgba(8,20,40,0) 22%)" }} />
    <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(8,20,40,0.85) 0%, rgba(8,20,40,0.55) 12%, rgba(8,20,40,0) 22%)" }} />
    <Border inset={20} />

    <div style={{ position: "absolute", left: 80, top: 56, display: "flex", alignItems: "center", gap: 28 }}>
      <LivePill size={30} />
      <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 38, color: "#fff", letterSpacing: 5, textShadow: `0 4px 0 ${DEEP}, 0 8px 20px rgba(0,0,0,0.6)` }}>DỰ ÁN</div>
      <div style={{ marginTop: -8 }}><GoldText size={84} ls={-2}>AVA CENTER</GoldText></div>
    </div>

    <div style={{ position: "absolute", left: 0, right: 0, top: 930, display: "flex", justifyContent: "center" }}>
      <Brush color="#E9BC52" w={940} h={92} rot={-1.2} seed={9}>
        <div style={{ fontFamily: SANS, fontWeight: 900, fontSize: 42, color: "#101010", letterSpacing: 0.5 }}>{CTA}</div>
      </Brush>
    </div>
  </AbsoluteFill>
);
