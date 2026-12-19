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
