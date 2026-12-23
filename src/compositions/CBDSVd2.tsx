import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";
import { VD2_TIMING } from "./CBDSVd2Timing";
import { VD } from "./CBDSVd2Data";

/**
 * Chuyện BĐS: "Đoạn 2,5 km Vành đai 2 nối Phạm Văn Đồng → Green Skyline" (dọc 1080×1920).
 * Bộ hiệu ứng bản đồ đã duyệt (docs/hieu-ung-video-ban-do.md), cùng khung với CBDSGiaDinh:
 * Mapbox z15 + lớp chi tiết z17 quanh nút giao VĐ2 – Phạm Văn Đồng + nền z12, khoanh vùng phường được nhắc (giữ nguyên),
 * tuyến tự vẽ, thẻ ghim trên bản đồ, phụ đề theo giọng đọc.
 * Số liệu: Báo Xây dựng 07/08 + 11/10/2026, Thanh Niên 01/10/2026, VnExpress 23/11/2023; Green Skyline: tài liệu dự án.
 * Tuyến, ranh phường: © OpenStreetMap contributors. Vòng VĐ2 là sơ đồ; hầm chui / cầu vượt là sơ đồ minh hoạ.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const GOLD = "#F4C542", CYAN = "#5FE3FF", DARK = "#0E1A14", WHITE = "#fff", GREEN = "#34E3A6", ORANGE = "#FF9F43";
const FPS = 30, W = 1080, H = 1920;
const IW = 3495, IH = 3321; // Mapbox z15
const REG = { left: VD.reg[0], top: VD.reg[1], w: 2621 * 8, h: 3262 * 8 }; // Mapbox z12 (×8)
const DET = { left: VD.d17[0], top: VD.d17[1], w: 4008 / 4, h: 2562 / 4 }; // Mapbox z17 (÷4)
const SAFE = { l: 108, r: 972, t: 150, b: 1770 };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.bezier(0.25, 0.7, 0.25, 1);
const inout = Easing.bezier(0.45, 0, 0.55, 1);
const prog = (f: number, a: number, d: number) => interpolate(f, [a, a + d], [0, 1], { ...clamp, easing: ease });
const win = (t: number, a: number, b: number, k = 0.5) => { k = Math.min(k, (b - a) / 2.05); return interpolate(t, [a, a + k, b - k, b], [0, 1, 1, 0], clamp); };

type Pt = [number, number];
const P = (L: readonly (readonly number[])[]) => L as unknown as Pt[];

/* ---------- hình học tuyến ---------- */
const mkRoute = (PTS: Pt[]) => {
  const cum: number[] = [0];
  for (let i = 1; i < PTS.length; i++) cum.push(cum[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1]));
  const total = cum[cum.length - 1];
  const at = (d: number): Pt => {
    d = Math.max(0, Math.min(total, d));
    let lo = 1, hi = cum.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < d) lo = m + 1; else hi = m; }
    const a = PTS[lo - 1], b = PTS[lo], t = (d - cum[lo - 1]) / Math.max(1e-6, cum[lo] - cum[lo - 1]);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  };
  const distOf = (p: Pt) => {
    let best = { e: Infinity, d: 0 };
    for (let i = 1; i < PTS.length; i++) {
      const a = PTS[i - 1], b = PTS[i], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L));
      const e = Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
      if (e < best.e) best = { e, d: cum[i - 1] + t * Math.sqrt(L) };
    }
    return best.d;
  };
  const path = (a: number, b: number): string => {
    if (b <= a) return "";
    const pts: Pt[] = [at(a)];
    for (let i = 0; i < PTS.length; i++) if (cum[i] > a && cum[i] < b) pts.push(PTS[i]);
    pts.push(at(b));
    return "M" + pts.map((p) => p.join(" ")).join(" L");
  };
  const angle = (d: number) => { const a = at(d - 10), b = at(d + 10); return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; };
  return { cum, total, at, distOf, path, angle };
};
type Route = ReturnType<typeof mkRoute>;
const poly = (L: Pt[]) => "M" + L.map((p) => p.join(" ")).join(" L") + " Z";
const line = (L: Pt[]) => "M" + L.map((p) => p.join(" ")).join(" L");
const centroid = (L: Pt[]): Pt => { let x = 0, y = 0; L.forEach((p) => { x += p[0]; y += p[1]; }); return [x / L.length, y / L.length]; };
const midOf = (L: Pt[], q = 0.5): Pt => { const r = mkRoute(L); return r.at(r.total * q); };

