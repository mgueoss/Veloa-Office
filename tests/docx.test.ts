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

const fixtureC1 = async () =>
  new Blob([new Uint8Array(await readFile("tests/c1.docx"))]);
it("C1 listas, título, quebra e links seguros", async () => {
  const { data, warnings } = await importDocx(await fixtureC1());
  checkDoc(data);
  expect(warnings.join()).toMatch(/link/i);
  const [a, h, b, c, p] = data.content;
  expect(a.attrs?.start).toBe(4);
  expect(a.content).toHaveLength(2);
  expect(a.content![0].content![1].type).toBe("bulletList");
  expect(h).toMatchObject({ type: "heading", attrs: { breakBefore: true } });
  expect([b.attrs?.start, c.attrs?.start]).toEqual([6, 1]);
  expect(p.content![1].marks).toContainEqual({
    type: "writerLink",
    attrs: { href: "https://example.org/a?x=1&y=2" },
  });
  expect(p.content![2].marks).toContainEqual({
    type: "writerLink",
    attrs: { href: "mailto:a@example.org" },
  });
  expect(p.content![3]).toMatchObject({
    text: "Inerte",
    marks: [{ type: "bold" }],
  });
  const output = renderDocx(data);
  const again = await importDocx(output);
  expect(again.data.content).toEqual(data.content);
  const fs = await import("node:fs/promises");
  await fs.mkdir("test-results/writer", { recursive: true });
  await fs.writeFile(
    "test-results/writer/c1.docx",
    new Uint8Array(await output.arrayBuffer()),
  );
  const { renderPdf } = await import("../src/writer/pdf");
  await fs.writeFile(
    "test-results/writer/c1.pdf",
    new Uint8Array(await (await renderPdf(data)).arrayBuffer()),
  );
});
it("C1 rejeita imagem externa e degrada nível ou referência ausente", async () => {
  const files = unzipSync(
    new Uint8Array(await (await fixtureC1()).arrayBuffer()),
  );
  const edit = (path: string, a: string, b: string) =>
    importDocx(
      new Blob([
        new Uint8Array(
          zipSync({
            ...files,
            [path]: strToU8(
              new TextDecoder().decode(files[path]).replace(a, b),
            ),
          }),
        ),
      ]),
    );
  await expect(
    edit("word/_rels/document.xml.rels", "/hyperlink", "/image"),
  ).rejects.toThrow();
  for (const key of ["ilvl", "numId"]) {
    const r = await edit(
      "word/document.xml",
      "<w:" + key + ' w:val="' + (key === "ilvl" ? 0 : 50) + '"',
      "<w:" + key + ' w:val="99"',
    );
    expect(r.data.content[0].type).toBe("paragraph");
    expect(r.warnings.join()).toMatch(/lista/i);
  }
});

it("C1 limita níveis e recusa links inseguros na saída", async () => {
  const { data } = await importDocx(await fixtureC1());
  const target = data.content.at(-1)!.content![1].marks![0].attrs!;
  target.href = "javascript:alert(1)";
  expect(() => renderDocx(data)).toThrow();
  let list: import("@tiptap/core").JSONContent = {
    type: "bulletList",
    content: [{ type: "listItem", content: [{ type: "paragraph" }] }],
  };
  for (let i = 1; i <= 9; i++) {
    list = {
      type: "bulletList",
      content: [{ type: "listItem", content: [{ type: "paragraph" }, list] }],
    };
    if (i === 8)
      checkDoc(
        (await importDocx(renderDocx({ type: "doc", content: [list] }))).data,
      );
  }
  expect(() => renderDocx({ type: "doc", content: [list] })).toThrow();
});

it("C1 conserva tabulações com link e não confia em TargetMode ausente", async () => {
  const files = unzipSync(
    new Uint8Array(await (await fixtureC1()).arrayBuffer()),
  );
  const replace = (k: string, a: string, b: string) => {
    files[k] = strToU8(new TextDecoder().decode(files[k]).replace(a, b));
  };
  replace("word/document.xml", "<w:t>Site", "<w:tab/><w:t>Site");
  const read = async () =>
    (
      await importDocx(new Blob([new Uint8Array(zipSync(files))]))
    ).data.content.at(-1)!.content!;
  const runs = await read();
  expect(runs[1].marks).toEqual(runs[2].marks);
  replace("word/_rels/document.xml.rels", 'TargetMode="External"', "");
  expect((await read())[2].marks).toEqual([{ type: "bold" }]);
});

it("C2 adapta fonte, ciclo de estilo e altura fixa sem confundir com auto", async () => {
  const files = unzipSync(new Uint8Array(await readFile("tests/c2.docx")));
  for (const path of ["word/document.xml", "word/styles.xml"]) {
    const xml = new TextDecoder()
      .decode(files[path])
      .replaceAll("Liberation Serif", "OutraFonte")
      .replace('w:lineRule="auto"', 'w:lineRule="exact"')
      .replace(
        '<w:name w:val="BaseC2"/>',
        '<w:name w:val="BaseC2"/><w:basedOn w:val="TextoC2"/>',
      )
      .replace(/<w:drawing>[\s\S]*?<\/w:drawing>/g, "");
    files[path] = strToU8(xml);
  }
  const { data, warnings } = await importDocx(
    new Blob([new Uint8Array(zipSync(files))]),
  );
  expect(warnings.join()).toContain("cíclico");
  expect(warnings.join()).toContain("Roboto");
  expect(warnings.join()).toContain("fixa");
  expect(data.content[0].attrs?.spacing.line).toBe(120);
  checkDoc(data);
});
it("C2 bloqueia âncora, vínculo externo e declaração MIME incompatível", async () => {
  const files = unzipSync(new Uint8Array(await readFile("tests/c2.docx")));
  for (const [path, a, b] of [
    ["word/document.xml", "wp:inline", "wp:anchor"],
    ["word/document.xml", "r:embed", "r:link"],
    ["[Content_Types].xml", "image/png", "image/jpeg"],
  ]) {
    const xml = new TextDecoder().decode(files[path]).replaceAll(a, b);
    await expect(
      importDocx(
        new Blob([new Uint8Array(zipSync({ ...files, [path]: strToU8(xml) }))]),
      ),
    ).rejects.toThrow(path === "[Content_Types].xml" ? /MIME/ : /insegura/);
  }
});

it("C2 preserva as duas famílias, quatro destaques e medidas do Writer", async () => {
  const { highlights, families } = await import("../src/writer/format");
  const content = highlights.map((highlight, i) => ({
    type: "paragraph",
    attrs: {
      textAlign: "justify",
      spacing: { before: 5, after: 7, line: 133, indent: 20 },
    },
    content: [
      {
        type: "text",
        text: " Espaço " + i + " ",
        marks: [
          {
            type: "typography",
            attrs: {
              family: families[i % 2],
              color: "#ae002f",
              highlight,
              size: 12 + i,
            },
          },
          { type: "underline" },
          { type: "strike" },
        ],
      },
    ],
  }));
  const doc = { type: "doc", content };
  checkDoc(doc);
  const copy = await importDocx(renderDocx(doc));
  checkDoc(copy.data);
  expect(copy.data.content).toEqual(content);
});
