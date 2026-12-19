import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { _electron } from "@playwright/test";
import assert from "node:assert/strict";

const executablePath = process.argv[2];
if (!executablePath)
  throw new Error("Informe o executável Electron ou o executável empacotado.");
const profile = await mkdtemp(join(tmpdir(), "veloa-smoke-"));
const args = [`--user-data-dir=${profile}`];
if (process.env.VELOA_TEST_DEVELOPMENT === "1") args.unshift(".");
let desktop;
try {
  desktop = await _electron.launch({ executablePath, args });
  const page = await desktop.firstWindow();
  page.setDefaultTimeout(20000);
  await page.getByText("Nenhum arquivo recente").waitFor();
  await page.getByText("Disponível offline").waitFor();
  assert.equal(await page.evaluate(() => typeof window.require), "undefined");
  await page.getByRole("button", { name: /Novo documento/ }).click();
  await page.getByLabel("Título do documento").fill("Teste do pacote desktop");
  await page
    .getByLabel("Conteúdo do documento")
    .fill("Persistência no executável");
  await page.getByText("Salvo neste dispositivo").waitFor();

  const documentUrl = page.url();
  await desktop.close();
  desktop = await _electron.launch({ executablePath, args });
  const reopened = await desktop.firstWindow();
  await reopened.goto(documentUrl);
  const content = reopened.getByLabel("Conteúdo do documento");
  await content.waitFor({ timeout: 20000 });
  assert.equal(await content.textContent(), "Persistência no executável");
  console.log(
    "Desktop abriu, ativou o cache e preservou o documento após reiniciar.",
  );
} finally {
  try {
    await desktop?.close();
  } finally {
    await rm(profile, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 500,
    });
  }
}
