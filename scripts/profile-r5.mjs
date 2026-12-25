// Isolate block length from total word count in the same offline production editor.
import { chromium } from "@playwright/test";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  configFile: false,
  base: "/office/",
  build: { outDir: "dist" },
  preview: { host: "127.0.0.1", port: 4189, strictPort: true },
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto("http://127.0.0.1:4189/office/");
  await p.getByText("Disponível offline").waitFor();
  await p.context().setOffline(true);
  await p.locator(".cards button").first().click();
  const editor = p.locator(".tiptap");
  await editor.waitFor();
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Performance.enable");
  async function metrics() {
    return Object.fromEntries(
      (await cdp.send("Performance.getMetrics")).metrics.map(
        ({ name, value }) => [name, value],
      ),
    );
  }
  const cases = [
    ["heading", 1],
    ["paragraph", 1],
    ["paragraph", 100],
    ["heading", 100],
  ];
  for (let round = 0; round < 4; round++) {
    for (const [type, blocks] of round % 2 ? cases.slice().reverse() : cases) {
      const tag = await editor.evaluate(
        async (el, { type, blocks }) => {
          const content = Array.from({ length: blocks }, () => ({
            type,
            attrs: type === "heading" ? { level: 1 } : {},
            content: [
              { type: "text", text: "palavra ".repeat(10000 / blocks) },
            ],
          }));
          el.editor.commands.setContent({ type: "doc", content });
          el.editor.commands.setTextSelection(1);
          el.editor.view.focus();
          await document.fonts.ready;
          await new Promise(requestAnimationFrame);
          if (el.children.length !== blocks || el.textContent.length !== 80000)
            throw Error("fixture");
          return el.firstElementChild.tagName;
        },
        { type, blocks },
      );
      assert.equal(tag, type === "heading" ? "H1" : "P");
      await p.getByText("Salvo neste dispositivo").waitFor();
      const before = await metrics();
      const values = await editor.evaluate(async (el) => {
        const data = [];
        for (let i = 0; i < 40; i++) {
          await new Promise(requestAnimationFrame);
          const t = performance.now();
          if (!document.execCommand("insertText", false, "a"))
            throw Error("insertText");
          const command = performance.now() - t;
          await Promise.resolve();
          document.body.getBoundingClientRect();
          data.push([command, performance.now() - t]);
        }
        if (el.textContent.length !== 80040) throw Error("conteúdo alterado");
        return data;
      });
      const after = await metrics();
      const delta = (k) => after[k] - before[k];
      console.log(
        JSON.stringify({
          round,
          tag,
          blocks,
          layoutMs: 1000 * delta("LayoutDuration"),
          layouts: delta("LayoutCount"),
          scriptMs: 1000 * delta("ScriptDuration"),
          p95: values.map((x) => x[1]).sort((a, b) => a - b)[37],
          values,
        }),
      );
    }
  }
} finally {
  await browser.close();
  await server.close();
}
