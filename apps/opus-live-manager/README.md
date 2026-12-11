# OPUS LIVE MANAGER

Ứng dụng macOS hỗ trợ đội kinh doanh bất động sản vận hành livestream TikTok:
quản lý tối đa 20 kênh theo nhân viên, lịch và nhật ký phiên live, trợ lý live
(đồng hồ, kịch bản theo phần, máy nhắc chữ, câu hỏi khách, trả lời nhanh, ghi số khách)
và xuất báo cáo sau buổi live.

App **không** lưu mật khẩu TikTok, không tự đăng nhập, không tự tương tác, không tạo lượt xem.
Các nút “Trang kênh”, “TikTok Studio”, “Xem live” mở bằng trình duyệt mặc định của máy.

## Đóng gói file .dmg trên Mac (M1/M2/M3)

Cần Node.js 20 trở lên (tải ở nodejs.org). Mở Terminal:

```bash
cd bo-dung-video/apps/opus-live-manager
npm ci
npm run dist:mac
```

File cài đặt nằm trong thư mục `release/`:
`OPUS LIVE MANAGER-0.1.0-arm64.dmg`. Mở file .dmg, kéo app vào **Applications**.

Lần đầu mở app: macOS có thể báo “không xác định được nhà phát triển” vì app chưa ký bằng
chứng chỉ Apple Developer. Chuột phải vào app → **Mở** → **Mở**. Nếu vẫn bị chặn:

```bash
xattr -cr "/Applications/OPUS LIVE MANAGER.app"
```

## Chạy thử khi phát triển

```bash
npm ci
npm start          # build rồi mở app
npm test           # kiểm thử phần dữ liệu
xvfb-run -a node test/e2e/smoke.cjs   # kiểm thử đầu-cuối (Linux, cần Playwright)
```

## Dữ liệu

Một file SQLite trên máy:
`~/Library/Application Support/opus-live-manager/opus-live-manager.sqlite`.
Sao lưu bằng cách chép file này khi app đang tắt. File hỏng sẽ được giữ lại với đuôi
`.corrupt-…` và app tạo CSDL mới.

## Cấu trúc

- `src/main/db.ts` – SQLite (sql.js, chạy được trên Apple Silicon không cần biên dịch native), giới hạn 20 kênh, báo cáo HTML.
- `src/main/main.ts` – cửa sổ Electron, IPC, mở link an toàn (chỉ http/https).
- `src/main/preload.ts` – cầu nối `window.api` (contextIsolation + sandbox).
- `src/renderer/` – giao diện React: Tổng quan, Kênh & nhân viên, Phiên livestream, Trợ lý live, Kịch bản & trả lời, Cài đặt.
