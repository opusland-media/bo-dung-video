// Đọc giỏ hàng trong trang bảng tính của công ty (bangtinh.opusland.com.vn) để lọc căn,
// và mở trang bằng trình duyệt ẩn (Playwright + Chromium) để xuất ảnh PNG / PDF bảng tạm tính gửi khách.
import fs from "node:fs";
import path from "node:path";

export const SITE = process.env.BANG_TINH_URL || "https://bangtinh.opusland.com.vn/";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
const DU_AN = { "the-prive": "The Privé", "green-skyline": "Green Skyline", "the-habitat": "The Habitat" };
const khongDau = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "");
export const maDuAn = (t) => { const k = khongDau(t); return k.includes("prive") ? "the-prive" : k.includes("skyline") || k === "gsl" ? "green-skyline" : k.includes("habitat") ? "the-habitat" : k.includes("palm") ? "palm-river" : ""; };

// Lấy một mảng/đối tượng JSON khai báo "const TEN = [...]" trong mã trang.
function layHang(src, ten) {
  const m = new RegExp(`const ${ten}\\s*=\\s*`).exec(src);
  if (!m) return [];
  let i = m.index + m[0].length, d = 0, q = null;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") j++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'") q = c;
    else if (c === "[" || c === "{") d++;
    else if (c === "]" || c === "}") { if (--d === 0) { try { return JSON.parse(src.slice(i, j + 1)); } catch { return []; } } }
  }
  return [];
}

let cache = { at: 0, units: [] };
/** Tất cả căn trong trang, đã chuẩn hoá. Lưu tạm 30 phút. */
export async function gioHang() {
  if (Date.now() - cache.at < 30 * 60 * 1000 && cache.units.length) return cache.units;
  let r;
  for (let k = 0; k < 3; k++) {
    r = await fetch(SITE, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(30000) }).catch((e) => ({ ok: false, status: e?.message || e }));
    if (r.ok) break;
    await new Promise((ok) => setTimeout(ok, 3000 * (k + 1)));
  }
  if (!r.ok) { if (cache.units.length) return cache.units; throw new Error(`trang bảng tính đang lỗi (${r.status})`); }
  const src = await r.text();
  const pnPrive = (gsa) => (gsa < 60 ? "1PN" : gsa < 95 ? "2PN" : "3PN");
  const units = [
    ...layHang(src, "TP_INVENTORY").map((u) => ({ du_an: "the-prive", ma: u.unit, loai: pnPrive(u.gsa), thap: `Tháp ${u.tower}`, tang: Number(u.floor), huong: u.direction || "", view: u.view || "", gsa: u.gsa, nsa: u.nsa, gia: u.price, gia_ghi: "giá niêm yết chưa VAT", trang_thai: u.availability || "", cap_nhat: u.captureDate || "" })),
    ...layHang(src, "GS_UNITS").map((u) => ({ du_an: "green-skyline", ma: u.unit, loai: String(u.type).replace(/^STUDIO$/i, "Studio").replace(/^PENHOUSE$/i, "Penthouse").replace(/^DELUXE$/i, "Deluxe"), thap: u.tower, tang: Number(u.floor), huong: "", view: "", gsa: u.gsa, nsa: u.nsa, gia: u.cash || 0, gia_ghi: "giá niêm yết không vay, chưa CK, chưa VAT", trang_thai: u.booking || "chưa ghi", cap_nhat: String(u.source || "").replace(/^\D*/, "") })),
    ...layHang(src, "HB_UNITS").map((u) => ({ du_an: "the-habitat", ma: u.unit, loai: u.type, thap: u.tower, tang: Number(u.floor), huong: u.direction || "", view: "", gsa: u.gsa, nsa: u.nsa, gia: u.total || 0, gia_ghi: "tổng giá (gồm phí theo bảng chuyển nhượng)", trang_thai: u.transfer ? "Chuyển nhượng" : "", cap_nhat: "11/2026" })),
  ];
  if (!units.length) throw new Error("không đọc được giỏ hàng trong trang (trang có thể đã đổi cấu trúc)");
  cache = { at: Date.now(), units };
  return units;
}

