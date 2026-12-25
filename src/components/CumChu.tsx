import React from "react";
import { Easing, continueRender, delayRender, interpolate } from "remotion";
import { loadFont as fB } from "@remotion/google-fonts/BricolageGrotesque";
import { loadFont as fV } from "@remotion/google-fonts/BeVietnamPro";
import { loadFont as fG } from "@remotion/google-fonts/GreatVibes";

/**
 * Cụm chữ ghép ba kiểu phông: dòng đậm nhỏ dồn trái liền mạch (góp ý 25/12/2026, không tách hai đầu), chữ khối chuyển sắc, dòng mảnh kèm nét viết tay đè lên chữ khối.
 * Thời gian tính bằng giây; mỗi phần hiện ở mốc riêng để ăn khớp lời đọc.
 */
const { fontFamily: B } = fB("normal", { weights: ["700", "800"], subsets: ["vietnamese", "latin"] });
const { fontFamily: V } = fV("normal", { weights: ["500", "600", "700"], subsets: ["vietnamese", "latin"] });
const { fontFamily: G } = fG("normal", { weights: ["400"], subsets: ["vietnamese", "latin"] });
/** chờ phông tải xong mới vẽ, vì cỡ chữ khối tính theo bề rộng thật */
export const useChuSan = () => {
  const [ok, dat] = React.useState(false), [tay] = React.useState(() => delayRender("phông cụm chữ"));
  React.useEffect(() => { Promise.all([`800 60px ${B}`, `600 60px ${V}`, `400 60px ${G}`].map((f) => document.fonts.load(f, "AĂÂĐÊÔƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ 0123"))).then(() => { dat(true); continueRender(tay); }); }, [tay]);
  return ok;
};
let but: CanvasRenderingContext2D | null = null;
const rong = (c: string, co = 100, phong = `800 ${co}px ${B}`) => { but ??= document.createElement("canvas").getContext("2d")!; but.font = phong; return but.measureText(c).width; };
const vua = (c: string, max: number) => Math.min(max, 848 / (rong(c) / 100 - 0.045 * c.length + 0.05));
const kep = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const, em = Easing.bezier(0.16, 1, 0.3, 1);
const hien = (t: number, a: number, d = 0.45) => interpolate(t, [a, a + d], [0, 1], { ...kep, easing: em });
export type Mau = { chu: string; thanh: string; the: string; vien: string; sang: string; o: string[]; /** chữ khối 3D: màu thành chữ từ trên xuống dưới, và màu cạnh vát sáng */ khoi3D?: { thanh: [string, string]; canh: string } };
export const MAU: Record<"vang" | "lam" | "bac" | "bacNguoc" | "sampanh", Mau> = {
  vang: { chu: "linear-gradient(180deg,#FFF3C4 8%,#FFD65C 42%,#F5A81C 88%)", thanh: "#5A3300", the: "linear-gradient(115deg,#0B5A45 0%,#053326 48%,#0C7257 100%)", vien: "#FFE7A8", sang: "#FFD65C", o: ["#0C7257", "#17A37C", "#FFE7A8", "#063B2C", "#FFFFFF"] },
  bac: { chu: "linear-gradient(180deg,#FFFFFF 50%,#F1F4F7 57%,#DEE4E9 64%,#CBD3DB 70%,#B7C1CB 86%,#C6CFD7 100%)", thanh: "#2B3239", the: "linear-gradient(115deg,#2C343C 0%,#12171C 50%,#39434D 100%)", vien: "#E6ECF1", sang: "#EAF4FF", o: ["#39434D", "#AEB9C3", "#FFFFFF", "#1A2026", "#DCE3E9"], khoi3D: { thanh: ["#8D98A3", "#252C33"], canh: "#FFFFFF" } },
  bacNguoc: { chu: "linear-gradient(180deg,#AEB9C4 26%,#B9C4CE 36%,#CFD7DE 46%,#E8EDF1 56%,#FFFFFF 66%)", thanh: "#2B3239", the: "linear-gradient(115deg,#2C343C 0%,#12171C 50%,#39434D 100%)", vien: "#E6ECF1", sang: "#EAF4FF", o: ["#39434D", "#AEB9C3", "#FFFFFF", "#1A2026", "#DCE3E9"], khoi3D: { thanh: ["#8D98A3", "#252C33"], canh: "#FFFFFF" } },
  sampanh: { chu: "linear-gradient(180deg,#FFFFFF 22%,#FDF6EA 38%,#F3E4CB 54%,#E3CBA4 70%,#D2B586 86%,#DEC59C 100%)", thanh: "#3A2C1B", the: "linear-gradient(115deg,#3A3027 0%,#1A1510 50%,#4A3D30 100%)", vien: "#F1DFC2", sang: "#FFEBC6", o: ["#4A3D30", "#CDB289", "#FFFFFF", "#241D16", "#F1DFC2"], khoi3D: { thanh: ["#A98E68", "#33271A"], canh: "#FFFFFF" } },
  lam: { chu: "linear-gradient(180deg,#DCEBFF 8%,#7DB4FF 42%,#2F6BFF 88%)", thanh: "#0A2358", the: "linear-gradient(115deg,#1450C8 0%,#061F5C 48%,#1C66F0 100%)", vien: "#FFFFFF", sang: "#8FE0FF", o: ["#1C66F0", "#5FA0FF", "#FFFFFF", "#0A2F86", "#9CCBFF"] },
};
const vao = (k: number, y = 26): React.CSSProperties => ({ opacity: k, transform: `translateY(${(1 - k) * y}px)`, filter: k < 1 ? `blur(${(1 - k) * 10}px)` : undefined });
const tron = (a: string, b: string, k: number) => { const h = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); return `rgb(${[0, 1, 2].map((i) => Math.round(h(a, i) + (h(b, i) - h(a, i)) * k)).join(",")})`; };
const BONG = "0 2px 3px rgba(0,0,0,.7), 0 4px 16px rgba(0,0,0,.6), 0 0 34px rgba(0,0,0,.45)";

