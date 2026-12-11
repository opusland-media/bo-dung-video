import initSqlJs, { type Database, type SqlValue } from "sql.js";
import { existsSync, readFileSync, renameSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import type { DashboardStats, LiveSession, Table } from "../shared/types";

export const MAX_CHANNELS = 20;

/** Cột được phép ghi cho từng bảng (chặn tên cột lạ từ giao diện). */
const COLUMNS: Record<Table, string[]> = {
  staff: ["name", "phone", "note"],
  channels: ["name", "nickname", "staffId", "note", "status"],
  sessions: ["channelId", "title", "url", "status", "plannedAt", "startedAt", "endedAt", "note", "scriptId"],
  scripts: ["title"],
  sections: ["scriptId", "ord", "title", "content", "minutes"],
  answers: ["question", "answer", "tag"],
  questions: ["sessionId", "customer", "content", "answered", "createdAt"],
  leads: ["sessionId", "name", "phone", "need", "note", "createdAt"],
};

const ORDER: Record<Table, string> = {
  staff: "name COLLATE NOCASE",
  channels: "name COLLATE NOCASE",
  sessions: "COALESCE(startedAt, plannedAt, '9999') DESC, id DESC",
  scripts: "title COLLATE NOCASE",
  sections: "ord, id",
  answers: "tag, question COLLATE NOCASE",
  questions: "createdAt DESC, id DESC",
  leads: "createdAt DESC, id DESC",
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS staff (id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS channels (id INTEGER PRIMARY KEY, name TEXT NOT NULL, nickname TEXT NOT NULL DEFAULT '',
  staffId INTEGER REFERENCES staff(id) ON DELETE SET NULL, note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active', createdAt TEXT NOT NULL DEFAULT (datetime('now','localtime')));
CREATE TABLE IF NOT EXISTS scripts (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sections (id INTEGER PRIMARY KEY, scriptId INTEGER NOT NULL REFERENCES scripts(id) ON DELETE CASCADE,
  ord INTEGER NOT NULL DEFAULT 0, title TEXT NOT NULL DEFAULT '', content TEXT NOT NULL DEFAULT '', minutes INTEGER NOT NULL DEFAULT 5);
CREATE TABLE IF NOT EXISTS sessions (id INTEGER PRIMARY KEY, channelId INTEGER REFERENCES channels(id) ON DELETE SET NULL,
  title TEXT NOT NULL DEFAULT '', url TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'planned',
  plannedAt TEXT, startedAt TEXT, endedAt TEXT, note TEXT NOT NULL DEFAULT '',
  scriptId INTEGER REFERENCES scripts(id) ON DELETE SET NULL);
CREATE TABLE IF NOT EXISTS answers (id INTEGER PRIMARY KEY, question TEXT NOT NULL, answer TEXT NOT NULL DEFAULT '', tag TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS questions (id INTEGER PRIMARY KEY, sessionId INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  customer TEXT NOT NULL DEFAULT '', content TEXT NOT NULL, answered INTEGER NOT NULL DEFAULT 0,
  createdAt TEXT NOT NULL DEFAULT (datetime('now','localtime')));
CREATE TABLE IF NOT EXISTS leads (id INTEGER PRIMARY KEY, sessionId INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '', need TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '',
  createdAt TEXT NOT NULL DEFAULT (datetime('now','localtime')));
`;

/** Giờ địa phương dạng 'YYYY-MM-DD HH:MM:SS' (khớp datetime('now','localtime')). */
export function nowLocal(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export class Store {
  private constructor(private db: Database, private file: string | null) {}

  static async open(file: string | null, wasmPath?: string): Promise<Store> {
    const SQL = await initSqlJs(wasmPath ? { locateFile: () => wasmPath } : undefined);
    let db: Database;
    if (file && existsSync(file)) {
      try {
        db = new SQL.Database(readFileSync(file));
        db.exec("SELECT count(*) FROM sqlite_master");
      } catch {
        // File hỏng: giữ lại bản lỗi để cứu dữ liệu, tạo CSDL mới
        renameSync(file, `${file}.corrupt-${Date.now()}`);
        db = new SQL.Database();
      }
    } else {
      db = new SQL.Database();
    }
    db.exec("PRAGMA foreign_keys = ON;");
    db.exec(SCHEMA);
    const store = new Store(db, file);
    store.seedIfEmpty();
    store.persist();
    return store;
  }

  /** Ghi CSDL ra đĩa an toàn: ghi file tạm rồi đổi tên. */
  persist(): void {
    if (!this.file) return;
    mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    writeFileSync(tmp, Buffer.from(this.db.export()));
    renameSync(tmp, this.file);
    // export() tắt foreign_keys trong sql.js, bật lại
    this.db.exec("PRAGMA foreign_keys = ON;");
  }

  private all<T>(sql: string, params: SqlValue[] = []): T[] {
    const st = this.db.prepare(sql);
    try {
      st.bind(params);
      const out: T[] = [];
      while (st.step()) out.push(st.getAsObject() as T);
      return out;
    } finally {
      st.free();
    }
  }

  private one<T>(sql: string, params: SqlValue[] = []): T | undefined {
    return this.all<T>(sql, params)[0];
  }

  private run(sql: string, params: SqlValue[] = []): void {
    this.db.run(sql, params);
  }

  private check(table: Table): void {
    if (!(table in COLUMNS)) throw new Error(`Bảng không hợp lệ: ${table}`);
  }

  private clean(table: Table, data: Record<string, unknown>): [string[], SqlValue[]] {
    const cols = Object.keys(data).filter((k) => COLUMNS[table].includes(k) && data[k] !== undefined);
    const vals = cols.map((k) => {
      const v = data[k];
      if (typeof v === "boolean") return v ? 1 : 0;
      return v as SqlValue;
    });
    return [cols, vals];
  }

  list<T>(table: Table, where: Record<string, unknown> = {}): T[] {
    this.check(table);
    const [cols, vals] = this.clean(table, where);
    const w = cols.length ? ` WHERE ${cols.map((c) => `${c} = ?`).join(" AND ")}` : "";
    return this.all<T>(`SELECT * FROM ${table}${w} ORDER BY ${ORDER[table]}`, vals);
  }

  get<T>(table: Table, id: number): T {
    this.check(table);
    const row = this.one<T>(`SELECT * FROM ${table} WHERE id = ?`, [id]);
    if (!row) throw new Error(`Không tìm thấy bản ghi #${id}`);
    return row;
  }

  create<T>(table: Table, data: Record<string, unknown>): T {
    this.check(table);
    if (table === "channels") {
      const n = this.one<{ n: number }>("SELECT count(*) AS n FROM channels")!.n;
      if (n >= MAX_CHANNELS) throw new Error(`Đã đủ ${MAX_CHANNELS} kênh. Xóa bớt kênh trước khi thêm mới.`);
      if (!String(data.name ?? "").trim()) throw new Error("Tên kênh không được để trống.");
    }
    if (table === "leads" && !String(data.phone ?? "").trim() && !String(data.name ?? "").trim()) {
      throw new Error("Cần ít nhất tên hoặc số điện thoại khách.");
    }
    const [cols, vals] = this.clean(table, data);
    const sql = cols.length
      ? `INSERT INTO ${table} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`
      : `INSERT INTO ${table} DEFAULT VALUES`;
    this.run(sql, vals);
    const id = this.one<{ id: number }>("SELECT last_insert_rowid() AS id")!.id;
    this.persist();
    return this.get<T>(table, id);
  }

  update<T>(table: Table, id: number, data: Record<string, unknown>): T {
    this.check(table);
    const [cols, vals] = this.clean(table, data);
    if (cols.length) {
      this.run(`UPDATE ${table} SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`, [...vals, id]);
      this.persist();
    }
    return this.get<T>(table, id);
  }

  remove(table: Table, id: number): void {
    this.check(table);
    this.run(`DELETE FROM ${table} WHERE id = ?`, [id]);
    this.persist();
  }

  startSession(id: number): LiveSession {
    const s = this.get<LiveSession>("sessions", id);
    if (s.status === "ended") throw new Error("Phiên đã kết thúc, hãy tạo phiên mới.");
    return this.update<LiveSession>("sessions", id, { status: "live", startedAt: s.startedAt ?? nowLocal() });
  }

  endSession(id: number): LiveSession {
    const s = this.get<LiveSession>("sessions", id);
    return this.update<LiveSession>("sessions", id, { status: "ended", startedAt: s.startedAt ?? nowLocal(), endedAt: nowLocal() });
  }

  stats(): DashboardStats {
    const n = (sql: string) => this.one<{ n: number }>(sql)!.n;
    const week = "datetime('now','localtime','-7 days')";
    return {
      channels: n("SELECT count(*) AS n FROM channels"),
      activeChannels: n("SELECT count(*) AS n FROM channels WHERE status = 'active'"),
      staff: n("SELECT count(*) AS n FROM staff"),
      liveNow: n("SELECT count(*) AS n FROM sessions WHERE status = 'live'"),
      sessionsThisWeek: n(`SELECT count(*) AS n FROM sessions WHERE COALESCE(startedAt, plannedAt) >= ${week}`),
      leadsTotal: n("SELECT count(*) AS n FROM leads"),
      leadsThisWeek: n(`SELECT count(*) AS n FROM leads WHERE createdAt >= ${week}`),
      recentSessions: this.all(
        `SELECT s.*, c.name AS channelName,
           (SELECT count(*) FROM leads l WHERE l.sessionId = s.id) AS leads,
           (SELECT count(*) FROM questions q WHERE q.sessionId = s.id) AS questions
         FROM sessions s LEFT JOIN channels c ON c.id = s.channelId
         ORDER BY CASE s.status WHEN 'live' THEN 0 WHEN 'planned' THEN 1 ELSE 2 END,
                  COALESCE(s.startedAt, s.plannedAt, '9999') DESC, s.id DESC LIMIT 8`,
      ),
    };
  }

  /** Báo cáo sau livestream dạng HTML (mở được bằng trình duyệt, in ra PDF). */
  report(sessionId: number): { filename: string; html: string } {
    const s = this.get<LiveSession>("sessions", sessionId);
    const ch = s.channelId ? this.one<{ name: string; nickname: string; staffName: string | null }>(
      "SELECT c.name, c.nickname, st.name AS staffName FROM channels c LEFT JOIN staff st ON st.id = c.staffId WHERE c.id = ?", [s.channelId]) : undefined;
    const leads = this.list<{ name: string; phone: string; need: string; note: string; createdAt: string }>("leads", { sessionId });
    const qs = this.list<{ customer: string; content: string; answered: number; createdAt: string }>("questions", { sessionId });
    const esc = (v: unknown) => String(v ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
    const dur = durationText(s.startedAt, s.endedAt);
    const answered = qs.filter((q) => q.answered).length;
    const rows = (items: string[][]) => items.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("");
    const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>Báo cáo live – ${esc(s.title)}</title>
<style>body{font-family:-apple-system,"Segoe UI",Roboto,sans-serif;max-width:900px;margin:32px auto;padding:0 16px;color:#1b1b1f}
h1{margin:0 0 4px;font-size:24px}.muted{color:#666}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:20px 0}
.card{border:1px solid #ddd;border-radius:10px;padding:12px}.card b{display:block;font-size:24px}
table{width:100%;border-collapse:collapse;margin:8px 0 24px}th,td{border-bottom:1px solid #e5e5e5;padding:8px;text-align:left;font-size:14px;vertical-align:top}
th{background:#f5f5f7}h2{font-size:18px;margin-top:28px}</style></head><body>
<h1>Báo cáo livestream: ${esc(s.title || "(chưa đặt tên)")}</h1>
<div class="muted">Kênh: ${esc(ch ? `${ch.name}${ch.nickname ? ` (@${ch.nickname})` : ""}` : "—")} · Phụ trách: ${esc(ch?.staffName ?? "—")}</div>
<div class="muted">Bắt đầu: ${esc(s.startedAt ?? "—")} · Kết thúc: ${esc(s.endedAt ?? "—")}${s.url ? ` · Link: ${esc(s.url)}` : ""}</div>
<div class="grid"><div class="card"><span class="muted">Thời lượng</span><b>${esc(dur)}</b></div>
<div class="card"><span class="muted">Khách tiềm năng</span><b>${leads.length}</b></div>
<div class="card"><span class="muted">Câu hỏi</span><b>${qs.length}</b></div>
<div class="card"><span class="muted">Đã trả lời</span><b>${answered}/${qs.length}</b></div></div>
<h2>Khách hàng tiềm năng</h2>
${leads.length ? `<table><tr><th>Giờ</th><th>Tên</th><th>SĐT</th><th>Nhu cầu</th><th>Ghi chú</th></tr>${rows(leads.map((l) => [l.createdAt.slice(11, 16), l.name, l.phone, l.need, l.note]))}</table>` : `<p class="muted">Chưa ghi nhận khách.</p>`}
<h2>Câu hỏi của khách</h2>
${qs.length ? `<table><tr><th>Giờ</th><th>Khách</th><th>Câu hỏi</th><th>Trạng thái</th></tr>${rows(qs.map((q) => [q.createdAt.slice(11, 16), q.customer, q.content, q.answered ? "Đã trả lời" : "Chưa trả lời"]))}</table>` : `<p class="muted">Chưa ghi nhận câu hỏi.</p>`}
${s.note ? `<h2>Ghi chú</h2><p>${esc(s.note).replace(/\n/g, "<br>")}</p>` : ""}
<p class="muted" style="margin-top:32px;font-size:12px">Xuất từ OPUS LIVE MANAGER lúc ${esc(nowLocal())}</p></body></html>`;
    const day = (s.startedAt ?? nowLocal()).slice(0, 10);
    const slug = (s.title || "phien-live").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D")
      .replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 40);
    return { filename: `bao-cao-live_${day}_${slug}.html`, html };
  }

  /** Dữ liệu mẫu cho lần chạy đầu: kịch bản và kho câu trả lời trống nội dung dự án (không bịa số liệu). */
  private seedIfEmpty(): void {
    if (this.one<{ n: number }>("SELECT count(*) AS n FROM scripts")!.n > 0) return;
    this.run("INSERT INTO scripts (title) VALUES (?)", ["Kịch bản live bán căn hộ (mẫu 45 phút)"]);
    const sid = this.one<{ id: number }>("SELECT last_insert_rowid() AS id")!.id;
    const sections: [string, string, number][] = [
      ["Chào & giữ chân", "Chào mọi người đang vào live. Hôm nay em chia sẻ về [tên dự án].\nAi mới vào thả tim hoặc bình luận \"có\" để em biết nhé.\nCuối buổi em gửi bảng tính trả góp cho ai để lại số.", 3],
      ["Giới thiệu dự án", "Vị trí: [điền theo tài liệu dự án]\nChủ đầu tư: [điền]\nTiến độ: [điền]\nĐiểm nổi bật: [điền]", 8],
      ["Chính sách & giá", "Giá chỉ từ khoảng [điền] (giá luôn nói \"khoảng\").\nChính sách thanh toán: [điền từ chính sách chính thức]\nHỗ trợ vay: [điền]", 10],
      ["Trả lời câu hỏi", "Đọc bình luận, trả lời từng câu. Câu nào cần số liệu chính xác thì xin số để gửi tài liệu riêng.", 15],
      ["Chốt & xin số", "Ai cần bảng tính trả góp, mặt bằng, hoặc đặt lịch xem nhà mẫu: để lại số điện thoại hoặc nhắn tin cho em.\nNhắc lại SĐT: [SĐT tư vấn]", 6],
      ["Cảm ơn & hẹn buổi sau", "Cảm ơn mọi người. Buổi live tiếp theo vào [ngày giờ].", 3],
    ];
    sections.forEach(([title, content, minutes], i) =>
      this.run("INSERT INTO sections (scriptId, ord, title, content, minutes) VALUES (?,?,?,?,?)", [sid, i + 1, title, content, minutes]));
    const answers: [string, string, string][] = [
      ["Giá bao nhiêu?", "Giá chỉ từ khoảng [điền theo bảng giá chính thức]. Anh/chị để lại số, em gửi bảng giá chi tiết theo từng căn.", "Giá"],
      ["Vay ngân hàng được bao nhiêu?", "Ngân hàng hỗ trợ vay theo chính sách [điền]. Em gửi bảng tính trả góp theo số tiền anh/chị dự kiến vay.", "Vay"],
      ["Khi nào bàn giao?", "Dự kiến bàn giao [điền theo tiến độ chủ đầu tư công bố].", "Tiến độ"],
      ["Pháp lý thế nào?", "Pháp lý: [điền theo hồ sơ dự án]. Em có thể gửi bản chụp giấy tờ liên quan.", "Pháp lý"],
      ["Xem nhà mẫu ở đâu?", "Nhà mẫu tại [địa chỉ]. Anh/chị cho em xin số để em đặt lịch và đón tiếp.", "Tham quan"],
    ];
    answers.forEach((a) => this.run("INSERT INTO answers (question, answer, tag) VALUES (?,?,?)", a));
  }
}

export function durationText(start: string | null, end: string | null): string {
  if (!start) return "—";
  const a = new Date(start.replace(" ", "T")).getTime();
  const b = end ? new Date(end.replace(" ", "T")).getTime() : Date.now();
  const m = Math.max(0, Math.round((b - a) / 60000));
  return m >= 60 ? `${Math.floor(m / 60)} giờ ${m % 60} phút` : `${m} phút`;
}
