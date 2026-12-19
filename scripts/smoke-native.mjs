// Apenas no runner descartável. Nunca substituir dados de um perfil de uso pessoal.
import { chromium, expect } from "@playwright/test";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
const exe = process.argv[2];
const db = join(
  process.env.APPDATA,
  "com.veloalabs.office.native",
  "office.sqlite",
);
if (!process.env.GITHUB_ACTIONS || existsSync(db))
  throw Error("Requer perfil vazio do runner");
let app, browser;
async function open() {
  app = spawn(exe, [], {
    env: {
      ...process.env,
      WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: "--remote-debugging-port=9371",
    },
  });
  for (let i = 0; i < 80; i++) {
    if (app.exitCode !== null)
      throw Error("Aplicativo encerrou: " + app.exitCode);
    try {
      browser ??= await chromium.connectOverCDP("http://127.0.0.1:9371", {
        timeout: 1500,
      });
      const page = browser
        .contexts()[0]
        ?.pages()
        .find((p) => p.url().includes("tauri.localhost"));
      if (page) {
        page.setDefaultTimeout(15000);
        page.on("pageerror", (e) => console.error(e.message));
        page.on("console", (m) => {
          if (m.type() === "error") console.error(m.text().slice(0, 300));
        });
        await page.locator(".cards button").first().waitFor();
        if (!existsSync(db)) throw Error("SQLite ausente");
        return page;
      }
    } catch (e) {
      if (browser) throw e;
    }
    await delay(250);
  }
  throw Error("WebView2 não iniciou");
}
async function kill() {
  if (app && app.exitCode === null)
    execFileSync("taskkill", ["/PID", String(app.pid), "/T", "/F"]);
  browser = undefined;
  await delay(1200);
}
const shot = async (p, name) => {
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "release/screens/" + name + ".png" });
};
try {
  let p = await open();
  execFileSync("powershell", [
    "-NoProfile",
    "-Command",
    `if (Get-NetTCPConnection -State Listen -OwningProcess ${app.pid} -ErrorAction SilentlyContinue) { exit 1 }; exit 0`,
  ]);
  const second = spawnSync(exe, [], { timeout: 10000 });
  if (second.status !== 0 || app.exitCode !== null)
    throw Error("Segunda instância inesperada");
  await shot(p, "inicio");
  await p.keyboard.press("Control+k");
  await expect(p.locator("#search")).toBeFocused();
  await p.keyboard.press("Control+n");
  await p.getByLabel("Título do documento").fill("Notas de teste");
  await p.locator(".tiptap").fill("Persistência SQLite");
  await p.keyboard.press("Control+s");
  await p.getByText("Salvo neste dispositivo").waitFor();
  await shot(p, "editor");
  await kill();
  p = await open();
  await p.getByText("Notas de teste", { exact: true }).first().click();
  await expect(p.locator(".tiptap")).toHaveText("Persistência SQLite");
  await p.getByLabel("Voltar", { exact: true }).click();
  await p.locator(".gear").click();
  await p.getByText("Escuro", { exact: true }).click();
  await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
  await p.locator("#import").setInputFiles({
    name: "invalido.json",
    mimeType: "application/json",
    buffer: Buffer.from("{"),
  });
  await p.getByText(/Arquivo ou operação inválida/).waitFor();
  await shot(p, "erro");
  await p.locator("#import").setInputFiles("tests/backup-example.json");
  await p.getByText("Substituir tudo").waitFor();
  await shot(p, "importacao");
  await p.getByText("Cancelar", { exact: true }).click();
  await p.getByText("Início", { exact: true }).first().click();
  await shot(p, "inicio-escuro");
  await p.getByText("Notas de teste", { exact: true }).first().click();
  await p.locator(".tiptap").waitFor();
  await shot(p, "editor-escuro");
  await p.getByLabel("Voltar", { exact: true }).click();
  await p.locator(".gear").click();
  await p.locator("#import").setInputFiles("tests/backup-example.json");
  await p.getByText("Substituir tudo").click();
  await p.getByText(/Backup restaurado e conferido/).waitFor();
  await p.getByText("Meus arquivos", { exact: true }).first().click();
  await p.getByText("Documento de exemplo", { exact: true }).first().click();
  await expect(p.locator(".tiptap")).toHaveText("Olá, Veloa Office!");
  console.log(
    "WebView2, SQLite, encerramento forçado, reabertura e restauração v1 OK",
  );
} catch (error) {
  const page = browser?.contexts()[0]?.pages()[0];
  if (page) {
    console.error(
      page.url(),
      (
        await page
          .locator("body")
          .innerText({ timeout: 2000 })
          .catch(() => "")
      ).slice(0, 500),
    );
    await shot(page, "diagnostico").catch(() => {});
  }
  throw error;
} finally {
  await kill();
}
