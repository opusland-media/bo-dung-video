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

## 4 hiệu ứng mới (anh Hoàng duyệt 23/12/2026, học cách kể từ kênh Team Rùa Review)
Mã: `src/components/BanDoFX.tsx`. Xem thử: composition `BanDoFXDemo` (22 giây, lấy khu sân bay Long Thành làm ví dụ). Dùng khi hợp nội dung, không nhồi cả bốn vào một video.
1. **Đặt chồng diện tích** (`ChongDienTich`): nhấc nguyên một vùng (cắt từ ảnh vệ tinh theo ranh) đặt lên vùng khác, chạm xuống thì có vòng lan. Dùng khi nói "rộng gấp mấy lần".
   - Bắt buộc tính `tyLe` bằng `tyLeThat()` (bản đồ web phóng to theo vĩ độ, đặt bừa là sai diện tích). Số lần tính bằng `dienTichHa()` hoặc theo tài liệu, luôn kèm "khoảng".
   - Ranh OpenStreetMap có thể khác diện tích quy hoạch: ranh sân bay Long Thành trên OSM chỉ khoảng 2.800 ha (khu đang xây), không phải 5.000 ha. Trên hình phải nói rõ đang so phần nào.
2. **Ảnh vệ tinh qua các năm** (`VeTinhQuaNam` + `NhanNam`): cùng một khung đất, vệt sáng quét ngang đổi năm. Tải ảnh: `tools/anh-lich-su.py`.
   - **Năm ghi trên hình là năm CHỤP** (`ngay-chup.json`), không phải năm phát hành: bản phát hành 2019 của khu Long Thành thật ra chụp tháng 2/2018, bản 2024 chụp 2023.
   - Ghi nguồn "Ảnh vệ tinh: Esri, Maxar".
3. **Con dấu, tờ lịch** (`ConDau`, `ToLich`): đóng dấu đỏ lên ảnh/giấy tờ, tờ lịch lật tới ngày cần nói. Tiếng `cs_foley/desk_thock.wav` đúng lúc dấu chạm, `cs_foley/paper_slide.wav` lúc lật lịch.
   - Chữ trên dấu phải đúng tình trạng pháp lý (mới là chủ trương thì không đóng "ĐÃ DUYỆT"). Không vẽ giả con dấu của cơ quan nhà nước (không quốc huy, không tên cơ quan).
4. **Bản đồ ban đêm** (`BanDoDem`): trời tối, đèn lan ra từ nơi đang nói. Tạo ảnh: `tools/ban-do-dem.py` (đèn rải theo đường thật trên OSM). Hợp với đoạn kết, nói về tương lai. Trên hình ghi "Minh họa".

## Bản đồ 3D và màu thật (góp ý 24/12/2026, video metro Thủ Thiêm)
- Mã: `src/components/BanDo3D.tsx`, cách dùng xem `CBDSMetroTTLT.tsx`.
- Tàu metro TP.HCM: màu theo tàu metro số 1 thật (ảnh VnExpress): thân bạc sáng, dải xanh dương `#0A84D0` sát mái và dưới cửa sổ, buồng lái kính đen ở cả hai đầu. Cầu cạn màu bê tông, hai đường ray, viền vàng mảnh để nhận ra tuyến.
- Đường ô tô: vẽ thành con đường thật (nhựa, vạch sơn, dải phân cách cây xanh, 2 làn mỗi chiều); xe nằm gọn trong làn, đi bên phải, hai chiều ngược nhau (`veCaoToc`, `veXe`).
- Nhà cao tầng nổi 3D (`But3D.nha`): anh Hoàng cho làm thử 24/12/2026 trong video metro Thủ Thiêm, anh xem clip và duyệt đưa vào bản chính cùng ngày. Ranh và chiều cao từ OpenStreetMap (`CBDSMetroTTLTNha.json`), trên hình phóng cao 1,7 lần.

