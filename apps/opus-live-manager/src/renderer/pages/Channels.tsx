import React, { useMemo, useState } from "react";
import type { Channel, ChannelStatus, Staff } from "../../shared/types";
import { act, api, TIKTOK_STUDIO, tiktokProfile, useData } from "../api";
import { useNav } from "../App";
import { Badge, CHANNEL_LABEL, DeleteButton, Empty, Field, Modal } from "../ui";

const MAX = 20;

export function Channels() {
  const { channelId, setChannelId } = useNav();
  const [channels] = useData<Channel>("channels");
  const [staff] = useData<Staff>("staff");
  const [editCh, setEditCh] = useState<Partial<Channel> | null>(null);
  const [editSt, setEditSt] = useState<Partial<Staff> | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<"" | ChannelStatus>("");

  const filtered = channels.filter((c) =>
    (!status || c.status === status) &&
    (!q || `${c.name} ${c.nickname} ${c.note}`.toLowerCase().includes(q.toLowerCase())));

  // Nhóm theo nhân viên phụ trách
  const groups = useMemo(() => {
    const g: { staff: Staff | null; items: Channel[] }[] = staff.map((s) => ({ staff: s, items: [] }));
    const none: Channel[] = [];
    for (const c of filtered) {
      const grp = g.find((x) => x.staff!.id === c.staffId);
      grp ? grp.items.push(c) : none.push(c);
    }
    return [...g.filter((x) => x.items.length), ...(none.length ? [{ staff: null, items: none }] : [])];
  }, [filtered, staff]);

  const full = channels.length >= MAX;

  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Kênh & nhân viên</h1><p>{channels.length}/{MAX} kênh · {staff.length} nhân viên. Kênh được nhóm theo người phụ trách.</p></div>
        <div className="actions">
          <button className="btn" onClick={() => setEditSt({ name: "", phone: "", note: "" })}>+ Nhân viên</button>
          <button className="btn primary" disabled={full} title={full ? "Đã đủ 20 kênh" : ""}
            onClick={() => setEditCh({ name: "", nickname: "", note: "", status: "active", staffId: null })}>+ Thêm kênh</button>
        </div>
      </header>

      <div className="two-col">
        <section className="panel">
          <div className="toolbar">
            <input placeholder="Tìm kênh theo tên, nickname, ghi chú…" value={q} onChange={(e) => setQ(e.target.value)} />
            <select value={status} onChange={(e) => setStatus(e.target.value as ChannelStatus | "")}>
              <option value="">Mọi trạng thái</option>
              {Object.entries(CHANNEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          {channels.length === 0 ? <Empty>Chưa có kênh nào. Bấm <b>+ Thêm kênh</b> để thêm kênh TikTok đầu tiên.</Empty>
            : groups.length === 0 ? <Empty>Không có kênh khớp bộ lọc.</Empty>
            : groups.map((g) => (
              <div key={g.staff?.id ?? "none"} className="group">
                <h3>{g.staff ? g.staff.name : "Chưa phân công"} <small>{g.items.length} kênh</small></h3>
                <div className="cards">
                  {g.items.map((c) => (
                    <div key={c.id} className={`ch-card ${channelId === c.id ? "selected" : ""}`}>
                      <div className="ch-top">
                        <div><b>{c.name}</b>{c.nickname && <span className="muted"> @{c.nickname.replace(/^@/, "")}</span>}</div>
                        <Badge kind={c.status}>{CHANNEL_LABEL[c.status]}</Badge>
                      </div>
                      {c.note && <p className="note">{c.note}</p>}
                      <div className="ch-actions">
                        <button className="btn small" onClick={() => setChannelId(channelId === c.id ? null : c.id)}>{channelId === c.id ? "Bỏ chọn" : "Làm việc với kênh này"}</button>
                        <button className="btn small ghost" disabled={!c.nickname} title={c.nickname ? "" : "Chưa nhập nickname"} onClick={() => act(() => api.openExternal(tiktokProfile(c.nickname)))}>Trang kênh ↗</button>
                        <button className="btn small ghost" onClick={() => act(() => api.openExternal(TIKTOK_STUDIO))}>TikTok Studio ↗</button>
                        <button className="btn small ghost" onClick={() => setEditCh(c)}>Sửa</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
        </section>

        <section className="panel side">
          <h2>Nhân viên</h2>
          {staff.length === 0 ? <Empty>Thêm nhân viên để phân nhóm kênh theo người phụ trách.</Empty> : (
            <ul className="list">
              {staff.map((s) => (
                <li key={s.id}>
                  <div><b>{s.name}</b><small>{s.phone || "—"} · {channels.filter((c) => c.staffId === s.id).length} kênh</small></div>
                  <button className="btn small ghost" onClick={() => setEditSt(s)}>Sửa</button>
                </li>
              ))}
            </ul>
          )}
          <p className="hint">“Trang kênh” và “TikTok Studio” mở bằng trình duyệt mặc định của máy, dùng tài khoản đang đăng nhập ở đó.</p>
        </section>
      </div>

      {editCh && <ChannelForm value={editCh} staff={staff} onClose={() => setEditCh(null)} />}
      {editSt && <StaffForm value={editSt} onClose={() => setEditSt(null)} />}
    </div>
  );
}

function ChannelForm({ value, staff, onClose }: { value: Partial<Channel>; staff: Staff[]; onClose: () => void }) {
  const [v, setV] = useState(value);
  const set = (k: keyof Channel) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV({ ...v, [k]: k === "staffId" ? (e.target.value ? Number(e.target.value) : null) : e.target.value });
  const save = async () => {
    const data = { ...v, nickname: (v.nickname ?? "").replace(/^@/, "").trim(), name: (v.name ?? "").trim() };
    const ok = v.id ? await act(() => api.update("channels", v.id!, data), "Đã lưu kênh") : await act(() => api.create("channels", data), "Đã thêm kênh");
    if (ok) onClose();
  };
  return (
    <Modal title={v.id ? "Sửa kênh" : "Thêm kênh TikTok"} onClose={onClose}>
      <div className="form">
        <Field label="Tên kênh *"><input autoFocus value={v.name ?? ""} onChange={set("name")} placeholder="VD: Kênh AVA Center – Lan" /></Field>
        <Field label="Nickname TikTok" hint="Phần sau @ trong link tiktok.com/@nickname"><input value={v.nickname ?? ""} onChange={set("nickname")} placeholder="ten.kenh" /></Field>
        <div className="row">
          <Field label="Nhân viên phụ trách">
            <select value={v.staffId ?? ""} onChange={set("staffId")}>
              <option value="">Chưa phân công</option>
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Trạng thái">
            <select value={v.status ?? "active"} onChange={set("status")}>
              {Object.entries(CHANNEL_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Ghi chú"><textarea rows={3} value={v.note ?? ""} onChange={set("note")} placeholder="Dự án phụ trách, giờ live cố định…" /></Field>
      </div>
      <div className="modal-foot">
        {v.id ? <DeleteButton onConfirm={async () => { if (await act(() => api.remove("channels", v.id!), "Đã xóa kênh")) onClose(); }} /> : <span />}
        <div className="actions"><button className="btn ghost" onClick={onClose}>Hủy</button><button className="btn primary" onClick={save}>Lưu</button></div>
      </div>
    </Modal>
  );
}

function StaffForm({ value, onClose }: { value: Partial<Staff>; onClose: () => void }) {
  const [v, setV] = useState(value);
  const save = async () => {
    if (!v.name?.trim()) return;
    const ok = v.id ? await act(() => api.update("staff", v.id!, v), "Đã lưu") : await act(() => api.create("staff", v), "Đã thêm nhân viên");
    if (ok) onClose();
  };
  return (
    <Modal title={v.id ? "Sửa nhân viên" : "Thêm nhân viên"} onClose={onClose}>
      <div className="form">
        <Field label="Họ tên *"><input autoFocus value={v.name ?? ""} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
        <Field label="Số điện thoại"><input value={v.phone ?? ""} onChange={(e) => setV({ ...v, phone: e.target.value })} /></Field>
        <Field label="Ghi chú"><textarea rows={2} value={v.note ?? ""} onChange={(e) => setV({ ...v, note: e.target.value })} /></Field>
      </div>
      <div className="modal-foot">
        {v.id ? <DeleteButton onConfirm={async () => { if (await act(() => api.remove("staff", v.id!), "Đã xóa")) onClose(); }} /> : <span />}
        <div className="actions"><button className="btn ghost" onClick={onClose}>Hủy</button><button className="btn primary" disabled={!v.name?.trim()} onClick={save}>Lưu</button></div>
      </div>
    </Modal>
  );
}
