# Bot Zalo Opus Land

Bot chạy bằng một tài khoản Zalo phụ (thư viện không chính thức `zca-js`; tài khoản có thể bị Zalo khoá, chỉ dùng tài khoản phụ).

## Bot làm gì
- Trong nhóm, ai **tag tên bot** hoặc **trả lời vào tin của bot** → bot trả lời như một đồng nghiệp: hỏi gì cũng được, tự tra mạng khi cần tin mới, đọc được ảnh (gửi ảnh rồi tag bot). Số liệu dự án chỉ lấy từ tài liệu trong `kien-thuc/`. Dùng Gemini miễn phí (đổi sang Claude được). Logic trả lời ở `tro-ly.mjs`.
- **Ảnh bảng tính**: nhờ bot làm bảng (trả góp, so sánh chi phí, bảng giá…) → bot gửi ảnh PNG ngay trong câu trả lời. Bảng trả góp do code tính chính xác (`lichTraGop` trong `tro-ly.mjs`), phép tính khác dùng công cụ máy tính `tinh`. Vẽ bằng `bang-tinh.mjs` (resvg + font Be Vietnam Pro trong `fonts/`, giấy phép OFL).
- **Ảnh dự án**: hỏi ảnh phối cảnh dự án → bot gửi ảnh chủ bot lưu sẵn (gửi ảnh vào nhóm rồi tag bot "lưu ảnh dự án <tên>", lưu ở `data/anh-du-an/`), không có thì tìm trên mạng qua Tavily (cần `TAVILY_API_KEY`), ghi nguồn.
- **Tavily** (tra mạng có nội dung chi tiết + tìm ảnh): đăng ký miễn phí ở app.tavily.com, thêm `TAVILY_API_KEY=tvly-...` vào `.env`, rồi `systemctl restart zalo-bot`.
- **Ảnh mặt bằng / layout**: hỏi layout căn hộ dự án bất kỳ → bot tìm qua Tavily, AI lọc đúng bản vẽ mặt bằng rồi gửi.
- **Đánh dấu căn**: gửi ảnh mặt bằng (hoặc trả lời vào ảnh) rồi tag bot "đánh dấu căn 09" (được nhiều căn) → AI tìm vị trí căn, code khoanh khung màu + nhãn, gửi ảnh lại (`danh-dau.mjs`). Căn không thấy trên bản vẽ thì nói thật, không đoán.
- Bot không làm được (ảnh minh hoạ, file Excel, nhắn sau…) thì nói thẳng là chưa làm được, không hứa hẹn. Mỗi lần như vậy được ghi vào `data/chua-lam-duoc.md`; chủ bot tag bot "việc chưa làm được" để xem, rồi nhờ bổ sung chức năng.
- **Đổi sang Claude** (thông minh hơn, trả phí theo lượt dùng): thêm vào `.env` hai dòng `LLM=claude` và `ANTHROPIC_API_KEY=sk-ant-...` (tạo khoá ở platform.claude.com), giữ nguyên `GEMINI_API_KEY` (vẫn dùng để lọc ảnh và đánh dấu căn), rồi `systemctl restart zalo-bot`. Mặc định dùng Claude Opus 5.5, mức suy nghĩ `medium` (đổi bằng `CLAUDE_EFFORT=low|medium|high`). Muốn quay lại Gemini thì xoá dòng `LLM=claude`.
- Tag bot + **"đăng ký nhận thông báo"** → nhóm đó nhận thông báo video mới. **"huỷ nhận thông báo"** để tắt.
- Máy dựng video gửi `POST /thong-bao` (header `x-token: <NOTIFY_TOKEN>`, body `{"text": "...", "image": "<url ảnh, tuỳ chọn>"}`) → bot gửi vào các nhóm đã đăng ký.
- `GET /suc-khoe` → kiểm tra bot còn chạy.

## Trả lời bình luận Facebook (fanpage Chuyện BĐS)
- `fb-binh-luan.mjs` chạy chung trong bot: cứ 3 phút đọc bình luận mới trên các bài 30 ngày gần nhất, Gemini viết câu trả lời ngắn (xưng "em", gọi "anh/chị"), đăng trả lời từ trang.
- Chỉ dùng kiến thức trong `kien-thuc/` + nội dung bài; không bịa giá, không để số điện thoại, cần thông tin riêng thì mời nhắn tin trang (m.me/154488524414527).
- Bỏ qua: tag bạn bè, spam, quảng cáo, tục tĩu, xúc phạm. Một người trong cùng chuỗi được trả lời tối đa 2 lần. Tối đa 150 câu/ngày.
- Mỗi câu được giao ngẫu nhiên cách mở đầu và cách tra ranh quy hoạch, kèm 12 câu vừa đăng để khỏi lặp lại. Hỏi giá bồi thường, giá đất nhà mình thì không báo Zalo.
- Khách hỏi mua / xin giá / xin tư vấn → báo vào các nhóm Zalo đã đăng ký nhận thông báo, kèm link bình luận.
- **Khoá AI riêng cho Facebook**: tạo khoá Gemini ở một dự án Google khác (hạn mức tính theo dự án), thêm `FB_GEMINI_API_KEY=...` vào `.env`. Không có thì dùng chung `GEMINI_API_KEY` với bot Zalo. Chọn mẫu AI riêng: `FB_GEMINI_MODELS=a,b,c`.
- **Trả lời bù bình luận cũ**: lần chạy đầu gom bình luận 60 ngày gần nhất mà trang chưa trả lời (`FB_BU_NGAY`, đặt 0 để tắt), rồi trả lời bù từ từ, mới nhất trước: mỗi lượt 1 câu, tối đa 40 câu/ngày (`FB_BU_MOI_NGAY`), chỉ 8h–21h. Bình luận mới luôn được ưu tiên.
- Cài: trên VPS `cd /opt/bdv && git pull && cd zalo-bot && npm run fb-token` (dán App secret + mã người dùng từ Graph API Explorer có quyền `pages_manage_engagement`, `pages_read_user_content`), rồi `systemctl restart zalo-bot`. Xem thử AI sẽ trả lời gì (không đăng): `npm run fb-thu`. Tắt: đặt `FB_TRA_LOI=0` trong `.env` rồi khởi động lại.
- Theo dõi: `journalctl -u zalo-bot -f | grep FB:`; `GET /suc-khoe` có số câu đã trả lời hôm nay.

