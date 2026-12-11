import React, { useEffect, useState } from "react";
import type { QuickAnswer, Script, ScriptSection } from "../../shared/types";
import { act, api, useData } from "../api";
import { DeleteButton, Empty, Field, Modal } from "../ui";
import { Teleprompter } from "./Assistant";

export function Library() {
  const [tab, setTab] = useState<"scripts" | "answers">("scripts");
  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Kịch bản & trả lời</h1><p>Soạn kịch bản theo từng phần và kho câu trả lời nhanh dùng trong lúc live.</p></div>
        <div className="tabs">
          <button className={tab === "scripts" ? "active" : ""} onClick={() => setTab("scripts")}>Kịch bản</button>
          <button className={tab === "answers" ? "active" : ""} onClick={() => setTab("answers")}>Trả lời nhanh</button>
        </div>
      </header>
      {tab === "scripts" ? <Scripts /> : <Answers />}
    </div>
  );
}

function Scripts() {
  const [scripts] = useData<Script>("scripts");
  const [sel, setSel] = useState<number | null>(null);
  useEffect(() => { if ((sel == null || !scripts.some((s) => s.id === sel)) && scripts.length) setSel(scripts[0].id); }, [scripts, sel]);
  const [sections] = useData<ScriptSection>("sections", { scriptId: sel ?? -1 }, sel != null);
  const [edit, setEdit] = useState<Partial<ScriptSection> | null>(null);
  const [preview, setPreview] = useState(false);
  const script = scripts.find((s) => s.id === sel);
  const total = sections.reduce((a, s) => a + s.minutes, 0);

  const addScript = async () => {
    const s = await act(() => api.create<Script>("scripts", { title: "Kịch bản mới" }), "Đã tạo kịch bản");
    if (s && typeof s === "object") setSel(s.id);
  };
  const duplicate = async () => {
    if (!script) return;
    const s = await act(() => api.create<Script>("scripts", { title: `${script.title} (bản sao)` }));
    if (!s || typeof s !== "object") return;
    for (const x of sections) await api.create("sections", { scriptId: s.id, ord: x.ord, title: x.title, content: x.content, minutes: x.minutes });
    await act(async () => setSel(s.id), "Đã nhân bản kịch bản");
  };
  const swap = async (i: number, j: number) => {
    const a = sections[i], b = sections[j];
    if (!a || !b) return;
    await act(async () => { await api.update("sections", a.id, { ord: j + 1 }); await api.update("sections", b.id, { ord: i + 1 }); });
  };
  const normalize = () => Promise.all(sections.map((s, i) => s.ord !== i + 1 ? api.update("sections", s.id, { ord: i + 1 }) : null));

  return (
    <div className="two-col rev">
      <section className="panel side">
        <div className="panel-head"><h2>Kịch bản</h2><button className="btn small" onClick={addScript}>+ Mới</button></div>
        <ul className="list nav-list">
          {scripts.map((s) => <li key={s.id} className={s.id === sel ? "active" : ""} onClick={() => setSel(s.id)}><b>{s.title}</b></li>)}
        </ul>
      </section>
      <section className="panel">
        {!script ? <Empty>Chưa có kịch bản.</Empty> : (
          <>
            <div className="toolbar">
              <input className="title-input" value={script.title} aria-label="Tên kịch bản"
                onChange={(e) => act(() => api.update("scripts", script.id, { title: e.target.value }))} />
              <span className="muted nowrap">{sections.length} phần · {total} phút</span>
              <button className="btn small ghost" disabled={!sections.length} onClick={() => setPreview(true)}>Xem máy nhắc chữ</button>
              <button className="btn small ghost" onClick={duplicate}>Nhân bản</button>
              <DeleteButton label="Xóa kịch bản" onConfirm={() => act(() => api.remove("scripts", script.id), "Đã xóa kịch bản")} />
            </div>
            {sections.length === 0 && <Empty>Kịch bản chưa có phần nào.</Empty>}
            <ol className="section-edit">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <div className="sec-main" onClick={() => setEdit(s)}>
                    <b>{i + 1}. {s.title || "(chưa đặt tên)"}</b><small>{s.minutes} phút</small>
                    <p>{s.content}</p>
                  </div>
                  <div className="sec-tools">
                    <button className="icon" aria-label="Lên" disabled={i === 0} onClick={() => normalize().then(() => swap(i, i - 1))}>↑</button>
                    <button className="icon" aria-label="Xuống" disabled={i === sections.length - 1} onClick={() => normalize().then(() => swap(i, i + 1))}>↓</button>
                  </div>
                </li>
              ))}
            </ol>
            <button className="btn" onClick={() => setEdit({ scriptId: script.id, ord: sections.length + 1, title: "", content: "", minutes: 5 })}>+ Thêm phần</button>
          </>
        )}
      </section>
      {edit && <SectionForm value={edit} onClose={() => setEdit(null)} />}
      {preview && <Teleprompter sections={sections} start={0} onClose={() => setPreview(false)} />}
    </div>
  );
}

