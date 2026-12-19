const { app, BrowserWindow, dialog, session } = require("electron");
const { readFile } = require("node:fs/promises");
const path = require("node:path");

const http = require("node:http");
const desktopAddress = "127.0.0.1";
const desktopPort = 43927;
const host = `${desktopAddress}:${desktopPort}`;
const origin = `http://${host}`;
const webRoot = path.resolve(__dirname, "../dist");
const contentTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".woff2", "font/woff2"],
  [".webmanifest", "application/manifest+json"],
]);

async function serveAsset(request, response) {
  if (
    request.headers.host !== host ||
    !["GET", "HEAD"].includes(request.method)
  ) {
    response.writeHead(403).end();
    return;
  }

  const pathname = request.url.split("?", 1)[0];
  const asset = pathname === "/" ? "index.html" : pathname.slice(1);
  // Vite/Workbox use ASCII asset paths. Reject encoded separators and drive names.
  if (
    !pathname.startsWith("/") ||
    !/^[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)*$/.test(asset) ||
    asset.split("/").some((segment) => segment === "." || segment === "..")
  ) {
    response.writeHead(404).end();
    return;
  }

  const contentType = contentTypes.get(path.extname(asset));
  if (!contentType) {
    response.writeHead(404).end();
    return;
  }

  try {
    const bytes = await readFile(path.join(webRoot, asset));
    response
      .writeHead(200, {
        "Content-Type": contentType,
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
      })
      .end(request.method === "HEAD" ? undefined : bytes);
  } catch (error) {
    if (error.code === "ENOENT") {
      response.writeHead(404).end();
      return;
    }
    console.error("Falha ao ler recurso do aplicativo", error.code);
    response.writeHead(500).end();
  }
}

function openWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 850,
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event, url) => {
    if (new URL(url).origin !== origin) event.preventDefault();
  });
  window.webContents.on("will-attach-webview", (event) =>
    event.preventDefault(),
  );
  window.loadURL(origin + "/");
  return window;
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const [window] = BrowserWindow.getAllWindows();
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.whenReady().then(() => {
    const server = http.createServer(serveAsset);
    server.once("error", () => {
      dialog.showErrorBox(
        "Veloa Office",
        `Não foi possível abrir o endereço local ${host}. Verifique se a porta está disponível e tente novamente.`,
      );
      app.quit();
    });
    server.listen(desktopPort, desktopAddress, () => {
      session.defaultSession.setPermissionRequestHandler(
        (_contents, _permission, respond) => respond(false),
      );
      openWindow();
      app.on("activate", () => {
        if (!BrowserWindow.getAllWindows().length) openWindow();
      });
    });
    app.on("before-quit", () => server.close());
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
