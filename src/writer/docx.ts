import { colors } from "./docxStyles";
import { highlights, families, spacing } from "./format";
import { safeLink } from "./format";
import type { Media } from "../storageImage";
import { getPage } from "./page";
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
  strike: "<w:strike/>",
  bold: "<w:b/>",
  italic: "<w:i/>",
  underline: '<w:u w:val="single"/>',
};
function typography(a: NonNullable<JSONContent["attrs"]>) {
  const font = families.find((f) => f === a.family) ?? "Roboto";
  const color = colors[highlights.indexOf(a.highlight)];
  return (
    `<w:rFonts w:ascii="${font}" w:hAnsi="${font}"/>` +
    (color ? `<w:highlight w:val="${color}"/>` : "")
  );
}
function paragraphStyle(node: JSONContent) {
  if (!node.attrs?.spacing) return "";
  const s = spacing.parse(node.attrs.spacing);
  return `<w:spacing w:before="${20 * s.before}" w:after="${20 * s.after}" w:line="${Math.round(2.4 * s.line)}" w:lineRule="auto"/><w:ind w:left="${20 * s.indent}"/>`;
}
function run(node: JSONContent) {
  if (node.type === "hardBreak") return "<w:r><w:br/></w:r>";
  if (node.type !== "text") throw Error("Conteúdo incompatível com DOCX.");
  const formatting = (node.marks ?? [])
    .map((m) =>
      m.type === "typography"
        ? typography(m.attrs!) +
          '<w:color w:val="' +
          m.attrs!.color.slice(1).toUpperCase() +
          '"/><w:sz w:val="' +
          m.attrs!.size * 2 +
          '"/>'
        : marks[m.type],
    )
    .join("");
  return (
    "<w:r><w:rPr>" +
    formatting +
    '</w:rPr><w:t xml:space="preserve">' +
    escapeXml(node.text ?? "") +
    "</w:t></w:r>"
  );
}
function blocks(draw: (n: JSONContent) => string) {
  const definitions: string[] = [],
    instances: string[] = [];
  const links = new Map<string, string>();
  function linked(n: JSONContent) {
    const xml = n.type === "inlineImage" ? draw(n) : run(n);
    const mark = n.marks?.find((m) => m.type === "writerLink");
    if (!mark) return xml;
    const href = mark.attrs?.href;
    if (typeof href !== "string" || !safeLink(href))
      throw Error("Link inseguro.");
    if (!links.has(href)) links.set(href, "link" + links.size);
    return (
      '<w:hyperlink r:id="' + links.get(href) + '">' + xml + "</w:hyperlink>"
    );
  }
  function paragraph(node: JSONContent, depth = 0, num = ""): string {
    if (node.type === "orderedList" || node.type === "bulletList") {
      if (depth > 8 || !node.content?.length)
        throw Error("Lista vazia ou acima de nove níveis.");
      const id = definitions.length + 1,
        ordered = node.type === "orderedList",
        start = node.attrs?.start ?? 1;
      if (!Number.isInteger(start) || start < 0 || start > 2147483647)
        throw Error("Início de lista inválido.");
      definitions.push(
        `<w:abstractNum w:abstractNumId="${id}"><w:multiLevelType w:val="multilevel"/><w:lvl w:ilvl="${depth}"><w:start w:val="${start}"/><w:numFmt w:val="${ordered ? "decimal" : "bullet"}"/><w:lvlText w:val="${ordered ? "%" + (depth + 1) + "." : "•"}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720 * (depth + 1)}" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>`,
      );
      instances.push(
        `<w:num w:numId="${id}"><w:abstractNumId w:val="${id}"/></w:num>`,
      );
      const props = `<w:numPr><w:ilvl w:val="${depth}"/><w:numId w:val="${id}"/></w:numPr>`;
      return node.content
        .map((item) => {
          if (
            item.type !== "listItem" ||
            item.content?.[0]?.type !== "paragraph"
          )
            throw Error("Item de lista inválido.");
          return item.content
            .map((child, i) => {
              if (
                i &&
                child.type !== "orderedList" &&
                child.type !== "bulletList"
              )
                throw Error(
                  "Use um parágrafo por item de lista para exportar DOCX.",
                );
              return paragraph(child, depth + 1, i ? "" : props);
            })
            .join("");
        })
        .join("");
    }

    if (node.type === "table") {
      const rows = node.content ?? [];
      const grid = rows[0]?.content
        ?.map(
          (cell) =>
            '<w:gridCol w:w="' +
            Math.round((cell.attrs?.colwidth?.[0] ?? 120) * 15) +
            '"/>',
        )
        .join("");
      const borders = ["top", "bottom", "left", "right", "insideH", "insideV"]
        .map((k) => "<w:" + k + ' w:val="single" w:sz="4"/>')
        .join("");
      return (
        "<w:tbl><w:tblPr><w:tblBorders>" +
        borders +
        "</w:tblBorders></w:tblPr><w:tblGrid>" +
        grid +
        "</w:tblGrid>" +
        rows
          .map(
            (row) =>
              "<w:tr>" +
              (row.content?.[0]?.type === "tableHeader"
                ? "<w:trPr><w:tblHeader/></w:trPr>"
                : "") +
              row.content
                ?.map(
                  (c) =>
                    "<w:tc>" +
                    c.content?.map((n) => paragraph(n)).join("") +
                    "</w:tc>",
                )
                .join("") +
              "</w:tr>",
          )
          .join("") +
        "</w:tbl>"
      );
    }
    if (node.type !== "paragraph" && node.type !== "heading")
      throw Error("Bloco incompatível com DOCX.");
    const alignment = node.attrs?.textAlign ?? "left";
    const level = Number(node.attrs?.level);
    const heading =
      node.type === "heading" ? '<w:pStyle w:val="Heading' + level + '"/>' : "";
    return (
      "<w:p><w:pPr>" +
      heading +
      (node.attrs?.breakBefore ? "<w:pageBreakBefore/>" : "") +
      num +
      paragraphStyle(node) +
      (node.attrs?.textAlign
        ? '<w:jc w:val="' +
          (alignment === "justify" ? "both" : escapeXml(alignment)) +
          '"/>'
        : "") +
      "</w:pPr>" +
      (node.content ?? []).map(linked).join("") +
      "</w:p>"
    );
  }
  return { paragraph, definitions, instances, links };
}
export function renderDocx(document: JSONContent, media: Media = new Map()) {
  const pg = getPage(document.attrs?.page);
  const pictures: Record<string, Uint8Array> = {};
  let relations = "";
  let next = 0;
  function draw(n: JSONContent) {
    const i = next++;
    const id = n.attrs!.assetId,
      m = media.get(id);
    if (!m) throw Error("Imagem ausente.");
    const path = "media/" + id + (m.mime === "image/png" ? ".png" : ".jpg");
    pictures["word/" + path] = m.bytes;
    relations +=
      '<Relationship Id="img' +
      i +
      '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="' +
      path +
      '"/>';
    const x = n.attrs!.width * 9525,
      y = Math.round((x * m.height) / m.width);
    const alt = escapeXml(n.attrs!.alt).replaceAll('"', "&quot;");
    return `<w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><wp:extent cx="${x}" cy="${y}"/><wp:docPr id="${i + 1}" name="Imagem" descr="${alt}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="Imagem"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img${i}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${x}" cy="${y}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
  }
  const { paragraph, definitions, instances, links } = blocks(draw);
  const body = (document.content ?? [])
    .map((n) =>
      n.type === "image" ? "<w:p>" + draw(n) + "</w:p>" : paragraph(n),
    )
    .join("");
  const rel =
    "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
  for (const [href, id] of links)
    relations += `<Relationship Id="${id}" Type="${rel}hyperlink" TargetMode="External" Target="${escapeXml(href)}"/>`;
  if (definitions.length) {
    pictures["word/numbering.xml"] = strToU8(
      `<w:numbering xmlns:w="${ns}">${definitions.join("")}${instances.join("")}</w:numbering>`,
    );
    relations += `<Relationship Id="numbers" Type="${rel}numbering" Target="numbering.xml"/>`;
  }
  const [w, h] = pg.paper === "A4" ? [11906, 16838] : [12240, 15840];
  const twips = (mm: number) => Math.round((mm * 1440) / 25.4);
  const section = `<w:sectPr><w:headerReference w:type="default" r:id="rId2"/><w:footerReference w:type="default" r:id="rId3"/><w:pgSz w:w="${pg.landscape ? h : w}" w:h="${pg.landscape ? w : h}" w:orient="${pg.landscape ? "landscape" : "portrait"}"/><w:pgMar w:top="${twips(pg.top)}" w:right="${twips(pg.right)}" w:bottom="${twips(pg.bottom)}" w:left="${twips(pg.left)}" w:header="${twips(pg.top / 2)}" w:footer="${twips(pg.bottom / 2)}" w:gutter="0"/></w:sectPr>`;
  const band = (tag: string, text: string, numbered = false) =>
    strToU8(
      `<w:${tag} xmlns:w="${ns}"><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r>${numbered ? '<w:r><w:tab/></w:r><w:fldSimple w:instr="PAGE"><w:r><w:t>1</w:t></w:r></w:fldSimple><w:r><w:t> / </w:t></w:r><w:fldSimple w:instr="NUMPAGES"><w:r><w:t>1</w:t></w:r></w:fldSimple>' : ""}</w:p></w:${tag}>`,
    );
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
        '"/>' +
        (type === "styles"
          ? '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' +
            relations
          : "") +
        "</Relationships>",
    );
  const files = {
    ...pictures,
    "[Content_Types].xml": strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' +
        (definitions.length
          ? '<Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/>'
          : "") +
        "</Types>",
    ),
    "_rels/.rels": relation("officeDocument", "word/document.xml"),
    "word/_rels/document.xml.rels": relation("styles", "styles.xml"),
    "word/header1.xml": band("hdr", pg.header),
    "word/footer1.xml": band("ftr", pg.footer, pg.numbered),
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
        '" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>' +
        body +
        section +
        "</w:body></w:document>",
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
