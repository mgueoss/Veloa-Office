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
