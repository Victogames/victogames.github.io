// Jediné, co hra z počítače vidí: hledání a spuštění aktualizace.
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("zippyApp", {
  check: () => ipcRenderer.invoke("aktualizace-hledat"),
  apply: () => ipcRenderer.invoke("aktualizace-spustit"),
  onReady: (done) => { ipcRenderer.on("aktualizace-pripravena", () => done()); },
});
