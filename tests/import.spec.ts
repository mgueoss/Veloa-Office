import { test, expect } from "@playwright/test";
test("DOCX externo offline, cancelamento e edição persistente", async ({
  page: p,
  context,
}) => {
  await p.goto("./");
  await p.getByText("Disponível offline").waitFor({ timeout: 10000 });
  await context.setOffline(true);
  const picker = p.getByLabel("Selecionar DOCX");
  await picker.setInputFiles({
    name: "ruim.docx",
    mimeType: "application/zip",
    buffer: Buffer.from("x"),
  });
  await expect(p.getByText(/Arquivo inválido, inseguro/)).toBeVisible();
  await p.getByText("Cancelar").click();
  await picker.setInputFiles("tests/externo.docx");
  await p.getByText("Importar cópia").waitFor();
  await p.getByText("Cancelar").click();
  await expect(p.getByText("Nenhum arquivo recente")).toBeVisible();
  await picker.setInputFiles("tests/externo.docx");
  await p.getByText("Importar cópia").click();
  await expect(p.locator(".tiptap h1")).toHaveText("Ciência");
  await expect(p.locator(".tiptap strong")).toHaveText("Ação & educação");
  await p.locator(".tiptap strong").click();
  await p.keyboard.press("End");
  await p.keyboard.type(" revisada");
  await expect(p.getByText("Salvo neste dispositivo")).toBeVisible();
  await p.reload();
  await expect(p.locator(".tiptap")).toContainText("revisada");
});
test("Página persiste e imprime em Carta paisagem com conteúdo contínuo", async ({
  page: p,
}) => {
  await p.goto("./");
  await p.locator(".cards button").first().click();
  await p.locator(".tiptap").fill("Início " + "palavra ".repeat(2000) + "fim");
  await p.getByLabel("Configurar página").click();
  await p.getByLabel("Papel").selectOption("LETTER");
  await p.getByLabel("Orientação").selectOption("1");
  await p.getByLabel("Cabeçalho").fill("Ciência");
  await p.getByLabel("Rodapé").fill("Veloa");
  await p.getByText("Escolar", { exact: true }).click();
  await p.getByText("Aplicar").click();
  await expect(p.getByText("Salvo neste dispositivo")).toBeVisible();
  await p.reload();
  await p.locator(".tiptap").waitFor();
  await p.getByLabel("Imprimir ou salvar como PDF").click();
  const sheets = p.locator(".sheet");
  await sheets.first().waitFor({ timeout: 8000 });
  const count = await sheets.count();
  expect(count).toBeGreaterThan(2);
  expect(
    (await sheets.allTextContents()).join("").match(/palavra/g),
  ).toHaveLength(2000);
  for (let i = 0; i < count; i++) {
    await expect(sheets.nth(i)).toContainText("Ciência");
    await expect(sheets.nth(i)).toContainText("Veloa");
    await expect(sheets.nth(i)).toContainText(i + 1 + " / " + count);
  }
  await p.screenshot({ path: "evidencias/previa.png" });
  await p.getByLabel("Zoom").selectOption("50");
  await p.pdf({ preferCSSPageSize: true, path: "evidencias/carta.pdf" });
  await p.getByText("Voltar à edição").click();
  await expect(p.locator(".tiptap")).toBeVisible();
});
