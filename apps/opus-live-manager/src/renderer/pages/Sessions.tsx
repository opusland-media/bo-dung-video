import React, { useState } from "react";
import type { Channel, LiveSession, Script, SessionStatus } from "../../shared/types";
import { act, api, clock, elapsed, fmtDate, useData, useNow } from "../api";
import { useNav } from "../App";
import { Badge, DeleteButton, Empty, Field, Modal, SESSION_LABEL } from "../ui";

export function Sessions() {
  const { channelId, openAssistant } = useNav();
  const [sessions] = useData<LiveSession>("sessions", channelId ? { channelId } : undefined);
  const [channels] = useData<Channel>("channels");
  const [scripts] = useData<Script>("scripts");
  const [status, setStatus] = useState<"" | SessionStatus>("");
  const [edit, setEdit] = useState<Partial<LiveSession> | null>(null);
  const now = useNow();
  const chName = (id: number | null) => channels.find((c) => c.id === id)?.name ?? "—";
  const rows = sessions.filter((s) => !status || s.status === status);
  const current = channels.find((c) => c.id === channelId);

  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Phiên livestream</h1><p>{current ? <>Kênh <b>{current.name}</b></> : "Tất cả kênh"} · ghi nhận lịch, link, thời gian bắt đầu/kết thúc.</p></div>
        <div className="actions">
          <select value={status} onChange={(e) => setStatus(e.target.value as SessionStatus | "")}>
            <option value="">Mọi trạng thái</option>
            {Object.entries(SESSION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <button className="btn primary" onClick={() => setEdit({ channelId, title: "", url: "", note: "", status: "planned", scriptId: scripts[0]?.id ?? null, plannedAt: null })}>+ Phiên mới</button>
        </div>
      </header>
      <section className="panel">
        {rows.length === 0 ? <Empty>Chưa có phiên nào{status ? " ở trạng thái này" : ""}. Bấm <b>+ Phiên mới</b> để lên lịch.</Empty> : (
          <table className="table">
            <thead><tr><th>Phiên</th><th>Kênh</th><th>Lịch</th><th>Bắt đầu</th><th>Kết thúc</th><th>Thời lượng</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td><b>{s.title || "(chưa đặt tên)"}</b>{s.note && <div className="muted small">{s.note.slice(0, 60)}</div>}</td>
                  <td>{chName(s.channelId)}</td>
                  <td>{fmtDate(s.plannedAt)}</td>
                  <td>{fmtDate(s.startedAt)}</td>
                  <td>{fmtDate(s.endedAt)}</td>
                  <td className="mono">{s.startedAt ? clock(elapsed(s.startedAt, s.endedAt, now)) : "—"}</td>
                  <td><Badge kind={s.status}>{SESSION_LABEL[s.status]}</Badge></td>
                  <td className="right nowrap">
                    {s.status === "planned" && <button className="btn small primary" onClick={() => act(() => api.startSession(s.id), "Đã bắt đầu phiên")}>Bắt đầu</button>}
                    {s.status === "live" && <button className="btn small danger" onClick={() => act(() => api.endSession(s.id), "Đã kết thúc phiên")}>Kết thúc</button>}
                    {s.url && <button className="btn small ghost" title="Mở link live bằng trình duyệt để giám sát" onClick={() => act(() => api.openExternal(s.url))}>Xem ↗</button>}
                    <button className="btn small" onClick={() => openAssistant(s.id)}>Trợ lý</button>
                    {s.status === "ended" && <button className="btn small ghost" onClick={() => act(() => api.exportReport(s.id))}>Báo cáo</button>}
                    <button className="btn small ghost" onClick={() => setEdit(s)}>Sửa</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      {edit && <SessionForm value={edit} channels={channels} scripts={scripts} onClose={() => setEdit(null)} />}
    </div>
  );
}

const toInput = (s: string | null | undefined) => (s ? s.slice(0, 16).replace(" ", "T") : "");
const fromInput = (s: string) => (s ? `${s.replace("T", " ")}:00` : null);

function SessionForm({ value, channels, scripts, onClose }: { value: Partial<LiveSession>; channels: Channel[]; scripts: Script[]; onClose: () => void }) {
  const [v, setV] = useState(value);
  const save = async () => {
    const url = (v.url ?? "").trim();
    if (url && !/^https?:\/\//i.test(url)) { setV({ ...v, url: `https://${url}` }); return; }
    const data = { channelId: v.channelId ?? null, title: v.title ?? "", url, note: v.note ?? "", plannedAt: v.plannedAt ?? null, scriptId: v.scriptId ?? null };
    const ok = v.id ? await act(() => api.update("sessions", v.id!, data), "Đã lưu phiên") : await act(() => api.create("sessions", data), "Đã tạo phiên");
    if (ok) onClose();
  };
  return (
    <Modal title={v.id ? "Sửa phiên livestream" : "Phiên livestream mới"} onClose={onClose}>
      <div className="form">
        <Field label="Tên phiên"><input autoFocus value={v.title ?? ""} onChange={(e) => setV({ ...v, title: e.target.value })} placeholder="VD: Live tối thứ 6 – chính sách tháng 12" /></Field>
        <div className="row">
          <Field label="Kênh">
            <select value={v.channelId ?? ""} onChange={(e) => setV({ ...v, channelId: e.target.value ? Number(e.target.value) : null })}>
              <option value="">— Chọn kênh —</option>
              {channels.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Lịch dự kiến"><input type="datetime-local" value={toInput(v.plannedAt)} onChange={(e) => setV({ ...v, plannedAt: fromInput(e.target.value) })} /></Field>
        </div>
        <Field label="Link livestream" hint="Dán link phiên live để mở nhanh khi cần giám sát thủ công"><input value={v.url ?? ""} onChange={(e) => setV({ ...v, url: e.target.value })} placeholder="https://www.tiktok.com/@kenh/live" /></Field>
        <Field label="Kịch bản dùng cho phiên">
          <select value={v.scriptId ?? ""} onChange={(e) => setV({ ...v, scriptId: e.target.value ? Number(e.target.value) : null })}>
            <option value="">Không dùng kịch bản</option>
            {scripts.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
        </Field>
        <Field label="Ghi chú"><textarea rows={3} value={v.note ?? ""} onChange={(e) => setV({ ...v, note: e.target.value })} /></Field>
      </div>
      <div className="modal-foot">
        {v.id ? <DeleteButton onConfirm={async () => { if (await act(() => api.remove("sessions", v.id!), "Đã xóa phiên")) onClose(); }} label="Xóa phiên" /> : <span />}
        <div className="actions"><button className="btn ghost" onClick={onClose}>Hủy</button><button className="btn primary" onClick={save}>Lưu</button></div>
      </div>
    </Modal>
  );
}
