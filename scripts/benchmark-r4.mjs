// Run after building both revisions with the same dependencies. Pass R3 dist as argv[2].
import { chromium } from "@playwright/test";
import { preview } from "vite";
import { resolve } from "node:path";
import { statSync } from "node:fs";
if (!process.argv[2]) throw Error("Informe o diretório dist da R3");
const sample = "tests/externo.docx";
const builds = { R3: resolve(process.argv[2]), R4: resolve("dist") };
for (let pair = 1; pair <= 10; pair++)
  for (const version of pair % 2 ? ["R3", "R4"] : ["R4", "R3"]) {
    const server = await preview({
      configFile: false,
      base: "/office/",
      build: { outDir: builds[version] },
      preview: { host: "127.0.0.1", port: 4188, strictPort: true },
    });
    const browser = await chromium.launch({
      executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    });
    try {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
      });
      const cdp = await page.context().newCDPSession(page);
      await page.goto("http://127.0.0.1:4188/office/");
      await page.locator(".empty").waitFor();
      const cold = await page.evaluate(() => performance.now());
      await page.getByText("Disponível offline").waitFor();
      await page.context().setOffline(true);
      let t = performance.now();
      await page.getByLabel("Selecionar DOCX").setInputFiles(sample);
      await page.getByText("Importar cópia").click();
      const editor = page.locator(".tiptap");
      await editor.waitFor();
      const imported = performance.now() - t;
      t = performance.now();
      await page.getByLabel("Exportar", { exact: true }).click();
      const download = page.waitForEvent("download");
      await page.getByText("Documento Word (.docx)").click();
      await (await download).path();
      const exported = performance.now() - t;
      await editor.fill("palavra ".repeat(10000));
      await page.getByText("Salvo neste dispositivo").waitFor();
      await page.reload();
      await editor.waitFor();
      await editor.focus();
      const reload = await page.evaluate(() => performance.now());
      const p95 = await page.evaluate(async () => {
        const times = [];
        for (let i = 0; i < 40; i++) {
          await new Promise(requestAnimationFrame);
          const start = performance.now();
          if (!document.execCommand("insertText", false, "a"))
            throw Error("Inserção falhou");
          await Promise.resolve();
          document.body.getBoundingClientRect();
          times.push(performance.now() - start);
        }
        return times.sort((a, b) => a - b)[37];
      });
      await cdp.send("HeapProfiler.collectGarbage");
      const heapMiB =
        (await cdp.send("Runtime.getHeapUsage")).usedSize / 1048576;
      console.log(
        JSON.stringify({
          pair,
          version,
          bytes: statSync(sample).size,
          cold,
          imported,
          exported,
          reload,
          p95,
          heapMiB,
        }),
      );
    } finally {
      await browser.close();
      await server.close();
    }
  }
