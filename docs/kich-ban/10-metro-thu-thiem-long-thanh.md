# Kịch bản 10: Metro Thủ Thiêm – Long Thành, sao chưa khởi công?

Trạng thái: đã dựng 23/12/2026 (`CBDSMetroTTLT`), **chờ anh Hoàng duyệt, chưa đăng**. Dài 84 giây.
Lời đọc: `10-metro-thu-thiem-long-thanh.loi-doc.txt`. Mốc từng nhịp: `src/compositions/CBDSMetroTTLTTiming.ts`.

| Nhịp | Nội dung | Hình |
|---|---|---|
| hook | Hơn 46 km, 18 ga, Thủ Thiêm ra thẳng sân bay Long Thành | Tuyến tự vẽ, khoanh sân bay |
| lich | Từng đặt mục tiêu khởi công trước 30/6, tới giờ vẫn chưa | Tờ lịch 30/6/2026, đóng dấu "Chưa khởi công" |
| visao | Vì sao, và chạy qua đâu? | Lao từ toàn cảnh xuống Thủ Thiêm |
| thuthiem, binhtrung, phuhuu | Gặp metro số 2; trên cao qua Bình Trưng; Phú Hữu gặp metro số 6 đi Tân Sơn Nhất | Tàu chạy, metro số 2 và số 6 tự vẽ, khoanh phường, sân bay |
| re, vd3 | Qua Long Trường, rẽ nam, bám Vành đai 3, vượt sông Đồng Nai cạnh cầu Nhơn Trạch | Tàu qua sông, vẽ Vành đai 3 |
| dongnai, sanbay, depot | Giữa đường 25B, Nhơn Trạch, vượt QL51, xuống ngầm vào ga trong sân bay, depot Cẩm Đường | Tuyến đổi màu xanh ở đoạn ngầm |
| ga, von | 18 ga, giai đoạn 1 làm 14 ga; khoảng 134.000 tỷ, chưa gồm giải phóng mặt bằng | Ga bật sáng từng điểm |
| vuong, quydat | Nút thắt 1: quỹ đất trả cho nhà đầu tư chưa chốt | Bài Dân trí tô bút dạ, sơ đồ hợp đồng BT |
| hai, haidp, coche | Nút thắt 2: qua hai địa phương (hơn 11 km và hơn 35 km), cơ chế chưa thống nhất | Tuyến chia hai màu theo ranh, bài Dân trí |
| muctieu | Khởi công quý I/2027, hoàn thành 2030 | Trục thời gian |
| lui, duongbo | Bộ Xây dựng đề xuất lùi khai thác sân bay sang 10/2027; mấy năm đầu đi đường bộ | Bài Thanh Niên, xe chạy cao tốc |
| dem, chon, cta | Khi có metro, lên tàu tới thẳng nhà ga; bạn chọn metro hay xe? | Bản đồ đêm sáng đèn, tàu và máy bay |

## Nguồn
- Dân trí 23/12/2026 (Ngọc Tân): số km, số ga, vốn, PPP/BT, hai nút thắt, mục tiêu quý I/2027 và 2030, mục tiêu cũ trước 30/6. https://dantri.com.vn/thoi-su/metro-thu-thiem-long-thanh-cham-khoi-cong-vi-chua-chot-duoc-quy-dat-bt-20261223121326467.htm
- Thanh Niên 5/6/2026: hướng tuyến (Bình Trưng, Long Trường, song song Vành đai 3, trái cầu Nhơn Trạch, giữa đường 25B, vượt QL51, ngầm khi tới ranh sân bay), 14 ga giai đoạn 1.
- Thanh Niên 21/12/2026: Bộ Xây dựng báo cáo Chính phủ lùi khai thác sân bay Long Thành sang tháng 10/2027. **Mới là đề xuất**, Chính phủ chưa quyết.
- Tuyến, vị trí ga, ranh phường: OpenStreetMap (đang quy hoạch), đối chiếu bản đồ Dân trí. Đo trên bản đồ: ranh TP.HCM – Đồng Nai ở km 11,8 (báo ghi hơn 11 km), cả tuyến 45,7 km (báo ghi hơn 46 km).
- Trên hình chỉ chấm 13/14 ga giai đoạn 1: chưa tìm được vị trí chắc chắn của ga Long Thành 2.

