// Tự trả lời bình luận trên kênh TikTok Chuyện BĐS (chạy chung với bot Zalo trên VPS).
// - Cứ 3–5 phút (ngẫu nhiên theo giây) trả lời 1 câu: đọc bình luận mới dưới các video gần đây, AI viết câu trả lời ngắn (chung quy tắc với bot Facebook), rồi đăng.
// - Chỉ trả lời bình luận gốc (không đối đáp trong chuỗi). Video đã được anh/chị trả lời tay dưới bình luận nào thì bot bỏ qua bình luận đó.
// - Mặc định chỉ trả lời bình luận có SAU khi bật bot. Muốn trả lời bù bình luận cũ: TIKTOK_BU_NGAY=60
//   (tối đa TIKTOK_BU_MOI_NGAY câu/ngày, chỉ 8h–21h; bình luận mới luôn được ưu tiên).
// Cần: npm run tiktok-dang-nhap (một lần mỗi năm), rồi TIKTOK_TRA_LOI=1 trong .env.
// Xem thử, không đăng gì: npm run tiktok-thu
import fs from "node:fs";
import { log } from "./tro-ly.mjs";
import { viet, nhoCau } from "./fb-binh-luan.mjs";
import { docMa, dsCongCu, goi } from "./tiktok-api.mjs";

const so = (k, md) => { const v = process.env[k]; return v === undefined || v === "" ? md : Number(v); };
const CO_AI = !!(process.env.FB_GEMINI_API_KEY || process.env.GEMINI_API_KEY);
const GIAY_TU = so("TIKTOK_GIAY_TU", 180);        // chờ ngẫu nhiên từ mấy giây...
const GIAY_DEN = so("TIKTOK_GIAY_DEN", 300);      // ...đến mấy giây giữa hai lượt, mỗi lượt trả lời 1 câu
const TOI_DA_NGAY = so("TIKTOK_TOI_DA_NGAY", 100);
const SO_NGAY_VIDEO = so("TIKTOK_SO_NGAY_VIDEO", 60);
const BU_NGAY = so("TIKTOK_BU_NGAY", 0);
const BU_MOI_NGAY = so("TIKTOK_BU_MOI_NGAY", 80);  // tối đa số câu trả lời bù mỗi ngày, chừa phần còn lại cho bình luận mới
const DAI = so("TIKTOK_TOI_DA_KY_TU", 150);       // TikTok giới hạn độ dài bình luận
const FILE = "data/tiktok-binh-luan.json";

const KENH = {
  ten: "kênh TikTok", ngan: `RẤT NGẮN: 1–2 câu, tối đa ${DAI - 15} ký tự kể cả dấu cách.`,
  link: "hay bất kỳ đường link nào", moi: "nhắn tin cho kênh", tenKhach: "tên TikTok",
};

export const ttBat = () => process.env.TIKTOK_TRA_LOI === "1" && !!docMa() && CO_AI;
const load = () => { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return { daXem: {}, ngay: "", dem: 0, batDau: 0 }; } };
const save = (s) => { fs.mkdirSync("data", { recursive: true }); fs.writeFileSync(`${FILE}.tam`, JSON.stringify(s)); fs.renameSync(`${FILE}.tam`, FILE); };
export const choMs = () => Math.round((GIAY_TU + Math.random() * Math.max(0, GIAY_DEN - GIAY_TU)) * 1000);
const doDai = (t) => [...t].length;
const ms = (t) => { const n = Number(t); return Number.isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : new Date(t).getTime() || 0; };

async function docTrang(ten, thamSo, khoa, soTrang, dung = () => false) {
  const ds = []; let cursor;
  for (let i = 0; i < soTrang; i++) {
    const d = await goi(ten, { ...thamSo, cursor });
    const trang = d[khoa] || [];
    ds.push(...trang);
    if (!d.has_more || d.cursor === undefined || dung(trang)) break;
    cursor = d.cursor;
  }
  return ds;
}

async function videoGanDay(soNgay) {
  const moc = Date.now() - soNgay * 86400000;
  const ds = await docTrang("account_user_post_list_get", { fields: ["item_id", "caption", "create_time", "share_url", "comments"], max_count: 20 },
    "videos", 10, (t) => t.length > 0 && t.every((v) => ms(v.create_time) < moc));
  return ds.filter((v) => ms(v.create_time) >= moc);
}

// Bình luận gốc, mới nhất trước; daTra = chủ kênh đã trả lời dưới bình luận đó.
async function binhLuan(video, soTrang) {
  const ds = await docTrang("account_user_comment_list_get", {
    video_id: video.item_id, status: "PUBLIC", include_replies: true, sort_field: "create_time", sort_order: "desc", sort_type: "desc", max_count: 30,
  }, "comments", soTrang);
  const con = ds.flatMap((c) => [...(c.reply_list || []), ...(c.parent_comment_id ? [c] : [])]);
  const thay = new Set();
  return ds.filter((c) => !c.parent_comment_id && !thay.has(c.comment_id) && thay.add(c.comment_id)).map((c) => ({
    id: c.comment_id, chu: String(c.text || "").trim(), luc: ms(c.create_time), chuKenh: !!c.owner, ten: c.display_name || c.username || "", soTra: Number(c.replies || 0),
    daTra: [...(c.reply_list || []), ...con.filter((x) => x.parent_comment_id === c.comment_id)].some((x) => x.owner),
  }));
}

