import { it, expect } from "vitest";
import { readFile } from "node:fs/promises";
import { unzipSync, zipSync, strToU8 } from "fflate";
import { importDocx } from "../src/writer/importDocx";
import { renderDocx } from "../src/writer/docx";
import { checkDoc } from "../src/schema";
it("lê python-docx e preserva estrutura em nova exportação", async () => {
  const { data } = await importDocx(
    new Blob([new Uint8Array(await readFile("tests/externo.docx"))]),
  );
  checkDoc(data);
  expect(data.content[0].type).toBe("heading");
  expect(data.content[1].content![0]).toMatchObject({
    text: "Ação & educação",
    marks: [{ type: "bold" }],
  });
  expect((await importDocx(renderDocx(data))).data.content[1].content).toEqual(
    data.content[1].content,
  );
});
it("recusa ZIP e XML hostis", async () => {
  const doc = renderDocx({ type: "doc", content: [{ type: "paragraph" }] });
  const raw = new Uint8Array(await doc.arrayBuffer()),
    files = unzipSync(raw);
  for (const [key, value] of [
    ["../outside.xml", "x"],
    ["word/vbaProject.bin", "x"],
    ["word/evil.xml", '<!DOCTYPE a SYSTEM "file:///a"><a/>'],
    ["word/tree.xml", "<a>".repeat(70) + "</a>".repeat(70)],
    ["word/invalid.xml", "<a>"],
    [
      "word/_rels/live.rels",
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="x" TargetMode="External" Target="https://example.org"/></Relationships>',
    ],
  ]) {
    await expect(
      importDocx(
        new Blob([
          new Uint8Array(zipSync({ ...files, [key]: strToU8(value) })),
        ]),
      ),
    ).rejects.toThrow();
  }
  const view = new DataView(raw.buffer),
    at = view.getUint32(raw.length - 6, true);
  view.setUint32(at + 24, 1, true);
  view.setUint32(22, 1, true);
  await expect(importDocx(new Blob([raw]))).rejects.toThrow();
});
it("preserva Carta, margens, campos, quebra e tachado", async () => {
  const page = {
    version: 2,
    paper: "LETTER",
    landscape: true,
    top: 30,
    left: 30,
    right: 20,
    bottom: 20,
    header: "Ciência & arte",
    footer: "Amostra",
    numbered: true,
  };
  const doc = {
    type: "doc",
    attrs: { page },
    content: [
      { type: "paragraph" },
      {
        type: "paragraph",
        attrs: { breakBefore: true },
        content: [{ type: "text", text: "Olá", marks: [{ type: "strike" }] }],
      },
    ],
  };
  const copy = (await importDocx(renderDocx(doc))).data;
  checkDoc(copy);
  expect(copy.attrs.page).toEqual(page);
  expect(copy.content[1]).toMatchObject(doc.content[1]);
});
it("tabela com larguras e cabeçalho volta editável", async () => {
  const data = (await import("./table.json")).default;
  checkDoc(data);
  const blob = renderDocx(data);
  const copy = (await importDocx(blob)).data;
  checkDoc(copy);
  expect(copy.content).toMatchObject(data.content);
  const fs = await import("node:fs/promises");
  await fs.mkdir("test-results/writer", { recursive: true });
  await fs.writeFile(
    "test-results/writer/tabela.docx",
    new Uint8Array(await blob.arrayBuffer()),
  );
  data.content[0].content[0].content.pop();
  expect(() => checkDoc(data)).toThrow();
});
it("aceita diretório, comentário ZIP e descritor de dados verificado", async () => {
  const { Zip, ZipPassThrough } = await import("fflate");
  const bytes = new Uint8Array(
    await renderDocx({
      type: "doc",
      content: [{ type: "paragraph" }],
    }).arrayBuffer(),
  );
  const chunks: BlobPart[] = [];
  const zip = new Zip((err, b) => {
    if (err) throw err;
    chunks.push(new Uint8Array(b));
  });
  const parts = unzipSync(bytes);
  for (const [name, data] of Object.entries({
    "word/": new Uint8Array(),
    ...parts,
  })) {
    const f = new ZipPassThrough(name);
    zip.add(f);
    f.push(data, true);
  }
  zip.end();
  const raw = new Uint8Array(await new Blob(chunks).arrayBuffer());
  // fflate omite o bit 3 no diretório central de arquivos transmitidos.
  const view = new DataView(raw.buffer);
  for (
    let i = view.getUint32(raw.length - 6, true);
    i < raw.length - 22;
    i += 46 + view.getUint16(i + 28, true)
  )
    raw[i + 8] |= 8;
  raw[raw.length - 2] = 3;
  const file = new Blob([raw, "abc"]);
  expect((await importDocx(file)).data.content[0].type).toBe("paragraph");
});
