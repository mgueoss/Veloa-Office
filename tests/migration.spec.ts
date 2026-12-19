import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("N12 · Web restaura e exporta v1 acima de 16 MiB", async ({ page }) => {
  test.setTimeout(90000);
  const fixture = JSON.parse(await readFile("tests/web-v1.json", "utf8"));
  fixture.data.contents[0].data.content[0].content[0].text = "Á".repeat(
    9 * 1024 * 1024,
  );
  const bytes = Buffer.from(JSON.stringify(fixture));
  expect(bytes.length).toBeGreaterThan(16 * 1024 * 1024);
  await page.goto("./#/settings");
  await page
    .locator("#import")
    .setInputFiles({
      name: "grande.json",
      mimeType: "application/json",
      buffer: bytes,
    });
  await page.getByText("Substituir tudo").click();
  await page.getByText("Backup restaurado.").waitFor();
  const d = page.waitForEvent("download");
  await page.getByText("Exportar backup", { exact: true }).click();
  const result = JSON.parse(await readFile(await (await d).path(), "utf8"));
  expect(result.data).toEqual(fixture.data);
});
