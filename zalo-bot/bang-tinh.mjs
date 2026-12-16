// Vẽ ảnh bảng tính (PNG) từ dữ liệu bảng để bot gửi vào nhóm Zalo.
// Font: Be Vietnam Pro (SIL OFL, xem fonts/OFL.txt). Không cần font hệ thống.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const FONTS = ["BeVietnamPro-Regular.ttf", "BeVietnamPro-Bold.ttf"].map((f) => path.join(DIR, "fonts", f));
const NAVY = "#0D2446", GOLD = "#F2C230", INK = "#1B2433", LINE = "#D9DEE7", ZEBRA = "#F4F6FA";

// Font không có mũi tên "→" nên đổi thành ">"
const esc = (s) => String(s ?? "").replace(/\s*[→⇒➜➔]\s*/g, " > ").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// ước lượng bề rộng chữ (Be Vietnam Pro): chữ thường ~0,56em, in đậm ~0,6em
const width = (s, size, bold) => [...String(s)].reduce((w, c) => w + (c === " " ? 0.28 : /[A-ZĐ0-9]/.test(c) ? 0.66 : /[.,:;|il!]/.test(c) ? 0.3 : 0.56), 0) * size * (bold ? 1.07 : 1);
const isNum = (s) => /^[\s+\-−~≈]*[\d.,]+\s*(%|tỷ|triệu|tr|đ|vnđ|m²|m2|năm|tháng|lần)?[\s)]*$/i.test(String(s).trim());
function wrap(text, size, max, bold) {
  const out = [];
  for (const para of String(text ?? "").split(/\n/)) {
    let line = "";
    for (const w of para.split(/\s+/).filter(Boolean)) {
      const t = line ? `${line} ${w}` : w;
      if (line && width(t, size, bold) > max) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out.length ? out : [""];
}

/** {tieu_de, cot: string[], dong: string[][], ghi_chu?} → đường dẫn file PNG */
export function veBangTinh({ tieu_de = "", cot = [], dong = [], ghi_chu = "" }) {
  const n = Math.max(cot.length, ...dong.map((r) => r.length), 1);
  const cols = Array.from({ length: n }, (_, i) => cot[i] ?? "");
  const rows = dong.slice(0, 40).map((r) => Array.from({ length: n }, (_, i) => String(r[i] ?? "")));
  const FS = 26, HFS = 26, PADX = 22, PADY = 14, LH = 36, M = 40;
  // bề rộng cột: theo nội dung dài nhất, giới hạn 200–520
  let cw = cols.map((c, i) => Math.min(520, Math.max(130, width(c, HFS, true), ...rows.map((r) => width(r[i], FS, i === 0))) + PADX * 2));
  const minTotal = 1000 - M * 2;
  const sum = cw.reduce((a, b) => a + b, 0);
  if (sum < minTotal) cw = cw.map((w) => w * minTotal / sum);
  const TW = cw.reduce((a, b) => a + b, 0), W = Math.round(TW + M * 2);
  const xs = cw.map((_, i) => M + cw.slice(0, i).reduce((a, b) => a + b, 0));
  const right = cols.map((_, i) => i > 0 && rows.length > 0 && rows.filter((r) => r[i].trim()).every((r) => isNum(r[i])));

  let y = M, svg = "";
  const titleLines = wrap(tieu_de, 40, TW, true);
  titleLines.forEach((t, i) => { svg += `<text x="${M}" y="${y + 44 + i * 52}" font-size="40" font-weight="700" fill="${NAVY}">${esc(t)}</text>`; });
  y += titleLines.length * 52 + 14;
  svg += `<rect x="${M}" y="${y}" width="120" height="6" rx="3" fill="${GOLD}"/>`;
  y += 26;

  const cell = (lines, i, top, h, color, bold, size) => lines.map((t, k) => {
    const x = right[i] ? xs[i] + cw[i] - PADX : xs[i] + PADX;
    return `<text x="${x}" y="${top + PADY + size + k * LH + (h - lines.length * LH - PADY * 2) / 2}" font-size="${size}" font-weight="${bold ? 700 : 400}" fill="${color}" text-anchor="${right[i] ? "end" : "start"}">${esc(t)}</text>`;
  }).join("");

  // hàng tiêu đề cột
  const hl = cols.map((c, i) => wrap(c, HFS, cw[i] - PADX * 2, true));
  const hh = Math.max(...hl.map((l) => l.length)) * LH + PADY * 2;
  const tableTop = y;
  svg += `<rect x="${M}" y="${y}" width="${TW}" height="${hh}" fill="${NAVY}"/>`;
  hl.forEach((l, i) => { svg += cell(l, i, y, hh, GOLD, true, HFS); });
  y += hh;
  rows.forEach((r, ri) => {
    const ls = r.map((c, i) => wrap(c, FS, cw[i] - PADX * 2, i === 0));
    const h = Math.max(...ls.map((l) => l.length)) * LH + PADY * 2;
    if (ri % 2) svg += `<rect x="${M}" y="${y}" width="${TW}" height="${h}" fill="${ZEBRA}"/>`;
    ls.forEach((l, i) => { svg += cell(l, i, y, h, INK, i === 0, FS); });
    svg += `<line x1="${M}" y1="${y + h}" x2="${M + TW}" y2="${y + h}" stroke="${LINE}" stroke-width="1.5"/>`;
    y += h;
  });
  xs.slice(1).forEach((x) => { svg += `<line x1="${x}" y1="${tableTop + hh}" x2="${x}" y2="${y}" stroke="${LINE}" stroke-width="1.5"/>`; });
  svg += `<rect x="${M}" y="${tableTop}" width="${TW}" height="${y - tableTop}" fill="none" stroke="${NAVY}" stroke-width="2"/>`;
  y += 18;
  if (ghi_chu) {
    wrap(ghi_chu, 22, TW, false).forEach((t, i) => { svg += `<text x="${M}" y="${y + 24 + i * 32}" font-size="22" fill="#5A6478">${esc(t)}</text>`; });
    y += wrap(ghi_chu, 22, TW, false).length * 32 + 8;
  }
  y += 16;
  svg += `<text x="${M + TW}" y="${y + 6}" font-size="20" font-weight="700" fill="#9AA3B2" text-anchor="end">Opus Land</text>`;
  const H = Math.round(y + M);
  const doc = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Be Vietnam Pro"><rect width="100%" height="100%" fill="#fff"/>${svg}</svg>`;
  const png = new Resvg(doc, { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: "Be Vietnam Pro" }, fitTo: { mode: "zoom", value: 1.5 } }).render().asPng();
  fs.mkdirSync("data/anh", { recursive: true });
  const f = path.resolve(`data/anh/bang-${Date.now()}.png`);
  fs.writeFileSync(f, png);
  return f;
}
