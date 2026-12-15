const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("controlWindow", {
    getInfo: () => ipcRenderer.invoke("control-window:info"),
    quit: () => ipcRenderer.send("control-window:quit"),
    restart: () => ipcRenderer.send("control-window:restart"),
});