/** Lọc căn. Giá tính bằng tỷ. */
export async function locCan({ du_an, loai, thap, tang_tu, tang_den, huong, gia_tu, gia_den, dt_tu, dt_den, chi_con_hang, ma_can }) {
  const all = await gioHang();
  const da = du_an ? maDuAn(du_an) : "";
  if (du_an && !da) return { loi: `Trang bảng tính chưa có dự án "${du_an}". Có: ${Object.values(DU_AN).join(", ")}.` };
  if (da === "palm-river") return { loi: "Palm River trên trang bảng tính chưa có giỏ hàng mã căn (đang chờ CĐT), và công ty đã dừng tập trung bán dự án này." };
  const kl = (t) => khongDau(String(t || "").replace(/\+/g, "cong")).replace("phongngu", "pn");
  const L = kl(loai);
  const ds = all.filter((u) =>
    (!da || u.du_an === da) &&
    (!ma_can || khongDau(u.ma) === khongDau(ma_can)) &&
    (!L || kl(u.loai) === L) &&
    (!thap || khongDau(u.thap).replace("thap", "") === khongDau(thap).replace("thap", "")) &&
    (!(tang_tu > 0) || u.tang >= tang_tu) && (!(tang_den > 0) || u.tang <= tang_den) &&
    (!huong || khongDau(u.huong).includes(khongDau(huong))) &&
    (!(gia_tu > 0) || u.gia >= gia_tu * 1e9) && (!(gia_den > 0) || (u.gia > 0 && u.gia <= gia_den * 1e9)) &&
    (!(dt_tu > 0) || u.gsa >= dt_tu) && (!(dt_den > 0) || u.gsa <= dt_den) &&
    (!chi_con_hang || u.du_an !== "green-skyline" || u.trang_thai === "UNLOCK"))
    .sort((a, b) => (a.gia || 9e12) - (b.gia || 9e12));
  return { ds, tong: ds.length };
}

export const ty = (x) => (x ? (x / 1e9).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 3 }) : "chưa có giá");

/** Bảng để vẽ ảnh (tối đa 15 căn). */
export function bangLoc(ds, tieuDe) {
  const coHuong = ds.some((u) => u.huong);
  return {
    tieu_de: tieuDe,
    cot: ["Mã căn", "Loại", "Tầng", ...(coHuong ? ["Hướng"] : []), "Tim tường / thông thủy (m²)", "Giá (tỷ)", "Trạng thái"],
    dong: ds.slice(0, 15).map((u) => [u.ma, u.loai, String(u.tang), ...(coHuong ? [u.huong] : []), `${String(u.gsa).replace(".", ",")} / ${String(u.nsa ?? "—").replace(".", ",")}`, ty(u.gia), u.trang_thai]),
    ghi_chu: `Nguồn: trang bảng tính Opus Land (${SITE.replace(/^https?:\/\//, "").replace(/\/$/, "")}). Giá: ${[...new Set(ds.slice(0, 15).map((u) => u.gia_ghi))].join("; ")}. ${ds.length > 15 ? `Còn ${ds.length - 15} căn nữa, lọc hẹp hơn để xem. ` : ""}Trạng thái còn/hết phải xác nhận với admin trước khi báo khách.`,
  };
}

/* ---------- xuất ảnh / PDF bằng trình duyệt ẩn ---------- */
let chromium = null;
async function trinhDuyet() {
  if (!chromium) { try { ({ chromium } = await import("playwright")); } catch { throw new Error("bot chưa cài trình duyệt (playwright)"); } }
  return chromium.launch({ args: ["--no-sandbox"] });
}

const PA = {
  "the-prive": { id: "#pvPlan", alias: { nhanh: "nfast", "4": "n4", "6": "n6", thoigian: "n4", vay: "nloan", dacbiet: "nspecialcash", dacbietvay: "nspecialloan" } },
  "green-skyline": { id: "#gsPlan", alias: { chuan: "standard", nhanh: "fast", vay: "loan70", vay70: "loan70", vay50: "loan50" } },
  "the-habitat": { id: "#hbPlan", alias: { tiendo: "standard", chuan: "standard", nhanh: "fast" } },
};
function chonPA(da, opts, want) {
  const w = khongDau(want);
  if (!w) return null;
  if (opts.some((o) => o.value === want)) return want;
  const al = PA[da].alias;
  for (const k of Object.keys(al).sort((a, b) => b.length - a.length)) if (w.includes(k) && opts.some((o) => o.value === al[k])) return al[k];
  const hit = opts.find((o) => khongDau(o.text).includes(w));
  return hit ? hit.value : null;
}

/**
 * Mở trang, chọn căn + phương án + ưu đãi, xuất ảnh PNG gửi khách và/hoặc PDF.
 * Trả {files: [đường dẫn], phuong_an, cac_phuong_an} hoặc ném lỗi có lời giải thích.
 */
