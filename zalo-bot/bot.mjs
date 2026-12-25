// Bot Zalo nhóm nội bộ Opus Land — trợ lý như một nhân viên trong nhóm.
// - Ai tag bot, hoặc trả lời (reply) vào tin của bot → bot trả lời (tra mạng khi cần, đọc được ảnh).
// - "@bot đăng ký nhận thông báo" trong một nhóm → nhóm đó nhận thông báo video mới.
// - POST http://<ip>:PORT/thong-bao (header x-token) → gửi thông báo vào các nhóm đã đăng ký.
import { Zalo, ThreadType } from "zca-js";
import { imageSizeFromFile } from "image-size/fromFile";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { batDau as fbBatDau, trangThai as fbTrangThai } from "./fb-binh-luan.mjs";
import { batDau as ttBatDau, trangThai as ttTrangThai } from "./tiktok-binh-luan.mjs";
import { answer, canAnswer, PROVIDER, BOT_NAME, log, addNote, forgetLastNote, ANH_DIR, slug, KT_DIR, reloadKnowledge } from "./tro-ly.mjs";

const PORT = Number(process.env.PORT || 80);
const NOTIFY_TOKEN = process.env.NOTIFY_TOKEN || "";
const CONFIG_FILE = "data/config.json";

/* ---------- cấu hình lưu trên máy ---------- */
const loadConfig = () => { try { return JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8")); } catch { return { notifyGroups: [] }; } };
const saveConfig = (c) => { fs.mkdirSync("data", { recursive: true }); fs.writeFileSync(CONFIG_FILE, JSON.stringify(c, null, 2)); };
let config = loadConfig();

/* ---------- Zalo ---------- */
if (!fs.existsSync("data/credentials.json")) {
  console.error("Chưa đăng nhập. Chạy: npm run dang-nhap");
  process.exit(1);
}
const zalo = new Zalo({
  selfListen: false,
  logging: false,
  imageMetadataGetter: async (p) => { const d = await imageSizeFromFile(p); return { width: d.width, height: d.height, size: fs.statSync(p).size }; },
});
const api = await zalo.login(JSON.parse(fs.readFileSync("data/credentials.json", "utf8")));
const ME = String(api.getOwnId());
log(`Đã đăng nhập Zalo, ID bot: ${ME}. Trả lời câu hỏi: ${canAnswer ? PROVIDER : "tắt"}`);

const history = new Map();   // threadId → ["Tên: nội dung"]
const lastImage = new Map(); // `${threadId}:${uid}` → {url, ts}
const remember = (threadId, line) => {
  const h = history.get(threadId) || [];
  h.push(line.slice(0, 500)); if (h.length > 30) h.shift(); history.set(threadId, h);
};

const isPhoto = (m) => m.data.msgType === "chat.photo" && typeof m.data.content === "object";
const textOf = (m) => (typeof m.data.content === "string" ? m.data.content : isPhoto(m) ? String(m.data.content.title || "") : "");
const stripMentions = (text, mentions = []) => {
  let out = text;
  [...mentions].sort((a, b) => b.pos - a.pos).forEach((mm) => { out = out.slice(0, mm.pos) + out.slice(mm.pos + mm.len); });
  return out.trim();
};
// Ảnh trong tin được trả lời (quote), nếu có.
const quotedImage = (m) => {
  try { const a = JSON.parse(m.data.quote?.attach || "{}"); return a.hdUrl || a.href || a.oriUrl || null; } catch { return null; }
};
async function download(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`tải ảnh ${r.status}`);
  const data = Buffer.from(await r.arrayBuffer());
  if (data.length > 15e6) throw new Error("ảnh quá lớn");
  const ct = r.headers.get("content-type") || "";
  return { mime: ct.startsWith("image/") ? ct.split(";")[0] : "image/jpeg", data };
}
const reply = async (m, msg, files = []) => {
  remember(m.threadId, `${BOT_NAME} (em): ${msg}${files.length ? " [kèm ảnh]" : ""}`);
  const keep = files.filter((f) => f.keep).map((f) => f.path);
  files = files.map((f) => (typeof f === "string" ? f : f.path));
  try {
    return await api.sendMessage({ msg, quote: m.data, ...(files.length ? { attachments: files } : {}) }, m.threadId, m.type);
  } catch (e) {
    if (!files.length) throw e;
    log("Gửi ảnh lỗi:", e?.message || e);
    return api.sendMessage({ msg: `${msg}\n(Em tạo được bảng nhưng gửi ảnh bị lỗi, anh nhắn lại giúp em nhé.)`, quote: m.data }, m.threadId, m.type);
  } finally {
    for (const f of files) if (!keep.includes(f)) fs.rm(f, { force: true }, () => {});
  }
};

api.listener.on("message", async (m) => {
  try {
    if (m.isSelf || m.type !== ThreadType.Group) return;
    const who = m.data.dName || "Ai đó";
    const raw = textOf(m);
    const key = `${m.threadId}:${m.data.uidFrom}`;
    if (isPhoto(m)) lastImage.set(key, { url: m.data.content.hdUrl || m.data.content.href, ts: Date.now() });
    if (!raw && !isPhoto(m)) return;
    const recent = (history.get(m.threadId) || []).slice(-12);
    remember(m.threadId, `${who}: ${isPhoto(m) ? "[gửi ảnh] " : ""}${raw}`);

    const tagged = (m.data.mentions || []).some((x) => String(x.uid) === ME);
    const repliedToMe = String(m.data.quote?.ownerId || "") === ME;
    if (!tagged && !repliedToMe) return;
    const q = stripMentions(raw, m.data.mentions);
    const qn = q.toLowerCase().normalize("NFC");
    log(`Nhóm ${m.threadId}, ${who} (${m.data.uidFrom})${tagged ? " tag" : " trả lời"}: ${q}`);

    if (qn.includes("đăng ký nhận thông báo")) {
      if (!config.notifyGroups.includes(m.threadId)) { config.notifyGroups.push(m.threadId); saveConfig(config); }
      return reply(m, "Đã đăng ký. Nhóm này sẽ nhận thông báo mỗi khi có video mới ạ.");
    }
    if (qn.includes("hủy nhận thông báo") || qn.includes("huỷ nhận thông báo")) {
      config.notifyGroups = config.notifyGroups.filter((g) => g !== m.threadId); saveConfig(config);
      return reply(m, "Đã huỷ nhận thông báo cho nhóm này ạ.");
    }
    // Quyền dạy bot: chỉ chủ bot (người đầu tiên nhắn "nhận quyền dạy bot"; ghi trong data/config.json).
    const isOwner = config.owner && String(m.data.uidFrom) === String(config.owner);
    if (/^nhận quyền dạy bot/i.test(qn)) {
      if (!config.owner) { config.owner = String(m.data.uidFrom); config.ownerName = who; saveConfig(config); return reply(m, `Dạ từ giờ chỉ anh ${who} dạy được em ạ.`); }
      return reply(m, isOwner ? "Dạ anh đang là người dạy em rồi ạ." : `Dạ quyền dạy em thuộc về anh ${config.ownerName || "chủ bot"} rồi ạ.`);
    }
    const isTeach = /^(ghi nhớ|ghi nho|nhớ giúp|nhớ nè)(?=[\s:：,-]|$)/i.test(q) || /^(quên|xoá|xóa) (ghi nhớ|điều) /i.test(qn);
    if (isTeach && !isOwner) {
      return reply(m, config.owner ? `Dạ chỉ anh ${config.ownerName || "chủ bot"} mới dạy được em ạ.` : `Dạ chưa ai có quyền dạy em. Chủ bot nhắn "nhận quyền dạy bot" trước nhé.`);
    }
    const note = q.match(/^(ghi nhớ|ghi nho|nhớ giúp|nhớ nè)\s*[:：,-]?\s*([\s\S]+)/i);
    if (note && note[2].trim().length > 3) {
      addNote(who, note[2]);
      return reply(m, "Dạ em nhớ rồi ạ.");
    }
    if (/^(quên|xoá|xóa) (ghi nhớ|điều) (vừa rồi|mới nhất|cuối)/i.test(qn)) {
      const gone = forgetLastNote();
      return reply(m, gone ? `Dạ em đã quên: ${gone.replace(/^- \([^)]*\) /, "")}` : "Dạ em chưa ghi nhớ gì ạ.");
    }
    const luu = q.match(/^(lưu|luu) ảnh dự án\s+(.+)/i);
    if (luu) {
      if (!isOwner) return reply(m, `Dạ chỉ anh ${config.ownerName || "chủ bot"} mới lưu ảnh dự án được ạ.`);
      const li0 = lastImage.get(key);
      const u = quotedImage(m) || (li0 && Date.now() - li0.ts < 600000 ? li0.url : null);
      if (!u) return reply(m, "Dạ anh gửi ảnh vào nhóm trước (hoặc trả lời vào ảnh) rồi nhắn lệnh này giúp em ạ.");
      try {
        const im = await download(u);
        const d = path.join(ANH_DIR, slug(luu[2]));
        fs.mkdirSync(d, { recursive: true });
        fs.writeFileSync(path.join(d, `${Date.now()}.${im.mime.includes("png") ? "png" : "jpg"}`), im.data);
        lastImage.delete(key);
        return reply(m, `Dạ em lưu ảnh cho dự án ${luu[2].trim()} rồi (có ${fs.readdirSync(d).length} ảnh). Ai hỏi ảnh dự án này em gửi ảnh anh lưu.`);
      } catch (e) { return reply(m, `Dạ em chưa lưu được ảnh: ${e?.message || e}`); }
    }
    if (/^(việc|viec) chưa làm được/i.test(qn)) {
      if (!isOwner) return reply(m, `Dạ mục này chỉ anh ${config.ownerName || "chủ bot"} xem được ạ.`);
      let t = ""; try { t = fs.readFileSync("data/chua-lam-duoc.md", "utf8").trim(); } catch {}
      return reply(m, t ? `Dạ các việc em chưa làm được gần đây:\n${t.split("\n").slice(-15).join("\n")}` : "Dạ chưa có việc nào em từ chối ạ.");
    }
    if (qn === "help" || qn === "hướng dẫn") {
      return reply(m, `Em là ${BOT_NAME}, trợ lý của nhóm mình. Mọi người tag em hoặc trả lời vào tin của em để hỏi bất cứ gì: dự án, pháp lý, vay vốn, tin tức (em tự tra mạng), nhờ soạn tin cho khách... Gửi ảnh rồi tag em là em đọc ảnh giúp; gửi ảnh mặt bằng rồi tag em "đánh dấu căn 09" là em khoanh căn đó.\nLệnh:\n- "ghi nhớ: <thông tin>" để dạy em điều mới (chỉ chủ bot)\n- gửi ảnh rồi tag em "lưu ảnh dự án <tên>" để em lưu ảnh phối cảnh (chỉ chủ bot)\n- "quên điều vừa rồi" để xoá ghi nhớ mới nhất (chỉ chủ bot)\n- "việc chưa làm được" để xem những yêu cầu em chưa làm được (chỉ chủ bot)\n- "đăng ký nhận thông báo" để nhóm nhận video mới mỗi ngày`);
    }
    if (!canAnswer) return reply(m, "Em chưa được bật chức năng trả lời câu hỏi ạ.");

    // Ảnh: ảnh trong chính tin này, ảnh trong tin được trả lời, hoặc ảnh người này vừa gửi trong 10 phút.
    let image = null;
    const li = lastImage.get(key);
    const imgUrl = isPhoto(m) ? lastImage.get(key).url : quotedImage(m) || (li && Date.now() - li.ts < 600000 ? li.url : null);
    if (imgUrl) {
      try { image = await download(imgUrl); lastImage.delete(key); } catch (e) { log("Không tải được ảnh:", e?.message || e); }
    }
    if (!q && !image) return reply(m, `Dạ ${who} gọi em ạ? Cần gì cứ hỏi em nhé.`);
    try { await api.sendTypingEvent(m.threadId, m.type); } catch {}
    const res = await answer({ who, question: q, recent, image });
    await reply(m, res.text, res.files);
  } catch (e) {
    log("Lỗi xử lý tin nhắn:", e?.message || e);
  }
});

api.listener.on("connected", () => log("Đã kết nối nghe tin nhắn"));
api.listener.on("closed", (code, reason) => {
  log(`Mất kết nối Zalo (${code}) ${reason || ""}`);
  // 3000: đang mở Zalo Web ở nơi khác; thoát để systemd khởi động lại sau.
  process.exit(1);
});
api.listener.on("error", (e) => log("Lỗi listener:", e?.message || e));
api.listener.start({ retryOnClose: true });

/* ---------- cổng nhận thông báo ---------- */
async function notifyAll({ text, image, imageBase64 }) {
  let imgPath = null;
  if (imageBase64) {
    const data = Buffer.from(imageBase64, "base64");
    imgPath = `data/thong-bao.${data[0] === 0x89 ? "png" : "jpg"}`;
    fs.writeFileSync(imgPath, data);
  } else if (image) {
    const r = await fetch(image);
    if (r.ok) {
      const ext = (r.headers.get("content-type") || "").includes("png") ? "png" : "jpg";
      imgPath = `data/thong-bao.${ext}`;
      fs.writeFileSync(imgPath, Buffer.from(await r.arrayBuffer()));
    }
  }
  const sent = [];
  for (const g of config.notifyGroups) {
    await api.sendMessage({ msg: text, ...(imgPath ? { attachments: [imgPath] } : {}) }, g, ThreadType.Group);
    sent.push(g);
  }
  return sent;
}

http.createServer(async (req, res) => {
  const send = (code, obj) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };
  try {
    if (req.method === "GET" && req.url === "/suc-khoe") return send(200, { ok: true, bot: ME, nhom: config.notifyGroups.length, fb_binh_luan: fbTrangThai(), tiktok_binh_luan: ttTrangThai() });
    if (req.url === "/kien-thuc" && ["GET", "POST"].includes(req.method)) {
      // Kiến thức riêng (bảng giá, chính sách): chỉ lưu trên VPS ở data/kien-thuc/, không lên git.
      if (!NOTIFY_TOKEN || req.headers["x-token"] !== NOTIFY_TOKEN) return send(401, { ok: false, loi: "sai token" });
      fs.mkdirSync(KT_DIR, { recursive: true });
      if (req.method === "GET") return send(200, { ok: true, tep: fs.readdirSync(KT_DIR).filter((f) => /\.(md|json)$/.test(f)).map((f) => ({ ten: f, byte: fs.statSync(path.join(KT_DIR, f)).size })) });
      let body = ""; for await (const c of req) { body += c; if (body.length > 2e6) return send(413, { ok: false }); }
      const { ten, noi_dung } = JSON.parse(body || "{}");
      const laJson = /\.json$/i.test(String(ten || ""));
      const base = slug(String(ten || "").replace(/\.(json|md)$/i, ""));
      if (!base) return send(400, { ok: false, loi: "thiếu tên" });
      const f = path.join(KT_DIR, `${base}.${laJson ? "json" : "md"}`);
      if (laJson && noi_dung) { try { JSON.parse(noi_dung); } catch { return send(400, { ok: false, loi: "JSON sai" }); } }
      if (!noi_dung) { fs.rmSync(f, { force: true }); reloadKnowledge(); return send(200, { ok: true, da_xoa: path.basename(f) }); }
      fs.writeFileSync(f, String(noi_dung));
      reloadKnowledge();
      log(`Đã nạp kiến thức ${path.basename(f)} (${Buffer.byteLength(noi_dung)} byte)`);
      return send(200, { ok: true, tep: path.basename(f) });
    }
    if (req.method !== "POST" || req.url !== "/thong-bao") return send(404, { ok: false });
    if (!NOTIFY_TOKEN || req.headers["x-token"] !== NOTIFY_TOKEN) return send(401, { ok: false, loi: "sai token" });
    let body = ""; for await (const c of req) { body += c; if (body.length > 8e6) return send(413, { ok: false }); }
    const data = JSON.parse(body || "{}");
    if (!data.text) return send(400, { ok: false, loi: "thiếu text" });
    if (!config.notifyGroups.length) return send(409, { ok: false, loi: "chưa có nhóm nào đăng ký nhận thông báo" });
    const sent = await notifyAll(data);
    log(`Đã gửi thông báo tới ${sent.length} nhóm`);
    send(200, { ok: true, nhom: sent.length });
  } catch (e) {
    log("Lỗi /thong-bao:", e?.message || e);
    send(500, { ok: false, loi: String(e?.message || e) });
  }
}).listen(PORT, () => log(`Cổng thông báo đang mở ở :${PORT}`));

/* ---------- trả lời bình luận Facebook, TikTok ---------- */
// Khách hỏi mua / xin giá → báo vào các nhóm Zalo đã đăng ký nhận thông báo.
const baoNhom = (text) => (config.notifyGroups.length ? notifyAll({ text }) : null);
fbBatDau(baoNhom);
ttBatDau(baoNhom);
