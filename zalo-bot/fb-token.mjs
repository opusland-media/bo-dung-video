// Lấy mã trang Facebook (Page token KHÔNG hết hạn) có quyền trả lời bình luận, ghi thẳng vào .env.
// Chạy trên VPS: npm run fb-token  → dán "Khoá bí mật ứng dụng" và "mã người dùng" từ Graph API Explorer.
// Không in mã ra màn hình, không lưu khoá bí mật ứng dụng.
import fs from "node:fs";
import readline from "node:readline";

const G = "https://graph.facebook.com/v21.0";
const APP_ID = process.env.FB_APP_ID || "953891310865362";
const PAGE = process.env.FB_PAGE_ID || "154488524414527";
const CAN = ["pages_manage_engagement", "pages_read_user_content", "pages_read_engagement", "pages_manage_posts"];

function hoiAn(cau) {
  return new Promise((res) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => { if (s.startsWith(cau)) rl.output.write(cau); else rl.output.write("*"); };
    rl.question(cau, (v) => { rl.close(); process.stdout.write("\n"); res(v.trim()); });
  });
}
const get = async (path, params) => {
  const j = await (await fetch(`${G}/${path}?${new URLSearchParams(params)}`)).json();
  if (j.error) throw new Error(`${j.error.code}: ${j.error.message}`);
  return j;
};

const secret = await hoiAn("Khoá bí mật ứng dụng (App secret): ");
const ngan = await hoiAn("Mã người dùng từ Graph API Explorer: ");
try {
  const dai = (await get("oauth/access_token", { grant_type: "fb_exchange_token", client_id: APP_ID, client_secret: secret, fb_exchange_token: ngan })).access_token;
  const trang = (await get("me/accounts", { fields: "id,name,access_token", limit: "100", access_token: dai })).data.find((p) => p.id === PAGE);
  if (!trang) throw new Error(`Tài khoản này không quản lý trang ${PAGE}`);
  const d = (await get("debug_token", { input_token: trang.access_token, access_token: `${APP_ID}|${secret}` })).data;
  const thieu = CAN.filter((q) => !(d.scopes || []).includes(q));
  console.log(`Trang: ${trang.name}. Hết hạn: ${d.expires_at ? new Date(d.expires_at * 1000).toLocaleString("vi-VN") : "không bao giờ"}.`);
  if (thieu.length) { console.log("THIẾU quyền:", thieu.join(", "), "→ chọn thêm các quyền này trong Graph API Explorer rồi chạy lại."); process.exit(1); }
  let env = fs.existsSync(".env") ? fs.readFileSync(".env", "utf8") : "";
  const dat = (k, v) => { env = new RegExp(`^${k}=.*$`, "m").test(env) ? env.replace(new RegExp(`^${k}=.*$`, "m"), `${k}=${v}`) : `${env.replace(/\n?$/, "\n")}${k}=${v}\n`; };
  dat("FB_PAGE_ID", PAGE); dat("FB_PAGE_TOKEN", trang.access_token); dat("FB_TRA_LOI", "1");
  fs.writeFileSync(".env", env); fs.chmodSync(".env", 0o600);
  console.log("Đã ghi mã trang vào .env (đủ quyền). Giờ chạy: systemctl restart zalo-bot");
} catch (e) {
  console.log("Lỗi:", String(e.message).replaceAll(secret, "***").replaceAll(ngan, "***"));
  process.exit(1);
}
