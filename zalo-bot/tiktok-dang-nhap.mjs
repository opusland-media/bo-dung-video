// Đăng nhập kênh TikTok cho bot (một lần mỗi năm). Chạy trên VPS: npm run tiktok-dang-nhap
// Mở đường link trên điện thoại/máy tính đang đăng nhập đúng kênh → bấm đồng ý → trình duyệt báo "không vào được trang localhost"
// là ĐÚNG, chép nguyên địa chỉ trang đó dán lại vào đây. Không in mã ra màn hình.
import crypto from "node:crypto";
import readline from "node:readline/promises";
import { MAY_CHU, OAUTH, docMa, ghiMa, goiMa, xinMa, goi, dsCongCu } from "./tiktok-api.mjs";

const VE = "http://localhost:8765/callback";
const b64 = (b) => b.toString("base64url");
try {
  let client_id = docMa()?.client_id;
  if (!client_id) {
    const r = await fetch(`${OAUTH}/register`, {
      method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(30000),
      body: JSON.stringify({ client_name: "Tro ly binh luan", redirect_uris: [VE], token_endpoint_auth_method: "none", grant_types: ["authorization_code", "refresh_token"], response_types: ["code"] }),
    });
    client_id = (await r.json()).client_id;
    if (!client_id) throw new Error(`TikTok không cho đăng ký ứng dụng (HTTP ${r.status})`);
  }
  const verifier = b64(crypto.randomBytes(48)), state = b64(crypto.randomBytes(16));
  const link = `${OAUTH}/authorize?${new URLSearchParams({
    response_type: "code", resource: MAY_CHU, client_id, redirect_uri: VE, state,
    code_challenge: b64(crypto.createHash("sha256").update(verifier).digest()), code_challenge_method: "S256",
  })}`;
  console.log(`\n1) Mở link này ở trình duyệt đang đăng nhập ĐÚNG kênh TikTok, bấm đồng ý:\n\n${link}\n\n2) Trình duyệt sẽ báo không vào được trang (localhost). Đúng rồi, chép NGUYÊN địa chỉ trên thanh địa chỉ.\n`);
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const dan = (await rl.question("3) Dán địa chỉ vào đây rồi Enter: ")).trim(); rl.close();
  const q = new URL(dan).searchParams;
  if (q.get("error")) throw new Error(`TikTok báo: ${q.get("error")} ${q.get("error_description") || ""}`);
  if (!q.get("code")) throw new Error("địa chỉ không có mã, hãy chép đủ cả địa chỉ");
  // TikTok có thể không trả lại state; nếu có trả thì phải khớp.
  if (q.get("state") && q.get("state") !== state) throw new Error("địa chỉ này của lần đăng nhập khác, hãy chạy lại từ đầu");
  const j = await xinMa({ grant_type: "authorization_code", code: q.get("code"), code_verifier: verifier, redirect_uri: VE, client_id });
  ghiMa(goiMa(client_id, j));
  const quyen = String(j.scope || "").split(/[\s,]+/);
  const thieu = ["video.list", "comment.list", "comment.list.manage"].filter((x) => j.scope && !quyen.includes(x));
  if (thieu.length) console.log("⚠️ Thiếu quyền:", thieu.join(", "), "→ chạy lại và bật đủ quyền khi TikTok hỏi.");
  try {
    if ((await dsCongCu()).account_user_get) {
      const t = await goi("account_user_get", { fields: ["username", "display_name"] });
      console.log(`Kênh: ${t.display_name || "?"} (@${t.username || "?"}). Sai kênh thì chạy lại lệnh này.`);
    }
  } catch (e) { console.log("Chưa đọc được tên kênh:", e.message); }
  console.log("Đã lưu đăng nhập. Tiếp theo chạy thử (không đăng gì): npm run tiktok-thu");
  process.exit(0);
} catch (e) { console.error("Lỗi:", e.message); process.exit(1); }