// TikTok chỉ kèm vài câu trả lời đầu; bình luận có nhiều câu hơn thì đọc đủ để biết chủ kênh đã trả lời chưa.
async function chuKenhDaTra(video, bl) {
  if (bl.daTra) return true;
  if (bl.soTra <= 0) return false;
  const ds = await docTrang("account_user_comment_reply_list_get", { video_id: video.item_id, comment_id: bl.id, max_count: 30 }, "comments", 5);
  return ds.some((x) => x.owner);
}

// AI viết; dài quá thì nhờ viết ngắn lại, vẫn dài thì thôi (không cắt cụt, dễ mất ý quan trọng).
async function vietNgan(video, bl, ganDay) {
  let them = "";
  for (let i = 0; i < 3; i++) {
    const kq = await viet({ bai: { message: video.caption }, bl: { message: bl.chu, from: { name: bl.ten } }, kenh: KENH, them, ganDay });
    if (!kq.tra_loi || !kq.noi_dung || doDai(kq.noi_dung) <= DAI) return kq;
    them = `\n\nCâu em vừa viết dài ${doDai(kq.noi_dung)} ký tự, quá giới hạn: "${kq.noi_dung}". Viết lại còn tối đa ${DAI - 30} ký tự, giữ ý chính và lời nhắc cần thiết.`;
  }
  return { tra_loi: false, noi_dung: "", qua_dai: true };
}

// Trả lời một bình luận. true = đã đăng.
async function xuLy(s, video, bl, baoZalo) {
  if (await chuKenhDaTra(video, bl)) { s.daXem[bl.id] = 1; save(s); return false; }
  let kq;
  try { kq = await vietNgan(video, bl, s.cauGan); } catch (e) { log("TikTok: AI lỗi, để lượt sau:", e.message); return false; }
  let tra = !!(kq.tra_loi && kq.noi_dung);
  // Ghi trước khi đăng: lỡ tắt máy hay rớt mạng giữa chừng thì thà sót một câu còn hơn trả lời trùng.
  s.daXem[bl.id] = 1; save(s);
  if (tra) {
    try {
      await goi("account_user_comment_reply_create", { video_id: video.item_id, comment_id: bl.id, text: kq.noi_dung });
      s.dem++; nhoCau(s, kq.noi_dung); save(s);
      log(`TikTok: đã trả lời "${bl.chu.slice(0, 60)}" → "${kq.noi_dung.slice(0, 80)}"`);
    } catch (e) {
      tra = false;
      log("TikTok: đăng trả lời lỗi:", e.message);
      // Bị từ chối rõ ràng (chưa đăng): thử lại ở lượt sau, tối đa 3 lần.
      s.loi ||= {};
      if (e.loai !== "khong_ro" && (s.loi[bl.id] = (s.loi[bl.id] || 0) + 1) < 3) delete s.daXem[bl.id];
      save(s);
      if (e.loai === "dang_nhap") throw e;
      if (!s.daXem[bl.id]) return false; // sẽ thử lại, chưa báo Zalo để khỏi báo trùng
    }
  } else if (kq.qua_dai) log(`TikTok: bỏ qua vì câu trả lời quá dài: "${bl.chu.slice(0, 60)}"`);
  if (kq.khach_quan_tam && baoZalo) {
    try { await baoZalo(`💬 Khách quan tâm trên TikTok Chuyện BĐS\n${bl.ten || "Khách"}: "${bl.chu.slice(0, 300)}"\nĐã trả lời: ${tra ? kq.noi_dung : "(chưa)"}\n${String(video.share_url || "").split("?")[0]}`.trim()); } catch (e) { log("TikTok: báo Zalo lỗi:", e.message); }
  }
  return tra;
}

const canTraLoi = (s, bl) => !s.daXem[bl.id] && !bl.chuKenh && !bl.daTra && bl.chu && bl.luc >= s.batDau - BU_NGAY * 86400000;

