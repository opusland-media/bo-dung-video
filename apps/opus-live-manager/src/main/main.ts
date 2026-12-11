import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import { writeFileSync } from "node:fs";
import path from "node:path";
import { Store } from "./db";
import type { Table } from "../shared/types";

// Cho phép chỉ định thư mục dữ liệu riêng (dùng khi kiểm thử)
if (process.env.OLM_USER_DATA) app.setPath("userData", process.env.OLM_USER_DATA);

let store: Store;
let win: BrowserWindow | null = null;

const DB_FILE = () => path.join(app.getPath("userData"), "opus-live-manager.sqlite");

/** Chỉ cho mở link web http(s) ra trình duyệt mặc định của máy. */
function safeUrl(raw: string): string {
  const u = new URL(String(raw).trim());
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error("Chỉ mở được đường dẫn http/https.");
  return u.toString();
}

/** Bọc handler: trả {ok,data} hoặc {ok:false,error} để giao diện hiện lỗi tiếng Việt gọn gàng. */
function handle(channel: string, fn: (...args: any[]) => unknown) {
  ipcMain.handle(channel, async (_e, ...args) => {
    try {
      return { ok: true, data: await fn(...args) };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  });
}

function registerIpc() {
  handle("db:list", (t: Table, where?: Record<string, unknown>) => store.list(t, where));
  handle("db:create", (t: Table, data: Record<string, unknown>) => store.create(t, data));
  handle("db:update", (t: Table, id: number, data: Record<string, unknown>) => store.update(t, id, data));
  handle("db:remove", (t: Table, id: number) => store.remove(t, id));
  handle("stats", () => store.stats());
  handle("session:start", (id: number) => store.startSession(id));
  handle("session:end", (id: number) => store.endSession(id));
  handle("open:external", (url: string) => shell.openExternal(safeUrl(url)));
  handle("data:path", () => DB_FILE());
  handle("report:export", async (sessionId: number) => {
    const { filename, html } = store.report(sessionId);
    const res = await dialog.showSaveDialog(win!, {
      title: "Lưu báo cáo livestream",
      defaultPath: path.join(app.getPath("documents"), filename),
      filters: [{ name: "Trang HTML", extensions: ["html"] }],
    });
    if (res.canceled || !res.filePath) return null;
    writeFileSync(res.filePath, html, "utf8");
    await shell.openPath(res.filePath);
    return res.filePath;
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1360, height: 860, minWidth: 1100, minHeight: 700,
    title: "OPUS LIVE MANAGER",
    backgroundColor: "#0f1117",
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  // Link trong app luôn mở ra trình duyệt mặc định, không mở cửa sổ con
  win.webContents.setWindowOpenHandler(({ url }) => {
    try { shell.openExternal(safeUrl(url)); } catch { /* bỏ qua link lạ */ }
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win.webContents.on("render-process-gone", (_e, details) => {
    if (details.reason !== "clean-exit") win?.reload();
  });
  win.loadFile(path.join(__dirname, "../renderer/index.html"));
  win.on("closed", () => (win = null));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(async () => {
    try {
      store = await Store.open(DB_FILE(), path.join(__dirname, "sql-wasm.wasm"));
    } catch (err) {
      dialog.showErrorBox("Không mở được dữ liệu", String(err));
      app.quit();
      return;
    }
    registerIpc();
    createWindow();
    app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
  });
  app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
}
