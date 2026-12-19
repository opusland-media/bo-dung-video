# Bộ hiệu ứng video bản đồ (Chuyện BĐS)

Anh Hoàng dặn 18/12/2026: lưu lại các hiệu ứng để dùng cho video sau. **Muốn thêm hiệu ứng mới, nâng cấp cho xịn hơn thì HỎI anh Hoàng trước khi làm** (nói rõ thêm gì, trông ra sao, mất thêm bao lâu). Những hiệu ứng trong file này đã được duyệt, cứ dùng.

## Luật bắt buộc: nói tới vùng nào thì khoanh vùng đó
Lời đọc nhắc tới **phường, xã, quận, huyện, thành phố, tỉnh hay đất nước** nào thì trên bản đồ phải **khoanh vùng** đúng nơi đó, đúng lúc lời đọc nhắc tới:
1. Viền ranh giới **vẽ dần** quanh vùng (khoảng 2 giây). **Viền MẢNH cho sang** (anh Hoàng dặn 18/12/2026: dày quá nhìn không sang): nét chính khoảng 2 px trên màn hình, lớp phát sáng nhẹ khoảng 4 px, chỉ sáng mảnh bên trong < 1 px.
2. Lòng vùng tô màu nhạt, **nhịp thở nhẹ** (độ đậm dao động).
3. Phần bên ngoài làm **tối đi** một chút để vùng nổi bật (nếu không che mất tuyến đường đang nói).
4. Nhãn tên vùng bật ra ở giữa hoặc cạnh vùng (khung chữ, chữ vàng/trắng).
5. Camera đưa tới để cả vùng nằm gọn trong khung, rồi mới đi tiếp.

- Ranh giới lấy từ OpenStreetMap: tìm relation bằng Nominatim (`-A "bdv-map/1.0"`), tải `api.openstreetmap.org/api/0.6/relation/<id>/full.json`, nối các way thành vòng kín, đổi sang toạ độ điểm ảnh theo `origin.txt`. Dùng ranh **sau sáp nhập** (phường mới, TP.HCM mới gồm Bình Dương, Bà Rịa – Vũng Tàu).
- Mẫu code: ranh phường Thủ Dầu Một trong `src/compositions/CBDSBoiThuongTDM.tsx` (dữ liệu `ward` trong `CBDSBtRegion.ts`).
- Vùng lớn (tỉnh, nước): dùng lớp bản đồ zoom thấp (như lớp `region` ở `CBDSVanhDai4.tsx`), viền dày hơn, có thể tô từng tỉnh một màu như các đoạn Vành đai 4 (TP.HCM xanh, Đồng Nai cam, Tây Ninh xanh lá).

## Hiệu ứng đã duyệt
**Bản đồ, camera**
- Ảnh vệ tinh Mapbox phủ kín màn hình dọc, mép trên/dưới làm mờ dần để chữ dễ đọc (không để khoảng đen).
- Camera đi theo đường cong spline mượt qua các điểm chính, có đoạn bám theo xe/tàu; không lia qua lia lại.
- Bản đồ nghiêng 3D (perspective) cho cảnh tổng quan. Nhớ xuất `--concurrency=1` và kiểm tra chớp nháy.

**Tuyến đường, phương tiện**
- Tuyến vẽ dần theo lời đọc, có lớp phát sáng (`Glow` / `RouteLine`); đoạn trên cao nét liền, đoạn ngầm nét đứt; mỗi đoạn/tỉnh một màu.
- Tàu metro, ô tô, xe tải chạy dọc tuyến theo đúng làn (`Car`, `Truck` trong `CBDSVanhDai4.tsx`).
- Đường liên quan (cao tốc khác, quốc lộ) hiện mờ hơn với màu riêng, có nhãn tên; điểm giao nhau nhấp nháy.

**Điểm, nhãn**
- Ghim (`Pin`, `Dot`) có vòng sóng lan ra cho ga, nút giao, cảng, sân bay.
- Mọi địa điểm được nhắc tới đều phải chỉ ra: ga đầu/cuối, các ga, depot (tô vùng), cầu, nút giao.
- Nhãn chữ HTML nằm trong vùng an toàn x108–972, y150–1770; chữ quan trọng tô vàng (`Rich`).
- Nhãn tên đường (`Tag`) bật ra khi lời đọc nói giá đường đó.

**Số liệu trên bản đồ**
- Cột giá 3D mọc lên tại từng con đường, cao theo giá; bong bóng giá nổi trên cột.
- Dòng tiền (hạt sáng) chạy về vùng nhận bồi thường / đầu tư.
- Thanh tiến độ (ví dụ 7/10 dự án đã khởi công), số đếm chạy lên (`BigCount`), bảng số liệu (`Board`), biểu tượng người (`Person`) cho số hộ dân.

**Chữ, âm thanh**
- Phụ đề (`Caption`) bám theo lời đọc (mốc whisper), từ khoá đổi màu.
- Khung chữ (`Box`, `Kicker`) trượt vào và mờ ra theo từng đoạn.
- SFX "tách" khi chữ/nhãn hiện, swoosh chỉ khi chuyển cảnh lớn.
- Dòng nguồn nhỏ sát đáy màn hình: chỉ ghi "Nguồn: <tên báo>" (anh Hoàng dặn 18/12/2026). Ghi "© Mapbox © OpenStreetMap © Maxar" trong phần mô tả YouTube, không ghi trên hình.

## Mẫu code để chép
- `src/compositions/CBDSBoiThuongTDM.tsx`: bản đồ 3D nghiêng, ranh phường, cột giá 3D, dòng tiền, bảng số liệu.
- `src/compositions/CBDSVanhDai4.tsx`: bản đồ 2D hai lớp (gần + vùng rộng), tuyến dài nhiều tỉnh, xe chạy, camera spline, thanh tiến độ.
- `src/compositions/CBDSTuyen.tsx`, `CBDSMetro1KD.tsx`, `CBDSCaoTocCT.tsx`: các mẫu tuyến trước đó.
- Ảnh bìa: `CBDSThumbVd4.tsx` (chỉ làm bìa dọc).

## Thẻ chú thích & khoanh vùng (anh Hoàng duyệt 18/12/2026, video Long Thành)
- Thẻ chú thích: nền tối đặc (không dùng `backdropFilter` — gây chớp khung khi xuất), bo góc 12, viền nhấn màu phía đường dẫn, dòng nhỏ in hoa màu + tên chữ trắng.
- Thẻ **ghim vào bản đồ** (vẽ trong lớp bản đồ): đi theo bản đồ, máy quay lên cao thì thẻ nhỏ lại, xuống thấp thì to ra. Không đặt thẻ theo toạ độ màn hình (bị rung). Thẻ trôi gần mép khung thì mờ dần.
- Vùng đã khoanh **giữ nguyên** tới hết video (không làm mờ); khi được nhắc lại thì sáng lên. Khi không nhắc, có thẻ tên nhỏ ở tâm vùng.
- Hình phải chạy **khớp từng chữ giọng đọc** (lấy mốc từ words.json của Whisper): nói tới đâu khoanh/hiện thẻ tới đó.
- Video sân bay: có máy bay cất/hạ cánh trên đường băng (có bóng đổ).
