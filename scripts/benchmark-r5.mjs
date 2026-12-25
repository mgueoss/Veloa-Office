// node scripts/benchmark-r5.mjs <dist-R4> <dist-base-D3> <dist-D4>
// Use PAIRS=1 and PROFILE=1 for diagnosis only.
import { chromium } from "@playwright/test";
import { preview } from "vite";
import { resolve } from "node:path";
import { statSync } from "node:fs";
import assert from "node:assert/strict";

const sample = "tests/externo.docx",
  large = "tests/d4.docx";
const builds = process.argv
  .slice(2)
  .map((path, i) => ({ name: ["R4", "D3", "D4"][i], path: resolve(path) }));
assert(builds.length >= 2 && builds.length <= 3);
const pairs = Number(process.env.PAIRS || 10);
const p95 = (values) =>
  [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1];
async function run({ name: version, path }, pair) {
  const server = await preview({
    configFile: false,
    base: "/office/",
    build: { outDir: path },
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
    const heap = async () => {
      await cdp.send("HeapProfiler.collectGarbage");
      const { usedSize, backingStorageSize } = await cdp.send(
        "Runtime.getHeapUsage",
      );
      return {
        heap: usedSize / 1048576,
        buffers: backingStorageSize / 1048576,
      };
    };
    page.setDefaultTimeout(15000);
    const editor = page.locator(".tiptap");
    const load = async (file) => {
      const start = performance.now();
      await page.getByLabel("Selecionar DOCX").setInputFiles(file);
      await page.getByText("Importar cópia").click();
      await editor.waitFor();
      return performance.now() - start;
    };
    const save = async () => {
      const start = performance.now();
      await page.getByLabel("Exportar", { exact: true }).click();
      const d = page.waitForEvent("download");
      await page.getByText("Documento Word (.docx)").click();
      await (await d).path();
      return performance.now() - start;
    };
    await page.goto("http://127.0.0.1:4188/office/");
    await page.locator(".empty").waitFor();
    const cold = await page.evaluate(() => performance.now());
    await page.getByText("Disponível offline").waitFor();
    await page.context().setOffline(true);
    if (process.env.EXPORT_PROFILE) {
      await load(large);
      await editor.locator("img[src]").nth(99).waitFor({ state: "attached" });
      await save();
      await page.evaluate(() => {
        let start;
        window.durations = [];
        document.addEventListener(
          "click",
          (event) => {
            if (event.target.textContent.includes("Documento Word (.docx)"))
              start = performance.now();
          },
          true,
        );
        const create = URL.createObjectURL;
        URL.createObjectURL = (blob) => {
          if (
            start !== undefined &&
            blob instanceof Blob &&
            !blob.type.startsWith("image/")
          ) {
            window.durations.push(performance.now() - start);
            start = undefined;
          }
          return create(blob);
        };
      });
      const endToEnd = [];
      for (let i = 0; i < 10; i++) endToEnd.push(await save());
      const generation = await page.evaluate(() => window.durations);
      assert.equal(generation.length, 10);
      console.log(JSON.stringify({ pair, version, generation, endToEnd }));
      return;
    }
    const imported = await load(sample),
      exported = await save();
    await editor.fill("palavra ".repeat(10000));
    await page.getByText("Salvo neste dispositivo").waitFor();
    await page.reload();
    await editor.waitFor();
    await editor.focus();
    const reload = await page.evaluate(() => performance.now());
    const enter = async () =>
      page.evaluate(async () => {
        const values = [];
        for (let i = 0; i < 40; i++) {
          await new Promise(requestAnimationFrame);
          const start = performance.now();
          if (!document.execCommand("insertText", false, "a"))
            throw Error("inserção");
          const command = performance.now() - start;
          await Promise.resolve();
          document.body.getBoundingClientRect();
          values.push([command, performance.now() - start]);
        }
        return values;
      });
    const values = await enter();
    const small = await heap();
    const tag = await editor.evaluate((el) => el.firstElementChild.tagName);
    if (process.env.PROFILE) {
      for (const css of [
        "",
        "font-family:Arial!important",
        "font-weight:400!important",
        "font-size:16px!important",
        "word-break:break-all!important",
        "font-kerning:none!important;font-variant-ligatures:none!important",
        "text-rendering:optimizeSpeed!important",
        "font-family:WriterRoboto!important",
      ]) {
        const style = await page.addStyleTag({
          content: ".tiptap *{" + css + "}",
        });
        const data = await enter();
        console.error(
          version,
          tag,
          css,
          p95(data.map((a) => a[0])),
          p95(data.map((a) => a[1])),
        );
        await style.evaluate((s) => s.remove());
      }
    }
    await page.getByText("Salvo neste dispositivo").waitFor();
    await page.getByLabel("Voltar", { exact: true }).click();
    await page.locator(".cards").waitFor();
    await page.evaluate(() => {
      window.counts = {
        reads: 0,
        decodes: 0,
        urls: 0,
        revoked: 0,
        pngEncodes: 0,
      };
      const get = IDBObjectStore.prototype.get;
      IDBObjectStore.prototype.get = function (...args) {
        if (this.name === "assets") window.counts.reads++;
        return get.apply(this, args);
      };
      const decode = window.createImageBitmap;
      window.createImageBitmap = (...args) => {
        window.counts.decodes++;
        return decode(...args);
      };
      const url = URL.createObjectURL;
      const revoke = URL.revokeObjectURL;
      URL.revokeObjectURL = (s) => {
        window.counts.revoked++;
        revoke(s);
      };
      URL.createObjectURL = (...args) => {
        window.counts.urls++;
        return url(...args);
      };
      const btoa = window.btoa;
      window.btoa = (s) => {
        if (s.startsWith("\x89PNG")) window.counts.pngEncodes++;
        return btoa(s);
      };
    });
    const counts = () => page.evaluate(() => window.counts);
    const largeImport = await load(large);
    await editor.locator("img[src]").nth(99).waitFor({ state: "attached" });
    await editor.evaluate((el) =>
      Promise.all(
        Array.from(el.querySelectorAll("img[src]"), (img) => img.decode()),
      ),
    );
    const before = await heap(),
      initial = await counts();
    const cycles = [];
    for (let i = 0; i < 3; i++) {
      const t = performance.now();
      await page.keyboard.press("Control+p");
      const sheets = page.locator(".sheet");
      await sheets.first().waitFor();
      const elapsed = performance.now() - t;
      const pages = await sheets.count(),
        images = await sheets.locator("image").count();
      assert.equal(images, 100);
      assert.equal(pages, 50);
      const open = await heap(),
        during = await counts();
      await page.getByText("Voltar à edição").click();
      await sheets.first().waitFor({ state: "detached" });
      const closed = await heap();
      cycles.push({ elapsed, pages, images, open, closed, during });
    }
    const largeExport = await save();
    const after = await counts();
    await page.getByLabel("Voltar", { exact: true }).click();
    await editor.waitFor({ state: "detached" });
    const released = await heap();
    console.log(
      JSON.stringify({
        pair,
        version,
        browser: browser.version(),
        bytes: statSync(sample).size,
        largeBytes: statSync(large).size,
        cold,
        imported,
        exported,
        reload,
        tag,
        values,
        p95: p95(values.map((a) => a[1])),
        commandP95: p95(values.map((a) => a[0])),
        small,
        largeImport,
        before,
        initial,
        cycles,
        largeExport,
        after,
        released,
        finalCounts: await counts(),
      }),
    );
  } finally {
    await browser.close();
    await server.close();
  }
}
for (let i = 1; i <= pairs; i++) {
  const order = i % 2 ? [...builds] : [...builds].reverse();
  for (const build of order) await run(build, i);
}
