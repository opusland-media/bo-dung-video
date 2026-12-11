import React, { useEffect, useState } from "react";
import type { DashboardStats } from "../../shared/types";
import { api, fmtDate, toast, useData } from "../api";
import { useNav } from "../App";
import { Badge, Empty, SESSION_LABEL } from "../ui";

export function Dashboard() {
  const { go, openAssistant } = useNav();
  const [s, setS] = useState<DashboardStats | null>(null);
  // useData chỉ để nhận tín hiệu khi dữ liệu thay đổi
  const [sessions] = useData("sessions");
  useEffect(() => { api.stats().then(setS).catch((e) => toast(e.message, "error")); }, [sessions]);
  if (!s) return null;
  const cards = [
    { label: "Kênh TikTok", value: `${s.channels}/20`, sub: `${s.activeChannels} đang hoạt động` },
    { label: "Nhân viên", value: s.staff, sub: "phụ trách kênh" },
    { label: "Đang live", value: s.liveNow, sub: `${s.sessionsThisWeek} phiên trong 7 ngày`, hot: s.liveNow > 0 },
    { label: "Khách tiềm năng", value: s.leadsTotal, sub: `${s.leadsThisWeek} khách trong 7 ngày` },
  ];
  return (
    <div className="page">
      <header className="page-head">
        <div><h1>Tổng quan</h1><p>Tình hình các kênh và phiên livestream của đội.</p></div>
        <div className="actions">
          <button className="btn" onClick={() => go("channels")}>+ Thêm kênh</button>
          <button className="btn primary" onClick={() => go("sessions")}>+ Lên lịch phiên live</button>
        </div>
      </header>
      <div className="stats">
        {cards.map((c) => (
          <div key={c.label} className={`stat ${c.hot ? "hot" : ""}`}><span>{c.label}</span><b>{c.value}</b><small>{c.sub}</small></div>
        ))}
      </div>
      <section className="panel">
        <h2>Phiên gần đây</h2>
        {s.recentSessions.length === 0 ? (
          <Empty>Chưa có phiên livestream nào. Bấm <b>Lên lịch phiên live</b> để bắt đầu.</Empty>
        ) : (
          <table className="table">
            <thead><tr><th>Phiên</th><th>Kênh</th><th>Thời gian</th><th>Trạng thái</th><th className="num">Câu hỏi</th><th className="num">Khách</th><th></th></tr></thead>
            <tbody>
              {s.recentSessions.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.title || "(chưa đặt tên)"}</b></td>
                  <td>{r.channelName ?? "—"}</td>
                  <td>{fmtDate(r.startedAt ?? r.plannedAt)}</td>
                  <td><Badge kind={r.status}>{SESSION_LABEL[r.status]}</Badge></td>
                  <td className="num">{r.questions}</td>
                  <td className="num">{r.leads}</td>
                  <td className="right"><button className="btn small" onClick={() => openAssistant(r.id)}>Mở trợ lý</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
