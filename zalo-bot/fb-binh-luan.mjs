// Tự trả lời bình luận trên fanpage Chuyện BĐS (chạy chung với bot Zalo trên VPS).
// - Cứ vài phút đọc bình luận mới trên các bài 30 ngày gần nhất, nhờ Gemini viết câu trả lời ngắn,
//   lịch sự, chỉ dùng kiến thức có sẵn (không bịa giá, không để số điện thoại), rồi trả lời từ trang.
// - Lần chạy đầu gom bình luận cũ trong FB_BU_NGAY ngày (mặc định 60) mà trang CHƯA trả lời vào hàng đợi,
//   rồi trả lời bù từ từ: mỗi lượt 1 câu, tối đa FB_BU_MOI_NGAY câu/ngày, chỉ trong 8h–21h. FB_BU_NGAY=0 để tắt.
// - Bình luận tục tĩu / quảng cáo / chỉ tag bạn bè → bỏ qua. Khách hỏi mua, xin giá, xin tư vấn → báo vào nhóm Zalo.
// Cần trong .env: FB_PAGE_ID, FB_PAGE_TOKEN (quyền pages_manage_engagement + pages_read_user_content), FB_TRA_LOI=1.
// Chạy thử không đăng gì: node --env-file=.env fb-binh-luan.mjs --thu
import fs from "node:fs";
import { kienThuc, log } from "./tro-ly.mjs";

const G = "https://graph.facebook.com/v21.0";
const PAGE = process.env.FB_PAGE_ID || "154488524414527";
const TOKEN = process.env.FB_PAGE_TOKEN || "";
// Khoá Gemini riêng cho Facebook (nếu có), để không ăn chung lượt miễn phí với bot Zalo.
const GEMINI_KEY = process.env.FB_GEMINI_API_KEY || process.env.GEMINI_API_KEY || "";
const MODELS = (process.env.FB_GEMINI_MODELS || process.env.GEMINI_MODELS || "gemini-flash-lite-latest,gemini-3.5-flash-lite,gemini-flash-latest").split(",").map((x) => x.trim()).filter(Boolean);
const PHUT = Number(process.env.FB_CHU_KY_PHUT || 3);          // mấy phút quét một lần
const TOI_DA_NGAY = Number(process.env.FB_TOI_DA_NGAY || 150);  // giới hạn số câu trả lời mỗi ngày
const SO_NGAY_BAI = 30;                                         // chỉ xét bài đăng trong 30 ngày
const BU_NGAY = Number(process.env.FB_BU_NGAY || 60);           // trả lời bù bình luận cũ trong bao nhiêu ngày
const BU_MOI_NGAY = Number(process.env.FB_BU_MOI_NGAY || 40);   // tối đa số câu trả lời bù mỗi ngày
const INBOX = `m.me/${PAGE}`;
const GIAN_CACH = Number(process.env.FB_GIAN_CACH_MS || 15000); // nghỉ 15–45 giây sau mỗi câu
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

// Đọc hết các trang kết quả (tối đa số trang cho phép).
async function docHet(path, params, soTrang) {
  const ds = [];
  let after = "";
  for (let i = 0; i < soTrang; i++) {
    const j = await fb(path, after ? { ...params, after } : params);
    ds.push(...(j.data || []));
    after = j.paging?.next ? j.paging.cursors?.after || "" : "";
    if (!after) break;
  }
  return ds;
}

// Bài đăng gần đây (gồm cả Reels) kèm nội dung để AI hiểu bình luận đang nói về video nào.
function baiGanDay(soNgay = SO_NGAY_BAI, soTrang = 1) {
  const since = Math.floor(Date.now() / 1000) - soNgay * 86400;
  return docHet(`${PAGE}/published_posts`, { fields: "id,message,created_time", limit: "25", since: String(since) }, soTrang);
}

function binhLuan(postId, soTrang = 1) {
  return docHet(`${postId}/comments`, {
    filter: "stream", order: "reverse_chronological", limit: "50",
    fields: "id,message,created_time,from{id,name},parent{id,message,from{id,name}},attachment{type}",
  }, soTrang);
}