export async function quet({ baoZalo = null } = {}) {
  const s = load();
  const homNay = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
  if (s.ngay !== homNay) { s.ngay = homNay; s.dem = 0; s.demBu = 0; }
  s.demBu ||= 0;
  if (!s.batDau) { s.batDau = Date.now(); log("TikTok: bắt đầu nhận bình luận", BU_NGAY ? `(cả ${BU_NGAY} ngày trước)` : "từ bây giờ"); }
  save(s);
  const viec = [];
  for (const v of await videoGanDay(Math.max(SO_NGAY_VIDEO, BU_NGAY))) {
    if (v.comments === 0) continue;
    try { for (const bl of await binhLuan(v, 10)) if (canTraLoi(s, bl)) viec.push([v, bl]); }
    catch (e) { if (e.loai === "dang_nhap") throw e; log("TikTok: không đọc được bình luận", v.item_id, e.message); }
  }
  viec.sort((a, b) => b[1].luc - a[1].luc); // mới nhất trước
  const tra = async (v, bl) => {
    try { return await xuLy(s, v, bl, baoZalo); }
    catch (e) { if (e.loai === "dang_nhap") throw e; log("TikTok: lỗi một bình luận, để lượt sau:", e.message); return false; }
  };

  // 1) Bình luận mới: ưu tiên trước.
  for (const [v, bl] of viec.filter(([, x]) => x.luc >= s.batDau)) {
    if (s.dem >= TOI_DA_NGAY) { log("TikTok: đủ giới hạn trả lời hôm nay"); return; }
    if (await tra(v, bl)) return; // mỗi lượt đúng 1 câu
  }

  // 2) Trả lời bù: khi không còn bình luận mới, ban ngày, có giới hạn riêng. Gặp câu không cần trả lời thì xem câu kế, tối đa 5 câu một lượt.
  const gio = Number(new Date().toLocaleString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", hour12: false }));
  if (gio < 8 || gio >= 21 || s.demBu >= BU_MOI_NGAY || s.dem >= TOI_DA_NGAY) return;
  for (const [v, bl] of viec.filter(([, x]) => x.luc < s.batDau).slice(0, 5)) {
    if (await tra(v, bl)) { s.demBu++; save(s); break; }
  }
}

export function batDau(baoZalo) {
  if (!ttBat()) { log("TikTok: tắt trả lời bình luận (cần npm run tiktok-dang-nhap, TIKTOK_TRA_LOI=1, GEMINI_API_KEY)"); return; }
  let daBao = "";
  const bao = async (chu) => { // mỗi ngày báo tối đa một lần
    const nay = new Date().toDateString(); if (daBao === nay) return; daBao = nay;
    try { await baoZalo?.(chu); } catch (e) { log("TikTok: báo Zalo lỗi:", e.message); }
  };
  const chay = async () => {
    try {
      await quet({ baoZalo });
      const con = (docMa()?.gia_han_het || Infinity) - Date.now();
      if (con < 7 * 86400000) await bao("⚠️ Đăng nhập TikTok của bot sắp hết hạn (dưới 7 ngày). Trên VPS chạy: npm run tiktok-dang-nhap");
    } catch (e) {
      log("TikTok: lỗi lượt quét:", e.message);
      if (e.loai === "dang_nhap") await bao("⚠️ Bot TikTok đang nghỉ vì hết hạn đăng nhập. Trên VPS chạy: npm run tiktok-dang-nhap");
    } finally { setTimeout(chay, choMs()); } // xong lượt này mới hẹn lượt sau
  };
  log(`TikTok: bật trả lời bình luận, mỗi ${GIAY_TU}–${GIAY_DEN} giây một lượt`);
  chay();
}

export const trangThai = () => { const s = load(); return { bat: ttBat(), hom_nay: s.dem, bu_hom_nay: s.demBu || 0, da_xem: Object.keys(s.daXem).length }; };

if (process.argv[1]?.endsWith("tiktok-binh-luan.mjs")) {
  if (!process.argv.includes("--thu")) { console.log("Dùng: npm run tiktok-thu (chỉ xem thử, không đăng). Bot tự chạy phần này trong bot.mjs."); process.exit(1); }
  try {
    const co = await dsCongCu();
    const can = ["account_user_post_list_get", "account_user_comment_list_get", "account_user_comment_reply_list_get", "account_user_comment_reply_create"];
    for (const t of can) console.log(co[t] ? "✓" : "✗ THIẾU", t, co[t] ? `(cần: ${(co[t].required || []).join(", ") || "không"})` : "");
    const vs = await videoGanDay(SO_NGAY_VIDEO);
    console.log(`\n${vs.length} video trong ${SO_NGAY_VIDEO} ngày.`);
    const cho = [], nho = {}; let tong = 0;
    for (const v of vs) for (const bl of await binhLuan(v, 10)) { tong++; if (!bl.chuKenh && bl.chu && !(await chuKenhDaTra(v, bl))) cho.push([v, bl]); }
    cho.sort((a, b) => b[1].luc - a[1].luc);
    for (const [v, bl] of cho.slice(0, 15)) {
      try { const k = await vietNgan(v, bl, nho.cauGan); if (k.tra_loi) nhoCau(nho, k.noi_dung); console.log(`\n• ${bl.ten || "?"}: ${bl.chu}\n  → [${k.loai || ""}${k.khach_quan_tam ? ", QUAN TÂM" : ""}] ${k.tra_loi ? k.noi_dung : k.qua_dai ? "(bỏ qua: quá dài)" : "(không trả lời)"}`); }
      catch (e) { console.log(`\n• ${bl.chu}\n  AI lỗi: ${e.message}`); }
    }
    console.log(`\nĐọc được ${tong} bình luận gốc, ${cho.length} câu chưa trả lời. Chưa đăng gì lên TikTok.`);
    process.exit(0);
  } catch (e) { console.error("Lỗi:", e.message); process.exit(1); }
}
