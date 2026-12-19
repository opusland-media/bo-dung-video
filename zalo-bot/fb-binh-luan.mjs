// Tự trả lời bình luận trên fanpage Chuyện BĐS (chạy chung với bot Zalo trên VPS).
// - Cứ vài phút đọc bình luận mới trên các bài 30 ngày gần nhất, nhờ Gemini viết câu trả lời ngắn,
//   lịch sự, chỉ dùng kiến thức có sẵn (không bịa giá, không để số điện thoại), rồi trả lời từ trang.
// - Lần chạy đầu chỉ ghi nhận bình luận cũ, KHÔNG trả lời lại (tránh trả lời dồn dập).
// - Bình luận tục tĩu / quảng cáo / chỉ tag bạn bè → bỏ qua. Khách hỏi mua, xin giá, xin tư vấn → báo vào nhóm Zalo.
// Cần trong .env: FB_PAGE_ID, FB_PAGE_TOKEN (quyền pages_manage_engagement + pages_read_user_content), FB_TRA_LOI=1.
// Chạy thử không đăng gì: node --env-file=.env fb-binh-luan.mjs --thu
import fs from "node:fs";
import { kienThuc, log } from "./tro-ly.mjs";

const G = "https://graph.facebook.com/v21.0";
const PAGE = process.env.FB_PAGE_ID || "154488524414527";
const TOKEN = process.env.FB_PAGE_TOKEN || "";
const GEMINI_KEY = process.env.GEMINI_API_KEY || "";
const MODELS = (process.env.GEMINI_MODELS || "gemini-flash-lite-latest,gemini-3.5-flash-lite,gemini-flash-latest").split(",").map((x) => x.trim()).filter(Boolean);
const PHUT = Number(process.env.FB_CHU_KY_PHUT || 3);          // mấy phút quét một lần
const TOI_DA_NGAY = Number(process.env.FB_TOI_DA_NGAY || 150);  // giới hạn số câu trả lời mỗi ngày
const SO_NGAY_BAI = 30;                                         // chỉ xét bài đăng trong 30 ngày
const INBOX = `m.me/${PAGE}`;
const FILE = "data/fb-binh-luan.json";

export const fbBat = () => process.env.FB_TRA_LOI === "1" && !!TOKEN && !!GEMINI_KEY;