## Trả lời bình luận TikTok (kênh Chuyện BĐS)
- `tiktok-binh-luan.mjs` chạy chung trong bot, mỗi 180–300 giây (ngẫu nhiên, `TIKTOK_GIAY_TU`/`TIKTOK_GIAY_DEN`) trả lời 1 câu; đọc bình luận mới dưới video 60 ngày gần nhất. Quy tắc viết dùng chung với Facebook (`huongDan` trong `fb-binh-luan.mjs`), câu ngắn tối đa 150 ký tự, không link, không số điện thoại. Khách quan tâm → báo nhóm Zalo.
- Nối qua cổng chính thức **TikTok Social MCP Server** (`tiktok-api.mjs`), không cần xin duyệt ứng dụng, chỉ cần chủ kênh đăng nhập một lần mỗi năm. Tài liệu: https://business-api.tiktok.com/portal/docs/tiktok-social-mcp-server/v1.3
- Chỉ trả lời bình luận gốc, mỗi bình luận 1 lần; bình luận chủ kênh đã trả lời tay thì bỏ qua. Tối đa 100 câu/ngày.
- Bật: `npm run tiktok-dang-nhap` → `npm run tiktok-thu` (xem thử, không đăng) → đặt `TIKTOK_TRA_LOI=1` trong `.env` → `systemctl restart zalo-bot`. Tắt: đặt `TIKTOK_TRA_LOI=0` rồi khởi động lại.
- Trả lời bù bình luận cũ: đặt `TIKTOK_BU_NGAY=60` (tối đa 80 câu/ngày `TIKTOK_BU_MOI_NGAY`, chỉ 8h–21h, bình luận mới được ưu tiên). Theo dõi: `journalctl -u zalo-bot -f | grep TikTok:`; `GET /suc-khoe` mục `tiktok_binh_luan`.

## Cài lên VPS (Ubuntu 22.04/24.04)
1. Chép thư mục này lên VPS, ví dụ `/opt/zalo-bot`.
2. `bash cai-dat.sh` (cài Node 22, thư viện, dịch vụ tự khởi động, tạo `.env` với mã NOTIFY_TOKEN ngẫu nhiên).
3. Điền `GEMINI_API_KEY` (miễn phí) vào `.env` để bot trả lời câu hỏi.
4. `npm run dang-nhap` → mở `data/qr.png`, quét bằng Zalo tài khoản phụ.
5. `systemctl start zalo-bot`, xem nhật ký: `journalctl -u zalo-bot -f`.

## Lưu ý
- Không mở Zalo Web của tài khoản bot ở nơi khác: Zalo chỉ cho một phiên web, bot sẽ bị ngắt.
- Cập nhật kiến thức: thêm/sửa file `.md` trong `kien-thuc/`, bot tự nạp lại.
- `data/` (phiên đăng nhập) và `.env` không được commit.

## Cập nhật bot lên bản mới

```bash
cd /opt/bdv && git pull && cd zalo-bot && npm ci --omit=dev && systemctl restart zalo-bot
```

## Thêm kiến thức cho bot

- **Nhanh, ngay trong nhóm Zalo** (chỉ chủ bot): lần đầu tag bot nhắn `nhận quyền dạy bot` (ai nhắn đầu tiên là chủ; muốn đổi thì xoá `owner` trong `data/config.json` rồi khởi động lại bot). Sau đó tag bot và nhắn `ghi nhớ: <thông tin>`. Bot lưu vào `data/ghi-nho.md` trên VPS (không lên git) và dùng ngay. Nhắn `quên điều vừa rồi` để xoá ghi nhớ mới nhất.
- **Tài liệu riêng, không công khai** (bảng giá, chính sách nội bộ): gửi lên VPS qua `POST /kien-thuc` (header `x-token: <NOTIFY_TOKEN>`, body `{"ten": "green-skyline", "noi_dung": "<markdown>"}`; `noi_dung` rỗng = xoá; `GET /kien-thuc` để xem danh sách). Lưu ở `data/kien-thuc/` trên VPS, không lên git, bot dùng ngay.
- **Lọc căn + bảng tính chính thức** (`bang-tinh-cty.mjs`, công cụ `loc_can`, `xuat_bang_tinh`): bot đọc giỏ hàng trên trang bảng tính công ty (`BANG_TINH_URL`, mặc định https://bangtinh.opusland.com.vn/) để lọc căn theo loại/tháp/tầng/hướng/giá/diện tích, và mở trang bằng Chromium ẩn để xuất **bảng tạm tính chính thức** (ảnh PNG và/hoặc PDF) gửi thẳng vào nhóm. Ví dụ: "lọc căn 2PN Green Skyline còn hàng", "bảng tính căn TW9-3-04 phương án nhanh, gửi PDF". Cần cài Chromium một lần trên VPS: `npx playwright install --with-deps chromium`.
- **Tài liệu công khai được** (FAQ chung): thêm file `.md`/`.txt` vào `kien-thuc/`, đẩy lên git, rồi trên VPS chạy `cd /opt/bdv && git pull`. Bot tự nạp lại, không cần khởi động lại.
