import { it, expect } from "vitest";
import { writeFile, mkdir } from "node:fs/promises";
import { renderDocx } from "../src/writer/docx";
import { renderPdf } from "../src/writer/pdf";
import { unzipSync, strFromU8 } from "fflate";
const paragraph = (text: string) => ({
  type: "paragraph",
  content: [{ type: "text", text, marks: [{ type: "bold" }] }],
});
const sample = {
  type: "doc",
  content: [
    {
      ...paragraph("Educação & ciência"),
      type: "heading",
      attrs: { level: 1 },
    },
    paragraph("Ação <exemplo>"),
  ],
};
async function record(name: string, blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  await mkdir("test-results/writer", { recursive: true });
  await writeFile("test-results/writer/" + name, bytes);
  return bytes;
}
it("gera OOXML com texto editável e XML escapado", async () => {
  const files = unzipSync(await record("texto.docx", renderDocx(sample)));
  expect(strFromU8(files["word/document.xml"])).toContain(
    "Ação &lt;exemplo&gt;",
  );
  expect(() =>
    renderDocx({ type: "doc", content: [{ type: "bulletList" }] }),
  ).toThrow();
});
it("compõe um parágrafo longo e uma tabela multipágina", async () => {
  const rows = Array.from({ length: 100 }, (_, i) => ({
    type: "tableRow",
    content: ["Linha " + i, "Valor " + i].map((s) => ({
      type: i === 0 ? "tableHeader" : "tableCell",
      content: [paragraph(s)],
    })),
  }));
  const doc = {
    type: "doc",
    content: [
      ...sample.content,
      paragraph("início " + "palavra ".repeat(2000) + "fim"),
      { type: "table", content: rows },
    ],
  };
  for (const size of ["A4", "LETTER"] as const) {
    const bytes = await record(
      size + ".pdf",
      await renderPdf(doc, size, size === "LETTER"),
    );
    expect(strFromU8(bytes.slice(0, 5))).toBe("%PDF-");
  }
}, 30000);
it("divide uma célula longa em tabela de larguras distintas", async () => {
  const rows = [
    ["A", "B", "C"],
    ["Antes", "início " + "conteúdo ".repeat(2000) + "fim", "Depois"],
  ];
  const table = {
    type: "table",
    content: rows.map((values, i) => ({
      type: "tableRow",
      content: values.map((v, j) => ({
        type: i ? "tableCell" : "tableHeader",
        attrs: { colwidth: [[90, 270, 120][j]] },
        content: [paragraph(v)],
      })),
    })),
  };
  await record(
    "celula.pdf",
    await renderPdf({ type: "doc", content: [table] }),
  );
}, 30000);

it("valida a formatação e incorpora a fonte local no PDF", async () => {
  const { default: doc } = await import("./format.json");
  const { checkDoc } = await import("../src/schema");
  const { safeLink } = await import("../src/writer/format");
  const { readFile } = await import("node:fs/promises");
  const { vi } = await import("vitest");
  checkDoc(doc);
  for (const href of [
    "http://example.org",
    "https://example.org/a?b=2",
    "mailto:nome@example.org",
  ])
    expect(safeLink(href)).toBe(true);
  for (const href of [
    "javascript:alert(1)",
    "file:///tmp",
    "https://a@b.org",
    "https://x.org\n",
    "mailto:x@y.org?body=x",
  ]) {
    const bad = structuredClone(doc);
    bad.content[0].content[0].marks[1].attrs.href = href;
    expect(() => checkDoc(bad)).toThrow();
  }
  const bad = structuredClone(doc);
  bad.content[0].attrs.spacing.indent = 121;
  expect(() => checkDoc(bad)).toThrow();
  vi.stubGlobal("fetch", async (path: string) => {
    expect(path).toMatch(/^\.\/fonts\/LiberationSerif-[A-Za-z]+\.ttf$/);
    return new Response(new Uint8Array(await readFile("public/" + path)));
  });
  try {
    const pdf = await record("formato.pdf", await renderPdf(doc));
    const raw = new TextDecoder("latin1").decode(pdf);
    expect(raw).toContain("LiberationSerif");
    expect(raw).toContain("https://example.org/guia");
  } finally {
    vi.unstubAllGlobals();
  }
});

it("C2 PDF direto tem PNG e JPEG no parágrafo", async () => {
  const { vi } = await import("vitest");
  const assets = await import("../src/storageImage");
  const { readFile } = await import("node:fs/promises");
  const { dimensions } = await import("../src/writer/assets");
  const { createHash } = await import("node:crypto");
  const files = unzipSync(new Uint8Array(await readFile("tests/c2.docx")));
  const media: import("../src/storageImage").Media = new Map();
  for (const [name, raw] of Object.entries(files))
    if (name.startsWith("word/media/")) {
      const bytes = new Uint8Array(raw);
      media.set(createHash("sha256").update(bytes).digest("hex"), {
        bytes,
        ...dimensions(bytes),
      });
    }
  const [a, b] = Array.from(media.keys());
  const img = (assetId: string) => ({
    type: "inlineImage",
    attrs: { assetId, width: 80, alt: "Teste" },
  });
  const text = (text: string) => ({ type: "text", text });
  const mock = vi.spyOn(assets, "resolveImages").mockResolvedValue(media);
  try {
    const pdf = await record(
      "inline.pdf",
      await renderPdf({
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [text("A "), img(a), text(" B "), img(b), text(" C")],
          },
        ],
      }),
    );
    expect(
      new TextDecoder("latin1").decode(pdf).match(/\/Subtype \/Image/g),
    ).toHaveLength(2);
  } finally {
    mock.mockRestore();
  }
});