const load = () => { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return { daXem: {}, ngay: "", dem: 0, khoiTao: false }; } };
const save = (s) => { fs.mkdirSync("data", { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(s)); };

async function fb(path, params = {}, method = "GET") {
  const u = new URL(`${G}/${path}`);
  const body = new URLSearchParams({ ...params, access_token: TOKEN });
  const r = method === "GET"
    ? await fetch(`${u}?${body}`, { signal: AbortSignal.timeout(30000) })
    : await fetch(u, { method, body, signal: AbortSignal.timeout(30000) });
  const j = await r.json();
  if (j.error) throw new Error(`FB ${j.error.code}: ${j.error.message}`);
  return j;
}

// Bài đăng gần đây (gồm cả Reels) kèm nội dung để AI hiểu bình luận đang nói về video nào.
async function baiGanDay() {
  const since = Math.floor(Date.now() / 1000) - SO_NGAY_BAI * 86400;
  const j = await fb(`${PAGE}/published_posts`, { fields: "id,message,created_time", limit: "25", since: String(since) });
  return j.data || [];
}

async function binhLuan(postId) {
  const j = await fb(`${postId}/comments`, {
    filter: "stream", order: "reverse_chronological", limit: "50",
    fields: "id,message,created_time,from{id,name},parent{id,message,from{id,name}},attachment{type}",
  });
  return j.data || [];
}

const HUONG_DAN = () => `Bạn là người trả lời bình luận cho fanpage "Chuyện BĐS" (Opus Land) — kênh video ngắn về hạ tầng, quy hoạch, dự án bất động sản TP.HCM và Bình Dương cũ.
Nhiệm vụ: đọc MỘT bình luận của khách dưới bài đăng, quyết định có trả lời không và viết câu trả lời công khai.

Quy tắc trả lời:
- Tiếng Việt, lịch sự, thân thiện, xưng "em", gọi khách là "anh/chị" (không đoán giới tính). Ngắn: 1–3 câu, tối đa khoảng 60 chữ. Không dùng markdown, không gạch đầu dòng, tối đa 1 emoji.
- Chỉ dùng thông tin trong <kien_thuc> và nội dung bài đăng. KHÔNG bịa số liệu, giá, tiến độ, chính sách. Giá luôn kèm chữ "khoảng". Thông tin chưa có thì nói thật là em đang cập nhật và mời nhắn tin trang.
- KHÔNG ghi số điện thoại, Zalo cá nhân hay đường link nào ngoài ${INBOX}. Khách cần giá chi tiết, căn cụ thể, giỏ hàng, tư vấn riêng → mời nhắn tin trang (${INBOX}) để được gửi thông tin.
- Không hứa lợi nhuận, không cam kết tăng giá, không chê dự án/đơn vị khác, không bàn chính trị.
- Tên kênh là "Chuyện BĐS" (không gọi là kênh Opus Land). Khen/cảm ơn → cảm ơn ngắn gọn, mời theo dõi Chuyện BĐS. Góp ý/chê → cảm ơn góp ý, không cãi.
- Hỏi về nội dung video (tuyến đi đâu, đi đường nào, khi nào xong...) → TRẢ LỜI LUÔN bằng thông tin trong bài đăng/kiến thức (ví dụ nêu tuyến đường đi), đừng chỉ mời nhắn tin. Chỉ mời nhắn tin khi thật sự cần thông tin riêng (giá, căn, giỏ hàng, tư vấn mua). Thiếu một chi tiết (ví dụ số phút) thì nói phần mình biết, không đoán con số.

KHÔNG trả lời (tra_loi=false) khi: bình luận chỉ tag tên bạn bè, chỉ có ký tự/sticker vô nghĩa, quảng cáo/spam/rao bán của người khác, lừa đảo, tục tĩu, xúc phạm, hoặc đang cãi nhau với người khác.

Đánh dấu khach_quan_tam=true nếu khách có ý định mua/thuê/đầu tư, xin giá, xin tư vấn, xin thông tin dự án.

Chỉ trả về JSON đúng dạng: {"tra_loi": true|false, "noi_dung": "câu trả lời hoặc rỗng", "loai": "hoi|khen|gop_y|spam|tag_ban|khac", "khach_quan_tam": true|false}

<kien_thuc>
${kienThuc() || "(chưa có)"}
</kien_thuc>`;

async function gemini(prompt) {
  let loi = "";
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", signal: AbortSignal.timeout(40000),
        headers: { "content-type": "application/json", "x-goog-api-key": GEMINI_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: HUONG_DAN() }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
        }),
      });
      const j = await r.json();
      const t = j.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("");
      if (r.ok && t) return JSON.parse(t);
      loi = `${model}: ${r.status} ${j.error?.message?.slice(0, 120) || "không có nội dung"}`;
    } catch (e) { loi = `${model}: ${e?.message || e}`; }
  }
  throw new Error(loi);
}

