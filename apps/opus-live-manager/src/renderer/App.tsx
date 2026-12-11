import React, { createContext, useContext, useEffect, useState } from "react";
import type { Channel } from "../shared/types";
import { useData } from "./api";
import { Toasts } from "./ui";
import { Dashboard } from "./pages/Dashboard";
import { Channels } from "./pages/Channels";
import { Sessions } from "./pages/Sessions";
import { Assistant } from "./pages/Assistant";
import { Library } from "./pages/Library";
import { Settings } from "./pages/Settings";

export type Page = "dashboard" | "channels" | "sessions" | "assistant" | "library" | "settings";

interface Nav {
  page: Page; go: (p: Page) => void;
  channelId: number | null; setChannelId: (id: number | null) => void;
  sessionId: number | null; openAssistant: (sessionId: number) => void;
}
const NavCtx = createContext<Nav>(null!);
export const useNav = () => useContext(NavCtx);

const PAGES: { id: Page; label: string; icon: string }[] = [
  { id: "dashboard", label: "Tổng quan", icon: "◧" },
  { id: "channels", label: "Kênh & nhân viên", icon: "◉" },
  { id: "sessions", label: "Phiên livestream", icon: "▶" },
  { id: "assistant", label: "Trợ lý live", icon: "✦" },
  { id: "library", label: "Kịch bản & trả lời", icon: "☰" },
  { id: "settings", label: "Cài đặt", icon: "⚙" },
];

function stored(key: string): number | null {
  try { const v = localStorage.getItem(key); return v ? Number(v) : null; } catch { return null; }
}
function store(key: string, v: number | null) {
  try { v == null ? localStorage.removeItem(key) : localStorage.setItem(key, String(v)); } catch { /* không sao */ }
}

export function App() {
  const [page, setPage] = useState<Page>("dashboard");
  const [channelId, setChannelIdState] = useState<number | null>(() => stored("olm.channel"));
  const [sessionId, setSessionId] = useState<number | null>(() => stored("olm.session"));
  const [channels] = useData<Channel>("channels");

  // Kênh đã bị xóa thì bỏ chọn
  useEffect(() => {
    if (channelId != null && channels.length && !channels.some((c) => c.id === channelId)) setChannelId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channels, channelId]);

  const setChannelId = (id: number | null) => { setChannelIdState(id); store("olm.channel", id); };
  const openAssistant = (id: number) => { setSessionId(id); store("olm.session", id); setPage("assistant"); };

  // Phím tắt ⌘1…⌘6 chuyển màn hình
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      const i = Number(e.key) - 1;
      if (i >= 0 && i < PAGES.length) { e.preventDefault(); setPage(PAGES[i].id); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, []);

  const nav: Nav = { page, go: setPage, channelId, setChannelId, sessionId, openAssistant };
  const current = channels.find((c) => c.id === channelId);

  return (
    <NavCtx.Provider value={nav}>
      <div className="app">
        <aside className="sidebar">
          <div className="brand"><b>OPUS</b> LIVE MANAGER</div>
          <div className="switcher">
            <span>Kênh đang làm việc</span>
            <select aria-label="Chọn kênh" value={channelId ?? ""} onChange={(e) => setChannelId(e.target.value ? Number(e.target.value) : null)}>
              <option value="">Tất cả kênh ({channels.length})</option>
              {channels.map((c) => <option key={c.id} value={c.id}>{c.name}{c.nickname ? ` · @${c.nickname}` : ""}</option>)}
            </select>
          </div>
          <nav>
            {PAGES.map((p, i) => (
              <button key={p.id} className={page === p.id ? "active" : ""} onClick={() => setPage(p.id)} title={`⌘${i + 1}`}>
                <i>{p.icon}</i>{p.label}
              </button>
            ))}
          </nav>
          <div className="side-foot">{current ? <>Đang chọn: <b>{current.name}</b></> : "Đang xem tất cả kênh"}</div>
        </aside>
        <main className="content">
          {page === "dashboard" && <Dashboard />}
          {page === "channels" && <Channels />}
          {page === "sessions" && <Sessions />}
          {page === "assistant" && <Assistant />}
          {page === "library" && <Library />}
          {page === "settings" && <Settings />}
        </main>
      </div>
      <Toasts />
    </NavCtx.Provider>
  );
}
