import React from "react";
import { Img, interpolate, staticFile, Easing } from "remotion";
import { loadFont } from "@remotion/google-fonts/BeVietnamPro";

/**
 * 4 hiệu ứng bản đồ anh Hoàng duyệt 23/12/2026 (hướng dẫn: docs/hieu-ung-video-ban-do.md, xem thử: composition `BanDoFXDemo`).
 *  1. ChongDienTich: nhấc nguyên một vùng đặt chồng lên vùng khác để so diện tích, đúng tỉ lệ thật.
 *  2. VeTinhQuaNam + NhanNam: ảnh vệ tinh cùng một chỗ qua các năm, quét ngang đổi năm.
 *  3. ConDau, ToLich: con dấu đỏ đóng xuống, tờ lịch bật ra tại mốc quan trọng.
 *  4. BanDoDem: bản đồ chuyển sang ban đêm, đèn sáng lan ra từ một điểm.
 * Mọi mốc thời gian tính bằng GIÂY. `t` = giây hiện tại (frame / fps).
 * ChongDienTich, VeTinhQuaNam, BanDoDem đặt TRONG lớp bản đồ (toạ độ px ảnh vệ tinh); NhanNam, ConDau, ToLich đặt ngoài màn hình.
 */
const { fontFamily: F } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["vietnamese", "latin"] });
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const inout = Easing.bezier(0.45, 0, 0.55, 1);
const ra = Easing.bezier(0.22, 0.8, 0.3, 1);
const k01 = (t: number, a: number, b: number, easing = inout) => interpolate(t, [a, b], [0, 1], { ...clamp, easing });
export type Pt = [number, number];
const RED = "#E5383B";

/** Tỉ lệ phóng để vùng lấy từ ảnh nguồn (vĩ độ, mức Z) đúng kích thước thật trên ảnh đích. Bản đồ web phóng to dần về hai cực nên BẮT BUỘC dùng. */
export const tyLeThat = (nguon: { lat: number; z: number }, dich: { lat: number; z: number }) => {
  const mpp = (p: { lat: number; z: number }) => Math.cos((p.lat * Math.PI) / 180) / 2 ** p.z;
  return mpp(nguon) / mpp(dich);
};
/** Diện tích (ha) của một ranh vẽ theo px trên ảnh mức z. */
export const dienTichHa = (ring: Pt[], o: { lat: number; z: number }) => {
  const m = (156543.03392 * Math.cos((o.lat * Math.PI) / 180)) / 2 ** o.z;
  let s = 0;
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; s += p[0] * q[1] - q[0] * p[1]; });
  return (Math.abs(s) / 2) * m * m / 1e4;
};

/* ---------- 1. Đặt chồng diện tích ---------- */
export const ChongDienTich: React.FC<{
  t: number; src: string; wh: [number, number]; ring: Pt[]; tyLe: number;
  tu: Pt; den: Pt; xoay?: number; a: number; dap: number; b?: number; color?: string; sw?: number;
}> = ({ t, src, wh, ring, tyLe, tu, den, xoay = 0, a, dap, b = Infinity, color = "#5FE3FF", sw = 1 }) => {
  if (t < a || t > b + 0.4) return null;
  const hien = k01(t, a, a + 0.35);
  const di = k01(t, a + 0.25, dap - 0.22);
  const cao = k01(t, a, a + 0.4, ra) * (1 - k01(t, dap - 0.22, dap, Easing.in(Easing.quad))); // độ nhấc khỏi mặt đất
  const x = tu[0] + (den[0] - tu[0]) * di, y = tu[1] + (den[1] - tu[1]) * di - Math.sin(di * Math.PI) * 60 * sw;
  const s = tyLe * (1 + 0.14 * cao);
  const [w, h] = wh;
  const d = "M" + ring.map((p) => p.join(" ")).join("L") + "Z";
  const cx = (Math.min(...ring.map((p) => p[0])) + Math.max(...ring.map((p) => p[0]))) / 2;
  const cy = (Math.min(...ring.map((p) => p[1])) + Math.max(...ring.map((p) => p[1]))) / 2;
  const song = k01(t, dap, dap + 0.8, ra);
  const id = "cdt-" + src.replace(/\W/g, "");
  const net = (1.8 * sw) / tyLe;
  const T = (dx: number, dy: number, sc: number) => `translate(${x + dx} ${y + dy}) rotate(${xoay * di}) scale(${sc}) translate(${-cx} ${-cy})`;
  return (
    <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: hien * (1 - k01(t, b, b + 0.4)) }}>
      <defs>
        <clipPath id={id}><path d={d} /></clipPath>
        <filter id={id + "b"} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation={(5 + 13 * cao) * sw / tyLe} /></filter>
      </defs>
      <path d={d} transform={T(26 * cao * sw, 46 * cao * sw, tyLe)} fill="#000" fillOpacity={0.62 - 0.2 * cao} filter={`url(#${id}b)`} />
      {song > 0 && song < 1 && <path d={d} transform={T(0, 0, tyLe * (1 + 0.32 * song))} fill="none" stroke={color} strokeOpacity={1 - song} strokeWidth={net} />}
      <g transform={T(0, 0, s)}>
        <g clipPath={`url(#${id})`}>
          <image href={staticFile(src)} width={w} height={h} preserveAspectRatio="none" />
          <rect width={w} height={h} fill={color} fillOpacity={0.2} />
        </g>
        <path d={d} fill="none" stroke={color} strokeWidth={net} strokeLinejoin="round" />
      </g>
    </svg>
  );
};

