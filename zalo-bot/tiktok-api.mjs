// Nối với TikTok qua "TikTok Social MCP Server" (cổng chính thức, không cần xin duyệt ứng dụng).
// Tài liệu: https://business-api.tiktok.com/portal/docs/tiktok-social-mcp-server/v1.3
// Mã đăng nhập lưu ở data/tiktok-token.json (chỉ trên VPS, không lên git): mã truy cập sống 24 giờ, tự đổi mã mới;
// mã gia hạn sống 1 năm, hết hạn thì chạy lại: npm run tiktok-dang-nhap
import fs from "node:fs";

export const MAY_CHU = process.env.TIKTOK_MCP_URL || "https://business-api.tiktok.com/open_mcp/tt-ads-mcp-organic-social";
export const OAUTH = `${MAY_CHU}/oauth/tiktok`;
const FILE = "data/tiktok-token.json";

export const docMa = () => { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch { return null; } };
export function ghiMa(m) {
  fs.mkdirSync("data", { recursive: true });
  fs.writeFileSync(`${FILE}.tam`, JSON.stringify(m), { mode: 0o600 });
  fs.renameSync(`${FILE}.tam`, FILE); // ghi xong mới thay, để tắt máy giữa chừng không mất mã
}

// loai: "dang_nhap" (phải đăng nhập lại) | "tu_choi" (TikTok từ chối rõ ràng) | "khong_ro" (rớt mạng, không biết đã đăng chưa)
export class LoiTikTok extends Error { constructor(loai, msg) { super(msg); this.loai = loai; } }

export async function xinMa(thamSo) {
  let r, j;
  try {
    r = await fetch(`${OAUTH}/token`, { method: "POST", body: new URLSearchParams(thamSo), signal: AbortSignal.timeout(30000) });
    j = await r.json();
  } catch (e) { throw new LoiTikTok("khong_ro", `không gọi được TikTok: ${e?.message || e}`); }
  if (!j.access_token) {
    const loi = `${r.status} ${j.error || j.code || ""} ${j.error_description || j.message || ""}`.trim();
    throw new LoiTikTok(r.status >= 400 && r.status < 500 && r.status !== 429 ? "dang_nhap" : "khong_ro", loi);
  }
  return j;
}

export const goiMa = (client_id, j, cu = {}) => ({
  ...cu, client_id, access_token: j.access_token, refresh_token: j.refresh_token || cu.refresh_token,
  het_han: Date.now() + (j.expires_in || 86400) * 1000,
  gia_han_het: j.refresh_token_expires_in ? Date.now() + j.refresh_token_expires_in * 1000 : cu.gia_han_het,
  ...(j.open_id ? { business_id: j.open_id } : {}),
});

async function maTruyCap(epDoi = false) {
  const m = docMa();
  if (!m) throw new LoiTikTok("dang_nhap", "chưa đăng nhập TikTok (npm run tiktok-dang-nhap)");
  if (!epDoi && m.het_han - Date.now() > 10 * 60000) return m;
  const moi = goiMa(m.client_id, await xinMa({ grant_type: "refresh_token", refresh_token: m.refresh_token, client_id: m.client_id }), m);
  ghiMa(moi);
  return moi;
}

// Máy chủ có thể trả JSON thường hoặc dạng "event: ... data: {...}".
function tachJson(t) {
  if (/^\s*\{/.test(t)) return JSON.parse(t);
  const ds = t.split(/\r?\n/).filter((x) => x.startsWith("data:")).map((x) => JSON.parse(x.slice(5)));
  return ds.find((x) => x.result || x.error) || ds.at(-1);
}

let soGoi = 0;
async function rpc(method, params) {
  for (let lan = 0; ; lan++) {
    const m = await maTruyCap(lan > 0);
    let r, t;
    try {
      r = await fetch(MAY_CHU, {
        method: "POST", signal: AbortSignal.timeout(40000),
        headers: { authorization: `Bearer ${m.access_token}`, "content-type": "application/json", accept: "application/json, text/event-stream" },
        body: JSON.stringify({ jsonrpc: "2.0", id: ++soGoi, method, params }),
      });
      t = await r.text();
    } catch (e) { throw new LoiTikTok("khong_ro", `${method}: ${e?.message || e}`); }
    if (r.status === 401) { if (lan === 0) continue; throw new LoiTikTok("dang_nhap", "TikTok không nhận mã đăng nhập"); }
    if (!r.ok) throw new LoiTikTok(r.status < 500 ? "tu_choi" : "khong_ro", `${method}: HTTP ${r.status} ${t.slice(0, 200)}`);
    let j; try { j = tachJson(t); } catch { /* xử lý ngay dưới */ }
    if (!j) throw new LoiTikTok("khong_ro", `${method}: không đọc được kết quả`);
    if (j.error) throw new LoiTikTok("tu_choi", `${method}: ${j.error.code} ${j.error.message}`);
    return j.result;
  }
}

let congCu = null;
export async function dsCongCu() {
  if (!congCu) {
    const ds = []; let cursor;
    do { const k = await rpc("tools/list", cursor ? { cursor } : {}); ds.push(...(k.tools || [])); cursor = k.nextCursor; } while (cursor);
    congCu = Object.fromEntries(ds.map((x) => [x.name, x.inputSchema || {}]));
  }
  return congCu;
}

// Gọi một công cụ. Chỉ gửi những tham số mà công cụ có khai báo; business_id tự điền khi cần.
export async function goi(ten, thamSo = {}) {
  const lk = (await dsCongCu())[ten];
  if (!lk) throw new LoiTikTok("tu_choi", `tài khoản này không có công cụ ${ten}`);
  const co = lk.properties || {};
  const day = { ...thamSo };
  if (co.business_id && !day.business_id) {
    const id = process.env.TIKTOK_BUSINESS_ID || docMa()?.business_id;
    if (id) day.business_id = id;
  }
  const gui = Object.fromEntries(Object.entries(day).filter(([k, v]) => v !== undefined && (co[k] || !Object.keys(co).length)));
  const thieu = (lk.required || []).filter((k) => gui[k] === undefined);
  if (thieu.length) throw new LoiTikTok("tu_choi", `${ten}: thiếu ${thieu.join(", ")}`);
  const k = await rpc("tools/call", { name: ten, arguments: gui });
  const chu = (k.content || []).filter((c) => c.type === "text").map((c) => c.text).join("");
  let j; try { j = k.structuredContent || JSON.parse(chu); } catch { throw new LoiTikTok(k.isError ? "tu_choi" : "khong_ro", `${ten}: ${chu.slice(0, 200)}`); }
  if (k.isError || (j.code !== undefined && j.code !== 0)) {
    const code = Number(j.code);
    throw new LoiTikTok(code >= 50000 ? "khong_ro" : "tu_choi", `${ten}: ${j.code} ${String(j.message || chu).slice(0, 200)}`);
  }
  return j.data ?? j;
}