const RouteLine: React.FC<{ d: string; sw: number; color: string; w?: number; dash?: boolean; draw?: number }> = ({ d, sw, color, w = 1, dash, draw }) => {
  if (!d) return null;
  const j = { fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const dr = draw === undefined ? {} : { pathLength: 1, strokeDasharray: "1 1", strokeDashoffset: 1 - draw };
  return <>
    <path d={d} {...j} {...dr} stroke={color} strokeOpacity={0.32} strokeWidth={11 * sw * w} filter="url(#lineGlow)" />
    <path d={d} {...j} {...dr} stroke="#050A08" strokeOpacity={0.7} strokeWidth={5.6 * sw * w} />
    <path d={d} {...j} {...dr} stroke={color} strokeWidth={3.2 * sw * w} />
    {dash
      ? <path d={d} {...j} strokeLinecap="butt" stroke="#071016" strokeOpacity={0.85} strokeWidth={1.2 * sw * w} strokeDasharray={`${7 * sw} ${6 * sw}`} />
      : <path d={d} {...j} {...dr} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={0.8 * sw * w} />}
  </>;
};
const Tip: React.FC<{ p: Pt; sw: number; color: string }> = ({ p, sw, color }) => <>
  <circle cx={p[0]} cy={p[1]} r={9 * sw} fill={color} opacity={0.35} filter="url(#lineGlow)" />
  <circle cx={p[0]} cy={p[1]} r={3.6 * sw} fill="#fff" />
</>;
const Pin: React.FC<{ at: Pt; sw: number; lf: number; color?: string }> = ({ at, sw, lf, color = WHITE }) => {
  const [x, y] = at; const pulse = (lf % 30) / 30;
  return <circle cx={x} cy={y} r={(16 + 40 * pulse) * sw} fill="none" stroke={color} strokeOpacity={1 - pulse} strokeWidth={3.5 * sw} />;
};
/* ---------- khoanh vùng: viền vẽ dần + phát sáng khi được nhắc; đã khoanh thì GIỮ NGUYÊN ---------- */
type Win = { a: number; b: number; name?: string; sub?: string };
type Zone = { key: string; ring: Pt[]; color: string; short: string; wins: Win[] };
const zoneActive = (z: Zone, t: number) => Math.max(0, ...z.wins.map((w) => win(t, w.a, w.b, 0.5)));
const zoneNamed = (z: Zone, t: number) => z.wins.some((w) => w.name && t > w.a - 0.2 && t < w.b + 0.2);
const ZoneShape: React.FC<{ z: Zone; t: number; sw: number }> = ({ z, t, sw }) => {
  const w0 = z.wins[0];
  if (t <= w0.a) return null;
  const act = zoneActive(z, t);
  const c = z.color, d = poly(z.ring), draw = interpolate(t, [w0.a, w0.a + 1.6], [0, 1], { ...clamp, easing: inout });
  const ln = { fill: "none", pathLength: 1, strokeDasharray: "1 1", strokeDashoffset: 1 - draw };
  return <g>
    <path d={d} fill={c} fillOpacity={(0.06 + act * (0.05 + 0.04 * Math.sin((t - w0.a) * 3.2))) * draw} stroke="none" />
    {act > 0 && <path d={d} {...ln} stroke={c} strokeWidth={4 * sw} strokeOpacity={0.6 * act} filter="url(#zoneGlow)" />}
    <path d={d} {...ln} stroke={c} strokeWidth={1.8 * sw} />
    <path d={d} {...ln} stroke="#FFF7D6" strokeOpacity={0.8} strokeWidth={0.7 * sw} />
  </g>;
};

/* ---------- thẻ ghim trên bản đồ ---------- */
const GLASS = { background: "linear-gradient(135deg, rgba(18,28,26,0.92), rgba(9,15,14,0.84))", border: "1px solid rgba(255,255,255,0.14)", boxShadow: "0 10px 28px rgba(0,0,0,0.5)" } as const;
const lblW = (title: string, kicker?: string) => Math.max(title.length * 16.5, (kicker ?? "").length * 12.5) + 44;
const Callout: React.FC<{ at: Pt; title: string; kicker?: string; color: string; a: number; k: number; right: boolean; upward: boolean; pin: number }> = ({ at, title, kicker, color, a, k, right, upward, pin }) => {
  const lead = 58;
  const grow = Math.min(1, k * 2.2);
  const ck = interpolate(k, [0.4, 1], [0, 1], clamp);
  const ly = upward ? -8 - (lead - 8) * grow : 8 + (lead - 8) * grow;
  return <div style={{ position: "absolute", left: at[0], top: at[1], width: 0, height: 0, transform: `scale(${pin})`, transformOrigin: "0 0", opacity: a }}>
    <svg width={40} height={160} viewBox="-20 -80 40 160" style={{ position: "absolute", left: -20, top: -80, overflow: "visible" }}>
      <circle r={11} fill={color} opacity={0.22} /><circle r={4.5} fill={color} stroke="#0B1410" strokeWidth={1.5} />
      <line x1={0} y1={upward ? -8 : 8} x2={0} y2={ly} stroke={color} strokeWidth={1.5} />
    </svg>
    <div style={{ position: "absolute", ...(right ? { left: -1.5 } : { right: -1.5 }), ...(upward ? { bottom: lead } : { top: lead }),
      ...GLASS, [right ? "borderLeft" : "borderRight"]: `3px solid ${color}`, borderRadius: 12, padding: "9px 18px 11px",
      whiteSpace: "nowrap", textAlign: right ? "left" : "right", opacity: ck, transform: `scale(${0.94 + 0.06 * ck})`,
      transformOrigin: `${right ? "left" : "right"} ${upward ? "bottom" : "top"}`,
      clipPath: right ? `inset(0 ${100 - ck * 100}% 0 0 round 12px)` : `inset(0 0 0 ${100 - ck * 100}% round 12px)` }}>
      {kicker && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 16, letterSpacing: 2.5, color, textTransform: "uppercase", marginBottom: 3 }}>{kicker}</div>}
      <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, color: WHITE, lineHeight: 1.15 }}>{title}</div>
    </div>
  </div>;
};
const camScr = (p: Pt, t: number): Pt => { const c = camAt(t); return [(p[0] - c.cx) * c.s + W / 2, (p[1] - c.cy) * c.s + H / 2]; };
const inSafe = (sx: number, sy: number, hw: number, h: number) => Math.max(0, Math.min(1,
  (sx - hw - SAFE.l) / 24, (SAFE.r - sx - hw) / 24, (sy - h - 560) / 24, (1400 - sy - h) / 24));
const zoneAnchor = (z: { ring: Pt[] }, t: number, wPx: number, pin: number): Pt => {
  const c = centroid(z.ring), cam = camAt(t), [sx, sy] = camScr(c, t), hw = (wPx * pin * cam.s) / 2;
  const nx = Math.max(SAFE.l + 10 + hw, Math.min(SAFE.r - 10 - hw, sx));
  const ny = Math.max(640, Math.min(1320, sy));
  return [c[0] + (nx - sx) / cam.s, c[1] + (ny - sy) / cam.s];
};

