# Sơ đồ công việc của anh Hoàng (cập nhật 23/12/2026)

Mỗi mảng việc có **một nhà** (nơi lưu trí nhớ) và **một phiên** đang mở. Trí nhớ = `CLAUDE.md` (luật) + skill (cách làm) + bàn giao (việc dở). Không dựa vào chat.

| Mảng | Nhà | Chạy ở | Bàn giao mới nhất | Tình trạng |
|---|---|---|---|---|
| Video Chuyện BĐS (tin hạ tầng, bản đồ) | kho `bo-dung-video` | Đám mây | `docs/handoff-2026-12-23.md` | Vành đai 2.5 đã đăng FB, YouTube 23/12 |
| Ảnh báo giá, bảng tính vay, phiếu app Opus Studio | kho `opus-studio` | Đám mây (+ mã app trên Mac `/Users/CLAUDE/apps/studio`) | `opus-studio/docs/handoff-2026-12-23.md` | Chờ thông tin 8 căn 2PN |
| Bot Zalo, trả lời bình luận FB và TikTok | kho `bo-dung-video`, thư mục `zalo-bot` + VPS | Đám mây/VPS | `docs/handoff-2026-12-25.md` | Đang chạy cả ba |
| Video dọc dự án (Green Skyline 3PN, 4K, 3D) | Mac `bots/bds-video-engine` | Máy Mac (cần GPU, file nặng) | Mac `~/handoffs/video-doc-gsl-3pn-4k.md` | Xong |
| Kênh YouTube Borderwise (tiếng Anh) | Mac `bots/geo-channel` + kho `borderwise-*` | Máy Mac | Mac `~/handoffs/borderwise-video-004.md` | Chờ chọn chủ đề #004 |
| Cho thuê xe VinFast (bài nhóm FB, hợp đồng) | Mac | Máy Mac | Mac `~/handoffs/fb-xe-dang-nhom-hop-dong.md` | Chờ anh trả lời lịch lễ |
| Adobe Stock (ảnh Tết) | Mac `bots/adobe-stock` | Máy Mac | Mac `~/handoffs/adobe-stock-anh-tet.md` | Kẹt Payoneer |
| Web SEO (Vinhomes Bà Điểm, AVA) | Mac | Máy Mac | Mac `~/handoffs/web-seo-vinhomes-ba-diem.md` | Chờ đăng nhập lại Tumblr/WordPress |
| Quản lý fanpage | Mac | Máy Mac | (xem phiên "Quản lý fanpage") | — |

## Vì sao trước đây "gõ tiếp mà không nhớ"
1. Ngày 22/12 lúc 10:28 anh chốt 5 phiên cùng lúc. Lệnh `t`/`tiếp` trên Mac chỉ đọc file `~/handoffs/.last` = file được ghi **sau cùng** → mở tab mới gõ `t` thì nó nạp nhầm mảng khác (tab "Video dọc + thumbnail" lại nạp bàn giao Borderwise).
2. Phiên đám mây không đọc được `~/handoffs/` và `memory/` trên Mac.
3. Nhiều bàn giao chỉ ghi việc dở, chưa ghi cách làm thành skill.
4. Phiên đám mây chạy model Haiku nhớ kém, hiểu sai luật.

## Cách dùng từ nay
- Mở phiên → chọn đúng **nhà** của mảng (kho trên đám mây hoặc thư mục trên Mac), chọn model Opus.
- Câu đầu: **"đọc handoff <tên mảng> rồi làm tiếp"** (không gõ trơn "t").
- Câu cuối: **"lưu skill + handoff"** (phiên đám mây: thêm "rồi gộp vào main").
- Một mảng chỉ một phiên mở; xong việc thì lưu trữ phiên.
