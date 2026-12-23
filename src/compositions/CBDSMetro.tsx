import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";

/**
 * Chuyện BĐS — mẫu tin hạ tầng dọc 1080×1920 (bản sửa sau phân tích kênh 14/12/2026).
 * Sửa so với mẫu cũ:
 *  1. Khung 0 đã đủ tiêu đề + ảnh (không còn khung đầu trống làm ảnh bìa).
 *  2. Chữ to, chiếm hết bề ngang vùng an toàn TikTok (x108–972, y150–1770).
 *  3. Phụ đề lớn trên thẻ trắng, số liệu tô vàng.
 *  4. Cuối video có câu hỏi kéo bình luận + nhắc theo dõi.
 * Dữ liệu cảnh/phụ đề nằm trong METRO2 bên dưới — làm tin khác thì thay object này.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "700", "800"], subsets: ["vietnamese", "latin"] });

const DARK = "#0E3B2A";
const GOLD = "#C49A3A";
const BG1 = "#EAF3EC", BG2 = "#D6E8DA";
const FPS = 30;
const SAFE = { l: 108, r: 972, t: 150, b: 1770 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.2, 0.7, 0.2, 1);
const prog = (f: number, a: number, d: number) => interpolate(f, [a, a + d], [0, 1], { ...clamp, easing: ease });
const s2f = (s: number) => Math.round(s * FPS);

type Chip = { t: string; at: number }; // at: giây
type Stat = { n: string; u?: string; l: string; at: number };
type Scene = { from: number; kicker: string; h1: string; h2: string; h2Small?: boolean; hSize?: number; img: string; credit?: string; chips?: Chip[]; stats?: Stat[] };
type Cap = { s: number; e: number; t: string };
export type Story = { handle: string; voice: string; end: number; scenes: Scene[]; caps: Cap[]; cta: { q: string; sub: string; img: string } };

/* ---------- dữ liệu video Metro số 2 (lời gốc của kênh, giữ nguyên giọng) ---------- */
export const METRO2: Story = {
  handle: "@chuyen..bds",
  voice: "cbds_metro2/voice.m4a",
  end: 44.0,
  scenes: [
    { from: 0, kicker: "CHÍNH THỨC CÔNG BỐ HƯỚNG TUYẾN", h1: "METRO SỐ 2", h2: "35,1 KM", img: "cbds_metro2/map.jpg", credit: "Bản đồ hướng tuyến",
      stats: [{ n: "18", l: "phường đi qua", at: 0 }, { n: "24", u: "nhà ga", l: "13 ngầm · 11 trên cao", at: 0 }] },
    { from: 9.0, kicker: "HẠ TẦNG TOÀN TUYẾN", h1: "24 NHÀ GA", h2: "13 ngầm · 11 trên cao", h2Small: true, img: "cbds_metro2/caocao.jpg", credit: "Ảnh: Ban QLĐSĐT TP.HCM",
      stats: [{ n: "100", u: "km/h", l: "đoạn trên cao", at: 13.9 }, { n: "90", u: "km/h", l: "đoạn đi ngầm", at: 16.3 }] },
    { from: 22.9, kicker: "HÀNH LANG TUYẾN", h1: "BÌNH DƯƠNG", h2: "→ BẾN THÀNH", img: "cbds_metro2/tuyen.jpg", credit: "Ảnh: Ban QLĐSĐT TP.HCM",
      chips: [{ t: "Thuận An", at: 24.7 }, { t: "Lái Thiêu", at: 24.9 }, { t: "Bình Thạnh", at: 25.8 }, { t: "Gia Định", at: 26.1 }, { t: "Depot 33 ha", at: 32.2 }] },
    { from: 33.6, kicker: "BẤT ĐỘNG SẢN · HÀNH LANG METRO", h1: "BĐS VEN TUYẾN", h2: "CƠ HỘI TĂNG GIÁ", hSize: 96, img: "cbds_metro2/ngam.jpg", credit: "Ảnh: Ban QLĐSĐT TP.HCM",
      chips: [{ t: "Thuận An", at: 38.3 }, { t: "Dĩ An", at: 39.1 }, { t: "Quốc lộ 13", at: 39.6 }] },
  ],
  caps: [
    { s: 0.0, e: 2.1, t: "Metro số 2 Thủ Dầu Một – TP.HCM" },
    { s: 2.1, e: 4.2, t: "chính thức công bố hướng tuyến" },
    { s: 4.2, e: 5.44, t: "dài *35,1 km*" },
    { s: 5.44, e: 6.86, t: "đi qua *18 phường*" },
    { s: 6.86, e: 9.0, t: "từ Bình Dương đến trung tâm Sài Gòn" },
    { s: 9.14, e: 10.52, t: "Toàn tuyến có *24 nhà ga*" },
    { s: 10.52, e: 12.9, t: "*13* ga ngầm và *11* ga trên cao" },
    { s: 12.94, e: 16.3, t: "Tốc độ tối đa *100 km/h* trên cao" },
    { s: 16.3, e: 18.6, t: "*90 km/h* đoạn đi ngầm" },
    { s: 18.7, e: 21.0, t: "Khổ ray *1.435 mm*" },
    { s: 21.0, e: 22.9, t: "điện khí hóa toàn tuyến" },
    { s: 23.02, e: 24.6, t: "Đi qua các khu vực trọng điểm" },
    { s: 24.6, e: 26.6, t: "*Thuận An, Lái Thiêu, Bình Thạnh, Gia Định*" },
    { s: 26.6, e: 28.8, t: "nối metro số 1 tại *Suối Tiên*" },
    { s: 28.8, e: 30.9, t: "và metro số 2 tại ga *Tao Đàn*" },
    { s: 31.06, e: 33.6, t: "Depot Hiệp Bình Phước rộng *33 ha*" },
    { s: 33.76, e: 36.9, t: "Metro nối thẳng Bình Dương – TP.HCM" },
    { s: 37.16, e: 38.9, t: "BĐS dọc hành lang *Thuận An*" },
    { s: 38.9, e: 41.0, t: "*Dĩ An* và *Quốc lộ 13*" },
    { s: 41.0, e: 42.2, t: "đứng trước cơ hội tăng giá" },
    { s: 42.2, e: 44.0, t: "Thời điểm quan trọng để *tích lũy*" },
  ],
  cta: { q: "NHÀ BẠN GẦN GA NÀO?", sub: "Bình luận khu vực của bạn, mình xem giúp nhé", img: "cbds_metro2/map.jpg" },
};
export const cbdsFrames = (st: Story) => s2f(st.end) + 100;

