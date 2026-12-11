import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, existsSync, writeFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { Store, MAX_CHANNELS } = require("../dist/test/db.js");
const WASM = path.join(path.dirname(require.resolve("sql.js")), "sql-wasm.wasm");

const tmp = () => path.join(mkdtempSync(path.join(tmpdir(), "olm-")), "data.sqlite");

test("seed + CRUD + persist", async () => {
  const f = tmp();
  const s = await Store.open(f, WASM);
  assert.equal(s.list("scripts").length, 1);
  assert.equal(s.list("sections").length, 6);
  const st = s.create("staff", { name: "Lan", phone: "0900000000" });
  const ch = s.create("channels", { name: "Kênh A", nickname: "kenha", staffId: st.id, hack: "x" });
  assert.equal(ch.staffId, st.id);
  assert.equal(ch.status, "active");
  s.update("channels", ch.id, { note: "ghi chú" });
  const s2 = await Store.open(f, WASM);
  assert.equal(s2.get("channels", ch.id).note, "ghi chú");
});

test("giới hạn 20 kênh", async () => {
  const s = await Store.open(null, WASM);
  for (let i = 0; i < MAX_CHANNELS; i++) s.create("channels", { name: `K${i}` });
  assert.throws(() => s.create("channels", { name: "K21" }), /20 kênh/);
  assert.throws(() => (s.list("users")), /không hợp lệ/);
});

test("phiên live, câu hỏi, khách, báo cáo, xóa dây chuyền", async () => {
  const s = await Store.open(null, WASM);
  const ch = s.create("channels", { name: "Kênh B" });
  const ss = s.create("sessions", { channelId: ch.id, title: "Live Ava Center tối", url: "https://www.tiktok.com/@x/live" });
  assert.equal(ss.status, "planned");
  const live = s.startSession(ss.id);
  assert.equal(live.status, "live"); assert.ok(live.startedAt);
  assert.equal(s.stats().liveNow, 1);
  s.create("leads", { sessionId: ss.id, name: "Anh Nam", phone: "0912 <b>" });
  assert.throws(() => s.create("leads", { sessionId: ss.id }), /tên hoặc số/);
  s.create("questions", { sessionId: ss.id, customer: "Chị Mai", content: "Giá bao nhiêu?" });
  const ended = s.endSession(ss.id);
  assert.equal(ended.status, "ended"); assert.ok(ended.endedAt);
  assert.throws(() => s.startSession(ss.id), /đã kết thúc/);
  const st = s.stats();
  assert.equal(st.liveNow, 0); assert.equal(st.leadsTotal, 1);
  assert.equal(st.recentSessions[0].leads, 1); assert.equal(st.recentSessions[0].channelName, "Kênh B");
  const r = s.report(ss.id);
  assert.match(r.filename, /^bao-cao-live_\d{4}-\d\d-\d\d_live-ava-center-toi\.html$/);
  assert.match(r.html, /Anh Nam/); assert.match(r.html, /0912 &lt;b&gt;/); assert.doesNotMatch(r.html, /<b>"/);
  s.remove("sessions", ss.id);
  assert.equal(s.list("leads").length, 0);
  s.remove("channels", ch.id);
});

test("file hỏng thì giữ bản lỗi và tạo mới", async () => {
  const f = tmp();
  writeFileSync(f, "khong phai sqlite");
  const s = await Store.open(f, WASM);
  assert.equal(s.list("scripts").length, 1);
  assert.ok(readdirSync(path.dirname(f)).some((n) => n.includes(".corrupt-")));
  assert.ok(existsSync(f));
});
