import React, { useEffect, useState } from "react";
import { api } from "../api";

export function Settings() {
  const [path, setPath] = useState("");
  useEffect(() => { api.dataPath().then(setPath).catch(() => {}); }, []);
  return (
    <div className="page">
      <header className="page-head"><div><h1>Cài đặt</h1><p>Thông tin dữ liệu và phiên bản.</p></div></header>
      <section className="panel prose">
        <h2>Dữ liệu</h2>
        <p>Toàn bộ dữ liệu (kênh, nhân viên, phiên live, câu hỏi, khách) lưu trong một file SQLite trên máy này, không gửi lên máy chủ nào:</p>
        <code className="path">{path}</code>
        <p>Muốn sao lưu, chép file này sang nơi khác khi app đang tắt. Muốn chuyển sang máy khác, chép file vào đúng vị trí đó trên máy mới.</p>
        <h2>Mở trang TikTok</h2>
        <p>Các nút “Trang kênh”, “TikTok Studio”, “Xem live” mở bằng trình duyệt mặc định của máy. Mỗi nhân viên đăng nhập tài khoản của mình trên trình duyệt (Chrome hỗ trợ nhiều Hồ sơ/Profile nếu một máy dùng chung).</p>
        <p>App không lưu mật khẩu TikTok, không tự đăng nhập, không tự tương tác, không tạo lượt xem.</p>
        <h2>Phím tắt</h2>
        <p>⌘1–⌘6: chuyển màn hình · Máy nhắc chữ: Space chạy/dừng, ↑↓ tốc độ, +/− cỡ chữ, M lật gương, Esc thoát.</p>
        <h2>Phiên bản</h2>
        <p>OPUS LIVE MANAGER 0.1.0 (MVP)</p>
      </section>
    </div>
  );
}
