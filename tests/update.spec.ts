import { test, expect } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
test("A20 atualização aguardando durante edição", async ({ page: p }) => {
  const sw = "dist/sw.js",
    original = await readFile(sw, "utf8");
  await p.goto("./");
  await p.getByText("Disponível offline").waitFor();
  await p.locator(".cards button").first().click();
  const e = p.locator(".tiptap");
  await e.waitFor();
  try {
    await writeFile(sw, original + "\n// teste de atualização");
    await p.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    });
    await e.fill("Durante a atualização");
    await p.waitForFunction(
      async () => !!(await navigator.serviceWorker.ready).waiting,
    );
    await expect(e).toHaveText("Durante a atualização");
    await p.getByRole("button", { name: "Voltar" }).click();
    const update = p.getByText("Atualizar agora");
    await expect(update).toBeVisible({ timeout: 8000 });
    await Promise.all([p.waitForEvent("load"), update.click()]);
    await p.locator(".name").click();
    await expect(e).toHaveText("Durante a atualização");
  } finally {
    await writeFile(sw, original);
  }
});