// Làm sạch câu trả lời: bỏ markdown, bỏ số điện thoại, bỏ link lạ.
const lamSach = (t) => String(t || "")
  .replace(/\*\*/g, "").replace(/^#+\s*/gm, "")
  .replace(/(\+?84|0)[\s.-]?\d{2,3}[\s.-]?\d{3}[\s.-]?\d{3,4}/g, "")
  .replace(/https?:\/\/\S+/g, (u) => (u.includes(INBOX) ? u : ""))
  .replace(/\s{2,}/g, " ").trim().slice(0, 600);

export async function viet({ bai, bl }) {
  const truoc = bl.parent ? `\nBình luận này đang trả lời: "${bl.parent.from?.name || "?"}: ${String(bl.parent.message || "").slice(0, 300)}"` : "";
  const prompt = `Nội dung bài đăng:\n"""${String(bai?.message || "(không có chữ)").slice(0, 1500)}"""${truoc}\n\nBình luận của khách ${bl.from?.name ? `(tên Facebook: ${bl.from.name})` : ""}:\n"""${String(bl.message || "").slice(0, 800)}"""`;
  const kq = await gemini(prompt);
  return { ...kq, noi_dung: lamSach(kq.noi_dung) };
}

// Một lượt quét. thu=true: chỉ in ra, không đăng, không ghi trạng thái. baoZalo(text) để báo khách quan tâm.
export async function quet({ thu = false, baoZalo = null } = {}) {
  const s = load();
  const homNay = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
  if (s.ngay !== homNay) { s.ngay = homNay; s.dem = 0; }
  const khoiTao = !s.khoiTao && !thu;
  const ketQua = [];
  for (const bai of await baiGanDay()) {
    let ds;
    try { ds = await binhLuan(bai.id); } catch (e) { log("FB: không đọc được bình luận", bai.id, e.message); continue; }
    // Đã trả lời người này trong cùng chuỗi bao nhiêu lần (tránh đối đáp qua lại mãi).
    for (const bl of ds.reverse()) {
      if (s.daXem[bl.id]) continue;
      const cuaTrang = bl.from?.id === PAGE;
      if (cuaTrang || khoiTao || !bl.message?.trim()) { if (!thu) s.daXem[bl.id] = 1; continue; }
      if (s.dem >= TOI_DA_NGAY) { log("FB: đủ giới hạn trả lời hôm nay"); break; }
      const chuoi = bl.parent?.id || bl.id;
      const daTraChuoi = Object.values(s.daXem).filter((v) => v === `tra:${chuoi}:${bl.from?.id}`).length;
      if (daTraChuoi >= 2) { if (!thu) s.daXem[bl.id] = 1; continue; }
      if (thu && ketQua.length >= Number(process.env.FB_THU_TOI_DA || 15)) break;
      let kq;
      try { kq = await viet({ bai, bl }); } catch (e) { log("FB: AI lỗi, để lượt sau:", e.message); continue; }
      ketQua.push({ bl: bl.message, ten: bl.from?.name, ...kq });
      if (thu) continue;
      if (kq.tra_loi && kq.noi_dung) {
        try {
          await fb(`${chuoi}/comments`, { message: kq.noi_dung }, "POST");
          s.dem++; s.daXem[bl.id] = `tra:${chuoi}:${bl.from?.id}`;
          log(`FB: đã trả lời "${bl.message.slice(0, 60)}" → "${kq.noi_dung.slice(0, 80)}"`);
          await new Promise((r) => setTimeout(r, 15000 + Math.random() * 30000)); // giãn cách cho tự nhiên
        } catch (e) { log("FB: đăng trả lời lỗi:", e.message); continue; }
      } else { s.daXem[bl.id] = 1; }
      if (kq.khach_quan_tam && baoZalo) {
        const link = `https://www.facebook.com/${bl.id}`;
        try { await baoZalo(`💬 Khách quan tâm trên FB Chuyện BĐS\n${bl.from?.name || "Khách"}: "${bl.message.slice(0, 300)}"\nĐã trả lời: ${kq.tra_loi ? kq.noi_dung : "(chưa)"}\n${link}`); } catch (e) { log("FB: báo Zalo lỗi:", e.message); }
      }
      save(s);
    }
  }
  if (khoiTao) { s.khoiTao = true; log(`FB: lần đầu, đã ghi nhận ${Object.keys(s.daXem).length} bình luận cũ (không trả lời).`); }
  if (!thu) save(s);
  return ketQua;
}

export function batDau(baoZalo) {
  if (!fbBat()) { log("FB: tắt trả lời bình luận (cần FB_TRA_LOI=1, FB_PAGE_TOKEN, GEMINI_API_KEY)"); return; }
  let dangChay = false;
  const chay = async () => {
    if (dangChay) return; dangChay = true;
    try { await quet({ baoZalo }); } catch (e) { log("FB: lỗi lượt quét:", e.message); } finally { dangChay = false; }
  };
  log(`FB: bật trả lời bình luận, quét mỗi ${PHUT} phút`);
  chay(); setInterval(chay, PHUT * 60000);
}

export const trangThai = () => { const s = load(); return { bat: fbBat(), hom_nay: s.dem, da_xem: Object.keys(s.daXem).length }; };

// Chạy tay: node --env-file=.env fb-binh-luan.mjs --thu  (xem AI sẽ trả lời gì, không đăng)
if (process.argv[1]?.endsWith("fb-binh-luan.mjs")) {
  const kq = await quet({ thu: process.argv.includes("--thu") });
  for (const k of kq) console.log(`\n• ${k.ten || "?"}: ${k.bl}\n  → [${k.loai}${k.khach_quan_tam ? ", QUAN TÂM" : ""}] ${k.tra_loi ? k.noi_dung : "(không trả lời)"}`);
  console.log(`\n${kq.length} bình luận.`);
  process.exit(0);
}