// Phần khác nhau giữa các kênh. TikTok dùng chung phần viết câu trả lời này (xem tiktok-binh-luan.mjs).
const KENH_FB = {
  ten: "fanpage", ngan: "Ngắn: 1–3 câu, tối đa khoảng 60 chữ.",
  link: `hay đường link nào ngoài ${INBOX}`, moi: `nhắn tin trang (${INBOX})`, tenKhach: "tên Facebook",
};

export const huongDan = (k = KENH_FB) => `Bạn là người trả lời bình luận cho ${k.ten} "Chuyện BĐS" (Opus Land) — kênh video ngắn về hạ tầng, quy hoạch, dự án bất động sản TP.HCM và Bình Dương cũ.
Nhiệm vụ: đọc MỘT bình luận của khách dưới bài đăng, quyết định có trả lời không và viết câu trả lời công khai.

Quy tắc trả lời:
- Tiếng Việt, lịch sự, thân thiện, xưng "em", gọi khách là "anh/chị" (không đoán giới tính). ${k.ngan} Không dùng markdown, không gạch đầu dòng, tối đa 1 emoji.
- Chỉ dùng thông tin trong <kien_thuc> và nội dung bài đăng. KHÔNG bịa số liệu, giá, tiến độ, chính sách. Giá luôn kèm chữ "khoảng". Thông tin chưa có thì nói thật là em đang cập nhật và mời nhắn tin trang.
- KHÔNG ghi số điện thoại, Zalo cá nhân ${k.link}. Khách cần giá chi tiết, căn cụ thể, giỏ hàng, tư vấn riêng → mời ${k.moi} để được gửi thông tin.
- Không hứa lợi nhuận, không cam kết tăng giá, không chê dự án/đơn vị khác, không bàn chính trị.
- Đa dạng là ở CÁCH NÓI, không phải ở dữ kiện: mọi dữ kiện phải có trong bài đăng/kiến thức. Không tự thêm tình trạng thi công, lý do, lợi ích. Bài không nhắc tới một nơi KHÔNG có nghĩa là tuyến không đi qua: chỉ nói "bài chưa nhắc tới đoạn đó". Khách nói khác bài (ngày, tình trạng) thì nêu mốc bài ghi, không tranh cãi, không hỏi vặn lại.
- Viết như người thật đang nói chuyện, mỗi câu một kiểu, bám vào đúng chi tiết khách vừa nói. KHÔNG mở đầu bằng "Chào anh/chị" hay "Cảm ơn anh/chị đã...". KHÔNG kết bằng câu xã giao kiểu "Cảm ơn anh/chị đã quan tâm/theo dõi", "anh/chị cần thêm thông tin thì nhắn tin". Trả lời xong ý là dừng.
- Tên kênh là "Chuyện BĐS" (không gọi là kênh Opus Land). Khen/cảm ơn → đáp lại vui vẻ, tự nhiên, mỗi lần một kiểu; thỉnh thoảng mới mời theo dõi Chuyện BĐS. Góp ý/chê → cảm ơn góp ý, không cãi.
- Hỏi về nội dung video (tuyến đi đâu, đi đường nào, khi nào xong...) → TRẢ LỜI LUÔN bằng thông tin trong bài đăng/kiến thức (ví dụ nêu tuyến đường đi), đừng chỉ mời nhắn tin. Chỉ mời nhắn tin khi thật sự cần thông tin riêng (giá, căn, giỏ hàng, tư vấn mua). Thiếu một chi tiết (ví dụ số phút) thì nói phần mình biết, không đoán con số.
- Hỏi nhà/đường/hẻm của mình có bị giải toả, "có dính" không, giải toả sâu bao nhiêu mét, đền bù bao nhiêu → TUYỆT ĐỐI không khẳng định có hay không, không đoán số mét hay số tiền. Nêu trước điều bài đăng/kiến thức ghi rõ về đúng khu vực, con đường đó (nếu có), rồi mới chỉ MỘT cách tra ranh chính xác theo <cach_tra_ranh> trong tin nhắn. Không mời nhắn tin trang để tra ranh giải toả.
- Hỏi giá bồi thường một con đường/khu vực (kể cả hỏi trống không "Tam Bình nhiêu ạ" dưới bài về bồi thường) → bài có ghi giá chỗ đó thì nêu đúng số trong bài, kèm chữ "khoảng"; không có thì nói thật là bài chưa có giá chỗ đó, và giá áp dụng là theo phương án bồi thường được duyệt của từng dự án. KHÔNG mời nhắn tin trang, KHÔNG hứa gửi thông tin sau.
- Khách chỉ kể mình ở đâu, cách tuyến bao xa, hay đi, khen chê, đùa vui mà KHÔNG hỏi giải toả/quy hoạch → nói chuyện đúng ý đó, đừng tự nhắc chuyện giải toả, ranh quy hoạch hay UBND.
- Khách chỉ ghi tên một con đường/khu vực (có chữ đường, hẻm, phường, khu... hoặc là đường được nhắc trong bài; chỉ có tên người trơ trọi như "Võ Cường", "Hung Nguyen" thì là tag bạn bè, không trả lời) dưới bài nói về quy hoạch → hiểu là đang hỏi tuyến có đi qua chỗ đó không: nói điều bài đăng ghi về chỗ đó. Bài không nhắc tới thì nói thật là bài chưa có thông tin đoạn đó.
- Không hỏi khách nhà ở đâu hay thông tin cá nhân. Không khẳng định điều khách nói là đúng/sai nếu bài đăng không ghi, không tự thêm nhận xét (quan trọng, thuận tiện, tăng giá...).
- Câu đùa, mỉa mai hoặc không chắc khách muốn nói gì → tra_loi=false.

KHÔNG trả lời (tra_loi=false) khi: bình luận chỉ tag tên bạn bè, chỉ có ký tự/sticker vô nghĩa, quảng cáo/spam/rao bán của người khác, lừa đảo, tục tĩu, xúc phạm, hoặc đang cãi nhau với người khác; hoặc khách đang nói chuyện với một khách khác (trả lời bình luận của người khác, thường mở đầu bằng tên người đó) mà không hỏi trang.

Đánh dấu khach_quan_tam=true CHỈ KHI khách muốn mua, thuê hoặc đầu tư nhà đất: hỏi giá bán/căn hộ/bảng giá/chính sách của một dự án, xin tư vấn mua, muốn đi xem.
khach_quan_tam=false khi: hỏi giá bồi thường, đền bù, giá đất nhà mình hoặc giá đất một con đường/khu vực dưới bài nói về bồi thường, giải toả; hỏi nhà mình có dính quy hoạch không; kể mình ở đâu; hỏi tuyến đường, tiến độ; khoe hoặc rao bán đất của họ. Không chắc → false.

Chỉ trả về JSON đúng dạng: {"tra_loi": true|false, "noi_dung": "câu trả lời hoặc rỗng", "loai": "hoi|khen|gop_y|spam|tag_ban|khac", "khach_quan_tam": true|false}

<kien_thuc>
${kienThuc() || "(chưa có)"}
</kien_thuc>`;

