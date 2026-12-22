import { test, expect } from "@playwright/test";

test("formatação offline, seleção, composição, histórico, reabertura e prévia", async ({
  page: p,
  context,
}) => {
  await p.goto("./");
  await p.getByText("Disponível offline").waitFor({ timeout: 10000 });
  await context.setOffline(true);
  await p.locator(".cards button").first().click();
  const editor = p.locator(".tiptap");
  await editor.click();
  const ime = await context.newCDPSession(p);
  await ime.send("Input.imeSetComposition", {
    text: "Ação",
    selectionStart: 4,
    selectionEnd: 4,
  });
  await ime.send("Input.insertText", { text: "Ação" });
  await p.keyboard.insertText(" editorial");
  await expect(editor).toHaveText("Ação editorial");
  await p.keyboard.press("Control+a");
  const format = p.getByLabel("Tamanho e cor");
  await format.click();
  await p
    .getByRole("combobox", { name: "Fonte" })
    .selectOption("Liberation Serif");
  await p.keyboard.press("Escape");
  await expect(editor.locator("span")).toHaveCount(0);
  await format.click();
  await p
    .getByRole("combobox", { name: "Fonte" })
    .selectOption("Liberation Serif");
  await p.getByLabel("Tamanho em pontos").fill("18");
  await p.getByLabel("Destaque").selectOption("#fff2a8");
  await p.getByLabel("Entrelinhas").fill("150");
  await p.getByLabel("Antes (pt)").fill("6");
  await p.getByLabel("Depois (pt)").fill("12");
  await p.getByLabel("Recuo esquerdo").fill("24");
  const link = p.getByLabel("Link", { exact: true });
  await link.fill("javascript:alert(1)");
  const apply = p.getByRole("button", { name: "Aplicar" });
  await expect(apply).toBeDisabled();
  await link.fill("https://example.org/guia");
  await p.screenshot({ path: "test-results/format-dialog.png" });
  await apply.click();
  const mark = editor.locator(".writer-link");
  await expect(mark).toHaveText("Ação editorial");
  await p.keyboard.press("Control+z");
  await expect(mark).toHaveCount(0);
  await expect(editor.locator("p")).toHaveCSS("margin-left", "0px");
  await p.keyboard.press("Control+y");
  await expect(mark).toHaveText("Ação editorial");
  await expect(p.getByText("Salvo neste dispositivo")).toBeVisible();
  await p.reload();
  await expect(mark).toHaveAttribute("title", "https://example.org/guia");
  await expect(editor.locator("p")).toHaveCSS("margin-left", "32px");
  await expect(editor.locator("p")).toHaveCSS("margin-bottom", "16px");
  await expect(editor.locator("p")).toHaveCSS("margin-top", "8px");
  await expect(editor.locator("p")).toHaveCSS("line-height", "24px");
  await expect(editor.locator("span").first()).toHaveCSS(
    "background-color",
    "rgb(255, 242, 168)",
  );
  await p.getByLabel("Imprimir ou salvar como PDF").click();
  const text = p.locator(".sheet text").filter({ hasText: "Ação" });
  await expect(text).toHaveAttribute("font-family", "Liberation Serif");
  await expect(text).toHaveAttribute("font-size", "18");
  expect(Number(await text.getAttribute("x"))).toBeCloseTo(
    (25 * 72) / 25.4 + 24,
    1,
  );
  await expect(p.locator('.sheet rect[fill="#fff2a8"]').first()).toBeVisible();
  await p.screenshot({ path: "test-results/format-preview.png" });
  await p.getByText("Voltar à edição").click();
  await mark.click();
  await format.click();
  await link.fill("mailto:nome@example.org");
  await apply.click();
  await expect(mark).toHaveAttribute("title", "mailto:nome@example.org");
  await mark.click();
  await format.click();
  await p.getByText("Remover link").click();
  await apply.click();
  await expect(mark).toHaveCount(0);
  await expect(editor).toHaveText("Ação editorial");
});
