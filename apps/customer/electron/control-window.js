const { app, BrowserWindow, ipcMain, screen } = require("electron");
const path = require("path");
const { pathToFileURL } = require("url");

const WIDTH = 360;
const HEIGHT = 220;
const ICON_PATH = path.join(__dirname, "control-window-icon.png");

let controlWindow = null;

function appName() {
    const name = app.getName();
    return !name || name === "aftervibe" ? "After Vibe" : name;
}

/** Center the window in the primary display's work area (never on the big-screen outputs unless they are primary). */
function centerOnPrimaryDisplay(window) {
    const { x, y, width, height } = screen.getPrimaryDisplay().workArea;
    window.setBounds({
        x: Math.round(x + (width - WIDTH) / 2),
        y: Math.round(y + (height - HEIGHT) / 2),
        width: WIDTH,
        height: HEIGHT,
    });
}

function registerIpc() {
    ipcMain.handle("control-window:info", () => ({
        name: appName(),
        version: app.getVersion(),
        iconUrl: pathToFileURL(ICON_PATH).href,
    }));

    ipcMain.on("control-window:quit", (event) => {
        if (controlWindow && event.sender === controlWindow.webContents) {
            app.quit();
        }
    });

    ipcMain.on("control-window:restart", (event) => {
        if (controlWindow && event.sender === controlWindow.webContents) {
            app.relaunch();
            app.exit(0);
        }
    });
}

/**
 * Windows only: small control window so the player can be quit without Task Manager.
 * Closing it (X) or pressing 退出 quits the whole app.
 */
function createControlWindow() {
    if (process.platform !== "win32") {
        return null;
    }

    if (controlWindow && !controlWindow.isDestroyed()) {
        return controlWindow;
    }

    const window = new BrowserWindow({
        title: "After Vibe",
        width: WIDTH,
        height: HEIGHT,
        useContentSize: true,
        resizable: false,
        maximizable: false,
        minimizable: true,
        fullscreenable: false,
        frame: true,
        skipTaskbar: false,
        show: false,
        icon: ICON_PATH,
        autoHideMenuBar: true,
        webPreferences: {
            preload: path.join(__dirname, "preload-control-window.js"),
            nodeIntegration: false,
            contextIsolation: true,
            sandbox: false,
        },
    });

    controlWindow = window;
    registerIpc();
    centerOnPrimaryDisplay(window);

    window.on("page-title-updated", (event) => {
        event.preventDefault();
    });

    window.once("ready-to-show", () => {
        if (!window.isDestroyed()) {
            centerOnPrimaryDisplay(window);
            window.show();
        }
    });

    // The X button closes this window; the player itself must exit too.
    window.on("close", () => {
        app.quit();
    });

    window.on("closed", () => {
        if (controlWindow === window) {
            controlWindow = null;
        }
    });

    window.loadFile(path.join(__dirname, "control-window.html"));

    return window;
}

module.exports = {
    createControlWindow,
};
