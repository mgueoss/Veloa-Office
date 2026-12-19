const { app, BrowserWindow, protocol, session } = require("electron");
const { readFile } = require("node:fs/promises");
const path = require("node:path");

const scheme = "veloa";
const origin = "veloa://office";
const webRoot = path.resolve(__dirname, "../dist");
const contentTypes = new Map([
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".svg", "image/svg+xml"],
  [".woff2", "font/woff2"],
  [".webmanifest", "application/manifest+json"],
]);

protocol.registerSchemesAsPrivileged([
  {
    scheme,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      allowServiceWorkers: true,
      codeCache: true,
    },
  },
]);

function isLocal(url) {
  const parsed = new URL(url);
  return (
    parsed.protocol === "veloa:" &&
    parsed.host === "office" &&
    !parsed.username &&
    !parsed.password
  );
}

async function serveAsset(request) {
  if (!isLocal(request.url) || !["GET", "HEAD"].includes(request.method)) {
    return new Response(null, { status: 403 });
  }
  const pathname = new URL(request.url).pathname;
  const asset = pathname === "/" ? "index.html" : pathname.slice(1);
  // Vite/Workbox use ASCII asset paths. Keep Windows drive names, NTFS streams
  // and encoded separators outside the path grammar.
  if (
    !/^[a-zA-Z0-9_.-]+(?:\/[a-zA-Z0-9_.-]+)*$/.test(asset) ||
    asset.split("/").some((segment) => segment === "." || segment === "..")
  ) {
    return new Response(null, { status: 404 });
  }
  const contentType = contentTypes.get(path.extname(asset));
  if (!contentType) return new Response(null, { status: 404 });

  try {
    const bytes = await readFile(path.join(webRoot, asset));
    return new Response(request.method === "HEAD" ? null : bytes, {
      headers: {
        "Content-Type": contentType,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error.code === "ENOENT") return new Response(null, { status: 404 });
    console.error("Falha ao ler recurso do aplicativo", error.code);
    return new Response(null, { status: 500 });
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
    if (!isLocal(url)) event.preventDefault();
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
    protocol.handle(scheme, serveAsset);
    session.defaultSession.setPermissionRequestHandler(
      (_contents, _permission, respond) => respond(false),
    );
    openWindow();
    app.on("activate", () => {
      if (!BrowserWindow.getAllWindows().length) openWindow();
    });
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
