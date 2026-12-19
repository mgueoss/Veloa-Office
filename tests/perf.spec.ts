import { test, expect } from "@playwright/test";
import { writeFile } from "node:fs/promises";
test("tempos de produção", async ({ page: p }, testInfo) => {
  const metrics: Record<string, number> = {};
  for (const k of ["frio", "cache"]) {
    if (k === "frio") await p.goto("./");
    else await p.reload();
    await p.locator(".empty").waitFor();
    metrics[k] = await p.evaluate(() => performance.now());
    await p.getByText("Disponível offline").waitFor();
  }
  metrics.pequeno = await p.evaluate(async () => {
    const t = performance.now();
    document.querySelector<HTMLButtonElement>(".cards button")!.click();
    while (!document.querySelector(".tiptap"))
      await new Promise(requestAnimationFrame);
    return performance.now() - t;
  });
  for (const size of [1000, 10000]) {
    await p.locator(".tiptap").fill("palavra ".repeat(size));
    await p.getByText("Salvo neste dispositivo").waitFor();
    await p.reload();
    await p.locator(".tiptap").waitFor();
    metrics["reload" + size] = await p.evaluate(() => performance.now());
    await p.locator(".tiptap").focus();
    metrics["insercaoP95_" + size] = await p.evaluate(async () => {
      const times = [];
      for (let i = 0; i < 40; i++) {
        await new Promise(requestAnimationFrame);
        const t = performance.now();
        document.execCommand("insertText", false, "a");
        await Promise.resolve();
        document.body.getBoundingClientRect();
        times.push(performance.now() - t);
      }
      return times.sort((a, b) => a - b)[37];
    });
    await expect(p.locator(".tiptap")).toContainText("aaaaa");
  }
  await p.getByLabel("Voltar", { exact: true }).click();
  await p.getByLabel("Preferências").click();
  const workspace = await p.evaluate(() => {
    const t = new Date().toISOString();
    const nodes = Array.from({ length: 1000 }, (_, i) => ({
      kind: "doc",
      id: crypto.randomUUID(),
      name: "Texto " + i,
      parentId: null,
      createdAt: t,
      updatedAt: t,
      lastOpenedAt: t,
      trashedAt: null,
      favorite: false,
      revision: 1,
    }));
    return JSON.stringify({
      format: "veloa-office-backup",
      version: 1,
      createdAt: t,
      data: {
        nodes,
        contents: nodes.map((n) => ({
          nodeId: n.id,
          revision: 1,
          updatedAt: t,
          schemaVersion: 1,
          editorType: "docs",
          data: { type: "doc", content: [{ type: "paragraph" }] },
        })),
        settings: { theme: "light", locale: "pt-BR" },
      },
    });
  });
  await p
    .locator("#import")
    .setInputFiles({
      name: "lista.json",
      mimeType: "application/json",
      buffer: Buffer.from(workspace),
    });
  await p.getByText("Substituir tudo").click();
  await p.getByText("Backup restaurado.").waitFor();
  metrics.lista1000 = await p.evaluate(async () => {
    const t = performance.now();
    document.querySelector<HTMLAnchorElement>("nav a")!.click();
    while (document.querySelectorAll(".name").length < 60)
      await new Promise(requestAnimationFrame);
    return performance.now() - t;
  });
  metrics.favoritarP95 = await p.evaluate(async () => {
    const times = [];
    for (let i = 0; i < 20; i++) {
      const b = document.querySelector<HTMLButtonElement>(
        ".row button[aria-pressed]",
      )!;
      const old = b.ariaPressed,
        t = performance.now();
      b.click();
      while (b.ariaPressed === old) await new Promise(requestAnimationFrame);
      times.push(performance.now() - t);
    }
    return times.sort((a, b) => a - b)[18];
  });
  console.log(metrics);
  const path = process.env.VELOA_PERF_DIR
    ? `${process.env.VELOA_PERF_DIR}/web-${testInfo.repeatEachIndex}.json`
    : "evidencias/tempos.json";
  await writeFile(path, JSON.stringify(metrics, null, 2));
});