/* ---------- 2. Ảnh vệ tinh qua các năm ---------- */
export type LopNam = { src: string; nam: string; ghi?: string; a: number };
const DAI_QUET = 1.0;
/** Các lớp xếp theo thời gian, lớp đầu hiện sẵn. Ảnh phải cùng khung (tools/anh-lich-su.py) và `nam` là năm CHỤP. */
export const VeTinhQuaNam: React.FC<{ t: number; lop: LopNam[]; w: number; h: number; filter?: string; sw?: number; khung?: [number, number] }> =
  ({ t, lop, w, h, filter, sw = 1, khung = [0, w] }) => (
    <>
      {lop.map((l, i) => {
        const q = i === 0 ? 1 : k01(t, l.a, l.a + DAI_QUET);
        if (q <= 0) return null;
        const x = khung[0] + (khung[1] - khung[0]) * q; // vệt quét chạy trong phần đang thấy trên màn hình
        return (
          <React.Fragment key={l.src}>
            <Img src={staticFile(l.src)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, maxWidth: "none", filter, clipPath: q < 1 ? `inset(0 ${w - x}px 0 0)` : undefined }} />
            {q < 1 && <div style={{ position: "absolute", left: x - 1.5 * sw, top: 0, width: 3 * sw, height: h, background: "#fff", opacity: 0.9, boxShadow: `0 0 ${14 * sw}px rgba(255,255,255,0.55)` }} />}
          </React.Fragment>
        );
      })}
    </>
  );
/** Số năm lớn + thanh mốc; đặt ngoài lớp bản đồ. */
export const NhanNam: React.FC<{ t: number; lop: LopNam[]; top: number; left?: number; color?: string }> = ({ t, lop, top, left = 108, color = "#F4C542" }) => {
  const i = Math.max(0, lop.reduce((m, l, n) => (t >= l.a + DAI_QUET / 2 ? n : m), 0));
  const l = lop[i], k = i === 0 ? 1 : k01(t, l.a + DAI_QUET / 2, l.a + DAI_QUET / 2 + 0.3, ra);
  return (
    <div style={{ position: "absolute", left, top, fontFamily: F, color: "#fff", textShadow: "0 3px 16px rgba(0,0,0,0.85)" }}>
      <div style={{ fontWeight: 800, fontSize: 148, lineHeight: 1, letterSpacing: -4, fontVariantNumeric: "tabular-nums", opacity: k, transform: `translateY(${(1 - k) * 22}px)` }}>{l.nam}</div>
      <div style={{ fontWeight: 600, fontSize: 38, marginTop: 10, height: 50, opacity: k }}>{l.ghi}</div>
      <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
        {lop.map((x, n) => <div key={x.src} style={{ width: 92, height: 7, borderRadius: 4, background: n <= i ? color : "rgba(255,255,255,0.32)" }} />)}
      </div>
    </div>
  );
};

