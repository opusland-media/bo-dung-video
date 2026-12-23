// Đánh dấu căn trên ảnh mặt bằng: AI (Gemini) tìm vị trí căn theo mã, code vẽ khung đỏ + nhãn lên ảnh.
// Dùng được cho mặt bằng của bất kỳ dự án nào.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Resvg } from "@resvg/resvg-js";
import { imageSize } from "image-size";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const FONTS = ["BeVietnamPro-Regular.ttf", "BeVietnamPro-Bold.ttf"].map((f) => path.join(DIR, "fonts", f));
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Gemini tìm khung từng căn. Trả về [{ma, box:[ymin,xmin,ymax,xmax] (0–1000)}], căn không thấy thì box = null. */
export async function timViTriCan(image, cacCan, { key, models }) {
  const prompt = `Đây là ảnh mặt bằng (layout) căn hộ / mặt bằng tầng. Tìm vị trí của các căn sau trên ảnh: ${cacCan.map((c) => `"${c}"`).join(", ")}.
Căn được nhận ra qua mã căn / số căn / tên căn ghi trên bản vẽ (ví dụ "09", "A-12", "Căn 05", "2PN-B"). Khung phải bao trọn diện tích căn đó (các phòng của căn), không chỉ bao dòng chữ.
Trả về JSON mảng: [{"ma":"<mã như người hỏi>","box_2d":[ymin,xmin,ymax,xmax]}], toạ độ chuẩn hoá 0–1000. Căn nào không thấy chắc chắn trên ảnh thì trả "box_2d": null, KHÔNG đoán.`;
  const body = JSON.stringify({
    contents: [{ role: "user", parts: [{ inline_data: { mime_type: image.mime, data: image.data.toString("base64") } }, { text: prompt }] }],
    generationConfig: { responseMimeType: "application/json" },
  });
  let lastErr = "";
  for (const model of models) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", signal: AbortSignal.timeout(60000), headers: { "content-type": "application/json", "x-goog-api-key": key }, body,
      });
      const j = await r.json();
      const t = j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
      if (!r.ok || !t) { lastErr = `${model}: ${r.status} ${j.error?.message?.slice(0, 100) || "rỗng"}`; continue; }
      const arr = JSON.parse(t.replace(/^```(json)?|```$/g, "").trim());
      return cacCan.map((ma) => {
        const f = arr.find((x) => String(x.ma).trim().toLowerCase() === String(ma).trim().toLowerCase()) || null;
        const b = f?.box_2d;
        const ok = Array.isArray(b) && b.length === 4 && b.every((v) => Number.isFinite(+v)) && +b[2] > +b[0] && +b[3] > +b[1];
        return { ma, box: ok ? b.map((v) => Math.max(0, Math.min(1000, +v))) : null };
      });
    } catch (e) { lastErr = `${model}: ${e?.message || e}`; }
  }
  throw new Error(lastErr || "không gọi được AI");
}

const COLORS = ["#E11D2E", "#1D6FE1", "#0E9F4F", "#E18A1D", "#8B2BE2", "#D61F8C"];

/** Vẽ khung + nhãn lên ảnh, trả về đường dẫn PNG. */
export function veDanhDau(image, ketQua, outDir = "data/anh") {
  const { width: W, height: H } = imageSize(image.data);
  const s = Math.max(W, H) / 1000; // đơn vị nét theo cỡ ảnh
  const stroke = Math.max(3, Math.round(5 * s)), fs_ = Math.max(18, Math.round(26 * s));
  const marks = ketQua.filter((k) => k.box).map((k, i) => {
    const [y0, x0, y1, x1] = k.box, c = COLORS[i % COLORS.length];
    const x = (x0 / 1000) * W, y = (y0 / 1000) * H, w = ((x1 - x0) / 1000) * W, h = ((y1 - y0) / 1000) * H;
    const label = `Căn ${k.ma}`.replace(/^Căn căn /i, "Căn ");
    const lw = label.length * fs_ * 0.62 + fs_ * 0.8, lh = fs_ * 1.45;
    const ly = y - lh - stroke > 0 ? y - lh - stroke : y + stroke;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" fill-opacity="0.16" stroke="${c}" stroke-width="${stroke}" rx="${stroke}"/>
<rect x="${x}" y="${ly}" width="${lw}" height="${lh}" fill="${c}" rx="${stroke}"/>
<text x="${x + fs_ * 0.4}" y="${ly + lh * 0.72}" font-family="Be Vietnam Pro" font-weight="700" font-size="${fs_}" fill="#fff">${esc(label)}</text>`;
  }).join("\n");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<image width="${W}" height="${H}" xlink:href="data:${image.mime};base64,${image.data.toString("base64")}"/>
${marks}
</svg>`;
  const png = new Resvg(svg, { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: "Be Vietnam Pro" }, fitTo: W > 2000 ? { mode: "width", value: 2000 } : { mode: "original" } }).render().asPng();
  fs.mkdirSync(outDir, { recursive: true });
  const f = path.join(outDir, `danh-dau-${Date.now()}.png`);
  fs.writeFileSync(f, png);
  return f;
}