const useSafeCheck = (on: boolean, f: number) => {
  React.useEffect(() => {
    if (!on) return;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const bad: string[] = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const txt = (n.textContent ?? "").trim();
      if (!txt) continue;
      const el = n.parentElement as HTMLElement;
      if (!el || el.closest("[data-nosafe]")) continue;
      let hidden = false;
      for (let e: HTMLElement | null = el; e; e = e.parentElement) if (parseFloat(getComputedStyle(e).opacity) < 0.05) { hidden = true; break; }
      if (hidden) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const r = rg.getBoundingClientRect();
      if (r.width < 1 || r.top < -5000) continue;
      if (r.left < SAFE.l - 0.5 || r.right > SAFE.r + 0.5 || r.top < SAFE.t || r.bottom > SAFE.b)
        bad.push(`"${txt.slice(0, 40)}" [${Math.round(r.left)},${Math.round(r.top)} → ${Math.round(r.right)},${Math.round(r.bottom)}]`);
    }
    if (bad.length) console.log(`SAFE_FAIL f=${f} :: ` + bad.join(" | "));
  });
};
const Rich: React.FC<{ t: string; hi?: string }> = ({ t, hi = GOLD }) => (
  <>{t.split("*").map((p, i) => (i % 2 ? <span key={i} style={{ color: hi }}>{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>))}</>
);
const shadow = "0 2px 4px rgba(0,0,0,0.8), 0 4px 22px rgba(0,0,0,0.6)";

/*CAMAT*/
const camAt = (t: number) => {
  const n = KEYS.length;
  if (t <= KEYS[0][0]) return { cx: KEYS[0][1], cy: KEYS[0][2], s: KEYS[0][3] };
  if (t >= KEYS[n - 1][0]) return { cx: KEYS[n - 1][1], cy: KEYS[n - 1][2], s: KEYS[n - 1][3] };
  let i = 0; while (KEYS[i + 1][0] < t) i++;
  const v = (q: K) => [q[1], q[2], Math.log(q[3])];
  const k0 = KEYS[Math.max(0, i - 1)], k1 = KEYS[i], k2 = KEYS[i + 1], k3 = KEYS[Math.min(n - 1, i + 2)];
  const h = k2[0] - k1[0], u = (t - k1[0]) / h;
  const p1 = v(k1), p2 = v(k2), p0 = v(k0), p3 = v(k3);
  const m1 = p1.map((_, j) => (i === 0 ? 0 : ((p2[j] - p0[j]) / (k2[0] - k0[0])) * h * 0.8));
  const m2 = p1.map((_, j) => (i + 2 >= n ? 0 : ((p3[j] - p1[j]) / (k3[0] - k1[0])) * h * 0.8));
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const r = p1.map((_, j) => h00 * p1[j] + h10 * m1[j] + h01 * p2[j] + h11 * m2[j]);
  return { cx: r[0], cy: r[1], s: Math.exp(r[2]) };
};

const T = VD2_TIMING.starts;
const startOf = (k: keyof typeof T) => Math.round(T[k] * FPS);
export const CBDS_VD2_FRAMES = Math.round((VD2_TIMING.total + 1.4) * FPS);

/* ---------- hình học ---------- */
const S1 = P(VD.s1), S2 = P(VD.s2), AX = P(VD.axis), RING = P(VD.ring);
const R1 = mkRoute(S1), R2 = mkRoute(S2), RA = mkRoute(AX), RR = mkRoute([...RING, RING[0]]);
const PT = VD.pt as unknown as Record<string, Pt>;
const S1M = midOf(S1), S2M = midOf(S2), AXM = midOf(AX, 0.55);
const TBR = P(VD.wards.tambinh), DHR = P(VD.wards.donghoa);
// đường đi của xe: Phú Hữu → đoạn 1 → đoạn 2 → Phạm Văn Đồng → Green Skyline
const RC = mkRoute([...S1, ...S2.slice(1), ...AX.slice(1)]);
const unit = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
const J = PT.pvd;
const UP = unit(J, AX[Math.min(4, AX.length - 1)]);          // hướng Phạm Văn Đồng (lên Dĩ An)
const UV = unit(S2[Math.max(0, S2.length - 4)], S2[S2.length - 1]); // hướng VĐ2 vào nút giao
const add = (p: Pt, u: Pt, d: number, n?: Pt, e = 0): Pt => [p[0] + u[0] * d + (n ? n[0] * e : 0), p[1] + u[1] * d + (n ? n[1] * e : 0)];
const NP: Pt = [-UP[1], UP[0]], NV: Pt = [-UV[1], UV[0]];

/* ---------- máy quay [giây, cx, cy, s] (Hermite, luôn hướng Bắc) ---------- */
const rx = RING.map((p) => p[0]), ry = RING.map((p) => p[1]);
const OVC: Pt = [(Math.min(...rx) + Math.max(...rx)) / 2, (Math.min(...ry) + Math.max(...ry)) / 2 - 300];
const OVS = 820 / (Math.max(...rx) - Math.min(...rx));
const SEGC: Pt = [(PT.phuhuu[0] + J[0]) / 2, (PT.phuhuu[1] + J[1]) / 2];
const RUNC: Pt = [(PT.phuhuu[0] + J[0]) / 2, (PT.phuhuu[1] + PT.gs[1]) / 2];
const GSC: Pt = [PT.gs[0] + 160, PT.gs[1] + 160];
const FIN: Pt = [(Math.min(...rx) + Math.max(...rx)) / 2 + 900, (Math.min(...ry) + Math.max(...ry)) / 2 - 900];
type K = [number, number, number, number];
const k = (t: number, c: Pt, s: number, dx = 0, dy = 0): K => [t, c[0] + dx, c[1] + dy, s];
const KEYS: K[] = [
  k(0, S2M, 1.25, 0, 40), k(6.6, S2M, 1.1, 0, 40),
  k(9.0, OVC, OVS), k(15.6, OVC, OVS * 1.05),
  k(17.6, SEGC, 0.78, 0, 30), k(26.6, SEGC, 0.8, 0, 30),
  k(28.6, [TBR.reduce((a, p) => a + p[0], 0) / TBR.length, (TBR.reduce((a, p) => a + p[1], 0) / TBR.length + J[1]) / 2], 0.7, 60, 80), k(34.0, S2M, 0.95, 0, 40),
  k(36.4, J, 2.2, 0, 10), k(37.4, J, 2.24, 0, 10), k(43.4, J, 2.36, 0, 10), k(44.4, J, 2.4, 0, 10),
  k(46.2, RUNC, 0.55, 0, 40), k(47.0, RUNC, 0.55, 0, 40), k(49.8, RUNC, 0.56, 0, 40), k(50.6, RUNC, 0.56, 0, 40),
  k(52.6, GSC, 0.62, 0, 40), k(56.6, GSC, 0.6, 60, 60), k(59.4, [PT.gs[0] - 500, PT.gs[1] + 500], 0.36),
  k(61.6, PT.gs, 1.15, 0, 80), k(64.6, PT.gs, 1.0, 0, 80),
  k(66.6, FIN, OVS * 1.25), k(VD2_TIMING.total + 1.4, FIN, OVS * 1.2),
];

/* ---------- khoanh vùng ---------- */
const ZONES_DEF = [
  { key: "tambinh", ring: TBR, color: GOLD, short: "Phường Tam Bình", wins: [{ a: 28.9, b: 33.8, name: "Phường Tam Bình", sub: "Mặt bằng đã bàn giao toàn bộ" }] },
  { key: "donghoa", ring: DHR, color: GREEN, short: "Phường Đông Hòa", wins: [{ a: 51.6, b: 55.0, name: "Phường Đông Hòa", sub: "Green Skyline · cạnh GO! Dĩ An" }, { a: 61.2, b: 64.8 }] },
];

const ZONES: Zone[] = ZONES_DEF;

/* ---------- nhịp nội dung ---------- */
type Card = { big: string; small: string; color?: string; at?: number };
type Cap = [number, string];
type Beat = {
  k: keyof typeof T; info?: { t: string; sub?: string; tag?: string; color?: string }; cards?: Card[]; cap: Cap[];
  head?: { kicker: string; h1: string; h2: string }; big?: boolean;
};
const BEATS: Beat[] = [
  { k: "hook", big: true, head: { kicker: "KHỞI CÔNG 19/12/2025", h1: "VÀNH ĐAI 2", h2: "ĐOẠN GẦN 2,5 KM" },
    cap: [[0, "Ngày *19/12/2025*"], [1.9, "TP.HCM khởi công *Vành đai 2*"], [3.9, "dài *gần 2,5 km*"], [5.94, "nối *Võ Nguyên Giáp* với *Phạm Văn Đồng*"]] },
  { k: "vong", big: true, cards: [{ big: "~64 km", small: "Vành đai 2 · 6–10 làn xe", at: 9.0 }, { big: "~50 km", small: "đã xong", color: GREEN, at: 11.8 }, { big: "14 km", small: "còn lại", color: CYAN, at: 13.26 }],
    cap: [[8.24, "Vành đai 2 dài *khoảng 64 km*"], [10.3, "quy mô *6 đến 10 làn xe*"], [11.8, "*khoảng 50 km* đã xong"], [13.26, "*14 km còn lại* đang tập trung làm"]] },
  { k: "haidoan", cards: [{ big: "~3,5 km", small: "Đoạn 1: cầu Phú Hữu → Võ Nguyên Giáp", at: 18.0 }, { big: "~2,4 km", small: "Đoạn 2: Võ Nguyên Giáp → Phạm Văn Đồng", color: CYAN, at: 21.2 }],
    cap: [[16.62, "*Hai đoạn* đang thi công"], [17.76, "Đoạn 1: *cầu Phú Hữu → Võ Nguyên Giáp*"], [21.0, "Đoạn 2: *Võ Nguyên Giáp → Phạm Văn Đồng*"], [24.58, "Mục tiêu hoàn thành *năm 2027*"]] },
  { k: "tambinh", info: { t: "Đã bàn giao toàn bộ mặt bằng", sub: "Thảm nhựa phần đã có mặt bằng: dự kiến cuối 2026", tag: "PHƯỜNG TAM BÌNH", color: GOLD },
    cap: [[27.64, "Ở đoạn 2"], [29.1, "mặt bằng *phường Tam Bình*"], [30.4, "đã *bàn giao toàn bộ*"], [32.26, "dự kiến *thảm nhựa* xong *cuối 2026*"]] },
  { k: "nutgiao", cards: [{ big: "Hơn 1.300 tỉ", small: "đồng · nút giao VĐ2 – Phạm Văn Đồng", at: 40.54 }, { big: "12/2027", small: "dự kiến xong", color: CYAN, at: 42.08 }],
    cap: [[35.12, "Điểm nhấn: *nút giao VĐ2 – Phạm Văn Đồng*"], [37.88, "*hầm chui*, *2 cầu vượt*"], [39.2, "và *biểu tượng kiến trúc*"], [40.54, "tổng *hơn 1.300 tỉ đồng*"], [42.08, "dự kiến xong *tháng 12/2027*"]] },
  { k: "xe", info: { t: "Lên thẳng Phạm Văn Đồng", sub: "Từ Phú Hữu, khu Đông về phía Dĩ An", tag: "KHI NÚT GIAO THÔNG", color: GREEN },
    cap: [[45.24, "Xe từ *Phú Hữu*, *khu Đông*"], [47.2, "theo Vành đai 2 lên thẳng *Phạm Văn Đồng*"], [49.34, "đi một mạch *về phía Dĩ An*"]] },
  { k: "gsl", big: true, info: { t: "Green Skyline", sub: "Cuối trục Phạm Văn Đồng nối dài · đã xây xong", tag: "DỰ ÁN HIỆN HỮU", color: GREEN },
    cap: [[51.3, "Cuối trục *Phạm Văn Đồng nối dài*"], [52.9, "là *Green Skyline*"], [54.26, "dự án *đã xây xong*"], [55.3, "kế bên *GO! Dĩ An*, *BV Hoàn Mỹ*"], [57.68, "*5 phút* tới Làng Đại học"], [58.78, "*~25 phút* ra sân bay *Tân Sơn Nhất*"]] },
  { k: "bangiao", cards: [{ big: "4/2027", small: "Green Skyline dự kiến bàn giao", color: GREEN, at: 61.4 }, { big: "2027", small: "Vành đai 2 về đích", at: 63.0 }],
    cap: [[60.94, "Dự kiến *bàn giao tháng 4/2027*"], [63.0, "cùng năm *Vành đai 2 về đích*"]] },
  { k: "cta", big: true, head: { kicker: "MUỐN XEM CĂN & ƯU ĐÃI?", h1: "BÌNH LUẬN", h2: "GREEN SKYLINE" },
    cap: [[65.36, "Bình luận *\u201cGreen Skyline\u201d*"], [68.4, "mình gửi *bảng giá*"], [70.26, "Theo dõi để cập nhật *hạ tầng mỗi ngày*"]] },
];

// thẻ ghim: [điểm, chữ, màu, từ giây, đến giây]
const LABELS: { at: Pt; t: string; c: string; a: number; b: number; k?: string }[] = [
  { at: S2M, t: "Gần 2,5 km", k: "Vành đai 2 · khởi công", c: GOLD, a: 2.4, b: 7.6 },
  { at: PT.vng, t: "Võ Nguyên Giáp", c: WHITE, a: 5.9, b: 7.8 },
  { at: S2M, t: "2 đoạn đang thi công", c: CYAN, a: 14.0, b: 16.3 },
  { at: PT.phuhuu, t: "Cầu Phú Hữu", c: WHITE, a: 18.6, b: 20.8 },
  { at: S1M, t: "Khoảng 3,5 km", k: "Đoạn 1", c: GOLD, a: 19.4, b: 26.9 },
  { at: S2M, t: "Khoảng 2,4 km", k: "Đoạn 2", c: CYAN, a: 22.6, b: 26.9 },
  { at: PT.vng, t: "Mục tiêu 2027", c: WHITE, a: 24.8, b: 26.9 },
  { at: S2M, t: "Thảm nhựa cuối 2026", c: GOLD, a: 32.6, b: 34.9 },
  { at: add(J, UP, -80), t: "Hầm chui", c: CYAN, a: 38.0, b: 44.9 },
  { at: add(J, UV, 75), t: "2 cầu vượt", c: GOLD, a: 38.6, b: 44.9 },
  { at: J, t: "Biểu tượng kiến trúc", c: WHITE, a: 39.3, b: 44.9 },
  { at: PT.phuhuu, t: "Phú Hữu · khu Đông", c: WHITE, a: 45.6, b: 47.6 },
  { at: AXM, t: "Phạm Văn Đồng", c: GOLD, a: 47.6, b: 50.9 },
  { at: PT.lhdh, t: "5 phút", k: "Làng Đại học", c: GREEN, a: 57.68, b: 60.6 },
  { at: PT.vng, t: "~25 phút", k: "Sân bay Tân Sơn Nhất", c: CYAN, a: 58.78, b: 60.8 },
];
const SATMASK = "linear-gradient(180deg, transparent 0px, #000 260px, #000 calc(100% - 260px), transparent 100%), linear-gradient(90deg, transparent 0px, #000 300px, #000 calc(100% - 300px), transparent 100%)";
const DETMASK = "linear-gradient(180deg, transparent 0px, #000 80px, #000 calc(100% - 80px), transparent 100%), linear-gradient(90deg, transparent 0px, #000 80px, #000 calc(100% - 80px), transparent 100%)";
const mask = (m: string) => ({ WebkitMaskImage: m, maskImage: m, WebkitMaskComposite: "source-in", maskComposite: "intersect" } as React.CSSProperties);

const Defs: React.FC = () => (
  <defs>
    <filter id="lineGlow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="zoneGlow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5" /></filter>
    <filter id="cShadow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2.5" /></filter>
    <radialGradient id="beam" cx="0" cy="0.5" r="1"><stop offset="0" stopColor="#FFF6D8" stopOpacity="0.5" /><stop offset="1" stopColor="#FFF6D8" stopOpacity="0" /></radialGradient>
  </defs>
);
// xe con: thân trắng, đèn pha, vệt sáng phía sau
const Car: React.FC<{ r: Route; d: number; sw: number; scale?: number }> = ({ r, d, sw, scale = 1 }) => {
  const q = sw * scale, L = 30 * q, Wd = 14 * q;
  const [x, y] = r.at(d), a = r.angle(d);
  return <g>
    <path d={r.path(Math.max(0, d - 260 * q), d)} fill="none" stroke={GREEN} strokeOpacity={0.55} strokeWidth={7 * q} strokeLinecap="round" filter="url(#lineGlow)" />
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <path d={`M ${L / 2} ${-3 * q} L ${L / 2 + 60 * q} ${-16 * q} L ${L / 2 + 60 * q} ${16 * q} L ${L / 2} ${3 * q} Z`} fill="url(#beam)" />
      <rect x={-L / 2 + 3 * q} y={-Wd / 2 + 4 * q} width={L} height={Wd} rx={5 * q} fill="#000" opacity={0.5} filter="url(#cShadow)" />
      <rect x={-L / 2} y={-Wd / 2} width={L} height={Wd} rx={5 * q} fill="#F5F7F8" stroke="#22303A" strokeWidth={0.8 * q} />
      <rect x={-L / 2 + 8 * q} y={-Wd / 2 + 2 * q} width={13 * q} height={Wd - 4 * q} rx={2.5 * q} fill="#1C2C38" />
      <circle cx={L / 2 - 1.5 * q} cy={-Wd / 2 + 2.5 * q} r={1.6 * q} fill="#FFF3C0" /><circle cx={L / 2 - 1.5 * q} cy={Wd / 2 - 2.5 * q} r={1.6 * q} fill="#FFF3C0" />
    </g>
  </g>;
};
// ghim dự án
const ProjectPin: React.FC<{ at: Pt; k: number; pin: number; t: number }> = ({ at, k, pin, t }) => {
  const sub = interpolate(t, [55.3, 55.8], [0, 1], clamp) * interpolate(t, [59.6, 60.0], [1, 0], clamp);
  const pulse = (t * 1.2) % 1;
  return <div style={{ position: "absolute", left: at[0], top: at[1], width: 0, height: 0, transform: `scale(${pin})`, transformOrigin: "0 0", opacity: Math.min(1, k * 1.6) }}>
    <svg width={200} height={200} viewBox="-100 -100 200 200" style={{ position: "absolute", left: -100, top: -100, overflow: "visible" }}>
      <circle r={18 + 60 * pulse} fill="none" stroke={GREEN} strokeOpacity={1 - pulse} strokeWidth={3} />
      <circle r={13} fill={GREEN} opacity={0.3} /><circle r={7} fill={GREEN} stroke="#06120D" strokeWidth={2} />
      <line x1={0} y1={-9} x2={0} y2={-70 * k} stroke={GREEN} strokeWidth={2} />
    </svg>
    <div style={{ position: "absolute", left: 0, bottom: 72, transform: `translateX(-50%) scale(${0.85 + 0.15 * k})`, transformOrigin: "50% 100%", ...GLASS, borderRadius: 16, border: `2px solid ${GREEN}`, padding: "12px 26px 14px", textAlign: "center", whiteSpace: "nowrap" }}>
      <div style={{ fontFamily: F, fontWeight: 600, fontSize: 17, letterSpacing: 3, color: GREEN }}>DỰ ÁN ĐÃ XÂY XONG</div>
      <div style={{ fontFamily: F, fontWeight: 800, fontSize: 38, letterSpacing: 2, color: WHITE }}>GREEN SKYLINE</div>
      {sub > 0 && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 21, color: WHITE, marginTop: 6, opacity: sub, maxHeight: 40 * sub, overflow: "hidden" }}>Kế bên <span style={{ color: "#FF8A8A" }}>GO! Dĩ An</span> · <span style={{ color: GREEN }}>BV Hoàn Mỹ</span></div>}
    </div>
  </div>;
};

