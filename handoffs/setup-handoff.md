# setup-handoff  (2026-12-22)
## 1. Kênh/mục tiêu
- Thiết lập hệ thống handoff gọn nhẹ, tiết kiệm token cho repo đám mây opusland-media/bo-dung-video.
- Chưa có mã việc cụ thể; thiết lập chung cho cả team (video-doc, borderwise, bds, app).

## 2. Đã xong + file/kết quả
- Tạo `handoffs/` và `handoffs/done/` (có `.gitkeep` để git theo dõi).
- Tạo `.claude/commands/chot.md` (lệnh `/chot [tên]`) và `.claude/commands/tiep.md` (lệnh `/tiep [tên]`).
- Thêm mục handoff và tiết kiệm token vào `CLAUDE.md`, giữ nguyên nội dung cũ.
- Commit `b203709` đã push lên nhánh `claude/sleepy-curie-4jgxhz`.

## 3. Đã thử nhưng lỗi/bỏ
- Không có lỗi lớn. Git không theo dõi thư mục rỗng, nên thêm `.gitkeep` vào hai thư mục.

## 4. Đang dở & bước tiếp theo
- Không còn việc dở trong phần thiết lập.
- Bước tiếp theo: khi mở phiên mới, gõ `t` để thử `/tiep setup-handoff` và kiểm tra lệnh hoạt động.
