import React, { useEffect, useMemo, useRef, useState } from "react";
import type { Channel, Lead, LiveSession, Question, QuickAnswer, ScriptSection } from "../../shared/types";
import { act, api, clock, elapsed, fmtTime, toast, useData, useNow } from "../api";
import { useNav } from "../App";
import { Badge, DeleteButton, Empty, SESSION_LABEL } from "../ui";

interface Progress { idx: number; enteredAt: number }
const progKey = (id: number) => `olm.progress.${id}`;
function loadProgress(id: number): Progress {
  try { const v = JSON.parse(localStorage.getItem(progKey(id)) ?? ""); if (typeof v.idx === "number") return v; } catch { /* trống */ }
  return { idx: 0, enteredAt: Date.now() };
}

export function Assistant() {
  const { sessionId, openAssistant, channelId, go } = useNav();
  const [sessions] = useData<LiveSession>("sessions");
  const [channels] = useData<Channel>("channels");
  const session = sessions.find((s) => s.id === sessionId) ?? null;
  const [sections] = useData<ScriptSection>("sections", { scriptId: session?.scriptId ?? -1 }, !!session?.scriptId);
  const [questions] = useData<Question>("questions", { sessionId: sessionId ?? -1 }, !!session);
  const [leads] = useData<Lead>("leads", { sessionId: sessionId ?? -1 }, !!session);
  const [prompter, setPrompter] = useState(false);
  const now = useNow();

  const [prog, setProg] = useState<Progress>({ idx: 0, enteredAt: Date.now() });
  useEffect(() => { if (sessionId) setProg(loadProgress(sessionId)); }, [sessionId]);
  const moveTo = (idx: number) => {
    if (!sessionId || idx < 0 || idx >= sections.length) return;
    const p = { idx, enteredAt: Date.now() };
    setProg(p);
    try { localStorage.setItem(progKey(sessionId), JSON.stringify(p)); } catch { /* không sao */ }
  };

  const choices = sessions.filter((s) => s.status !== "ended" || s.id === sessionId);
  const quickStart = async () => {
    const ch = channels.find((c) => c.id === channelId);
    const scripts = await api.list<{ id: number }>("scripts");
    const s = await act(() => api.create<LiveSession>("sessions", {
      channelId: channelId ?? null, title: `Live ${ch ? ch.name + " " : ""}${new Date().toLocaleDateString("vi-VN")}`, scriptId: scripts[0]?.id ?? null,
    }));
    if (s && typeof s === "object") { await act(() => api.startSession(s.id), "Đã bắt đầu phiên"); openAssistant(s.id); }
  };

  if (!session) {
    return (
      <div className="page">
        <header className="page-head"><div><h1>Trợ lý live</h1><p>Chọn phiên livestream để bắt đầu.</p></div></header>
        <section className="panel">
          {choices.length === 0 ? <Empty>Chưa có phiên nào đang chờ hoặc đang live.</Empty> : (
            <ul className="list pick">
              {choices.map((s) => (
                <li key={s.id}>
                  <div><b>{s.title || "(chưa đặt tên)"}</b><small>{channels.find((c) => c.id === s.channelId)?.name ?? "Chưa chọn kênh"}</small></div>
                  <Badge kind={s.status}>{SESSION_LABEL[s.status]}</Badge>
                  <button className="btn small primary" onClick={() => openAssistant(s.id)}>Mở</button>
                </li>
              ))}
            </ul>
          )}
          <div className="actions" style={{ marginTop: 16 }}>
            <button className="btn primary" onClick={quickStart}>Bắt đầu phiên live nhanh</button>
            <button className="btn ghost" onClick={() => go("sessions")}>Quản lý phiên</button>
          </div>
        </section>
      </div>
    );
  }

  const total = elapsed(session.startedAt, session.endedAt, now);
  const cur = sections[prog.idx];
  const inSection = session.status === "live" ? Math.max(0, Math.floor((now - prog.enteredAt) / 1000)) : 0;
  const planBefore = sections.slice(0, prog.idx).reduce((a, s) => a + s.minutes * 60, 0);
  const planTotal = sections.reduce((a, s) => a + s.minutes * 60, 0);
  // Dương = đang chậm hơn kế hoạch
  const drift = session.status === "live" && cur ? total - (planBefore + Math.min(inSection, cur.minutes * 60)) : 0;
  const chName = channels.find((c) => c.id === session.channelId)?.name;

  return (
    <div className="page assistant">
      <header className="live-bar">
        <div className="live-info">
          <select aria-label="Chọn phiên" value={session.id} onChange={(e) => openAssistant(Number(e.target.value))}>
            {choices.map((s) => <option key={s.id} value={s.id}>{s.title || "(chưa đặt tên)"}</option>)}
          </select>
          <small>{chName ?? "Chưa chọn kênh"} · <Badge kind={session.status}>{SESSION_LABEL[session.status]}</Badge></small>
        </div>
        <div className={`timer ${session.status}`} aria-label="Thời gian phiên">{clock(total)}</div>
        <div className="actions">
          {session.status === "planned" && <button className="btn primary" onClick={() => { act(() => api.startSession(session.id), "Bắt đầu live!"); moveTo(0); }}>▶ Bắt đầu live</button>}
          {session.status === "live" && <button className="btn danger" onClick={() => act(() => api.endSession(session.id), "Đã kết thúc phiên")}>■ Kết thúc</button>}
          {session.url && <button className="btn ghost" onClick={() => act(() => api.openExternal(session.url))}>Xem live ↗</button>}
          <button className="btn" disabled={!sections.length} onClick={() => setPrompter(true)}>Máy nhắc chữ</button>
          <button className="btn ghost" onClick={() => act(() => api.exportReport(session.id))}>Xuất báo cáo</button>
        </div>
      </header>

      <div className="assist-grid">
        <section className="panel script">
          <div className="panel-head">
            <h2>Kịch bản</h2>
            {sections.length > 0 && <small>Kế hoạch {Math.round(planTotal / 60)} phút{drift ? <> · <b className={drift > 60 ? "warn" : "okc"}>{drift > 0 ? `chậm ${Math.round(drift / 60)}′` : `nhanh ${Math.round(-drift / 60)}′`}</b></> : null}</small>}
          </div>
          {!session.scriptId || sections.length === 0 ? <Empty>Phiên chưa gắn kịch bản. Chọn kịch bản ở mục <b>Phiên livestream → Sửa</b>.</Empty> : (
            <>
              <ol className="sections">
                {sections.map((s, i) => (
                  <li key={s.id} className={i === prog.idx ? "current" : i < prog.idx ? "done" : ""} onClick={() => moveTo(i)}>
                    <span>{s.title}</span><small>{s.minutes}′</small>
                  </li>
                ))}
              </ol>
              {cur && (
                <div className="section-now">
                  <div className="section-head">
                    <b>{prog.idx + 1}. {cur.title}</b>
                    <span className={`mono ${inSection > cur.minutes * 60 ? "warn" : ""}`}>{clock(inSection)} / {cur.minutes}:00</span>
                  </div>
                  <div className="section-text">{cur.content}</div>
                  <div className="actions">
                    <button className="btn ghost" disabled={prog.idx === 0} onClick={() => moveTo(prog.idx - 1)}>← Phần trước</button>
                    <button className="btn primary" disabled={prog.idx >= sections.length - 1} onClick={() => moveTo(prog.idx + 1)}>Phần tiếp →</button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <QuestionsPanel sessionId={session.id} questions={questions} />
        <LeadsPanel sessionId={session.id} leads={leads} />
      </div>

      {prompter && <Teleprompter sections={sections} start={prog.idx} onClose={() => setPrompter(false)} />}
    </div>
  );
}

function QuestionsPanel({ sessionId, questions }: { sessionId: number; questions: Question[] }) {
  const [answers] = useData<QuickAnswer>("answers");
  const [customer, setCustomer] = useState("");
  const [content, setContent] = useState("");
  const [q, setQ] = useState("");
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    if (await act(() => api.create("questions", { sessionId, customer: customer.trim(), content: content.trim() }))) { setContent(""); setCustomer(""); }
  };
  const found = useMemo(() => {
    const k = q.trim().toLowerCase();
    return k ? answers.filter((a) => `${a.question} ${a.answer} ${a.tag}`.toLowerCase().includes(k)) : answers;
  }, [answers, q]);
  const copy = (t: string) => navigator.clipboard.writeText(t).then(() => toast("Đã chép câu trả lời"), () => toast("Không chép được", "error"));
  const open = questions.filter((x) => !x.answered).length;

  return (
    <section className="panel">
      <div className="panel-head"><h2>Câu hỏi của khách</h2><small>{open} chưa trả lời</small></div>
      <form className="inline-form" onSubmit={add}>
        <input placeholder="Tên khách" value={customer} onChange={(e) => setCustomer(e.target.value)} style={{ flex: "0 0 110px" }} />
        <input placeholder="Câu hỏi… (Enter để lưu)" value={content} onChange={(e) => setContent(e.target.value)} />
        <button className="btn small primary" disabled={!content.trim()}>Lưu</button>
      </form>
      <ul className="qlist">
        {questions.map((x) => (
          <li key={x.id} className={x.answered ? "answered" : ""}>
            <input type="checkbox" checked={!!x.answered} aria-label="Đã trả lời" onChange={() => act(() => api.update("questions", x.id, { answered: x.answered ? 0 : 1 }))} />
            <div><span>{x.content}</span><small>{fmtTime(x.createdAt)}{x.customer && ` · ${x.customer}`}</small></div>
            <button className="icon" aria-label="Xóa câu hỏi" onClick={() => act(() => api.remove("questions", x.id))}>✕</button>
          </li>
        ))}
      </ul>
      <div className="panel-head" style={{ marginTop: 18 }}><h2>Trả lời nhanh</h2><small>bấm để chép</small></div>
      <input className="search" placeholder="Tìm: giá, vay, pháp lý…" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="answers">
        {found.map((a) => (
          <li key={a.id} onClick={() => copy(a.answer)} title="Bấm để chép">
            <b>{a.question}</b>{a.tag && <Badge kind="tag">{a.tag}</Badge>}<p>{a.answer}</p>
          </li>
        ))}
        {found.length === 0 && <li className="muted">Không có câu trả lời khớp. Thêm ở mục Kịch bản & trả lời.</li>}
      </ul>
    </section>
  );
}

const PHONE_RE = /^[0-9+ .()-]{8,16}$/;

function LeadsPanel({ sessionId, leads }: { sessionId: number; leads: Lead[] }) {
  const empty = { name: "", phone: "", need: "", note: "" };
  const [v, setV] = useState(empty);
  const phoneBad = v.phone.trim() !== "" && !PHONE_RE.test(v.phone.trim());
  const dup = v.phone.trim() && leads.some((l) => l.phone.replace(/\D/g, "") === v.phone.replace(/\D/g, ""));
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (phoneBad) return;
    if (await act(() => api.create("leads", { sessionId, ...v, phone: v.phone.trim(), name: v.name.trim() }), "Đã ghi khách")) setV(empty);
  };
  return (
    <section className="panel">
      <div className="panel-head"><h2>Khách tiềm năng</h2><b className="count">{leads.length}</b></div>
      <form className="lead-form" onSubmit={add}>
        <input placeholder="Tên khách" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
        <input placeholder="Số điện thoại" inputMode="tel" value={v.phone} className={phoneBad ? "invalid" : ""} onChange={(e) => setV({ ...v, phone: e.target.value })} />
        <input placeholder="Nhu cầu (VD: 2PN, vay 70%)" value={v.need} onChange={(e) => setV({ ...v, need: e.target.value })} />
        <input placeholder="Ghi chú" value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} />
        {phoneBad && <small className="warn">Số điện thoại chưa đúng định dạng.</small>}
        {dup && !phoneBad && <small className="warn">Số này đã được ghi trong phiên.</small>}
        <button className="btn primary" disabled={phoneBad || (!v.name.trim() && !v.phone.trim())}>+ Ghi khách</button>
      </form>
      <ul className="leads">
        {leads.map((l) => (
          <li key={l.id}>
            <div><b>{l.name || "(chưa có tên)"}</b> <span className="mono">{l.phone}</span><small>{fmtTime(l.createdAt)}{l.need && ` · ${l.need}`}{l.note && ` · ${l.note}`}</small></div>
            <DeleteButton label="✕" onConfirm={() => act(() => api.remove("leads", l.id))} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Máy nhắc chữ toàn màn hình: Space chạy/dừng, ↑↓ tốc độ, +/- cỡ chữ, M lật gương, Esc thoát. */
export function Teleprompter({ sections, start, onClose }: { sections: ScriptSection[]; start: number; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(40); // px/giây
  const [size, setSize] = useState(54);
  const [mirror, setMirror] = useState(false);
  const pos = useRef(0);

  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>(`[data-i="${start}"]`);
    if (el && box.current) { box.current.scrollTop = el.offsetTop - 80; pos.current = box.current.scrollTop; }
  }, [start]);

  useEffect(() => {
    if (!running) return;
    let raf = 0, last = performance.now();
    if (box.current) pos.current = box.current.scrollTop;
    const tick = (t: number) => {
      const el = box.current;
      if (el) {
        pos.current += (speed * (t - last)) / 1000;
        el.scrollTop = pos.current;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) setRunning(false);
      }
      last = t;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, speed]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === " ") { e.preventDefault(); setRunning((r) => !r); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setSpeed((s) => Math.min(200, s + 10)); }
      else if (e.key === "ArrowDown") { e.preventDefault(); setSpeed((s) => Math.max(10, s - 10)); }
      else if (e.key === "+" || e.key === "=") setSize((s) => Math.min(110, s + 4));
      else if (e.key === "-") setSize((s) => Math.max(28, s - 4));
      else if (e.key.toLowerCase() === "m") setMirror((m) => !m);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  return (
    <div className="prompter" role="dialog" aria-label="Máy nhắc chữ">
      <div className="prompter-bar">
        <button className="btn small" onClick={() => setRunning((r) => !r)}>{running ? "❚❚ Dừng" : "▶ Chạy"}</button>
        <span>Tốc độ <button className="icon" onClick={() => setSpeed((s) => Math.max(10, s - 10))}>−</button><b>{speed}</b><button className="icon" onClick={() => setSpeed((s) => Math.min(200, s + 10))}>+</button></span>
        <span>Cỡ chữ <button className="icon" onClick={() => setSize((s) => Math.max(28, s - 4))}>−</button><b>{size}</b><button className="icon" onClick={() => setSize((s) => Math.min(110, s + 4))}>+</button></span>
        <label><input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} /> Lật gương</label>
        <small>Space: chạy/dừng · ↑↓: tốc độ · Esc: thoát</small>
        <button className="btn small ghost" onClick={onClose}>Đóng</button>
      </div>
      <div className="prompter-guide" />
      <div className="prompter-text" ref={box} style={{ fontSize: size, transform: mirror ? "scaleX(-1)" : undefined }}
        onWheel={() => { if (box.current) pos.current = box.current.scrollTop; }}>
        <div style={{ height: "35vh" }} />
        {sections.map((s, i) => (
          <div key={s.id} data-i={i} className="p-section"><h4>{i + 1}. {s.title}</h4>{s.content.split("\n").map((l, j) => <p key={j}>{l}</p>)}</div>
        ))}
        <div style={{ height: "70vh" }} />
      </div>
    </div>
  );
}
