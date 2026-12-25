import { test, expect, type Page } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";

async function revision(p: Page) {
  return p.evaluate(
    () =>
      new Promise<string>((resolve, reject) => {
        const req = indexedDB.open("VeloaOffice");
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const rows = db
            .transaction("contents")
            .objectStore("contents")
            .getAll();
          rows.onsuccess = () => {
            db.close();
            resolve(JSON.stringify(rows.result));
          };
          rows.onerror = () => reject(rows.error);
        };
      }),
  );
}

test("D3 mesma revisão offline, zoom, impressão e exportações", async ({
  page: p,
  context,
}) => {
  await p.setViewportSize({ width: 1440, height: 1450 });
  await p.goto("./");
  await p.getByText("Disponível offline").waitFor({ timeout: 10000 });
  await context.setOffline(true);
  await p.getByLabel("Selecionar DOCX").setInputFiles("tests/d3.docx");
  await p.getByText("Importar cópia").click();
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  await button("Configurar página").click();
  await p.getByLabel("Número da página e total").check();
  await button("Aplicar").click();
  await expect(p.getByText("Salvo neste dispositivo")).toBeVisible();
  await p.reload();
  await expect(p.locator(".tiptap table")).toBeVisible();
  const original = await revision(p);
  expect(JSON.parse(original)).toHaveLength(1);
  await writeFile("test-results/d3-revisao.json", original);
  await p.keyboard.press("Control+p");
  const sheets = p.locator(".sheet");
  await expect(sheets.locator("image")).toHaveCount(2, { timeout: 10000 });
  const texts = await sheets.allTextContents();
  expect(texts.length).toBeGreaterThan(1);
  for (const [i, text] of texts.entries()) {
    expect(text).toContain("Projeto Veloa");
    expect(text).toContain("Relatório D3");
    expect(text).toContain(`${i + 1} / ${texts.length}`);
  }
  for (const zoom of [50, 100, 200]) {
    await p.getByLabel("Zoom").selectOption(String(zoom));
    await expect(p.locator(".sheets")).toHaveCSS("zoom", String(zoom / 100));
    if (zoom === 100) {
      for (let i = 0; i < texts.length; i++)
        await sheets
          .nth(i)
          .screenshot({ path: `test-results/d3-previa-${i + 1}.png` });
      await writeFile(
        "test-results/d3-svg.json",
        JSON.stringify(
          await sheets.evaluateAll((nodes) =>
            nodes.map((sheet) => ({
              page: sheet.getAttribute("viewBox"),
              text: sheet.textContent,
              items: Array.from(
                sheet.querySelectorAll("text,image,line,rect,ellipse"),
                (el) => {
                  const { x, y, width, height } = (
                    el as SVGGraphicsElement
                  ).getBBox();
                  return {
                    type: el.tagName,
                    text: el.textContent,
                    x,
                    y,
                    width,
                    height,
                    baseline: el.getAttribute("y"),
                  };
                },
              ),
            })),
          ),
        ),
      );
    }
    await p.pdf({
      path: `test-results/d3-print-${zoom}.pdf`,
      preferCSSPageSize: true,
    });
    await expect(p.getByLabel("Zoom")).toHaveValue(String(zoom));
  }
  await p.setViewportSize({ width: 500, height: 840 });
  await p.emulateMedia({ media: "print" });
  await expect
    .soft(p.locator(".sheets"))
    .toHaveCSS("padding", "0px", { timeout: 600 });
  await expect(p.locator(".sheets")).toHaveCSS("zoom", "1");
  await expect(p.locator(".preview header")).toBeHidden();
  await p.emulateMedia({ media: "screen" });
  await p.setViewportSize({ width: 1440, height: 1450 });
  // In headless Chromium observe the real print call, without inferring a dialog result.
  if (await p.evaluate(() => navigator.userAgent.includes("HeadlessChrome"))) {
    const calls: string[] = [];
    p.on("console", (message) => {
      if (message.text() === "D3 print returned") calls.push(message.text());
    });
    await p.evaluate(() => {
      const print = window.print.bind(window);
      window.print = () => {
        print();
        console.debug("D3 print returned");
      };
    });
    await button("Imprimir").click();
    await p.keyboard.press("Control+p");
    await expect.poll(() => calls.length).toBe(2);
    await expect(sheets).toHaveCount(texts.length);
    expect(await revision(p)).toBe(original);
    console.log("D3: botão e Ctrl+P retornaram, revisão preservada");
  }
  await button("Voltar à edição").click();
  await expect.soft(p.locator(".tiptap")).toBeFocused({ timeout: 600 });
  expect(await revision(p)).toBe(original);
  const downloads: string[] = [];
  p.on("download", (d) => downloads.push(d.suggestedFilename()));
  await button("Exportar").click();
  p.once("dialog", (d) => d.dismiss());
  await button("Texto simples (.txt)").click();
  await expect(button("Texto simples (.txt)")).toBeVisible();
  expect(downloads).toHaveLength(0);
  for (const [label, ext] of [
    ["Texto simples (.txt)", "txt"],
    ["Página HTML (.html)", "html"],
  ]) {
    if (ext !== "txt") await button("Exportar").click();
    p.once("dialog", (d) => d.accept());
    await expect(button(label)).toBeVisible();
    const download = p.waitForEvent("download");
    await button(label).click();
    await (await download).saveAs("test-results/d3." + ext);
    expect(await revision(p)).toBe(original);
  }
  const txt = await readFile("test-results/d3.txt", "utf8");
  expect(txt).toMatch(/Ação A[\s\S]* B[\s\S]* C/);
  expect(txt).toContain("Linha alfa\nLinha beta");
  expect(txt).toContain("Valor 4");
  const html = await readFile("test-results/d3.html", "utf8");
  expect(html).toContain("&lt;script&gt;");
  expect(html).toMatch(/<ol\b/);
  expect(html).toContain("<table");
  expect(html).toContain("Liberation Serif");
  expect(html).not.toMatch(
    /<(script|iframe|img|object|link|embed)\b|\b(?:src|onload|onerror)=|url\(|javascript:/i,
  );
  expect(html).toContain("default-src 'none'");
  const exported = await context.newPage();
  const requests: string[] = [];
  exported.on("request", (req) => requests.push(req.url()));
  await exported.setContent(html);
  await expect(exported.locator("table tr")).toHaveCount(5);
  await expect(exported.locator("body")).toContainText(
    "<script>alert(1)</script>",
  );
  await expect(exported.locator("img,script,iframe,object,embed")).toHaveCount(
    0,
  );
  expect(requests).toEqual([]);
  await exported.close();
  await button("Exportar").click();
  const pdf = button("PDF com texto selecionável (.pdf)");
  await expect(pdf).toBeVisible();
  const d = p.waitForEvent("download");
  await pdf.click();
  await (await d).saveAs("test-results/d3.pdf");
  expect(await revision(p)).toBe(original);
});