export async function xuatBangTinh({ du_an, ma_can, phuong_an, dinh_dang = "anh", mua_si = 1, uu_dai_tet = true, ten_khach = "", outDir = "data/anh" }) {
  const da = maDuAn(du_an);
  if (!PA[da]) throw new Error(`trang bảng tính chưa xuất được cho dự án "${du_an}" (được: ${Object.values(DU_AN).join(", ")})`);
  const unit = (await gioHang()).find((u) => u.du_an === da && khongDau(u.ma) === khongDau(ma_can));
  if (!unit) throw new Error(`không thấy căn ${ma_can} trong giỏ hàng ${DU_AN[da]} trên trang bảng tính`);
  const b = await trinhDuyet();
  try {
    const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
    await p.goto(`${SITE}?project=${da}`, { waitUntil: "networkidle", timeout: 60000 });
    const sel = async (id, v) => { if (await p.$(id)) { await p.selectOption(id, String(v)); await p.waitForTimeout(250); } };
    if (da === "the-prive") {
      await sel("#ivTower", unit.thap.replace(/\D/g, ""));
      await sel("#ivFloor", unit.tang);
      await sel("#ivUnit", unit.ma);
      if (await p.$eval("#pvUnit", (e) => e.value) !== unit.ma) throw new Error(`trang không chọn được căn ${unit.ma}`);
      await sel("#pvBirthday", uu_dai_tet ? "6.8" : "0");
      if (uu_dai_tet) await p.fill("#pvCampaignDate", new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }));
      await sel("#pvBulk", mua_si >= 3 ? "1.5" : mua_si === 2 ? "1" : "0");
    } else if (da === "green-skyline") {
      await sel("#gsTower", "");
      const ok = await p.$eval("#gsUnit", (e, v) => [...e.options].some((o) => o.value === v), unit.ma);
      if (!ok) throw new Error(`căn ${unit.ma} chưa có giá trên trang bảng tính Green Skyline (trạng thái: ${unit.trang_thai})`);
      await sel("#gsUnit", unit.ma);
      await sel("#gsEarly", "1");
      await sel("#gsBulk", mua_si >= 3 ? "1.5" : mua_si === 2 ? "1" : "0");
    } else {
      await sel("#hbTower", "");
      await sel("#hbUnit", unit.ma);
      await sel("#hbPromo", "yes");
    }
    const opts = await p.$eval(PA[da].id, (e) => [...e.options].map((o) => ({ value: o.value, text: o.text })));
    const pa = chonPA(da, opts, phuong_an);
    if (pa) await sel(PA[da].id, pa);
    if (ten_khach) { const id = { "the-prive": "#pvCustomerName", "green-skyline": "#gsCustomer", "the-habitat": "#hbCustomerName" }[da]; if (await p.$(id)) await p.fill(id, String(ten_khach).slice(0, 60)); }
    await p.waitForTimeout(400);
    const paText = await p.$eval(PA[da].id, (e) => e.options[e.selectedIndex]?.text || "");
    fs.mkdirSync(outDir, { recursive: true });
    const base = path.join(outDir, `Bang-tinh-${unit.ma.replace(/[^\w.-]/g, "_")}-${Date.now() % 100000}`);
    const files = [];
    if (dinh_dang !== "pdf") {
      await p.evaluate(() => document.getElementById("exportPNG").click());
      await p.waitForFunction(() => !document.getElementById("imageExportPanel").hidden || /Chưa xuất/.test(document.getElementById("imageStatus")?.textContent || ""), null, { timeout: 30000 });
      const loi = await p.$eval("#imageStatus", (e) => e.textContent);
      if (/Chưa xuất/.test(loi)) throw new Error(loi);
      const b64 = await p.evaluate(async () => {
        const buf = new Uint8Array(await (await fetch(document.getElementById("imageExportPreview").src)).arrayBuffer());
        let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
        return btoa(s);
      });
      fs.writeFileSync(base + ".png", Buffer.from(b64, "base64"));
      files.push(base + ".png");
    }
    if (dinh_dang === "pdf" || dinh_dang === "ca_hai") {
      await p.emulateMedia({ media: "print" });
      await p.pdf({ path: base + ".pdf", format: "A4", printBackground: true });
      files.push(base + ".pdf");
    }
    return { files, unit, phuong_an: paText, cac_phuong_an: opts.map((o) => o.text), khop_yeu_cau: !phuong_an || !!pa };
  } finally { await b.close(); }
}
