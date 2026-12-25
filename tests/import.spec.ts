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
test("Tabela variável, Tab, linha, coluna e reabertura", async ({
  page: p,
}) => {
  await p.goto("./");
  await p.locator(".cards button").first().click();
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  await button("Tabela").click();
  await p.getByLabel("Linhas").fill("2");
  await p.getByLabel("Colunas").fill("4");
  await button("Inserir tabela").click();
  const table = p.locator(".tiptap table");
  await expect(table.locator("th")).toHaveCount(4);
  await table.locator("th").first().click();
  await p.keyboard.type("Produto");
  await p.keyboard.press("Tab");
  await p.keyboard.type("Valor");
  await expect(table.locator("th").nth(1)).toHaveText("Valor");
  await table.locator("td").first().click();
  await button("Tabela").click();
  await button("Inserir linha").click();
  await button("Tabela").click();
  await button("Inserir coluna").click();
  await expect(table.locator("tr")).toHaveCount(3);
  await expect(table.locator("th")).toHaveCount(5);
  await expect(p.getByText("Salvo neste dispositivo")).toBeVisible();
  await p.reload();
  await expect(table.locator("td")).toHaveCount(10);
  await expect(table).toContainText("Produto");
  await p.screenshot({ path: "evidencias/tabela.png" });
  await p.getByLabel("Imprimir ou salvar como PDF").click();
  await expect(p.locator(".sheet")).toContainText("Produto");
});
test("imagem local, edição, backup, restauração e DOCX", async ({
  page: p,
}) => {
  const a = JSON.parse(
    await (
      await import("node:fs/promises")
    ).readFile("tests/pixel.json", "utf8"),
  );
  await p.goto("./");
  await p.locator(".cards button").first().click();
  const button = (name: string) => p.getByRole("button", { name, exact: true });
  await button("Imagem").click();
  await p.getByLabel("Arquivo de imagem").setInputFiles({
    name: "teste.png",
    mimeType: "image/png",
    buffer: Buffer.from(a.encoded, "base64"),
  });
  await p.getByLabel("Texto alternativo").fill("Amostra");
  await button("Aplicar").click();
  const img = p.locator(".tiptap").getByRole("img", { name: "Amostra" });
  await img.click();
  await button("Imagem").click();
  await p.getByLabel("Largura em pixels").fill("180");
  await button("Aplicar").click();
  await expect(p.getByText("Salvo neste dispositivo")).toBeVisible();
  await p.reload();
  await expect(img).toHaveAttribute("width", "180");
  await expect(img).toHaveAttribute("alt", "Amostra");
  await expect
    .poll(() => img.evaluate((e) => (e as HTMLImageElement).naturalWidth))
    .toBe(40);
  await p.getByLabel("Imprimir ou salvar como PDF").click();
  await expect(p.locator(".sheet image")).toBeVisible();
  await p.screenshot({ path: "test-results/imagem.png" });
  await button("Voltar à edição").click();
  await button("Exportar").click();
  const d = p.waitForEvent("download");
  await button("Documento Word (.docx)").click();
  const file = await d;
  await file.saveAs("test-results/imagem.docx");
  await p
    .getByLabel("Selecionar DOCX")
    .setInputFiles("test-results/imagem.docx");
  await button("Importar cópia").click();
  await expect(p.getByLabel("Título do documento")).toHaveValue(/cópia/);
  await expect(img).toHaveAttribute("alt", "Amostra");
  await button("Voltar").click();
  await p.getByLabel("Preferências").click();
  const backup = p.waitForEvent("download");
  await button("Exportar backup").click();
  const path = await (await backup).path();
  const json = JSON.parse(
    await (await import("node:fs/promises")).readFile(path, "utf8"),
  );
  expect(json.data.assets).toEqual([a]);
  expect(json.version).toBe(3);
  await p.locator("#import").setInputFiles(path);
  await button("Substituir tudo").click();
  await expect(p.getByText("Backup restaurado.")).toBeVisible();
});
test("tamanho e cor persistem no documento e na prévia", async ({
  page: p,
}) => {
  await p.goto("./");
  await p.locator(".cards button").first().click();
  const editor = p.locator(".tiptap");
  await editor.fill("Estilo");
  await p.keyboard.press("Control+a");
  await p.getByLabel("Tamanho e cor").click();
  await p.getByLabel("Tamanho em pontos").fill("24");
  await p.getByLabel("Cor do texto").fill("#5030ac");
  await p.getByText("Aplicar", { exact: true }).click();
  await expect(p.getByText("Salvo neste dispositivo")).toBeVisible();
  await p.reload();
  await expect(editor.locator("span")).toHaveCSS("font-size", "32px");
  await expect(editor.locator("span")).toHaveCSS("color", "rgb(80, 48, 172)");
  await p.getByLabel("Imprimir ou salvar como PDF").click();
  await expect(
    p.locator(".sheet text").filter({ hasText: "Estilo" }),
  ).toHaveAttribute("font-size", "24");
});

