import type { JSONContent } from "@tiptap/core";
import { strToU8, zipSync } from "fflate";

function escapeXml(text: string) {
  if (/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(text))
    throw Error("Caractere inválido para DOCX.");
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const marks: Record<string, string> = {
  bold: "<w:b/>",
  italic: "<w:i/>",
  underline: '<w:u w:val="single"/>',
};
function run(node: JSONContent) {
  if (node.type === "hardBreak") return "<w:r><w:br/></w:r>";
  if (node.type !== "text") throw Error("Conteúdo incompatível com DOCX.");
  const formatting = (node.marks ?? []).map((m) => marks[m.type]).join("");
  return (
    "<w:r><w:rPr>" +
    formatting +
    '</w:rPr><w:t xml:space="preserve">' +
    escapeXml(node.text ?? "") +
    "</w:t></w:r>"
  );
}
function paragraph(node: JSONContent) {
  if (node.type !== "paragraph" && node.type !== "heading")
    throw Error(
      "Esta primeira exportação DOCX aceita parágrafos e títulos. Listas ainda não são suportadas.",
    );
  const alignment = node.attrs?.textAlign ?? "left";
  const level = Number(node.attrs?.level);
  const heading =
    node.type === "heading" ? '<w:pStyle w:val="Heading' + level + '"/>' : "";
  return (
    "<w:p><w:pPr>" +
    heading +
    '<w:jc w:val="' +
    (alignment === "justify" ? "both" : escapeXml(alignment)) +
    '"/></w:pPr>' +
    (node.content ?? []).map(run).join("") +
    "</w:p>"
  );
}
export function renderDocx(document: JSONContent) {
  const body = (document.content ?? []).map(paragraph).join("");
  const styles = [1, 2, 3]
    .map(
      (level) =>
        '<w:style w:type="paragraph" w:styleId="Heading' +
        level +
        '"><w:name w:val="heading ' +
        level +
        '"/><w:pPr><w:outlineLvl w:val="' +
        (level - 1) +
        '"/></w:pPr><w:rPr><w:b/><w:sz w:val="' +
        [0, 44, 34, 28][level] +
        '"/></w:rPr></w:style>',
    )
    .join("");
  const relation = (type: string, target: string) =>
    strToU8(
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/' +
        type +
        '" Target="' +
        target +
        '"/></Relationships>',
    );
  const files = {
    "[Content_Types].xml": strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
    ),
    "_rels/.rels": relation("officeDocument", "word/document.xml"),
    "word/_rels/document.xml.rels": relation("styles", "styles.xml"),
    "word/styles.xml": strToU8(
      '<w:styles xmlns:w="' +
        ns +
        '">' +
        '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>' +
        styles +
        "</w:styles>",
    ),
    "word/document.xml": strToU8(
      '<w:document xmlns:w="' +
        ns +
        '"><w:body>' +
        body +
        '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1417" w:right="1417" w:bottom="1417" w:left="1417" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>',
    ),
  };
  if (
    Object.values(files).reduce((sum, f) => sum + f.length, 0) >
    100 * 1024 * 1024
  )
    throw Error("Documento expandido acima de 100 MiB.");
  const bytes = zipSync(files);
  if (bytes.length > 25 * 1024 * 1024) throw Error("DOCX acima de 25 MiB.");
  return new Blob([new Uint8Array(bytes)], {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  });
}