## Kiểu chữ riêng của kênh: CHỜ ANH HOÀNG CHỌN (24/12/2026)
Anh Hoàng bác ba mẫu biển báo, sơn mài, gạch bông ("sến lắm"). Đã chốt: **màu bản đồ và hiệu ứng giữ như cũ; KHÔNG phủ lớp mờ ở đầu trên và dưới video; thẻ bo tròn phải thay bằng kiểu hiện đại hơn; chữ và màu chữ phải sang.**
- Ba kiểu đang chờ chọn ở `src/compositions/PhongCachThu.tsx` (mỗi kiểu 2 khung: mở đầu, số liệu): 1 tạp chí (chữ có chân, không khung, vạch kẻ mảnh), 2 dải vuông (chữ đen trên dải ngà ôm từng dòng, nhấn cam), 3 chữ đứng trong cảnh 3D (nhà và cầu che phía trước, nhấn vàng chanh).
- Anh Hoàng chê cả ba kiểu trên ("mờ nhạt chán quá, k có sang") và hỏi kiểu chữ của Team Rùa Review. Đang chờ chọn kiểu 4 (chữ khối vàng kim loại) hoặc 5 (trắng, nhấn vàng): Montserrat 900 chữ hoa, chuyển sắc, thành chữ dày, đặt giữa, biển vát góc (`KimLoai`, `Khoi`, `Bien`).
- **Mới nhất:** anh Hoàng gửi video Đình Văn Media làm mẫu. Clip thử `ThuCumChu` có 4 màu trong `MAU` (vàng, xanh, bạc 3D, sâm panh 3D); anh Hoàng muốn sang hơn vàng và xanh, gợi ý bạc 3D hoặc đổ bóng nhẹ. Bản `bac` (bạc 3D) anh Hoàng đã chốt 24/12, chuyển màu phải mềm, nửa trên chữ thật sáng; chọn A `bac` (sáng trên), không dùng B `bacNguoc`. Đã gắn vào `CBDSMetroTTLT` (mảng `CUM`), xem `docs/reference-phong-cach-dinh-van-media.md`.
- `BanDo3D`: `muMo={[0.96, 3]}` để sương chỉ còn sát chân trời; `But3D.bang` dựng chữ đứng trong cảnh; `But3D.tranh` chữ sơn trên mặt đất. Bỏ lớp mờ thì chữ không khung phải có bóng dày hơn (`shadow` trong `CBDSMetroTTLT.tsx`).
- Lỗi cần tránh: tấm màu đặc phủ sát đáy lên khung 3D làm phần trên bản đồ bị đen đúng bằng chiều cao tấm đó. Cho màu trong suốt nhẹ (`rgba(..., .985)`) là hết.

## Khu đô thị 3D mọc lên trên vệ tinh (anh Hoàng duyệt 25/12/2026)
- Bản 2 (sau góp ý "chân thật hơn"): lớp `HauKy` chồng bóng khe kẽ (SSAO) và chỉnh màu lên hình đã vẽ; nước phải êm (hệ số pháp tuyến 0,5), mái ngói bớt cam, cây ngoài dự án chỉ hiện khi máy quay lại gần (nhìn xa thành chấm đen). Hồ bơi, sân bóng, cột đèn, lối dạo là minh họa.
- Mã: `src/components/KhuDoThi3D.ts` (three.js), clip thử `CBDSBaDiemThu`; dữ liệu sinh bằng `tools/ba-diem/sinh-mat-bang.py` từ bản đồ sử dụng đất 1/500 nắn vào ảnh vệ tinh.
- Có: hồ soi bóng, bóng nắng, cây, xe chạy, chuyển chiều tối lên đèn. Trên hình phải ghi "Mô hình minh họa theo quy hoạch 1/500".
- Xuất: thêm `--gl=swangle`. three.js trộn sương sau bước chỉnh màu, nên màu sương và màu trời ở chân trời phải khai cùng một giá trị.

## Góp ý 25/12/2026 (video nút giao An Phú)
- Máy quay: không nghiêng và bay sát nút giao (chóng mặt). Đứng xa vừa phải (khoảng 700 m bề ngang khung với cảnh nghiêng, `s` 12–14,5, nghiêng 42–47 độ), xen kẽ cảnh phẳng để thấy tổng thể. Mẫu: `KEYS` trong `CBDSAnPhu.tsx`.
- Hàng chữ nhỏ trên cùng của cụm chữ: dồn trái, viết liền mạch, không tách hai đầu. Đã là mặc định của `CumChu`. Vì đọc liền nên mẩu thứ hai không viết hoa đầu chữ (trừ tên riêng).
- Ảnh, video trám: dải ngang phủ hết bề rộng, mở ra từ một vạch sáng, ghi nguồn ngay trên hình (`KhungTram`).
