const { app, BrowserWindow, Menu, ipcMain, net, protocol } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

// Vlastní protokol dává hře stálý původ, takže IndexedDB zůstává v uživatelském profilu i po aktualizaci.
protocol.registerSchemesAsPrivileged([{ scheme: "zs", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
const root = app.isPackaged ? path.join(process.resourcesPath, "game") : path.join(__dirname, "../game/dist");

// Hra se dřív jmenovala Ztracení strážci: složka s uloženou hrou zůstává, aby přejmenováním nezmizel postup.
app.setPath("userData", path.join(app.getPath("appData"), "Ztraceni strazci"));
if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(() => {
  protocol.handle("zs", (request) => {
    const file = path.normalize(path.join(root, decodeURIComponent(new URL(request.url).pathname)));
    if (file !== root && !file.startsWith(root + path.sep)) return new Response("", { status: 403 });
    return net.fetch(pathToFileURL(file === root || file === root + path.sep ? path.join(root, "index.html") : file).toString());
  });
  Menu.setApplicationMenu(null);
  const updates = watchUpdates();
  const win = new BrowserWindow({
    width: 1280, height: 720, minWidth: 800, minHeight: 450, backgroundColor: "#12303d", show: false,
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  win.once("ready-to-show", () => win.show());
  win.webContents.on("before-input-event", (e, i) => {
    if (i.type === "keyDown" && i.key === "F11") { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("zs://game/")) e.preventDefault(); });
  app.on("second-instance", () => { if (win.isMinimized()) win.restore(); win.focus(); });
  win.loadURL("zs://game/index.html");
  updates.start(win);
});
/** Nová verze se stáhne na pozadí. Nainstaluje se, až hráč klepne na Aktualizovat; uložená hra je mimo složku programu. */
function watchUpdates() {
  if (!app.isPackaged) { ipcMain.handle("aktualizace-hledat", () => "unsupported"); ipcMain.handle("aktualizace-spustit", () => undefined); return { start() {} }; }
  const { autoUpdater } = require("electron-updater");
  autoUpdater.autoDownload = true; autoUpdater.autoInstallOnAppQuit = false; autoUpdater.logger = null;
  let ready = false, win = null, asking = null;
  const tell = () => { if (ready && win && !win.isDestroyed()) win.webContents.send("aktualizace-pripravena"); };
  autoUpdater.on("update-downloaded", () => { ready = true; tell(); });
  autoUpdater.on("download-progress", (p) => { if (win && !win.isDestroyed()) win.webContents.send("aktualizace-stahuje", Math.min(1, (p.percent || 0) / 100)); });
  autoUpdater.on("error", () => undefined); // bez internetu se hraje dál
  const check = async () => {
    if (ready) return "ready";
    try {
      const found = await autoUpdater.checkForUpdates();
      if (!found?.isUpdateAvailable) return "current";
      await found.downloadPromise; return "ready";
    } catch { return ready ? "ready" : "offline"; }
  };
  const ask = () => (asking ??= check().finally(() => { asking = null; }));
  ipcMain.handle("aktualizace-hledat", ask);
  ipcMain.handle("aktualizace-spustit", () => { if (ready) setImmediate(() => autoUpdater.quitAndInstall(true, true)); });
  return { start(w) { win = w; w.webContents.on("did-finish-load", () => { tell(); void ask(); }); } };
}
app.on("window-all-closed", () => app.quit());
