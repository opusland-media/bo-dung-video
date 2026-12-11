import { useCallback, useEffect, useState } from "react";
import type { Api, Table } from "../shared/types";

declare global { interface Window { api: Api } }
export const api = window.api;

type Listener = () => void;
const listeners = new Set<Listener>();
/** Báo cho mọi màn hình tải lại dữ liệu sau khi có thay đổi. */
export const notifyChange = () => listeners.forEach((l) => l());

export function useData<T>(table: Table, where?: Record<string, unknown>, enabled = true) {
  const [rows, setRows] = useState<T[]>([]);
  const key = JSON.stringify(where ?? {});
  const reload = useCallback(() => {
    if (!enabled) { setRows([]); return; }
    api.list<T>(table, where).then(setRows).catch((e) => toast(e.message, "error"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [table, key, enabled]);
  useEffect(() => { reload(); listeners.add(reload); return () => { listeners.delete(reload); }; }, [reload]);
  return [rows, reload] as const;
}

/** Chạy thao tác ghi, báo lỗi bằng toast, rồi làm mới dữ liệu. */
export async function act<T>(fn: () => Promise<T>, okMsg?: string): Promise<T | undefined> {
  try {
    const r = await fn();
    notifyChange();
    if (okMsg) toast(okMsg);
    // Thao tác không trả dữ liệu (xóa, mở link) vẫn tính là thành công
    return (r === undefined ? true : r) as T;
  } catch (e) {
    toast((e as Error).message, "error");
    return undefined;
  }
}

export type ToastKind = "ok" | "error";
type ToastFn = (msg: string, kind: ToastKind) => void;
let toastImpl: ToastFn = () => {};
export const setToast = (fn: ToastFn) => { toastImpl = fn; };
export const toast = (msg: string, kind: ToastKind = "ok") => toastImpl(msg, kind);

export const fmtTime = (s: string | null) => (s ? s.slice(11, 16) : "—");
export const fmtDate = (s: string | null) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)} ${s.slice(11, 16)}` : "—");
export function elapsed(from: string | null, to?: string | null, now = Date.now()): number {
  if (!from) return 0;
  const a = new Date(from.replace(" ", "T")).getTime();
  const b = to ? new Date(to.replace(" ", "T")).getTime() : now;
  return Math.max(0, Math.floor((b - a) / 1000));
}
export const clock = (sec: number) => {
  sec = Math.max(0, Math.floor(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
};
export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
}
export const tiktokProfile = (nick: string) => `https://www.tiktok.com/@${encodeURIComponent(nick.replace(/^@/, "").trim())}`;
export const TIKTOK_STUDIO = "https://www.tiktok.com/tiktokstudio";
