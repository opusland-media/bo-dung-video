// Bảng tính giá căn theo từng phương án thanh toán, tính bằng code (không để AI tự nhẩm).
// Hệ số chiết khấu là thông tin nội bộ: nằm trong data/kien-thuc/bang-gia.json trên VPS
// (nạp qua POST /kien-thuc với ten "bang-gia.json"), không có trong git.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "data", "kien-thuc", "bang-gia.json");
const khongDau = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "");
const vnd = (x) => Math.round(x).toLocaleString("de-DE");
const ty = (x) => (x / 1e9).toLocaleString("de-DE", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
// AI hay đưa giá dạng tỷ (4.381) hoặc đồng (4381000000)
const dong = (v) => { const n = Number(String(v ?? "").replace(/,/g, ".")); return !(n > 0) ? 0 : n < 1e4 ? n * 1e9 : n; };

export function docBangGia() {
  try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return null; }
}

/** Trả {tieu_de, cot, dong, ghi_chu, tom_tat} để vẽ bằng veBangTinh, hoặc {loi}. */
export function tinhGiaCan({ du_an, nhom, gia_niem_yet, gia_vay, dt_thong_thuy, ma_can }) {
  const cfg = docBangGia();
  if (!cfg) return { loi: "Chưa có bảng chính sách giá trong kho riêng của bot (bang-gia.json). Nói thật là em chưa có công thức tính cho dự án này, nhờ anh Hoàng bổ sung." };
  const key = Object.keys(cfg).find((k) => khongDau(du_an).includes(khongDau(k)) || khongDau(k).includes(khongDau(du_an)) || khongDau(du_an).includes(khongDau(cfg[k].ten)));
  if (!key) return { loi: `Chưa có công thức giá cho dự án "${du_an}". Dự án có công thức: ${Object.values(cfg).map((d) => d.ten).join(", ")}.` };
  const d = cfg[key];
  const g = d.nhom[nhom] || (Object.keys(d.nhom).length === 1 ? Object.values(d.nhom)[0] : null);
  if (!g) return { loi: `Cần chọn nhóm căn cho ${d.ten}. Các nhóm: ${Object.entries(d.nhom).map(([k, v]) => `${k} = ${v.ten}`).join("; ")}. Gọi lại công cụ với nhom đúng.` };
  const ny = dong(gia_niem_yet);
  if (!ny) return { loi: "Thiếu giá niêm yết (chưa VAT) của căn. Lấy từ tài liệu hoặc hỏi lại người dùng." };
  const vay = dong(gia_vay) || ny * (d.gia_vay_he_so || 1);
  const dt = Number(String(dt_thong_thuy ?? "").replace(",", ".")) || 0;
  const rows = [], lich = [];
  for (const pa of g.phuong_an) {
    const base = pa.gia === "vay" ? vay : ny;
    const sau = base * pa.he_so.reduce((a, b) => a * b, 1);
    const v = d.vat?.ty_le ? sau * d.vat.ty_le
      : d.vat?.tru_m2_thong_thuy && dt ? (sau - d.vat.tru_m2_thong_thuy * dt) * 0.1
      : sau * ((d.vat?.uoc_tinh || 1.1) - 1);
    const kp = sau * (d.kpbt ?? 0.02);
    rows.push([pa.ten, ty(sau), ty(v), ty(kp), ty(sau + v + kp)]);
    if (pa.lich) lich.push(`${pa.ten}: ${pa.lich}`);
  }
  const vatNote = d.vat?.ty_le ? `VAT ${d.vat.ty_le * 100}%` : d.vat?.tru_m2_thong_thuy && dt ? `VAT theo công thức CĐT (trừ giá đất trên ${String(dt).replace(".", ",")} m² thông thủy)` : `VAT ước tính (chưa có diện tích thông thủy)`;
  return {
    tieu_de: `${d.ten}${ma_can ? ` – căn ${ma_can}` : ""}: giá niêm yết ${ty(ny)} tỷ (chưa VAT)`,
    cot: ["Phương án", "Giá sau CK (tỷ)", "VAT (tỷ)", "KPBT 2% (tỷ)", "Tổng thanh toán (tỷ)"],
    dong: rows,
    ghi_chu: `${g.ten}. ${vatNote}. Nguồn: ${d.nguon}.\n${lich.join("\n")}\nSố tạm tính, phải xác nhận với admin dự án trước khi báo khách.`,
    tom_tat: `Tổng thanh toán (ĐÃ GỒM VAT và phí bảo trì 2%): ${rows.map((r) => `${r[0]} khoảng ${r[4]} tỷ (giá sau CK chưa VAT ${r[1]} tỷ)`).join("; ")}`,
  };
}