## Ghi chú giọng đọc
**Phải làm lại bằng `gemini-3.8-flash-tts`** (góp ý 23/12: giọng không thống nhất với các video trước). Bản hiện tại:
Hết lượt `gemini-3.8-flash-tts` trong ngày nên dùng `gemini-3.8-flash-lite-tts`, cùng giọng Orus (cao độ 162 Hz, bằng giọng mẫu). Bản gốc đọc chậm hơn: đã rút khoảng lặng dài và tăng nhịp 1,07 lần, không lọc/EQ.

## Bản 2 (làm ngày 24/12, theo góp ý của người dùng 23/12)
Góp ý: giọng không thống nhất; tĩnh nhiều; không quay nghiêng bản đồ kiểu 3D; toàn quay xa nhìn chán.
- **Giọng:** `gemini-3.8-flash-tts`, không chỉnh nhịp, khớp lại mốc theo giọng mới.
- **Máy quay nghiêng 3D** (hiệu ứng đã duyệt, mẫu `CBDSBoiThuongTDM.tsx` dòng 794): mở đầu nghiêng bay dọc tuyến; đoạn tàu chạy nghiêng khoảng 50–60°, xoay nhẹ theo hướng tàu. Nhãn, thẻ chữ để ngoài lớp nghiêng, chiếu toạ độ ra màn hình cho chữ luôn đứng thẳng.
- **Quay gần:** bám sát tàu ở Thủ Thiêm, Phú Hữu, qua sông cạnh cầu Nhơn Trạch, đường 25B, cửa hầm, nhà ga sân bay. Tải Mapbox z16–z17 dọc tuyến; toàn cảnh chỉ dùng 2–3 lần, mỗi lần dưới 3 giây.
- **Khối nổi 3D:** đường ray trên cao có trụ và bóng đổ, ga là cột sáng dựng đứng, đoạn ngầm chìm xuống.
- **Bỏ đoạn tĩnh:** từ giây 35 đến 72 hiện gần như một khung toàn cảnh. Đổi: ga bật sáng khi máy lướt dọc tuyến; hai nút thắt có máy quay lượn quanh Thủ Thiêm và ranh giới trên sông; đoạn sân bay hạ thấp vào nhà ga. Không để hình đứng quá 2 giây.

### Tình trạng bản 2 (sáng 24/12)
- Phần hình ĐÃ XONG: bản đồ 3D thật bằng three.js (`src/components/BanDo3D.tsx`), dùng trong `CBDSMetroTTLT.tsx`. Mọi mốc trong file tính theo giọng bản 1 ("giờ gốc").
- Ô ảnh z16–z17 không đưa lên git. Máy mới phải tải lại: `python3 tools/tai-o-3d.py public/cbds_ttlt/tuyen.json public/cbds_ttlt/o3d` (1–2 phút).
- CÒN GIỌNG (hạn mức mới từ 15h giờ VN): sao `voice.wav` bản 1 ra chỗ khác làm giọng gốc (bản git 731f687), chạy `tools/tao-giong.py` ghi đè `voice.wav`, rồi `python3 tools/khop-giong.py <giọng gốc> public/cbds_ttlt/voice.wav src/compositions/CBDSMetroTTLTTiming.ts`. Hình tự khớp theo giọng mới, không sửa từng mốc.
- Xuất: `npx remotion render src/index.ts CBDSMetroTTLT outputs/x.mp4 --gl=swangle --concurrency=3 --timeout=90000` (0,45 giây mỗi khung, khoảng 20 phút).

### Bình luận cập nhật cho video sân bay Long Thành (19/12): anh Hoàng duyệt 24/12. Facebook ĐÃ ĐĂNG (comment_id 1489591893152434, chưa ghim). YouTube chưa đăng: khoá chỉ có quyền đăng video, anh tự dán
> Cập nhật 24/12: Bộ Xây dựng đã báo cáo Chính phủ, đề xuất lùi khai thác thương mại sân bay Long Thành sang tháng 10/2027, thay cho mốc 24/12/2026 nói trong video. Đây mới là đề xuất, đang chờ Chính phủ quyết định. Có quyết định chính thức mình cập nhật ngay. (Theo Thanh Niên, 21/12/2026)

### 24/12: anh Hoàng duyệt đưa nhà cao tầng 3D vào bản chính
Bìa dọc đã làm lại theo cảnh 3D (`CBDSThumbMetroTTLT`), anh Hoàng ĐÃ DUYỆT bìa 24/12. Còn lại: giọng Orus chuẩn (sau 15h), `tools/khop-giong.py`, xuất 1080p, `tools/soat-chop.py`, vùng an toàn, Drive, đưa anh duyệt trước khi đăng.
