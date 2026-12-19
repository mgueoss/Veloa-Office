import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { AxeBuilder } from "@axe-core/playwright";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
const editor = (p: Page) => p.locator(".tiptap");
const saved = async (p: Page) => {
  await expect(p.getByText("Salvo neste dispositivo")).toBeVisible();
};
const shot = async (p: Page, name: string) => {
  await p.mouse.move(0, 0);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "evidencias/" + name + ".png" });
};
async function start(p: Page) {
  await p.goto("./");
  await p.locator(".cards button").first().click();
  await editor(p).waitFor();
}
test("A01 A02 A04 A05 A13 A19", async ({ page: p, context }) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 500), m.location());
  });
  await p.goto("./");
  await expect(p.getByText("Nenhum arquivo recente")).toBeVisible();
  await p.getByText("Disponível offline").waitFor({ timeout: 8000 });
  await shot(p, "inicio");
  await context.setOffline(true);
  await p.reload();
  await p.locator(".cards button").first().click();
  await p.getByLabel("Título do documento").fill("Notas");
  await editor(p).fill("Ideias locais");
  await saved(p);
  await p.reload();
  await expect(editor(p)).toHaveText("Ideias locais");
  await expect(p.getByLabel("Título do documento")).toHaveValue("Notas");
  await editor(p).fill("Última alteração");
  await button(p, "Voltar").click();
  await p.locator(".cards button").first().click();
  await expect(editor(p)).toHaveText("");
  await button(p, "Voltar").click();
  await p.getByText("Notas", { exact: true }).click();
  await expect(editor(p)).toHaveText("Última alteração");
  expect(errors).toEqual([]);
});
test("A03 A10 formatação e exportações", async ({ page: p }) => {
  await start(p);
  const e = editor(p);
  await e.fill("Pauta <script>alert(1)</script>");
  await p.keyboard.press("Control+a");
  for (const key of ["b", "i", "u"]) await p.keyboard.press("Control+" + key);
  for (const tag of ["strong", "em", "u"])
    await expect(e.locator(tag)).toHaveCount(1);
  await button(p, "Desfazer").click();
  await expect(e.locator("u")).toHaveCount(0);
  await button(p, "Refazer").click();
  await expect(e.locator("u")).toHaveCount(1);
  for (const level of ["1", "2", "3"]) {
    await p.getByLabel("Estilo de texto").selectOption(level);
    await expect(e.locator("h" + level)).toHaveCount(1);
  }
  await button(p, "Centralizar").click();
  await expect(e.locator("h3")).toHaveCSS("text-align", "center");
  await button(p, "Limpar formatação").click();
  await expect(e.locator("strong")).toHaveCount(0);
  await button(p, "Lista numerada").click();
  await expect(e.locator("ol")).toHaveCount(1);
  await button(p, "Lista com marcadores").click();
  await expect(e.locator("ul")).toHaveCount(1);
  for (const label of ["Texto simples (.txt)", "Página HTML (.html)"]) {
    await button(p, "Exportar").click();
    const d = p.waitForEvent("download");
    await button(p, label).click();
    const str = await readFile(await (await d).path(), "utf8");
    if (label.startsWith("T")) expect(str).toContain("Pauta <script>");
    else {
      expect(str).toContain("&lt;script&gt;");
      expect(str).not.toContain("<script>");
    }
  }
  await p.emulateMedia({ media: "print" });
  await expect(p.locator("header")).toBeHidden();
  await expect(p.locator(".toolbar")).toBeHidden();
  await p.pdf({ path: "evidencias/impressao.pdf" });
});
test("A06 conflito entre abas", async ({ page: p, context }) => {
  await start(p);
  const b = await context.newPage();
  await b.goto(p.url());
  await editor(b).waitFor();
  await editor(p).fill("original");
  await saved(p);
  await editor(b).fill("segunda aba");
  await expect(b.getByText(/Conflito de versões/)).toBeVisible();
  await button(b, "Criar cópia").click();
  await expect(b).not.toHaveURL(p.url());
  await expect(editor(b)).toHaveText("segunda aba");
  await p.reload();
  await expect(editor(p)).toHaveText("original");
});
test("A07 A08 A09 A11 A12 gestão e restauração", async ({ page: p }) => {
  await p.goto("./");
  await p.locator(".cards button").last().click();
  await p.getByLabel("Nome", { exact: true }).fill("Pesquisa");
  await button(p, "Criar pasta").click();
  await expect(p.locator("h1")).toHaveText("Pesquisa");
  await button(p, "Criar documento").click();
  await editor(p).fill("Memória");
  await saved(p);
  await button(p, "Voltar").click();
  const menu = async (n: string, a: string) => {
    await button(p, "Ações de " + n).click();
    await button(p, a).click();
  };
  await menu("Documento sem título", "Renomear");
  await p.getByLabel("Nome", { exact: true }).fill("Árvore");
  await button(p, "Salvar").click();
  await button(p, "Favoritar Árvore").click();
  await menu("Árvore", "Duplicar");
  await p.getByLabel("Pesquisar arquivos").fill("arvore");
  await expect(p.locator(".name")).toHaveCount(2);
  await p.getByLabel("Ordenar").selectOption("name");
  await expect(p.locator(".name").first()).toHaveText("Árvore");
  await menu("Cópia de Árvore", "Mover");
  await button(p, "Mover").click();
  await p.getByText("Meus arquivos", { exact: true }).first().click();
  await menu("Pesquisa", "Mover para a lixeira");
  await p.getByText("Favoritos", { exact: true }).click();
  await expect(p.locator(".name")).toHaveCount(0);
  const prefs = () => p.getByLabel("Preferências").click();
  await prefs();
  const d = p.waitForEvent("download");
  await button(p, "Exportar backup").click();
  const path = await (await d).path();
  await p.getByText("Lixeira", { exact: true }).click();
  await menu("Pesquisa", "Excluir definitivamente");
  await button(p, "Excluir para sempre").click();
  await expect(p.locator(".name")).toHaveCount(0);
  await prefs();
  const file = p.locator("input[type=file]");
  await file.setInputFiles({
    name: "invalido.json",
    mimeType: "application/json",
    buffer: Buffer.from("{"),
  });
  await expect(p.getByText(/Backup inválido/)).toBeVisible();
  await file.setInputFiles(path);
  await button(p, "Substituir tudo").click();
  await expect(p.getByText("Backup restaurado.")).toBeVisible();
  const d2 = p.waitForEvent("download");
  await button(p, "Exportar backup").click();
  expect(
    JSON.parse(await readFile(await (await d2).path(), "utf8")).data,
  ).toEqual(JSON.parse(await readFile(path, "utf8")).data);
  await p.getByText("Lixeira", { exact: true }).click();
  await menu("Pesquisa", "Restaurar");
  await p.getByText("Favoritos", { exact: true }).click();
  await p.locator(".name").click();
  await expect(editor(p)).toHaveText("Memória");
});
test("A17 falha de gravação", async ({ page: p }) => {
  await start(p);
  await p.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args: Parameters<typeof put>) {
      if (this.name === "contents")
        throw new DOMException("Cheio", "QuotaExceededError");
      return put.apply(this, args);
    };
  });
  await editor(p).fill("Rascunho");
  await expect(p.getByText(/Falha ao salvar/)).toBeVisible();
  await button(p, "Voltar").click();
  await expect(editor(p)).toHaveText("Rascunho");
  await button(p, "Exportar").click();
  const d = p.waitForEvent("download");
  await button(p, "Texto simples (.txt)").click();
  expect(await readFile(await (await d).path(), "utf8")).toContain("Rascunho");
});
for (const width of [360, 390, 768, 1280, 1920])
  test("A15 tela " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 800 });
    await p.goto("./");
    const fits = async () =>
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    await p.locator(".cards").waitFor();
    await fits();
    if (width === 360) await shot(p, "mobile-inicio");
    await p.locator(".cards button").first().click();
    await editor(p).fill(
      "Um espaço para escrever, revisar e organizar ideias.",
    );
    await saved(p);
    await fits();
    if (width === 390) {
      await button(p, "Mais opções").click();
      await shot(p, "mobile-docs");
    }
    await p.reload();
    await expect(editor(p)).toContainText("escrever");
  });