export const CumChu: React.FC<{ t: number; ra?: number; tren: [string, number][]; khoi: string; tk: number; /** cỡ lớn nhất; dài quá thì tự co cho vừa vùng an toàn */ co?: number; manh?: string; tm?: number; tay?: string; tt?: number; coTay?: number; mau: Mau; y?: number }> = ({ t, ra = 1e9, tren, khoi, tk, co: coMax = 210, manh, tm = 0, tay, tt = 0, coTay: coTayMax = 132, mau, y = 176 }) => {
  const co = vua(khoi, coMax), w1 = tren.reduce((a, [c]) => a + rong(c, 58) - 1.5 * c.length, 0), c1 = 58 * Math.min(1, (850 - 15 * (tren.length - 1)) / w1);
  const r = interpolate(t, [ra, ra + 0.35], [0, 1], { ...kep, easing: Easing.in(Easing.cubic) }); if (t < tren[0][1] || r >= 1) return null;
  const k = hien(t, tk, 0.55), loe = interpolate((t - tk - 0.55) % 3.2, [0, 0.9], [-25, 125], kep), viet = interpolate(t, [tt, tt + 0.75], [0, 1], { ...kep, easing: Easing.inOut(Easing.quad) });
  // dòng dưới không được rộng hơn chữ khối (và vùng an toàn)
  const rKhoi = Math.max((rong(khoi) / 100 - 0.045 * khoi.length + 0.05) * co, 560), rManh = manh ? rong(manh, 50, `600 50px ${V}`) - manh.length + 14 : 0;
  const coTay = tay ? Math.min(coTayMax, (Math.min(rKhoi, 848) - rManh) / (rong(tay, 100, `400 100px ${G}`) / 100 + 0.2)) : coTayMax;
  const day = Math.round(5 + co * 0.028);
  const K: React.CSSProperties = { fontFamily: B, fontWeight: 800, fontSize: co, lineHeight: 1, letterSpacing: co * -0.045, whiteSpace: "nowrap", padding: ".3em .05em .12em 0" };
  return <div style={{ position: "absolute", left: 0, width: 1080, top: y, display: "flex", justifyContent: "center", opacity: 1 - r, transform: `translateY(${-r * 4}px)`, filter: r > 0 ? `blur(${r * 12}px)` : undefined }}>
    <div style={{ width: "fit-content" }}>
      <div style={{ display: "flex", justifyContent: "flex-start", gap: 15, fontFamily: B, fontWeight: 800, fontSize: c1, lineHeight: 1.1, letterSpacing: -1.5, whiteSpace: "nowrap", color: "#fff", textShadow: BONG }}>{tren.map(([c, a]) => <span key={c} style={vao(hien(t, a))}>{c}</span>)}</div>
      <div style={{ position: "relative", marginTop: co * (/[ẤẦẨẪẮẰẲẴẾỀỂỄỐỒỔỖ]/.test(khoi) ? 0.02 : /[ỚỜỞỠỨỪỬỮẢỎỦẺ]/.test(khoi) ? -0.08 : -0.2), ...vao(k, 46) }}>
        <div style={{ ...K, color: mau.thanh, textShadow: mau.khoi3D ? [...Array.from({ length: day }, (_, i) => `${((i + 1) * 0.35).toFixed(1)}px ${i + 1}px 0 ${tron(mau.khoi3D!.thanh[0], mau.khoi3D!.thanh[1], i / (day - 1))}`), `4px ${day + 7}px 14px rgba(0,0,0,.55)`, `8px ${day + 18}px 40px rgba(0,0,0,.45)`].join(",") : `0 2px 0 ${mau.thanh}, 0 4px 0 ${mau.thanh}, 0 10px 18px rgba(0,0,0,.65), 0 0 46px rgba(0,0,0,.45)` }}>{khoi}</div>
        {mau.khoi3D && <div style={{ ...K, position: "absolute", left: -1, top: -2, color: mau.khoi3D.canh }}>{khoi}</div>}
        <div style={{ ...K, position: "absolute", left: 0, top: 0, right: 0, backgroundImage: `linear-gradient(105deg, transparent ${loe - 13}%, rgba(255,255,255,.95) ${loe}%, transparent ${loe + 13}%), ${mau.chu}`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{khoi}</div>
      </div>
      {tay && <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "baseline", gap: 14, marginTop: -Math.min(coTay * 0.62, co * 0.36), color: "#fff", textShadow: BONG, position: "relative" }}>
        <span style={{ fontFamily: V, fontWeight: 600, fontSize: 50, letterSpacing: -1, ...vao(hien(t, tm)) }}>{manh}</span>
        <span style={{ fontFamily: G, fontSize: coTay, lineHeight: 1.35, whiteSpace: "nowrap", padding: "0 .18em 0 .1em", marginRight: "-.12em", WebkitTextStroke: "3px #fff", WebkitMaskImage: `linear-gradient(100deg,#000 ${viet * 125 - 22}%,transparent ${viet * 125}%)`, opacity: viet > 0 ? 1 : 0 }}>{tay}</span>
      </div>}
    </div>
  </div>;
};

