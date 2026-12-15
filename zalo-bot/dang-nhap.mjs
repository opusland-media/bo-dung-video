// Đăng nhập Zalo bằng mã QR rồi lưu phiên vào data/credentials.json.
// Chạy: npm run dang-nhap  → mở data/qr.png, dùng Zalo trên điện thoại (tài khoản phụ) quét.
import { Zalo, LoginQRCallbackEventType } from "zca-js";
import fs from "node:fs";

fs.mkdirSync("data", { recursive: true });
const zalo = new Zalo({ selfListen: false, logging: false });

const api = await zalo.loginQR({ qrPath: "data/qr.png" }, async (ev) => {
  switch (ev.type) {
    case LoginQRCallbackEventType.QRCodeGenerated:
      await ev.actions.saveToFile("data/qr.png");
      console.log("Đã tạo mã QR: data/qr.png — quét bằng Zalo trên điện thoại trong khoảng 1 phút.");
      break;
    case LoginQRCallbackEventType.QRCodeExpired:
      console.log("Mã QR hết hạn, tạo mã mới…");
      ev.actions.retry();
      break;
    case LoginQRCallbackEventType.QRCodeScanned:
      console.log(`Đã quét bởi: ${ev.data.display_name}. Bấm "Đăng nhập" trên điện thoại.`);
      break;
    case LoginQRCallbackEventType.QRCodeDeclined:
      console.log("Đăng nhập bị từ chối trên điện thoại.");
      ev.actions.abort();
      break;
    case LoginQRCallbackEventType.GotLoginInfo:
      fs.writeFileSync("data/credentials.json", JSON.stringify(ev.data), { mode: 0o600 });
      console.log("Đã lưu phiên đăng nhập vào data/credentials.json");
      break;
  }
});

console.log(`Đăng nhập thành công. ID tài khoản bot: ${api.getOwnId()}`);
fs.rmSync("data/qr.png", { force: true });
process.exit(0);
