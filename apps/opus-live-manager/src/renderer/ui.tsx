import React, { useEffect, useState } from "react";
import { setToast, type ToastKind } from "./api";

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? "wide" : ""}`} role="dialog" aria-label={title}>
        <div className="modal-head"><h3>{title}</h3><button className="icon" onClick={onClose} aria-label="Đóng">✕</button></div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

/** Nút xóa bấm 2 lần mới xóa, tránh xóa nhầm. */
export function DeleteButton({ onConfirm, label = "Xóa" }: { onConfirm: () => void; label?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3000); return () => clearTimeout(t); }, [armed]);
  return <button className={`btn ${armed ? "danger" : "ghost"}`} onClick={() => (armed ? onConfirm() : setArmed(true))}>{armed ? "Bấm lần nữa để xóa" : label}</button>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="empty">{children}</div>;
}

export function Badge({ kind, children }: { kind: string; children: React.ReactNode }) {
  return <span className={`badge ${kind}`}>{children}</span>;
}

export function Toasts() {
  const [items, setItems] = useState<{ id: number; msg: string; kind: ToastKind }[]>([]);
  useEffect(() => {
    setToast((msg, kind) => {
      const id = Date.now() + Math.random();
      setItems((l) => [...l.slice(-2), { id, msg, kind }]);
      setTimeout(() => setItems((l) => l.filter((x) => x.id !== id)), kind === "error" ? 5000 : 2500);
    });
  }, []);
  return <div className="toasts">{items.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.msg}</div>)}</div>;
}

export const SESSION_LABEL = { planned: "Đã lên lịch", live: "Đang live", ended: "Đã kết thúc" } as const;
export const CHANNEL_LABEL = { active: "Hoạt động", paused: "Tạm dừng", archived: "Lưu trữ" } as const;