function SectionForm({ value, onClose }: { value: Partial<ScriptSection>; onClose: () => void }) {
  const [v, setV] = useState(value);
  const save = async () => {
    const data = { ...v, minutes: Math.max(1, Number(v.minutes) || 1) };
    if (await (v.id ? act(() => api.update("sections", v.id!, data)) : act(() => api.create("sections", data)))) onClose();
  };
  return (
    <Modal title={v.id ? "Sửa phần kịch bản" : "Thêm phần kịch bản"} onClose={onClose} wide>
      <div className="form">
        <div className="row">
          <Field label="Tiêu đề phần"><input autoFocus value={v.title ?? ""} onChange={(e) => setV({ ...v, title: e.target.value })} /></Field>
          <Field label="Thời lượng (phút)"><input type="number" min={1} max={180} value={v.minutes ?? 5} onChange={(e) => setV({ ...v, minutes: Number(e.target.value) })} /></Field>
        </div>
        <Field label="Nội dung nói" hint="Mỗi dòng là một ý. Số liệu dự án, giá, chính sách: chỉ lấy theo tài liệu chính thức, giá ghi “khoảng”.">
          <textarea rows={12} value={v.content ?? ""} onChange={(e) => setV({ ...v, content: e.target.value })} />
        </Field>
      </div>
      <div className="modal-foot">
        {v.id ? <DeleteButton onConfirm={async () => { if (await act(() => api.remove("sections", v.id!))) onClose(); }} /> : <span />}
        <div className="actions"><button className="btn ghost" onClick={onClose}>Hủy</button><button className="btn primary" onClick={save}>Lưu</button></div>
      </div>
    </Modal>
  );
}

function Answers() {
  const [answers] = useData<QuickAnswer>("answers");
  const [edit, setEdit] = useState<Partial<QuickAnswer> | null>(null);
  const [q, setQ] = useState("");
  const rows = answers.filter((a) => !q || `${a.question} ${a.answer} ${a.tag}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <section className="panel">
      <div className="toolbar">
        <input placeholder="Tìm câu hỏi, câu trả lời, nhóm…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn primary" onClick={() => setEdit({ question: "", answer: "", tag: "" })}>+ Thêm câu trả lời</button>
      </div>
      {rows.length === 0 ? <Empty>Chưa có câu trả lời nào.</Empty> : (
        <table className="table">
          <thead><tr><th style={{ width: "28%" }}>Câu hỏi thường gặp</th><th>Câu trả lời</th><th>Nhóm</th><th></th></tr></thead>
          <tbody>{rows.map((a) => (
            <tr key={a.id}><td><b>{a.question}</b></td><td className="pre">{a.answer}</td><td>{a.tag}</td>
              <td className="right"><button className="btn small ghost" onClick={() => setEdit(a)}>Sửa</button></td></tr>
          ))}</tbody>
        </table>
      )}
      {edit && <AnswerForm value={edit} onClose={() => setEdit(null)} />}
    </section>
  );
}

function AnswerForm({ value, onClose }: { value: Partial<QuickAnswer>; onClose: () => void }) {
  const [v, setV] = useState(value);
  const save = async () => {
    if (!v.question?.trim()) return;
    if (await (v.id ? act(() => api.update("answers", v.id!, v), "Đã lưu") : act(() => api.create("answers", v), "Đã thêm"))) onClose();
  };
  return (
    <Modal title={v.id ? "Sửa câu trả lời" : "Thêm câu trả lời nhanh"} onClose={onClose} wide>
      <div className="form">
        <div className="row">
          <Field label="Câu hỏi thường gặp *"><input autoFocus value={v.question ?? ""} onChange={(e) => setV({ ...v, question: e.target.value })} /></Field>
          <Field label="Nhóm"><input value={v.tag ?? ""} onChange={(e) => setV({ ...v, tag: e.target.value })} placeholder="Giá, Vay, Pháp lý…" /></Field>
        </div>
        <Field label="Câu trả lời"><textarea rows={6} value={v.answer ?? ""} onChange={(e) => setV({ ...v, answer: e.target.value })} /></Field>
      </div>
      <div className="modal-foot">
        {v.id ? <DeleteButton onConfirm={async () => { if (await act(() => api.remove("answers", v.id!), "Đã xóa")) onClose(); }} /> : <span />}
        <div className="actions"><button className="btn ghost" onClick={onClose}>Hủy</button><button className="btn primary" disabled={!v.question?.trim()} onClick={save}>Lưu</button></div>
      </div>
    </Modal>
  );
}