/* ---------- kiểm tra vùng an toàn ---------- */
const useSafeCheck = (on: boolean, f: number) => {
  React.useEffect(() => {
    if (!on) return;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const bad: string[] = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const txt = (n.textContent ?? "").trim();
      if (!txt) continue;
      const el = n.parentElement as HTMLElement;
      if (!el || getComputedStyle(el).opacity === "0") continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const r = rg.getBoundingClientRect();
      if (r.width < 1 || r.top < -5000) continue;
      if (r.left < SAFE.l - 0.5 || r.right > SAFE.r + 0.5 || r.top < SAFE.t || r.bottom > SAFE.b)
        bad.push(`"${txt.slice(0, 40)}" [${Math.round(r.left)},${Math.round(r.top)} → ${Math.round(r.right)},${Math.round(r.bottom)}]`);
    }
    if (bad.length) console.log(`SAFE_FAIL f=${f} :: ` + bad.join(" | "));
  });
};

/* chữ có *đoạn nhấn* tô vàng */
const Rich: React.FC<{ t: string }> = ({ t }) => (
  <>{t.split("*").map((p, i) => (i % 2 ? <span key={i} style={{ color: GOLD }}>{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>))}</>
);

const Bg: React.FC = () => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 20% 0%, #F6FBF7 0%, ${BG1} 45%, ${BG2} 100%)` }} />
);