/* ---------- 3. Con dấu, tờ lịch ---------- */
/** `at` là tâm con dấu. Dấu chạm giấy đúng giây `a` (đặt tiếng `cs_foley/desk_thock.wav` ngay giây đó). */
export const ConDau: React.FC<{ t: number; a: number; b?: number; chu: string; phu?: string; at: Pt; xoay?: number; co?: number; color?: string }> =
  ({ t, a, b = Infinity, chu, phu, at, xoay = -9, co = 76, color = RED }) => {
    if (t < a - 0.18 || t > b + 0.3) return null;
    const roi = k01(t, a - 0.18, a, Easing.in(Easing.cubic));
    const nay = t > a ? 1 - 0.035 * Math.exp(-(t - a) * 14) * Math.cos((t - a) * 42) : 1;
    const id = "dau" + Math.round(at[0]) + "-" + Math.round(at[1]);
    return (
      <div style={{ position: "absolute", left: at[0], top: at[1], transform: `translate(-50%,-50%) rotate(${xoay}deg) scale(${(1 + 0.9 * (1 - roi)) * nay})`, opacity: roi * (1 - k01(t, b, b + 0.3)), fontFamily: F }}>
        {/* vết mực loang không đều cho giống dấu thật */}
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <filter id={id} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves={3} seed={4} result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -7 5.2" result="m" />
            <feComposite in="SourceGraphic" in2="m" operator="in" />
          </filter>
        </svg>
        <div style={{ filter: `url(#${id})`, border: `${co * 0.085}px solid ${color}`, borderRadius: co * 0.14, padding: co * 0.07 }}>
          <div style={{ border: `${Math.max(2, co * 0.03)}px solid ${color}`, borderRadius: co * 0.07, padding: `${co * 0.1}px ${co * 0.34}px ${co * 0.15}px`, textAlign: "center", color, whiteSpace: "nowrap" }}>
            <div style={{ fontWeight: 800, fontSize: co, lineHeight: 1.18, letterSpacing: co * 0.03 }}>{chu}</div>
            {phu && <div style={{ fontWeight: 700, fontSize: co * 0.42, lineHeight: 1.25 }}>{phu}</div>}
          </div>
        </div>
      </div>
    );
  };
/** Tờ lịch block; `at` là tâm. Tờ cũ lật lên rồi hiện ngày cần nói (giây `a` bắt đầu, lật xong ở a + 0.75). */
export const ToLich: React.FC<{ t: number; a: number; b?: number; ngay: string; thang: string; ghi?: string; at: Pt; rong?: number }> =
  ({ t, a, b = Infinity, ngay, thang, ghi, at, rong = 400 }) => {
    if (t < a || t > b + 0.3) return null;
    const vao = k01(t, a, a + 0.35, ra), lat = k01(t, a + 0.3, a + 0.75), r = rong / 400;
    const to = (n: string, g?: string) => (
      <div style={{ position: "absolute", inset: 0, background: "#FBFAF5", borderRadius: `0 0 ${18 * r}px ${18 * r}px`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#1B1B1B" }}>
        <div style={{ fontWeight: 800, fontSize: 210 * r, lineHeight: 1, letterSpacing: -6 * r, fontVariantNumeric: "tabular-nums" }}>{n}</div>
        {g && <div style={{ fontWeight: 600, fontSize: 32 * r, marginTop: 10 * r, textAlign: "center" }}>{g}</div>}
      </div>
    );
    const truoc = String(Math.max(1, Number(ngay) - 1));
    return (
      <div style={{ position: "absolute", left: at[0] - rong / 2, top: at[1] - 225 * r, width: rong, height: 450 * r, fontFamily: F, opacity: vao * (1 - k01(t, b, b + 0.3)), transform: `translateY(${(1 - vao) * 50}px) rotate(-2deg)`, filter: "drop-shadow(0 18px 30px rgba(0,0,0,0.55))" }}>
        <div style={{ height: 88 * r, background: "#C62828", borderRadius: `${18 * r}px ${18 * r}px 0 0`, color: "#fff", fontWeight: 700, fontSize: 38 * r, display: "flex", alignItems: "center", justifyContent: "center" }}>{thang}</div>
        <div style={{ position: "relative", height: 362 * r, perspective: 1200 * r }}>
          {to(ngay, ghi)}
          {lat < 1 && <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 0%", transform: `rotateX(${lat * 100}deg)`, backfaceVisibility: "hidden", filter: `brightness(${1 - 0.35 * lat})` }}>{to(truoc)}</div>}
        </div>
      </div>
    );
  };

/* ---------- 4. Bản đồ ban đêm ---------- */
/** Ảnh đêm tạo bằng tools/ban-do-dem.py, chồng khít ảnh ngày. Đèn lan từ `tam` ra trong `dai` giây. */
export const BanDoDem: React.FC<{ t: number; src: string; w: number; h: number; a: number; tam: Pt; dai?: number }> = ({ t, src, w, h, a, tam, dai = 2.2 }) => {
  if (t <= a) return null;
  const toi = k01(t, a, a + 0.8), lan = k01(t, a + 0.3, a + 0.3 + dai), R = Math.hypot(w, h) * 1.15 * lan;
  const mask = `radial-gradient(circle at ${tam[0]}px ${tam[1]}px, #000 ${Math.max(0, R * 0.72)}px, transparent ${Math.max(1, R)}px)`;
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, background: "#060A14", opacity: 0.8 * toi }} />
      <Img src={staticFile(src)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, maxWidth: "none", ...(lan < 1 ? { WebkitMaskImage: mask, maskImage: mask } : {}) }} />
    </>
  );
};
