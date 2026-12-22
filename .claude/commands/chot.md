Chốt phiên làm việc thành file handoff gọn (tối đa 25 dòng).

Đầu vào: `$ARGUMENTS` = tên handoff (có thể trống). Ví dụ: `/chot video-doc-gia-hang`.

## Bước 1 — Đặt tên
- Có tên: dùng tên đó, bỏ dấu cách thành gạch ngang, viết thường không dấu (ví dụ `video-doc-gia-hang`).
- Không có tên: tự đặt tên ngắn theo việc đang làm, dạng `<mã việc>-<việc>` (mã: `video-doc`, `borderwise`, `bds`, `app`). Báo lại tên đã đặt cho người dùng.

## Bước 2 — Ghi file `handoffs/[tên].md`
Ghi ĐÈ nếu file đã có. Tối đa 25 dòng, đúng 4 mục sau:

```
# [tên]  (ngày hôm nay)
## 1. Kênh/mục tiêu
- Mã việc, sản phẩm đang làm (video/thumbnail/ảnh giá/bảng tính), người dùng là ai (chỉ tên, KHÔNG ghi SĐT).
## 2. Đã xong + file/kết quả
- Việc đã hoàn thành, kèm đường dẫn file (ví dụ `outputs/x.mp4`, `src/compositions/...`) hoặc link Drive đã gửi.
## 3. Đã thử nhưng lỗi/bỏ
- Cách đã thử, lỗi gặp phải (1 dòng mỗi lỗi), vì sao bỏ.
## 4. Đang dở & bước tiếp theo
- Việc còn dang dở, bước đầu tiên cần làm khi mở phiên mới.
```

Quy tắc nội dung:
- Không chép code dài, không chép log web hay log lệnh thô. Chỉ ghi kết luận và đường dẫn.
- Không ghi mật khẩu, token, DRIVE_HOP_KEY hay số điện thoại.

## Bước 3 — Ghi con trỏ
Ghi đúng 1 dòng là tên file vừa chốt (không kèm đường dẫn, ví dụ `video-doc-gia-hang.md`) vào `handoffs/.last`, ghi đè.

## Bước 4 — Commit & push (chỉ khi có git remote)
- Kiểm tra `git remote -v`. Nếu không có remote thì bỏ qua bước này và ghi 1 dòng "chưa đẩy lên git vì không có remote".
- Nếu có remote: chỉ `git add handoffs/` (KHÔNG add file code hay file khác), commit với thông điệp `handoff: [tên]`, rồi `git push -u origin <nhánh hiện tại>`. Lỗi mạng thì thử lại tối đa 4 lần.
- KHÔNG tự push code chưa xong. Không push nếu người dùng chưa yêu cầu cho phần code.
- Nếu push lỗi: báo rõ lỗi đó cho người dùng, không che giấu.

## Bước 5 — Báo lại
- Tên file đã chốt, đường dẫn, và kết quả push (thành công hoặc lỗi).
- Nhắc 1 dòng: "Anh/chị có thể đóng tab này và mở phiên mới khi quay lại; gõ `t` hoặc `tiếp` để làm tiếp."