/* ---------- một cảnh tin ---------- */
const SceneView: React.FC<{ sc: Scene; first: boolean; len: number }> = ({ sc, first, len }) => {
  const f = useCurrentFrame();
  // cảnh đầu: hiện đủ ngay từ khung 0 (làm ảnh bìa); cảnh sau: lộ nhanh 6 khung
  const a = first ? 1 : prog(f, 0, 6);
  const b = first ? 1 : prog(f, 3, 8);
  const z = interpolate(f, [0, len], [1.0, 1.08], clamp);
  const IMG_T = 820, IMG_H = 560;
  return (
    <AbsoluteFill>
      <Bg />
      {/* kicker + tiêu đề */}
      <div style={{ position: "absolute", left: 108, top: 200, width: 864 }}>
        <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 3, color: GOLD, opacity: a }}>● {sc.kicker}</div>
        <div style={{ overflow: "hidden", marginTop: 14 }}>
          <div style={{ fontFamily: F, fontWeight: 800, fontSize: sc.hSize ?? 118, lineHeight: 1.08, letterSpacing: -2, color: DARK, transform: `translateY(${(1 - a) * 60}px)`, whiteSpace: "nowrap" }}>{sc.h1}</div>
        </div>
        <div style={{ overflow: "hidden" }}>
          <div style={{ fontFamily: F, fontWeight: 800, fontSize: sc.h2Small ? 72 : sc.hSize ?? 118, lineHeight: 1.12, letterSpacing: sc.h2Small ? -1 : -2, color: GOLD, transform: `translateY(${(1 - b) * 70}px)`, whiteSpace: "nowrap" }}>{sc.h2}</div>
        </div>
      </div>
      {/* số liệu / khu vực */}
      <div style={{ position: "absolute", left: 108, top: 600, width: 864, height: 190, display: "flex", gap: 28, alignItems: "flex-start", flexWrap: "wrap" }}>
        {sc.stats?.map((s, i) => {
          const at = first && s.at === 0 ? -99 : s2f(s.at - sc.from);
          if (f < at) return <div key={i} style={{ flex: 1 }} />;
          const k = at < 0 ? 1 : prog(f, at, 8);
          return (
            <div key={i} style={{ flex: 1, background: "#fff", borderRadius: 22, padding: "16px 24px", boxShadow: "0 8px 24px rgba(14,59,42,0.10)", opacity: k, transform: `translateY(${(1 - k) * 24}px)` }}>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: 76, lineHeight: 1, color: DARK, whiteSpace: "nowrap" }}>
                {s.n}{s.u && <span style={{ fontSize: 38, color: GOLD, marginLeft: 10 }}>{s.u}</span>}
              </div>
              <div style={{ fontFamily: F, fontWeight: 500, fontSize: 28, color: "#3F5C50", marginTop: 8 }}>{s.l}</div>
            </div>
          );
        })}
        {sc.chips?.map((c, i) => {
          const at = s2f(c.at - sc.from);
          if (f < at) return null;
          const k = prog(f, at, 6);
          return (
            <div key={i} style={{ fontFamily: F, fontWeight: 700, fontSize: 36, color: DARK, background: "#fff", border: `3px solid ${GOLD}`, borderRadius: 40, padding: "8px 24px", opacity: k, transform: `scale(${0.85 + 0.15 * k})` }}>{c.t}</div>
          );
        })}
      </div>
      {/* ảnh tràn ngang */}
      <div style={{ position: "absolute", left: 0, top: IMG_T, width: 1080, height: IMG_H, overflow: "hidden", opacity: a }}>
        <Img src={staticFile(sc.img)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z})` }} />
      </div>
      {sc.credit && <div style={{ position: "absolute", left: 108, top: IMG_T + IMG_H + 10, fontFamily: F, fontWeight: 500, fontSize: 20, color: "#5B7468" }}>{sc.credit}</div>}
    </AbsoluteFill>
  );
};

/* ---------- phụ đề ---------- */
const Captions: React.FC<{ caps: Cap[] }> = ({ caps }) => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const c = caps.find((x) => t >= x.s && t < x.e);
  if (!c) return null;
  const k = c.s === 0 ? 1 : prog(f, s2f(c.s), 4);
  return (
    <div style={{ position: "absolute", left: 108, top: 1450, width: 864, display: "flex", justifyContent: "center" }}>
      <div style={{ fontFamily: F, fontWeight: 800, fontSize: 54, lineHeight: 1.22, color: DARK, textAlign: "center", background: "#fff", borderRadius: 24, padding: "18px 30px", maxWidth: 864, boxSizing: "border-box", boxShadow: "0 10px 30px rgba(14,59,42,0.14)", opacity: k, transform: `translateY(${(1 - k) * 14}px)` }}>
        <Rich t={c.t} />
      </div>
    </div>
  );
};

/* ---------- câu hỏi cuối ---------- */
const Cta: React.FC<{ cta: Story["cta"]; handle: string }> = ({ cta, handle }) => {
  const f = useCurrentFrame();
  const a = prog(f, 0, 8), b = prog(f, 10, 10), c = prog(f, 24, 10);
  return (
    <AbsoluteFill>
      <Bg />
      <div style={{ position: "absolute", left: 0, top: 820, width: 1080, height: 560, overflow: "hidden" }}>
        <Img src={staticFile(cta.img)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.05 + 0.04 * a})` }} />
      </div>
      <div style={{ position: "absolute", left: 108, top: 250, width: 864 }}>
        <div style={{ fontFamily: F, fontWeight: 800, fontSize: 104, lineHeight: 1.1, letterSpacing: -2, color: DARK, opacity: a, transform: `translateY(${(1 - a) * 40}px)` }}>{cta.q}</div>
        <div style={{ fontFamily: F, fontWeight: 700, fontSize: 46, lineHeight: 1.3, color: GOLD, marginTop: 30, opacity: b }}>{cta.sub}</div>
      </div>
      <div style={{ position: "absolute", left: 108, top: 1460, width: 864, display: "flex", justifyContent: "center", opacity: c }}>
        <div style={{ fontFamily: F, fontWeight: 800, fontSize: 46, color: "#fff", background: DARK, borderRadius: 60, padding: "20px 40px" }}>Theo dõi {handle}</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- gốc ---------- */
