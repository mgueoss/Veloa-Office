// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { it, expect, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { createElement } from "react";
import fixture from "./backup-example.json";
import { validate, replace, snapshot } from "../src/backup";
import {
  change,
  create,
  db,
  normalize,
  openDoc,
  save,
  visible,
  index,
  Conflict,
} from "../src/store";
import { filename } from "../src/download";
import { Modal } from "../src/ui";
import { Autosave } from "../src/autosave";
it("busca e nomes seguros", () => {
  expect(normalize(" ÁRVORE ")).toBe("arvore");
  expect(filename("../a?")).toBe("_a_");
  expect(filename("CON")).toBe("_CON");
});
it("diálogo com foco e rótulo", () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  render(
    createElement(Modal, {
      title: "Teste",
      close: () => {},
      children: createElement("input", { "data-focus": true }),
    }),
  );
  expect(screen.getByRole("dialog").getAttribute("aria-label")).toBe("Teste");
  expect(document.activeElement).toBe(screen.getByRole("textbox"));
  cleanup();
});
it("A07 A09 ciclos, pai inválido, restauração na raiz e cascata", async () => {
  const a = await create("folder", null, "A"),
    b = await create("folder", a, "B"),
    c = await create("doc", b);
  const row = async (id: string) => (await db.nodes.get(id))!;
  await expect(change(await row(a), "move", b)).rejects.toThrow();
  await expect(change(await row(a), "move", c)).rejects.toThrow();
  await change(await row(c), "trash");
  await change(await row(a), "trash");
  expect(visible(await row(b), index(await db.nodes.toArray()))).toBe(false);
  await change(await row(c), "restore");
  expect((await row(c)).parentId).toBeNull();
  await change(await row(a), "restore");
  await change(await row(c), "move", b);
  await change(await row(a), "trash");
  await change(await row(a), "delete");
  expect(await db.nodes.count()).toBe(0);
  expect(await db.contents.count()).toBe(0);
});
it("A11 rollback e revisão após restauração", async () => {
  const original = validate(fixture);
  await replace(original);
  const doc = await openDoc(original.data.nodes[0].id);
  const before = await snapshot(),
    bad = structuredClone(before);
  bad.data.nodes.push(bad.data.nodes[0]);
  await expect(replace(bad)).rejects.toThrow();
  expect((await snapshot()).data).toEqual(before.data);
  await replace(original);
  await expect(save(doc, doc.name, doc.content.data)).rejects.toBeInstanceOf(
    Conflict,
  );
});
it("A12 versões, órfãos, ciclos, limites, atributos, script e links", () => {
  const base = fixture.data.nodes[0],
    doc = fixture.data.contents[0];
  const bad = [
    { ...fixture, version: 55 },
    ...[
      { nodes: [base, base] },
      { nodes: [{ ...base, parentId: crypto.randomUUID() }] },
      { nodes: [{ ...base, kind: "folder", parentId: base.id }], contents: [] },
      { contents: [] },
      { nodes: [] },
      { contents: [doc, doc] },
      { nodes: [{ ...base, id: "abc" }] },
      { nodes: [{ ...base, name: "x".repeat(256) }] },
    ].map((data) => ({ ...fixture, data: { ...fixture.data, ...data } })),
  ];
  for (const b of bad) expect(() => validate(b)).toThrow();
  for (const child of [
    { type: "script" },
    { type: "paragraph", attrs: { textAlign: "url(x)" } },
    {
      type: "paragraph",
      content: [
        {
          type: "text",
          text: "link",
          marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
        },
      ],
    },
    { type: "text", text: "solto" },
  ]) {
    expect(() =>
      validate({
        ...fixture,
        data: {
          ...fixture.data,
          contents: [{ ...doc, data: { type: "doc", content: [child] } }],
        },
      }),
    ).toThrow();
  }
});
it("debounce, fila serial e nova tentativa", async () => {
  vi.useFakeTimers();
  try {
    let release = () => {};
    const write = vi
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise<void>((resolve) => {
            release = resolve;
          }),
      )
      .mockRejectedValueOnce(Error())
      .mockResolvedValue(undefined);
    const q = new Autosave(write, () => {});
    q.changed();
    await vi.advanceTimersByTimeAsync(300);
    q.changed();
    await vi.advanceTimersByTimeAsync(499);
    expect(write).not.toHaveBeenCalled();
    const result = q.flush();
    q.changed();
    expect(write).toHaveBeenCalledTimes(1);
    release();
    expect(await result).toBe(false);
    expect(q.pending).toBe(true);
    expect(await q.flush()).toBe(true);
    expect(q.pending).toBe(false);
  } finally {
    vi.useRealTimers();
  }
});
it("Writer converte v1 na edição, valida página e restaura v2", async () => {
  const source = validate(fixture);
  await replace(source);
  const id = source.data.nodes[0].id,
    s = await openDoc(id);
  const page = {
    ...(await import("../src/writer/page")).defaultPage,
    header: "Educação",
    landscape: true,
  };
  const data = { ...s.content.data, attrs: { page } };
  await save(s, s.name, data);
  const copy = validate(await snapshot());
  expect(copy.version).toBe(2);
  expect(copy.data.contents[0].schemaVersion).toBe(2);
  await replace(copy);
  expect((await openDoc(id)).content.data).toEqual(data);
  copy.data.contents[0].data.attrs!.page.top = 0;
  expect(() => validate(copy)).toThrow();
});
it("Dexie v1 reverte migração inválida e reabre a base íntegra em v2", async () => {
  const { default: Dexie } = await import("dexie");
  await db.delete();
  const old = new Dexie("VeloaOffice");
  old.version(1).stores({
    nodes: "id,parentId,kind,updatedAt,lastOpenedAt,trashedAt",
    contents: "nodeId",
    settings: "",
    meta: "",
  });
  const saved = fixture.data.contents[0];
  await old.table("nodes").bulkAdd(fixture.data.nodes);
  await old.table("contents").put({ ...saved, schemaVersion: 55 });
  await old.table("meta").put("1", "schema");
  old.close();
  await expect(db.open()).rejects.toThrow();
  await old.open();
  expect(await old.table("meta").get("schema")).toBe("1");
  expect((await old.table("contents").get(saved.nodeId)).schemaVersion).toBe(
    55,
  );
  await old.table("contents").put(saved);
  old.close();
  await db.open();
  expect(await db.meta.get("schema")).toBe("3");
  db.close();
  await db.open();
  expect((await openDoc(saved.nodeId)).content).toEqual(saved);
});
it("anexos sobrevivem a duplicação, lixeira e undo sem duplicar bytes", async () => {
  const { default: a } = await import("./pixel.json");
  const { Editor } = await import("@tiptap/core");
  const { extensions } = await import("../src/schema");
  const image = {
    type: "image",
    attrs: { assetId: a.id, width: 40, alt: "Teste" },
  };
  const data = { type: "doc", content: [image, { type: "paragraph" }] };
  await expect(create("doc", null, "Ausente", data)).rejects.toThrow();
  await db.assets.put(
    Uint8Array.from(atob(a.encoded), (c) => c.charCodeAt(0)),
    a.id,
  );
  const id = await create("doc", null, "Teste", data);
  const row = async () => (await db.nodes.get(id))!;
  await change(await row(), "duplicate");
  await change(await row(), "trash");
  const copy = validate(await snapshot());
  expect(copy.version).toBe(3);
  expect(copy.data.assets).toEqual([a]);
  expect(
    copy.data.contents.filter((c) => c.data.content?.[0].type === "image"),
  ).toHaveLength(2);
  await change(await row(), "restore");
  const e = new Editor({
    extensions,
    content: (await openDoc(id)).content.data,
    element: document.createElement("div"),
  });
  e.commands.setNodeSelection(0);
  e.commands.deleteSelection();
  expect(e.getJSON().content?.[0].type).toBe("paragraph");
  e.commands.undo();
  expect(e.getJSON().content?.[0]).toEqual(image);
  e.commands.redo();
  expect(e.getJSON().content?.[0].type).toBe("paragraph");
  e.commands.undo();
  const original = await openDoc(id);
  const autosave = new Autosave(
    async () => {
      await save(original, original.name, e.getJSON());
    },
    () => {},
  );
  autosave.changed();
  expect(await autosave.flush()).toBe(true);
  db.close();
  await db.open();
  const reopened = (await openDoc(id)).content;
  expect(reopened.revision).toBe(original.content.revision + 1);
  expect(reopened.data.content?.[0]).toEqual(image);
  const before = (await snapshot()).data;
  copy.data.assets = [];
  await expect(replace(copy)).rejects.toThrow();
  expect((await snapshot()).data).toEqual(before);
  e.destroy();
});