test("A16 teclado", async ({ page: p }) => {
  await p.goto("./");
  await p.keyboard.press("Tab");
  await button(p, "Criar").focus();
  const key = (k: string) => p.keyboard.press(k);
  await key("Enter");
  await expect(p.locator("dialog")).toBeVisible();
  await key("Escape");
  await expect(p.locator("dialog")).toBeHidden();
  await expect(button(p, "Criar")).toBeFocused();
  await key("Enter");
  await expect(button(p, "Documento")).toBeFocused();
  await key("Enter");
  await expect(editor(p)).toBeFocused();
  await p.keyboard.type("Texto");
  await key("Control+b");
  await p.keyboard.type(" forte");
  await saved(p);
  await expect(editor(p).locator("strong")).toHaveText(" forte");
});
test("A14 temas e revisão", async ({ page: p }) => {
  await start(p);
  await p.getByLabel("Título do documento").fill("Guia de escrita");
  const e = editor(p);
  await e.fill("A primeira página");
  await p.getByLabel("Estilo de texto").selectOption("1");
  await p.keyboard.press("End");
  await p.keyboard.press("Enter");
  await p.keyboard.insertText(
    "Antes de escrever, escolha uma ideia que você gostaria de compartilhar. Pense em quem vai ler o texto e no que essa pessoa já sabe.",
  );
  await p.keyboard.press("Enter");
  await p.getByLabel("Estilo de texto").selectOption("2");
  await p.keyboard.insertText("Um exercício breve");
  await p.keyboard.press("Enter");
  await button(p, "Lista com marcadores").click();
  for (const line of [
    "Anote três perguntas sobre o tema.",
    "Escolha uma delas e escreva por cinco minutos.",
    "Leia em voz alta e revise o primeiro parágrafo.",
  ]) {
    await p.keyboard.insertText(line);
    await p.keyboard.press("Enter");
  }
  await p.keyboard.press("Enter");
  await saved(p);
  for (const theme of ["claro", "escuro"]) {
    if (theme === "escuro") {
      await p.getByLabel("Preferências").click();
      await button(p, "Escuro").click();
      await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
      await p.reload();
      await expect(p.locator("html")).toHaveAttribute("data-theme", "dark");
      await p.getByText("Início", { exact: true }).first().click();
      await p.locator(".name").click();
      await e.waitFor();
    }
    await e.blur();
    await shot(p, "docs-" + theme);
    await button(p, "Voltar").click();
    await p.locator(".name").waitFor();
    await shot(p, "home-" + theme);
    const axe = await new AxeBuilder({ page: p }).analyze();
    console.log(
      theme,
      axe.violations.map((v) => [
        v.id,
        v.nodes.map((n) => n.target.join(" ")).join(","),
      ]),
    );
  }
  await p.getByLabel("Preferências").click();
  for (const [label, value] of [
    ["Claro", "light"],
    ["Sistema", "system"],
  ]) {
    await button(p, label).click();
    await expect(p.locator("html")).toHaveAttribute("data-theme", value);
  }
});
test("backup formatado e persistência entre sessões", async ({
  browser,
  baseURL,
}, info) => {
  const { chromium } = await import("@playwright/test");
  const profile = info.outputPath("perfil");
  const open = () =>
    chromium.launchPersistentContext(profile, {
      executablePath: info.project.use.launchOptions?.executablePath,
      baseURL,
    });
  expect(browser.browserType().name()).toBe("chromium");
  const ctx = await open(),
    p = ctx.pages()[0];
  await start(p);
  await editor(p).fill("Texto formatado");
  await p.keyboard.press("Control+a");
  await p.keyboard.press("Control+b");
  await button(p, "Lista numerada").click();
  await saved(p);
  const url = p.url();
  await ctx.close();
  const next = await open();
  try {
    const b = next.pages()[0];
    await b.goto(url);
    await expect(editor(b).locator("ol strong")).toHaveText("Texto formatado");
    await button(b, "Voltar").click();
    await b.getByLabel("Preferências").click();
    const download = b.waitForEvent("download");
    await button(b, "Exportar backup").click();
    await b.locator("#import").setInputFiles(await (await download).path());
    await expect(button(b, "Substituir tudo")).toBeVisible();
  } finally {
    await next.close();
  }
});
