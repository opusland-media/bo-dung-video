---
name: video-ban-do-ha-tang
description: Làm video tin hạ tầng/BĐS kênh Chuyện BĐS dạng bản đồ vệ tinh Mapbox (dọc 1080×1920) từ bài báo: kịch bản, giọng Gemini, dữ liệu OpenStreetMap, dựng Remotion theo mẫu CBDSGiaDinh/CBDSVd2, kiểm tra, ảnh bìa dọc, Drive, báo Zalo, đăng FB/YouTube khi được duyệt.
---

# Video bản đồ tin hạ tầng (quy trình đã dùng 15–23/12/2026)

Đọc trước: `CLAUDE.md`, bàn giao mới nhất `docs/handoff-*.md`, `docs/video-hang-ngay.md` (bảng chủ đề + lịch), `docs/hieu-ung-video-ban-do.md` (hiệu ứng đã duyệt, luật khoanh vùng).
Mẫu code mới nhất: `src/compositions/CBDSVd2.tsx` (+ `CBDSVd2Data.ts`, `CBDSVd2Timing.ts`, `CBDSThumbVd2.tsx`) và `CBDSGiaDinh.tsx`.

## Luật của anh Hoàng (không được quên)
- **Hiểu đúng đề trước khi làm.** Tên dự án/tuyến lạ thì tìm báo (WebSearch extended) và HỎI lại nếu không chắc. Bài học 23/12: anh nói "Vành đai 2.5" (tuyến trung gian trong quy hoạch 100 năm, QĐ 7308/QĐ-UBND 31/10/2026), em tự kết luận "không có" rồi làm nhầm đoạn 2,5 km Vành đai 2. Không được tự đổi đề.
- **Duyệt trước rồi đăng**: không đăng nền tảng nào khi anh chưa duyệt đúng video đó.
- Số liệu chỉ lấy từ báo/tài liệu, giá kèm "khoảng/hơn"; video quảng cáo chỉ nói lợi ích. Không để SĐT.
- Nhắc phường/quận/TP/tỉnh nào thì khoanh vùng nơi đó (viền mảnh). Thêm hiệu ứng mới phải hỏi trước.
- Lời đọc viết đủ "Chuyện Bất Động Sản", không viết "BĐS" hay "Bê Đê Ét" (góp ý 25/12).
- Hàng chữ nhỏ trên cùng dồn trái, viết liền mạch, không tách hai đầu. Máy quay không nghiêng và bay sát nút giao; xen kẽ phẳng và nghiêng từ xa (góp ý 25/12, mẫu `CBDSAnPhu.tsx`).
- Chữ trong vùng an toàn x108–972, y150–1770. Bìa chỉ làm DỌC. Dòng nguồn dưới đáy chỉ ghi tên báo.
- Không in token/khóa ra log; YouTube chỉ dùng `~/.config/chuyenbds/yt_minhhoang.json` hoặc biến `YT_MINHHOANG_REFRESH_TOKEN` (không dùng `YT_REFRESH_TOKEN`). Mapbox: biến `MAPBOX_TOKEN`.

## Các bước
1. **Kịch bản** `docs/kich-ban/NN-ten.md` (bảng nhịp + lời đọc liền mạch, số viết thành chữ, nguồn) + `NN-ten.loi-doc.txt`.
2. **Giọng**: `python3 tools/tao-giong.py docs/kich-ban/NN-ten.loi-doc.txt public/<thu-muc>/voice.wav` (Gemini Orus, tự cắt câu dặn). Lấy mốc thời gian bằng faster-whisper medium int8 `word_timestamps` → file `...Timing.ts`. Kiểm tra số đọc đúng. **Chỉ dùng model `gemini-3.8-flash-tts`.** Hết lượt trong ngày thì chờ 15h (giờ VN) hạn mức làm mới, không đổi sang model khác: anh Hoàng nghe ra khác giọng dù cùng tên Orus (góp ý 23/12/2026).
3. **Ảnh vệ tinh**: `python3 tools/tai-ve-tinh.py Z lonW lonE latS latN outdir` → `sat.jpg` + `origin.txt`. Thường: z15 vùng chính, z17 chi tiết (đặt ÷4), z12 nền rộng (đặt ×8; tải đủ rộng để toàn cảnh không lộ đen). px z15 = `(lon+180)/360*2^15*256 - ox`.
4. **Dữ liệu OSM**: Overpass mirror `https://maps.mail.ru/osm/tools/overpass/api/interpreter`, chỉ truy vấn theo bbox + loại đường (truy vấn theo tên/regex hay bị timeout), lọc tên ở máy. Ranh phường: Nominatim `lookup?osm_ids=R<id>&polygon_geojson=1` (UA `bdv-map/1.0`). Viết script sinh `...Data.ts` (xem mẫu sinh dữ liệu trong lịch sử: vd2/gen.py — nối way, cắt đoạn, binning).
5. **Dựng**: chép khung `CBDSVd2.tsx` (camera Hermite [giây,cx,cy,s]; muốn camera đứng yên thì thêm 2 khóa trùng vị trí; ZONES khoanh vùng; LABELS thẻ ghim; BEATS info/cards/cap; Car/Tip/RouteLine). Đăng ký trong `src/Root.tsx`. `npx tsc --noEmit`.
6. **Xem thử** từng khung: `npx remotion still src/index.ts <Comp> out.png --frame=N --scale=0.5` (chạy lần lượt, không song song). Ghép sheet để soát.
7. **Kiểm tra**: vùng an toàn `npx remotion render ... --props='{"safeCheck":true,"sfx":false}' --scale=0.25 --every-nth-frame=5 --muted --log=verbose | grep SAFE_FAIL` (phải 0). Xuất `--concurrency=1`, nén `ffmpeg -crf 24 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart`, kiểm tra chớp nháy bằng signalstats YAVG (không có cặp nhảy >3 đổi dấu).
8. **Bìa dọc**: luôn có lớp mờ nhẹ trên và dưới (góp ý 25/12, mẫu `CBDSThumbAnPhu.tsx`; trong video thì không). chép `CBDSThumbVd2.tsx` (nền = khung video `bare`), xuất PNG + JPG (`ffmpeg -q:v 3`).
9. **Gói đăng** `outputs/hang-ngay/<ngày>/`: video, `bia_doc_tiktok_facebook.png`, `bia_doc_youtube_shorts.jpg`, `noi_dung_dang_bai.txt` (TikTok/FB/YouTube), `ket-qua.json`. Drive: `bash tools/gui-drive.sh <files> | sed "s/${DRIVE_HOP_KEY}/***/g"`.
10. **Báo Zalo** (làm ngay khi video xong, không còn lịch 9h30): POST `http://103.98.152.62/thong-bao`, header `x-token` đọc từ biến `ZALO_NOTIFY_TOKEN` (hoặc file `~/.config/chuyenbds/notify_token`), JSON `{text, imageBase64}`; ghi `da_bao_zalo` vào ket-qua.json.
11. **Đăng (chỉ khi duyệt)**: `python3 tools/dang-facebook.py outputs/hang-ngay/<ngày>` và `python3 tools/dang-youtube.py outputs/hang-ngay/<ngày>`. Trước khi chạy lại vì lỗi, kiểm tra kênh đã có video chưa (tránh trùng). Ghi link vào ket-qua.json + bảng chủ đề trong `docs/video-hang-ngay.md`, commit.
12. Commit code + `public/<thu-muc>` (không commit `outputs/`, `inbox/`). Cuối phiên cập nhật `docs/handoff-<ngày>.md`.