test("C1 listas e links editáveis sem rede", async ({ page: p, context }) => {
  await p.goto("./");
  await p.getByText("Disponível offline").waitFor({ timeout: 10000 });
  await context.setOffline(true);
  const requests: string[] = [];
  p.on("request", (r) => {
    if (r.url().includes("example.org")) requests.push(r.url());
  });
  const picker = p.getByLabel("Selecionar DOCX");
  await picker.setInputFiles("tests/c1.docx");
  await expect(p.getByText(/Link sem destino seguro/)).toBeVisible();
  await p.getByText("Cancelar").click();
  await expect(p.getByText("Nenhum arquivo recente")).toBeVisible();
  await picker.setInputFiles("tests/c1.docx");
  await p.getByText("Importar cópia").click();
  const e = p.locator(".tiptap");
  await expect(e.locator("ol").first()).toHaveAttribute("start", "4");
  await expect(e.locator("ol ul")).toHaveText("Detalhe");
  await expect(e.locator(".writer-link")).toHaveCount(2);
  await e.getByText("Site", { exact: true }).click();
  await e.getByText("Cinco", { exact: true }).click();
  await p.keyboard.press("End");
  await p.keyboard.press("Enter");
  await p.keyboard.type("Novo");
  await p.keyboard.press("Tab");
  await expect(e.locator("ol ol")).toHaveText("Novo");
  await expect(p.getByText("Salvo neste dispositivo")).toBeVisible();
  await p.keyboard.press("Shift+Tab");
  await expect(e.locator("ol ol")).toHaveCount(0);
  await p.keyboard.press("Control+z");
  await expect(e.locator("ol ol")).toHaveCount(1);
  await p.keyboard.press("Control+y");
  await expect(e.locator("ol ol")).toHaveCount(0);
  await expect(p.getByText("Salvo neste dispositivo")).toBeVisible();
  await p.reload();
  await expect(e.locator("ol").first()).toContainText("Novo");
  await expect(e.locator("ol").nth(1)).toHaveAttribute("start", "6");
  await expect(e.locator(".writer-link").first()).toHaveAttribute(
    "title",
    "https://example.org/a?x=1&y=2",
  );
  await p.getByLabel("Imprimir ou salvar como PDF").click();
  await expect(p.locator(".sheet")).toHaveCount(2);
  await expect(p.locator(".sheet").last()).toContainText("Seis");
  expect(requests).toEqual([]);
});