export const CBDSMetro: React.FC<{ story?: Story; safeCheck?: boolean; sfx?: boolean }> = ({ story = METRO2, safeCheck = false, sfx = true }) => {
  const f = useCurrentFrame();
  useSafeCheck(safeCheck, f);
  const total = cbdsFrames(story);
  const endF = s2f(story.end);
  const ev: { f: number; n: string; v: number }[] = [];
  story.scenes.forEach((sc, i) => {
    if (i > 0) ev.push({ f: s2f(sc.from) - 6, n: "swoosh", v: 0.6 });
    sc.stats?.forEach((s) => s.at > 0 && ev.push({ f: s2f(s.at), n: "snap", v: 0.7 }));
    sc.chips?.forEach((c) => ev.push({ f: s2f(c.at), n: "tick", v: 0.65 }));
  });
  ev.push({ f: endF - 6, n: "swoosh", v: 0.6 }, { f: endF + 2, n: "hit", v: 0.75 });
  return (
    <AbsoluteFill style={{ background: BG1 }}>
      {story.scenes.map((sc, i) => {
        const from = s2f(sc.from);
        const to = i + 1 < story.scenes.length ? s2f(story.scenes[i + 1].from) : endF;
        return <Sequence key={i} from={from} durationInFrames={to - from}><SceneView sc={sc} first={i === 0} len={to - from} /></Sequence>;
      })}
      <Sequence from={endF} durationInFrames={total - endF}><Cta cta={story.cta} handle={story.handle} /></Sequence>
      {f < endF && <Captions caps={story.caps} />}
      {f < endF && <div style={{ position: "absolute", left: 108, top: 1700, width: 864, textAlign: "center", fontFamily: F, fontWeight: 700, fontSize: 26, color: "#5B7468" }}>{story.handle}</div>}
      <Audio src={staticFile(story.voice)} />
      {sfx && ev.map((e, i) => (
        <Sequence key={`x${i}`} from={Math.max(0, e.f)} durationInFrames={40}>
          <Audio src={staticFile(`audio/cs_cut/${e.n}.wav`)} volume={e.v} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
