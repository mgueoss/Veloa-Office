import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { strFromU8, unzipSync } from "fflate";
test("Writer exporta um DOCX editável sem rede", async ({ page, context }) => {
  await page.goto("./");
  await page.getByText("Disponível offline").waitFor();
  await context.setOffline(true);
  await page.locator(".cards button").first().click();
  await page.locator(".tiptap").fill("Criação & edição");
  await page.getByLabel("Exportar", { exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByText("Documento Word (.docx)").click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/\.docx$/);
  const parts = unzipSync(await readFile(await file.path()));
  expect(strFromU8(parts["word/document.xml"])).toContain(
    "Criação &amp; edição",
  );
});