test("C2 parágrafo misto e DOCX offline", async ({ page: p, context }) => {
  await p.goto("./");
  await p.getByText("Disponível offline").waitFor({ timeout: 10000 });
  await context.setOffline(true);
  const open = async (path: string) => {
    await p.getByLabel("Selecionar DOCX").setInputFiles(path);
    await expect(p.getByText("Importar cópia")).toBeVisible();
    await p.getByText("Importar cópia").click();
  };
  await open("tests/c2.docx");
  const first = p.locator(".tiptap > p").first(),
    imgs = first.locator("img:not(.ProseMirror-separator)");
  await expect(imgs).toHaveCount(2);
  await expect(first).toHaveCSS("margin-left", "24px");
  await expect(first.locator("strong")).toHaveCSS("color", "rgb(80, 48, 172)");
  await p.reload();
  await expect(imgs.last()).toHaveAttribute("alt", "Exemplo & JPEG");
  await p.getByLabel("Exportar", { exact: true }).click();
  const d = p.waitForEvent("download");
  await p.getByText("Documento Word (.docx)").click();
  await (await d).saveAs("test-results/c2-out.docx");
  await open("test-results/c2-out.docx");
  await expect(p.getByLabel("Título do documento")).toHaveValue(
    "c2-out (cópia)",
  );
  await expect(first).toHaveText(" Ação A  B  C ");
  await expect(first.locator("strong")).toHaveCSS("color", "rgb(80, 48, 172)");
  await expect(imgs).toHaveCount(2);
  await p.getByLabel("Imprimir ou salvar como PDF").click();
  await expect(p.locator(".sheet image")).toHaveCount(2);
  const positions = await p
    .locator(".sheet image")
    .evaluateAll((items) => items.map((n) => n.getBoundingClientRect().x));
  expect(positions[1] - positions[0]).toBeGreaterThan(80);
  await p.screenshot({ path: "test-results/c2-preview.png" });
  await p.getByText("Voltar à edição").click();
  await imgs.first().click();
  await p.keyboard.press("Control+c");
  await p.keyboard.press("ArrowRight");
  await p.keyboard.press("Control+v");
  await expect(imgs).toHaveCount(3);
  await p.keyboard.press("Control+z");
  await expect(imgs).toHaveCount(2);
});

test("D2 prévia offline mantém todas as células e imagens na coluna estreita", async ({
  page: p,
  context,
}) => {
  await p.goto("./");
  await p.getByText("Disponível offline").waitFor({ timeout: 10000 });
  await context.setOffline(true);
  await p.getByLabel("Selecionar DOCX").setInputFiles("tests/d2.docx");
  await p.getByText("Importar cópia").click();
  await expect(p.locator(".tiptap tr")).toHaveCount(100);
  await expect(p.getByText("Salvo neste dispositivo")).toBeVisible();
  await p.reload();
  await expect(p.locator(".tiptap tr")).toHaveCount(100);
  await p.getByLabel("Imprimir ou salvar como PDF").click();
  const sheets = p.locator(".sheet");
  await expect(sheets.locator("image")).toHaveCount(2, { timeout: 12000 });
  const texts = await sheets.allTextContents();
  expect(texts.at(-1)).toContain("Resumo");
  for (const text of texts.slice(0, -1))
    expect(text.match(/Código/g)).toHaveLength(1);
  expect(texts.join("").match(/P\d{4}/g)).toEqual(
    Array.from({ length: 2000 }, (_, i) => "P" + String(i).padStart(4, "0")),
  );
  expect(texts.join("").match(/R\d{3}/g)).toHaveLength(99);
  const mixed = sheets.filter({ hasText: "R049" });
  const pics = await mixed.locator("image").evaluateAll((nodes) =>
    nodes.map((n) => {
      const { x, y, width, height } = (n as SVGImageElement).getBBox();
      return { x, y, width, height };
    }),
  );
  expect(pics).toHaveLength(2);
  for (const pic of pics) {
    expect(pic.x + pic.width).toBeLessThan(158);
    expect(pic.width / pic.height).toBeCloseTo(2);
  }
  await p.setViewportSize({ width: 1440, height: 1500 });
  await mixed.screenshot({ path: "test-results/d2-midia.png" });
  await sheets
    .filter({ hasText: "P0000" })
    .screenshot({ path: "test-results/d2-longa.png" });
  await sheets
    .filter({ hasText: "S099" })
    .screenshot({ path: "test-results/d2-final.png" });
});