const ngau = (i: number) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
/** Dãy thẻ góc vuông ráp từ các ô nhỏ bay về, nối nhau bằng tia sáng chạy */
export const DayThe: React.FC<{ t: number; ra?: number; the: [string, string, number][]; mau: Mau; y: number; w?: number; h?: number }> = ({ t, ra = 1e9, the, mau, y, w = 262, h = 138 }) => {
  const n = the.length, khe = (864 - n * w) / Math.max(1, n - 1), r = interpolate(t, [ra, ra + 0.3], [0, 1], kep); if (t < the[0][2] || r >= 1) return null;
  const C = 13, D = 7;
  return <div style={{ position: "absolute", left: 108, top: y, opacity: 1 - r, transform: `translateY(${r * 24}px)` }}>
    {the.map(([a, b, t0], i) => {
      const k = interpolate(t, [t0, t0 + 0.6], [0, 1], kep), x = i * (w + khe), tia = i + 1 < n ? interpolate(t, [the[i + 1][2] - 0.4, the[i + 1][2]], [0, 1], { ...kep, easing: Easing.inOut(Easing.quad) }) : 0;
      const o: string[] = []; for (let j = 0; j < C * D; j++) if (k >= 0.35 + ngau(j + i * 97) * 0.6) o.push(`M${((j % C) * w) / C - 1} ${(Math.floor(j / C) * h) / D - 1}h${w / C + 2}v${h / D + 2}h${-w / C - 2}z`);
      return <React.Fragment key={a}>
        {tia > 0 && <div style={{ position: "absolute", left: x + w, top: h / 2 - 3, width: khe * tia, height: 6, background: mau.sang, boxShadow: `0 0 16px 3px ${mau.sang}` }}>{tia < 1 && <div style={{ position: "absolute", right: -11, top: -8, width: 22, height: 22, borderRadius: 11, background: "#fff", boxShadow: `0 0 26px 9px ${mau.sang}` }} />}</div>}
        {k > 0 && <div style={{ position: "absolute", left: x, top: 0, width: w, height: h, clipPath: k < 1 ? `path("${o.join("") || "M0 0"}")` : undefined, background: mau.the, border: `3px solid ${mau.vien}`, boxSizing: "border-box", boxShadow: "0 12px 30px rgba(0,0,0,.55)", textAlign: "center", color: "#fff", paddingTop: 17 }}>
          <div style={{ fontFamily: V, fontWeight: 600, fontSize: 29, lineHeight: 1.15 }}>{a}</div><div style={{ fontFamily: B, fontWeight: 800, fontSize: 49, lineHeight: 1.25, letterSpacing: -1.5, whiteSpace: "nowrap" }}>{b}</div>
        </div>}
        {k > 0 && k < 1 && <svg width={w} height={h} style={{ position: "absolute", left: x, top: 0, overflow: "visible" }}>{Array.from({ length: C * D }, (_, j) => {
          const z = ngau(j + i * 97), q = Math.max(0, Math.min(1, (k - z * 0.3) / (0.35 + z * 0.3))); if (q <= 0 || k > 0.42 + z * 0.58) return null;
          const e = 1 - em(q), gx = ((j % C) * w) / C, gy = (Math.floor(j / C) * h) / D; return <rect key={j} x={gx + (ngau(j * 3 + 1) - 0.5) * 170 * e} y={gy + (ngau(j * 5 + 2) - 0.5) * 150 * e} width={w / C} height={h / D} fill={mau.o[j % mau.o.length]} opacity={0.35 + 0.65 * q} />;
        })}</svg>}
      </React.Fragment>;
    })}
  </div>;
};
