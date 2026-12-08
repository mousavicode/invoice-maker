"use strict";
const { app, BrowserWindow, ipcMain, dialog, shell } = require("electron");
const path = require("path");
const fs = require("fs");

let win = null;

/* یک نمونه‌ی همزمان بیشتر اجرا نشود */
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 940,
    minWidth: 1080,
    minHeight: 680,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#f3f4f6",
    title: "فاکتور ساز",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, "renderer", "index.html"));
  win.once("ready-to-show", () => win.show());
  win.on("closed", () => { win = null; });

  /* لینک‌ها داخل برنامه باز نشوند */
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
}

app.whenReady().then(() => {
  if (process.platform === "win32") app.setAppUserModelId("com.sazgar.factor");
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

/* ================= ساخت پنجره‌ی مخفی فاکتور ================= */
function makeInvoiceWindow(data) {
  const iw = new BrowserWindow({
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  const hash = encodeURIComponent(JSON.stringify(data || {}));
  const url = "file://" + path.join(__dirname, "invoice", "invoice.html") + "#" + hash;
  return { iw, url };
}

ipcMain.handle("print-invoice", async (_ev, data) => {
  const { iw, url } = makeInvoiceWindow(data);
  try {
    await iw.loadURL(url);
    await new Promise(r => setTimeout(r, 450)); /* بارکد و فونت */
    return await new Promise((resolve, reject) => {
      iw.webContents.print(
        { silent: true, landscape: true, printBackground: true, margins: { marginType: "none" }, pageSize: "A4" },
        (ok, err) => {
          iw.destroy();
          ok ? resolve({ ok: true }) : reject(new Error(err || "چاپ انجام نشد"));
        }
      );
    });
  } catch (e) {
    try { iw.destroy(); } catch (_) {}
    throw e;
  }
});

ipcMain.handle("print-invoice-dialog", async (_ev, data) => {
  const { iw, url } = makeInvoiceWindow(data);
  try {
    await iw.loadURL(url);
    await new Promise(r => setTimeout(r, 450));
    return await new Promise((resolve, reject) => {
      iw.webContents.print(
        { silent: false, landscape: true, printBackground: true, margins: { marginType: "none" }, pageSize: "A4" },
        (ok, err) => {
          iw.destroy();
          ok ? resolve({ ok: true }) : reject(new Error(err || "چاپ انجام نشد"));
        }
      );
    });
  } catch (e) {
    try { iw.destroy(); } catch (_) {}
    throw e;
  }
});

ipcMain.handle("save-pdf", async (_ev, data) => {
  const { iw, url } = makeInvoiceWindow(data);
  try {
    await iw.loadURL(url);
    await new Promise(r => setTimeout(r, 450));
    const buf = await iw.webContents.printToPDF({
      printBackground: true,
      landscape: true,
      pageSize: "A4",
      margins: { top: 0.35, bottom: 0.35, left: 0.35, right: 0.35 }
    });
    iw.destroy();
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: "ذخیره‌ی PDF فاکتور",
      defaultPath: path.join(app.getPath("documents"), "فاکتور.pdf"),
      filters: [{ name: "PDF", extensions: ["pdf"] }]
    });
    if (canceled || !filePath) return { ok: false, canceled: true };
    fs.writeFileSync(filePath, buf);
    return { ok: true, filePath };
  } catch (e) {
    try { iw.destroy(); } catch (_) {}
    throw e;
  }
});

ipcMain.handle("choose-logo", async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(win, {
    title: "انتخاب لوگو",
    filters: [{ name: "تصویر", extensions: ["png", "jpg", "jpeg", "webp"] }],
    properties: ["openFile"]
  });
  if (canceled || !filePaths[0]) return null;
  const ext = path.extname(filePaths[0]).slice(1).toLowerCase() || "png";
  const mime = ext === "jpg" ? "jpeg" : ext;
  return "data:image/" + mime + ";base64," + fs.readFileSync(filePaths[0]).toString("base64");
});