async function gemini(prompt, kenh) {
  let loi = "";
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", signal: AbortSignal.timeout(40000),
        headers: { "content-type": "application/json", "x-goog-api-key": GEMINI_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: huongDan(kenh) }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json", temperature: 0.5 },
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
  .replace(/chuyện\s*b[đd]s/gi, "Chuyện BĐS").replace(/\*\*/g, "").replace(/^#+\s*/gm, "")
  .replace(/(\+?84|0)[\s.-]?\d{2,3}[\s.-]?\d{3}[\s.-]?\d{3,4}/g, "")
  .replace(/https?:\/\/\S+/g, (u) => (u.includes(INBOX) ? u : ""))
  .replace(/\s{2,}/g, " ").trim().slice(0, 600);

// Để câu trả lời không na ná nhau: mỗi bình luận được giao ngẫu nhiên một cách mở đầu và một cách chỉ chỗ tra ranh quy hoạch,
// kèm các câu vừa đăng để AI tránh lặp lại.
const MO_DAU = [
  "vào thẳng ý chính, không có tiếng đệm", "bắt đầu bằng \"Dạ\"", "nhắc lại địa danh hoặc con đường khách vừa nói",
  "mở bằng con số hoặc mốc thời gian trong bài nếu hợp, không thì vào thẳng ý chính", "đồng cảm với điều khách vừa nói bằng vài chữ rồi trả lời",
];
const TRA_RANH = [
  "Đất ở TP.HCM (gồm cả Bình Dương, Bà Rịa - Vũng Tàu cũ): xem mục Quy hoạch trong ứng dụng Công dân số TP.HCM. Tỉnh khác: hỏi Sở Xây dựng của tỉnh.",
  "Đất ở TP.HCM (gồm cả Bình Dương, Bà Rịa - Vũng Tàu cũ): tra theo số tờ, số thửa trên sổ ở cổng tra cứu quy hoạch của Sở Quy hoạch - Kiến trúc TP.HCM. Tỉnh khác: đem số tờ, số thửa hỏi chi nhánh văn phòng đăng ký đất đai.",
  "Lấy số tờ, số thửa trên sổ rồi xin văn bản cung cấp thông tin quy hoạch, có giấy trắng mực đen thì chắc nhất.",
  "Hỏi bộ phận địa chính của phường/xã nơi có đất.",
];
// Chốt chặn: hỏi bồi thường/giải toả mà không nhắc gì tới mua, thuê thì không phải khách mua, dù AI có đánh dấu nhầm.
export const chiHoiDenBu = (t) => /bồi thường|đền bù|giải to[ảa]|giải tỏa|thu hồi|boi thuong|den bu|giai toa|thu hoi/i.test(String(t || "").normalize("NFC")) && !/mua|thuê|căn hộ|bảng giá|\bcan ho\b|bang gia/i.test(String(t || "").normalize("NFC"));
const boc = (ds) => ds[Math.floor(Math.random() * ds.length)];
export const nhoCau = (s, cau) => { s.cauGan = [...(s.cauGan || []), cau].slice(-12); };

export async function viet({ bai, bl, kenh = KENH_FB, them = "", ganDay = [] }) {
  const truoc = bl.parent ? `\nBình luận này đang trả lời: "${bl.parent.from?.name || "?"}: ${String(bl.parent.message || "").slice(0, 300)}"` : "";
  const prompt = `Nội dung bài đăng:\n"""${String(bai?.message || "(không có chữ)").slice(0, 1500)}"""${truoc}\n\nBình luận của khách ${bl.from?.name ? `(${kenh.tenKhach}: ${bl.from.name})` : ""}:\n"""${String(bl.message || "").slice(0, 800)}"""

<cach_tra_ranh>${boc(TRA_RANH)}</cach_tra_ranh> (chỉ dùng khi khách hỏi chuyện giải toả/ranh quy hoạch của nhà đất mình; diễn đạt bằng lời của em)
Cách mở đầu cho câu này: ${boc(MO_DAU)}.${ganDay.length ? `\nCác câu em vừa đăng, đừng lặp lại cách mở đầu, cách kết hay cụm từ của chúng (không phải nguồn thông tin):\n${ganDay.map((c) => `- ${c}`).join("\n")}` : ""}${them}`;
  const kq = await gemini(prompt, kenh);
  return { ...kq, noi_dung: lamSach(kq.noi_dung), khach_quan_tam: !!kq.khach_quan_tam && !chiHoiDenBu(bl.message) };
}

const luc = (bl) => new Date(bl.created_time).getTime();
const chuoiCua = (bl) => bl.parent?.id || bl.id;

// Gom bình luận cũ cần trả lời bù: trong BU_NGAY ngày, có chữ, và trang chưa trả lời sau đó trong cùng chuỗi.
// Trả về { cho: [{bai, bl}] mới nhất trước, daThay: [id], loi: số bài không đọc được }.
async function gomBinhLuanCu() {
  const moc = Date.now() - BU_NGAY * 86400000;
  const cho = [], daThay = [];
  let loi = 0, cuaTrang = 0, khongTen = 0;
  for (const bai of await baiGanDay(Math.max(BU_NGAY, SO_NGAY_BAI), 20)) {
    let ds;
    try { ds = await binhLuan(bai.id, 20); } catch (e) { loi++; log("FB: không đọc được bình luận", bai.id, e.message); continue; }
    const trangTra = ds.filter((x) => x.from?.id === PAGE);
    for (const bl of ds) {
      daThay.push(bl.id);
      if (bl.from?.id === PAGE) cuaTrang++; else if (!bl.from) khongTen++;
      if (bl.from?.id === PAGE || !bl.message?.trim() || luc(bl) < moc) continue;
      if (trangTra.some((x) => chuoiCua(x) === chuoiCua(bl) && luc(x) >= luc(bl))) continue;
      cho.push({ bai: { id: bai.id, message: String(bai.message || "").slice(0, 1500) }, bl });
    }
  }
  cho.sort((a, b) => luc(b.bl) - luc(a.bl));
  return { cho, daThay, loi, cuaTrang, khongTen };
}

// Trả lời một bình luận: "xong" (đã trả lời / bỏ qua), "loi" (đăng không được), "ai_loi" (AI bận / hết lượt miễn phí, để lượt sau thử lại).
async function xuLy(s, { bai, bl, cu = false }, baoZalo) {
  const chuoi = chuoiCua(bl);
  const dau = `tra:${chuoi}:${bl.from?.id}`;
  // Đã trả lời người này trong cùng chuỗi bao nhiêu lần (tránh đối đáp qua lại mãi).
  if (Object.values(s.daXem).filter((v) => v === dau).length >= 2) { s.daXem[bl.id] = 1; return "xong"; }
  let kq;
  try { kq = await viet({ bai, bl, ganDay: s.cauGan }); } catch (e) { log("FB: AI lỗi, để lượt sau:", e.message); return "ai_loi"; }
  const tra = !!(kq.tra_loi && kq.noi_dung);
  if (tra) {
    // Ghi luôn mã câu vừa đăng: Facebook có khi không gửi kèm tên người viết, tránh bot tự trả lời chính mình.
    try { const moi = await fb(`${chuoi}/comments`, { message: kq.noi_dung }, "POST"); if (moi.id) s.daXem[moi.id] = 1; }
    catch (e) { log("FB: đăng trả lời lỗi:", e.message); return "loi"; }
    s.dem++; if (cu) s.demBu++; nhoCau(s, kq.noi_dung);
    s.daXem[bl.id] = dau;
    log(`FB: đã trả lời${cu ? " bù" : ""} "${bl.message.slice(0, 60)}" → "${kq.noi_dung.slice(0, 80)}"`);
  } else s.daXem[bl.id] = 1;
  save(s); // lưu ngay sau khi đăng, để lỡ khởi động lại cũng không trả lời trùng
  if (kq.khach_quan_tam && baoZalo) {
    const ngay = cu ? ` (bình luận cũ ngày ${new Date(bl.created_time).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })})` : "";
    try { await baoZalo(`💬 Khách quan tâm trên FB Chuyện BĐS${ngay}\n${bl.from?.name || "Khách"}: "${bl.message.slice(0, 300)}"\nĐã trả lời: ${tra ? kq.noi_dung : "(chưa)"}\nhttps://www.facebook.com/${bl.id}`); } catch (e) { log("FB: báo Zalo lỗi:", e.message); }
  }
  if (tra) await new Promise((r) => setTimeout(r, GIAN_CACH * (1 + Math.random() * 2))); // giãn cách cho tự nhiên
  return "xong";
}

// Lần đầu: ghi nhận bình luận cũ, xếp hàng trả lời bù.
async function khoiTao(s) {
  const { cho, daThay, loi } = await gomBinhLuanCu();
  s.lanThu = (s.lanThu || 0) + 1;
  // Đọc lỗi thì để lượt sau làm lại; không đọc được bài nào thì không bao giờ coi là xong.
  if (loi && (!daThay.length || s.lanThu < 3)) { save(s); log(`FB: ${loi} bài không đọc được, lượt sau gom lại.`); return; }
  for (const id of daThay) s.daXem[id] = 1;
  s.choBu = cho;
  s.batDau = Date.now();
  s.khoiTao = true;
  save(s);
  log(`FB: lần đầu, ghi nhận ${daThay.length} bình luận cũ, ${cho.length} câu chờ trả lời bù.`);
}

// Một lượt quét. baoZalo(text) để báo khách quan tâm.
export async function quet({ baoZalo = null } = {}) {
  const s = load();
  const homNay = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
  if (s.ngay !== homNay) { s.ngay = homNay; s.dem = 0; s.demBu = 0; }
  s.demBu ||= 0;
  if (!s.khoiTao) return khoiTao(s);

  // 1) Bình luận mới: ưu tiên trước.
  for (const bai of await baiGanDay()) {
    let ds;
    try { ds = await binhLuan(bai.id); } catch (e) { log("FB: không đọc được bình luận", bai.id, e.message); continue; }
    for (const bl of ds.reverse()) {
      if (s.daXem[bl.id]) continue;
      // Bình luận có từ trước khi bật bot mà lọt lưới lúc gom thì chỉ ghi nhận, tránh trả lời dồn.
      if (bl.from?.id === PAGE || !bl.message?.trim() || luc(bl) < (s.batDau || 0) - 3600000) { s.daXem[bl.id] = 1; continue; }
      if (s.dem >= TOI_DA_NGAY) { log("FB: đủ giới hạn trả lời hôm nay"); save(s); return; }
      await xuLy(s, { bai, bl }, baoZalo);
    }
  }

  // 2) Trả lời bù: mỗi lượt 1 câu, ban ngày, có giới hạn riêng.
  const gio = Number(new Date().toLocaleString("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", hour12: false }));
  if (s.choBu?.length && gio >= 8 && gio < 21 && s.demBu < BU_MOI_NGAY && s.dem < TOI_DA_NGAY) {
    const muc = s.choBu[0];
    const kq = await xuLy(s, { ...muc, cu: true }, baoZalo);
    // AI bận / hết lượt miễn phí: giữ nguyên hàng đợi, có lượt lại thì làm tiếp.
    if (kq !== "ai_loi") s.choBu.shift();
    // Đăng lỗi (bình luận đã bị xoá...) thì đẩy xuống cuối, quá 3 lần thì bỏ.
    if (kq === "loi" && (muc.lan = (muc.lan || 0) + 1) < 3) s.choBu.push(muc);
    if (!s.choBu.length) log("FB: đã trả lời bù xong bình luận cũ.");
  }
  save(s);
}

// Xem thử: AI sẽ trả lời gì cho các bình luận cũ đang chờ. Không đăng, không ghi trạng thái.
async function xemThu() {
  const { cho, daThay, loi, cuaTrang, khongTen } = await gomBinhLuanCu();
  const ketQua = [], nho = {};
  for (const { bai, bl } of cho.slice(0, Number(process.env.FB_THU_TOI_DA || 15))) {
    try { const k = await viet({ bai, bl, ganDay: nho.cauGan }); if (k.tra_loi) nhoCau(nho, k.noi_dung); ketQua.push({ bl: bl.message, ten: bl.from?.name, ...k }); } catch (e) { log("FB: AI lỗi:", e.message); }
  }
  return { ketQua, tong: cho.length, loi, dem: `Đọc được ${daThay.length} bình luận: ${cuaTrang} của trang, ${khongTen} không rõ người viết.` };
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

export const trangThai = () => { const s = load(); return { bat: fbBat(), khoa_rieng: !!process.env.FB_GEMINI_API_KEY, hom_nay: s.dem, da_xem: Object.keys(s.daXem).length, cho_tra_bu: s.choBu?.length || 0 }; };

// Chạy tay: node --env-file=.env fb-binh-luan.mjs --thu  (xem AI sẽ trả lời gì, không đăng)
if (process.argv[1]?.endsWith("fb-binh-luan.mjs")) {
  if (!process.argv.includes("--thu")) { console.log("Dùng: npm run fb-thu (chỉ xem thử, không đăng). Bot tự chạy phần này trong bot.mjs."); process.exit(1); }
  const { ketQua, tong, loi, dem } = await xemThu();
  for (const k of ketQua) console.log(`\n• ${k.ten || "?"}: ${k.bl}\n  → [${k.loai}${k.khach_quan_tam ? ", QUAN TÂM" : ""}] ${k.tra_loi ? k.noi_dung : "(không trả lời)"}`);
  console.log(`\nXem thử ${ketQua.length}/${tong} bình luận cũ (${BU_NGAY} ngày) chưa được trả lời.${loi ? ` ${loi} bài không đọc được.` : ""}\n${dem}`);
  process.exit(0);
}
