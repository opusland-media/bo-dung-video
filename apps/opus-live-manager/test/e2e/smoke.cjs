// Kiểm thử đầu-cuối: chạy app Electron thật và bấm qua các luồng chính.
const { _electron: electron } = require("playwright");
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");

const shots = process.argv[2] || path.join(os.tmpdir(), "olm-shots");
fs.mkdirSync(shots, { recursive: true });
const userData = fs.mkdtempSync(path.join(os.tmpdir(), "olm-e2e-"));
const errors = [];
const step = (m) => console.log("✓", m);

(async () => {
  const app = await electron.launch({ executablePath: require("electron"), args: [path.join(__dirname, "../.."), "--no-sandbox"], env: { ...process.env, OLM_USER_DATA: userData } });
  // Không mở trình duyệt thật / hộp thoại lưu file trong lúc test
  await app.evaluate(({ shell, dialog }, dir) => {
    global.__opened = [];
    shell.openExternal = async (u) => { global.__opened.push(u); };
    shell.openPath = async () => "";
    dialog.showSaveDialog = async (_w, o) => ({ canceled: false, filePath: dir + "/" + o.defaultPath.split(/[\\/]/).pop() });
  }, userData);
  const w = await app.firstWindow();
  w.on("pageerror", (e) => errors.push(String(e)));
  w.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await w.setViewportSize({ width: 1360, height: 860 });
  const shot = (n) => w.screenshot({ path: path.join(shots, `${n}.png`) });

  await w.getByRole("heading", { name: "Tổng quan" }).waitFor();
  step("Mở app, thấy Tổng quan");

  // Nhân viên + kênh
  await w.getByRole("button", { name: /Kênh & nhân viên/ }).click();
  await w.getByRole("button", { name: "+ Nhân viên" }).click();
  await w.getByLabel("Họ tên *").fill("Lan");
  await w.getByLabel("Số điện thoại").fill("0900 000 000");
  await w.getByRole("button", { name: "Lưu" }).click();
  await w.getByText("Đã thêm nhân viên").waitFor();
  for (const [name, nick] of [["AVA Center – Lan", "@ava.lan"], ["Green Skyline – Lan", "gsl.lan"]]) {
    await w.getByRole("button", { name: "+ Thêm kênh" }).click();
    await w.getByLabel("Tên kênh *").fill(name);
    await w.getByLabel("Nickname TikTok").fill(nick);
    await w.getByLabel("Nhân viên phụ trách").selectOption({ label: "Lan" });
    await w.getByRole("button", { name: "Lưu" }).click();
    await w.getByText("Đã thêm kênh").first().waitFor();
  }
  await w.getByRole("button", { name: "Trang kênh ↗" }).first().click();
  await w.getByRole("button", { name: "Làm việc với kênh này" }).first().click();
  await shot("2-kenh");
  const opened = await app.evaluate(() => global.__opened);
  if (!opened.some((u) => u === "https://www.tiktok.com/@ava.lan")) throw new Error("Không mở đúng trang kênh: " + opened);
  step("Thêm nhân viên, 2 kênh, mở trang kênh, chọn kênh làm việc");

  // Chuyển kênh nhanh ở sidebar
  await w.getByLabel("Chọn kênh").selectOption({ label: "Green Skyline – Lan · @gsl.lan" });
  await w.getByLabel("Chọn kênh").selectOption({ label: "AVA Center – Lan · @ava.lan" });
  step("Chuyển kênh nhanh ở sidebar");

  // Phiên live
  await w.getByRole("button", { name: /Phiên livestream/ }).click();
  await w.getByRole("button", { name: "+ Phiên mới" }).click();
  await w.getByLabel("Tên phiên").fill("Live tối – mua nhà 0 đồng");
  await w.getByLabel("Link livestream").fill("www.tiktok.com/@ava.lan/live");
  await w.getByRole("button", { name: "Lưu" }).click(); // lần 1 tự thêm https://
  await w.getByRole("button", { name: "Lưu" }).click();
  await w.getByText("Đã tạo phiên").waitFor();
  await w.getByRole("button", { name: "Bắt đầu", exact: true }).click();
  await w.locator(".badge.live").first().waitFor();
  await w.getByRole("button", { name: "Xem ↗" }).click();
  step("Tạo phiên, tự thêm https, bắt đầu live, mở link giám sát");

  // Trợ lý live
  await w.getByRole("button", { name: "Trợ lý", exact: true }).click();
  await w.getByLabel("Thời gian phiên").waitFor();
  await w.getByRole("button", { name: "Phần tiếp →" }).click();
  await w.getByPlaceholder("Tên khách").first().fill("Chị Mai");
  await w.getByPlaceholder("Câu hỏi… (Enter để lưu)").fill("Vay được bao nhiêu phần trăm?");
  await w.getByPlaceholder("Câu hỏi… (Enter để lưu)").press("Enter");
  await w.getByText("Vay được bao nhiêu phần trăm?").waitFor();
  await w.getByLabel("Đã trả lời").first().check();
  await w.getByPlaceholder("Tìm: giá, vay, pháp lý…").fill("vay");
  const n = await w.locator(".answers li").count();
  if (n !== 1) throw new Error("Tìm trả lời nhanh sai: " + n);
  const lead = w.locator(".lead-form");
  await lead.getByPlaceholder("Tên khách").fill("Anh Nam");
  await lead.getByPlaceholder("Số điện thoại").fill("abc");
  if (!(await w.getByText("Số điện thoại chưa đúng định dạng.").isVisible())) throw new Error("Không báo SĐT sai");
  await lead.getByPlaceholder("Số điện thoại").fill("0912 345 678");
  await lead.getByPlaceholder("Nhu cầu (VD: 2PN, vay 70%)").fill("2PN, vay 70%");
  await w.getByRole("button", { name: "+ Ghi khách" }).click();
  await w.getByText("Đã ghi khách").waitFor();
  await shot("3-tro-ly");
  step("Trợ lý: chuyển phần kịch bản, ghi câu hỏi, đánh dấu đã trả lời, tìm trả lời nhanh, kiểm tra SĐT, ghi khách");

  await w.getByRole("button", { name: "Máy nhắc chữ" }).click();
  await w.keyboard.press("Space");
  await w.waitForTimeout(1200);
  const top = await w.locator(".prompter-text").evaluate((e) => e.scrollTop);
  await shot("4-may-nhac-chu");
  await w.keyboard.press("Escape");
  if (top <= 0) throw new Error("Máy nhắc chữ không cuộn");
  step(`Máy nhắc chữ chạy và cuộn (scrollTop=${Math.round(top)})`);

  await w.getByRole("button", { name: "■ Kết thúc" }).click();
  await w.getByText("Đã kết thúc phiên").waitFor();
  await w.getByRole("button", { name: "Xuất báo cáo" }).click();
  await w.waitForTimeout(500);
  const rep = fs.readdirSync(userData).find((f) => f.startsWith("bao-cao-live_"));
  if (!rep) throw new Error("Không xuất được báo cáo");
  const html = fs.readFileSync(path.join(userData, rep), "utf8");
  if (!html.includes("Anh Nam") || !html.includes("0912 345 678") || !html.includes("Vay được bao nhiêu")) throw new Error("Báo cáo thiếu dữ liệu");
  fs.copyFileSync(path.join(userData, rep), path.join(shots, "bao-cao.html"));
  step("Kết thúc phiên, xuất báo cáo HTML đủ khách + câu hỏi");

  // Thư viện
  await w.getByRole("button", { name: /Kịch bản & trả lời/ }).click();
  await w.getByRole("button", { name: "+ Thêm phần" }).click();
  await w.getByLabel("Tiêu đề phần").fill("Phần thử");
  await w.getByRole("button", { name: "Lưu" }).click();
  await w.getByText("7. Phần thử").waitFor();
  await w.getByRole("button", { name: "Lên" }).last().click();
  await w.getByText("6. Phần thử").waitFor();
  await w.getByRole("button", { name: "Trả lời nhanh" }).click();
  await w.getByText("Pháp lý thế nào?").waitFor();
  step("Thư viện: thêm phần kịch bản, đổi thứ tự, xem kho trả lời");

  await w.getByRole("button", { name: /Tổng quan/ }).click();
  await w.getByText("2/20").waitFor();
  await shot("1-tong-quan");
  await w.getByRole("button", { name: /Cài đặt/ }).click();
  await w.getByText("opus-live-manager.sqlite").waitFor();
  step("Tổng quan hiện 2/20 kênh; Cài đặt hiện đường dẫn dữ liệu");
  await app.close();

  // Mở lại: dữ liệu còn
  const app2 = await electron.launch({ executablePath: require("electron"), args: [path.join(__dirname, "../.."), "--no-sandbox"], env: { ...process.env, OLM_USER_DATA: userData } });
  const w2 = await app2.firstWindow();
  await w2.getByText("2/20").waitFor();
  await app2.close();
  step("Tắt app, mở lại: dữ liệu vẫn còn");

  if (errors.length) { console.error("LỖI CONSOLE:\n" + errors.join("\n")); process.exit(1); }
  console.log("TẤT CẢ OK. Ảnh chụp:", shots);
})().catch((e) => { console.error("✗", e.message); console.error(errors.join("\n")); process.exit(1); });