export const CBDSVd2: React.FC<{ safeCheck?: boolean; sfx?: boolean; bare?: boolean; noCredit?: boolean; at?: number }> = ({ safeCheck = false, sfx = true, bare = false, noCredit = false, at }) => {
  const f0 = useCurrentFrame();
  const f = at ?? f0;
  useSafeCheck(safeCheck, f);
  const t = f / FPS;
  let bi = 0; BEATS.forEach((b, i) => { if (f >= startOf(b.k)) bi = i; });
  const beat = BEATS[bi];
  const bs = startOf(beat.k);
  const lf = Math.max(0, f - bs);

  const cam = camAt(t);
  const tx = W / 2 - cam.cx * cam.s, ty = H / 2 - cam.cy * cam.s;
  const sw = 1 / cam.s;

  // vòng VĐ2 (sơ đồ) tự vẽ khi kéo ra toàn cảnh, rồi giữ mờ
  const ringDraw = interpolate(t, [8.5, 11.4], [0, 1], { ...clamp, easing: inout });
  const ringOn = t > 8.5 ? Math.max(0.35, win(t, 8.5, 16.8, 0.5)) * (t > 64 ? interpolate(t, [65.4, 66.4], [0.35, 1], clamp) : 1) : 0;
  // 2 đoạn đang thi công
  const s2Draw = interpolate(t, [0.4, 2.6], [0, 1], { ...clamp, easing: inout });
  const s1Draw = interpolate(t, [17.9, 19.6], [0, 1], { ...clamp, easing: inout });
  const s1Hi = Math.max(win(t, 17.7, 21.0, 0.4), win(t, 45.3, 47.2, 0.4)), s2Hi = Math.max(win(t, 0, 7.8, 0.4), win(t, 21.0, 24.4, 0.4), win(t, 27.6, 34.9, 0.4));
  const asphalt = interpolate(t, [32.3, 34.4], [0, 1], { ...clamp, easing: inout });
  // trục Phạm Văn Đồng → Green Skyline
  const axDraw = interpolate(t, [47.4, 50.6], [0, 1], { ...clamp, easing: inout });
  const axShow = t > 5.9 && t < 8.3 ? win(t, 5.9, 8.3, 0.4) * 0.8 : 0;
  // nút giao (sơ đồ minh hoạ)
  const ng = (a: number) => interpolate(t, [a, a + 0.9], [0, 1], { ...clamp, easing: inout });
  const ngOn = win(t, 37.6, 45.0, 0.4);
  const carOn = t > 45.4 && t < 51.4;
  const carD = RC.total * interpolate(t, [45.6, 50.8], [0, 1], { ...clamp, easing: inout });
  const gsK = interpolate(t, [52.6, 53.6], [0, 1], { ...clamp, easing: ease });
  const gsOn = t > 52.6;

  const hamA = add(J, UP, -95), hamB = add(J, UP, 95);
  const c1 = `M ${add(J, UV, -95).join(" ")} Q ${add(J, UV, 0, NV, 10).join(" ")} ${add(J, UV, 95).join(" ")}`;
  const c2 = `M ${add(J, UV, -95, NV, 16).join(" ")} Q ${add(J, UV, -10, NV, 46).join(" ")} ${add(J, UP, 95, NP, 16).join(" ")}`;

  return (
    <AbsoluteFill style={{ background: "#05080A", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${cam.s})` }}>
        <Img src={staticFile("cbds_vd2/region.jpg")} style={{ position: "absolute", left: REG.left, top: REG.top, width: REG.w, height: REG.h, filter: "saturate(0.85) brightness(0.6)" }} />
        <Img src={staticFile("cbds_vd2/sat.jpg")} style={{ position: "absolute", left: 0, top: 0, width: IW, height: IH, filter: "saturate(0.9) brightness(0.74)", ...mask(SATMASK) }} />
        <Img src={staticFile("cbds_vd2/detail.jpg")} style={{ position: "absolute", left: DET.left, top: DET.top, width: DET.w, height: DET.h, filter: "saturate(0.9) brightness(0.74)", ...mask(DETMASK) }} />
        <svg width={IW} height={IH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <Defs />
          {ZONES.map((z) => <ZoneShape key={z.key} z={z} t={t} sw={sw} />)}
          {ringOn > 0 && <g opacity={ringOn}><RouteLine d={RR.path(0, RR.total)} sw={sw} color={GOLD} w={1.1} draw={ringDraw} /></g>}
          {(axShow > 0 || axDraw > 0) && <g opacity={axDraw > 0 ? 1 : axShow}><RouteLine d={line(AX)} sw={sw} color={GOLD} w={1.6} draw={axDraw > 0 ? axDraw : 1} /></g>}
          {t > 17.9 && <g opacity={0.7 + 0.3 * s1Hi}><RouteLine d={line(S1)} sw={sw} color={GOLD} w={1.6 + 0.8 * s1Hi} dash draw={s1Draw} /></g>}
          <g opacity={0.7 + 0.3 * s2Hi}><RouteLine d={line(S2)} sw={sw} color={CYAN} w={1.6 + 0.8 * s2Hi} dash draw={s2Draw} /></g>
          {asphalt > 0 && t < 35.4 && <path d={R2.path(0, R2.total * asphalt)} fill="none" stroke="#2B2F33" strokeWidth={9 * sw} strokeLinecap="round" opacity={0.9 * win(t, 32.3, 35.3, 0.4)} />}
          {asphalt > 0 && asphalt < 1 && <Tip p={R2.at(R2.total * asphalt)} sw={sw} color={GOLD} />}
          {s2Draw > 0 && s2Draw < 1 && <Tip p={R2.at(R2.total * s2Draw)} sw={sw} color={CYAN} />}
          {s1Draw > 0 && s1Draw < 1 && <Tip p={R1.at(R1.total * s1Draw)} sw={sw} color={GOLD} />}
          {axDraw > 0 && axDraw < 1 && <Tip p={RA.at(RA.total * axDraw)} sw={sw} color={GOLD} />}
          {ngOn > 0 && <g opacity={ngOn}>
            <path d={`M ${add(J, UP, -170).join(" ")} L ${add(J, UP, 170).join(" ")}`} fill="none" stroke="#FFFFFF" strokeOpacity={0.28} strokeWidth={7 * sw} strokeLinecap="round" />
            <path d={`M ${add(J, UV, -170).join(" ")} L ${add(J, UV, 170).join(" ")}`} fill="none" stroke="#FFFFFF" strokeOpacity={0.28} strokeWidth={7 * sw} strokeLinecap="round" />
            <path d={`M ${hamA.join(" ")} L ${hamB.join(" ")}`} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ng(37.9)} fill="none" stroke={CYAN} strokeWidth={4.5 * sw} strokeLinecap="round" />
            <path d={`M ${hamA.join(" ")} L ${hamB.join(" ")}`} fill="none" stroke="#071016" strokeWidth={1.6 * sw} strokeDasharray={`${8 * sw} ${7 * sw}`} opacity={ng(37.9)} />
            {[c1, c2].map((d, i) => <g key={i}>
              <path d={d} fill="none" stroke={GOLD} strokeOpacity={0.35} strokeWidth={10 * sw} filter="url(#lineGlow)" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ng(38.5 + i * 0.3)} />
              <path d={d} fill="none" stroke={GOLD} strokeWidth={3.6 * sw} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ng(38.5 + i * 0.3)} />
            </g>)}
            <circle cx={J[0]} cy={J[1]} r={16 * sw + 0 * ng(39.2)} fill="none" stroke={WHITE} strokeWidth={2.4 * sw} opacity={ng(39.2)} />
            <circle cx={J[0]} cy={J[1]} r={(16 + 18 * ((t * 0.9) % 1)) * sw} fill="none" stroke={WHITE} strokeOpacity={(1 - ((t * 0.9) % 1)) * ng(39.2)} strokeWidth={1.6 * sw} />
          </g>}
          {carOn && <g opacity={interpolate(t, [45.4, 45.8, 51.0, 51.4], [0, 1, 1, 0], clamp)}><Car r={RC} d={carD} sw={sw} scale={1.4} /></g>}
          {t > 64.8 && [0.05, 0.5].map((q, i) => {
            const d = (q * RC.total + (t - 64.8) * 900) % RC.total;
            return <g key={i} opacity={interpolate(t, [64.8, 65.4], [0, 1], clamp)}><Car r={RC} d={d} sw={sw} scale={1.6} /></g>;
          })}
        </svg>
        {!bare && <>
          {ZONES.map((z) => {
            const w0 = z.wins[0];
            if (t < w0.b - 0.3 || zoneNamed(z, t)) return null;
            const c0 = centroid(z.ring), mx = c0[0] * cam.s + tx, my = c0[1] * cam.s + ty;
            const pin = 0.8 / Math.max(0.2, cam.s), tw = z.short.length * 13 + 40;
            const a = interpolate(t, [w0.b - 0.3, w0.b + 0.3], [0, 1], clamp) * inSafe(mx, my, (tw * pin * cam.s) / 2, 20 * pin * cam.s);
            if (a <= 0.01) return null;
            return <div key={"m" + z.key} style={{ position: "absolute", left: c0[0], top: c0[1], width: 0, height: 0, transform: `scale(${pin})`, transformOrigin: "0 0", opacity: a }}>
              <div style={{ position: "absolute", left: 0, top: -16, transform: "translateX(-50%)", fontFamily: F, fontWeight: 600, fontSize: 17, letterSpacing: 2.5, color: WHITE, textTransform: "uppercase", whiteSpace: "nowrap",
                background: "rgba(10,16,15,0.72)", border: `1px solid ${z.color}99`, borderRadius: 20, padding: "5px 14px" }}>{z.short}</div>
            </div>;
          })}
          {ZONES.flatMap((z) => z.wins.filter((w) => w.name && t > w.a && t < w.b).map((w) => ({ z, w }))).map(({ z, w }, i) => {
            const a = win(t, w.a + 0.3, w.b, 0.4);
            if (a <= 0) return null;
            const kk = interpolate(t, [w.a + 0.3, w.a + 1.1], [0, 1], { ...clamp, easing: ease });
            const pin = 1 / camAt(w.a + 0.3).s;
            const zw = Math.max(w.name!.length * 22, (w.sub ?? "").length * 11) + 56;
            const [wx, wy] = zoneAnchor(z, w.a + 0.3, zw, pin), zx = wx * cam.s + tx, zy = wy * cam.s + ty;
            const fa = a * inSafe(zx, zy, (zw * pin * cam.s) / 2, 60 * pin * cam.s);
            if (fa <= 0.01) return null;
            return <div key={"z" + i} style={{ position: "absolute", left: wx, top: wy, width: 0, height: 0, transform: `scale(${pin})`, transformOrigin: "0 0", opacity: fa }}>
              <div style={{ position: "absolute", left: 0, top: -30, transform: `translateX(-50%) translateY(${(1 - kk) * 10}px) scale(${0.94 + 0.06 * kk})`,
                ...GLASS, borderRadius: 14, borderTop: `2px solid ${z.color}`, padding: "10px 24px 12px", display: "flex", flexDirection: "column", alignItems: "center" }}>
                <div style={{ fontFamily: F, fontWeight: 700, fontSize: 26, letterSpacing: 2 + 3 * kk, color: WHITE, textTransform: "uppercase", whiteSpace: "nowrap" }}>{w.name}</div>
                {w.sub && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 19, letterSpacing: 0.8, color: z.color, marginTop: 4, whiteSpace: "nowrap", opacity: interpolate(kk, [0.4, 1], [0, 1], clamp) }}>{w.sub}</div>}
              </div>
            </div>;
          })}
          {gsOn && (() => {
            const pin = 1 / cam.s, [sx, sy] = [PT.gs[0] * cam.s + tx, PT.gs[1] * cam.s + ty];
            const a = Math.max(0, Math.min(1, (sx - 190 - SAFE.l) / 24, (SAFE.r - sx - 190) / 24, (sy - 230 - 540) / 24, (1420 - sy) / 24));
            return <div style={{ opacity: a }}><ProjectPin at={PT.gs} k={gsK} pin={pin} t={t} /></div>;
          })()}
          {LABELS.map((L, i) => {
            const a = interpolate(t, [L.a, L.a + 0.25, L.b - 0.35, L.b], [0, 1, 1, 0], clamp);
            if (a <= 0) return null;
            const kk = interpolate(t, [L.a, L.a + 0.9], [0, 1], { ...clamp, easing: ease });
            const s0 = camAt(L.a + 0.4).s, pin = 1 / s0;
            const [sx, sy] = camScr(L.at, L.a + 0.4);
            const wpx = lblW(L.t, L.k), hpx = L.k ? 84 : 62, lpx = 58;
            const right = sx + wpx < SAFE.r - 8 ? true : sx - wpx > SAFE.l + 8 ? false : sx < W / 2;
            const upward = sy - lpx - hpx > 620;
            const cx = L.at[0] * cam.s + tx, cy = L.at[1] * cam.s + ty, sc = pin * cam.s, cw = wpx * sc, chh = hpx * sc, cl = lpx * sc;
            const bx = right ? cx + cw / 2 : cx - cw / 2, by = upward ? cy - cl - chh / 2 : cy + cl + chh / 2;
            const fa = a * inSafe(bx, by + chh / 2, cw / 2 + 6, chh);
            if (fa <= 0.01) return null;
            return <Callout key={i} at={L.at} title={L.t} kicker={L.k} color={L.c} a={fa} k={kk} right={right} upward={upward} pin={pin} />;
          })}
        </>}
      </div>

      {!bare && <>
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0.15) 28%, rgba(0,0,0,0) 45%, rgba(0,0,0,0) 56%, rgba(0,0,0,0.05) 62%, rgba(0,0,0,0.14) 69%, rgba(0,0,0,0.26) 77%, rgba(0,0,0,0.38) 86%, rgba(0,0,0,0.48) 100%)" }} />

        <div style={{ position: "absolute", left: 108, top: 170, width: 864, display: "flex", flexWrap: "wrap", columnGap: 26, rowGap: 6, fontFamily: F, fontWeight: 700, fontSize: 24, color: WHITE, textShadow: shadow }}>
          <span><span style={{ display: "inline-block", width: 36, height: 8, background: `repeating-linear-gradient(90deg, ${CYAN} 0 9px, #071016 9px 14px)`, verticalAlign: "middle", marginRight: 9 }} />Đang thi công</span>
          <span><span style={{ display: "inline-block", width: 36, height: 8, background: GOLD, verticalAlign: "middle", marginRight: 9 }} />Vành đai 2 · trục PVĐ</span>
          <span><span style={{ display: "inline-block", width: 14, height: 14, borderRadius: 7, background: GREEN, verticalAlign: "middle", marginRight: 9 }} />Green Skyline</span>
        </div>

        {beat.head && (() => {
          const a = bi === 0 ? 1 : prog(lf, 0, 8);
          const cta = beat.k === "cta";
          return (
            <div style={{ position: "absolute", left: 108, top: 230, width: 864, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, textShadow: shadow }}>
              <div style={{ fontFamily: F, fontWeight: 700, fontSize: 30, letterSpacing: 2, color: GOLD }}>{beat.head.kicker}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: cta ? 92 : 100, lineHeight: 1.08, letterSpacing: -2, color: WHITE, whiteSpace: "nowrap", marginTop: 10 }}>{beat.head.h1}</div>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: cta ? 84 : 58, lineHeight: 1.12, letterSpacing: -1, color: cta ? GREEN : GOLD, whiteSpace: "nowrap" }}>{beat.head.h2}</div>
            </div>
          );
        })()}

        {beat.info && (() => {
          const a = prog(lf, 4, 10);
          const col = beat.info.color ?? WHITE;
          return (
            <div style={{ position: "absolute", left: 108, top: 250, width: 864, opacity: a, transform: `translateY(${(1 - a) * 24}px)` }}>
              {beat.info.tag && <div style={{ display: "inline-block", fontFamily: F, fontWeight: 800, fontSize: 30, letterSpacing: 2, color: DARK, background: col === WHITE ? GOLD : col, borderRadius: 10, padding: "6px 16px" }}>{beat.info.tag}</div>}
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: 56, lineHeight: 1.12, color: WHITE, marginTop: 16, textShadow: shadow }}>{beat.info.t}</div>
              {beat.info.sub && <div style={{ fontFamily: F, fontWeight: 600, fontSize: 32, lineHeight: 1.25, color: "rgba(255,255,255,0.92)", marginTop: 8, textShadow: shadow }}>{beat.info.sub}</div>}
            </div>
          );
        })()}

        {beat.cards && (
          <div style={{ position: "absolute", left: 108, top: 250, width: 864, display: "flex", gap: 16 }}>
            {beat.cards.map((c, i) => {
              const a = c.at !== undefined ? prog(f, Math.round(c.at * FPS), 10) : prog(lf, 4 + i * 10, 10);
              const n = beat.cards!.length;
              return (
                <div key={i} style={{ flex: 1, minWidth: 0, background: "rgba(10,18,14,0.78)", border: `3px solid ${c.color ?? GOLD}`, borderRadius: 22, padding: n > 2 ? "16px 14px" : "18px 20px", opacity: a, transform: `translateY(${(1 - a) * 30}px) scale(${0.9 + 0.1 * a})` }}>
                  <div style={{ fontFamily: F, fontWeight: 800, fontSize: n > 2 ? 46 : n > 1 ? 52 : 62, lineHeight: 1.05, color: c.color ?? GOLD, whiteSpace: "nowrap" }}>{c.big}</div>
                  <div style={{ fontFamily: F, fontWeight: 600, fontSize: n > 2 ? 22 : 25, lineHeight: 1.2, color: WHITE, marginTop: 8 }}>{c.small}</div>
                </div>
              );
            })}
          </div>
        )}

        {(() => {
          let ci = 0; beat.cap.forEach((c, i) => { if (t >= c[0]) ci = i; });
          const k0 = bi === 0 && ci === 0 ? 1 : prog(f - Math.round(beat.cap[ci][0] * FPS), 0, 5);
          return (
            <div style={{ position: "absolute", left: 108, top: 1440, width: 864, display: "flex", justifyContent: "center" }}>
              <div style={{ fontFamily: F, fontWeight: 800, fontSize: 50, lineHeight: 1.22, color: WHITE, textAlign: "center", textShadow: shadow, opacity: k0, transform: `translateY(${(1 - k0) * 12}px)` }}>
                <Rich t={beat.cap[ci][1]} />
              </div>
            </div>
          );
        })()}
        {beat.k === "cta" && (
          <div style={{ position: "absolute", left: 108, top: 1600, width: 864, display: "flex", justifyContent: "center", opacity: prog(lf, 20, 10) }}>
            <div style={{ fontFamily: F, fontWeight: 800, fontSize: 42, color: DARK, background: GOLD, borderRadius: 60, padding: "16px 36px" }}>Theo dõi @chuyen..bds</div>
          </div>
        )}
        {t > 37.6 && t < 45 && <div style={{ position: "absolute", left: 108, top: 1380, width: 864, textAlign: "center", fontFamily: F, fontWeight: 600, fontSize: 22, color: "rgba(255,255,255,0.75)", textShadow: shadow, opacity: ngOn }}>Sơ đồ minh họa</div>}
      </>}
      {!noCredit && <div data-nosafe style={{ position: "absolute", left: 0, top: 1884, width: W, textAlign: "center", fontFamily: F, fontWeight: 500, fontSize: 17, color: "rgba(255,255,255,0.7)" }}>
        Nguồn: Báo Xây dựng, Thanh Niên, VnExpress
      </div>}

      {!bare && <Audio src={staticFile("cbds_vd2/voice.wav")} />}
      {sfx && !bare && BEATS.map((b, i) => (
        <Sequence key={b.k} from={Math.max(0, startOf(b.k) - (i > 0 && b.big ? 6 : 0))} durationInFrames={40}>
          <Audio src={staticFile(`audio/cs_cut/${i === 0 ? "hit" : b.big ? "swoosh" : b.cards ? "snap" : "tick"}.wav`)} volume={0.6} />
        </Sequence>
      ))}
      {sfx && !bare && LABELS.map((L, i) => (
        <Sequence key={"l" + i} from={Math.max(0, Math.round(L.a * FPS))} durationInFrames={20}>
          <Audio src={staticFile("audio/cs_cut/tick.wav")} volume={0.35} />
        </Sequence>
      ))}
      {sfx && !bare && ZONES.flatMap((z) => z.wins.filter((w) => w.name)).map((w, i) => (
        <Sequence key={"z" + i} from={Math.round(w.a * FPS)} durationInFrames={20}>
          <Audio src={staticFile("audio/cs_cut/tick.wav")} volume={0.4} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
