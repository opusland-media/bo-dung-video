Tiếp tục công việc từ handoff đã chốt trước đó.

Đầu vào: `$ARGUMENTS` = tên handoff (có thể trống).

## Bước 1 — Xác định file
- Có `$ARGUMENTS`: đọc `handoffs/$ARGUMENTS.md` (thêm `.md` nếu thiếu).
- Không có: đọc `handoffs/.last` để lấy tên file, rồi đọc `handoffs/<tên>`.
- Không tìm thấy file: báo rõ và liệt kê các file trong `handoffs/` để người dùng chọn. Không tự đoán.

## Bước 2 — Xác nhận
Tóm tắt ĐÚNG 3 dòng:
1. Đang làm gì (mục tiêu, mã việc).
2. Đã xong gì (file/kết quả chính).
3. Bước tiếp theo sẽ làm.

## Bước 3 — Làm tiếp ngay
Thực hiện luôn bước tiếp theo trong mục 4 của handoff, không hỏi lại nếu bước đó rõ ràng. Chỉ đọc đúng file cần sửa, không đọc lại toàn bộ repo.

## Bước 4 — Kết thúc tin nhắn
Cuối tin nhắn, liệt kê 1 dòng tên các file khác còn lại trong `handoffs/` (bỏ `.last` và thư mục `done/`). Nếu không còn file nào thì bỏ qua dòng này.
