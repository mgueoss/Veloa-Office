import { DocStyles } from "./docxStyles";
import { Numbering } from "./numbering";
import { safeLink } from "./format";
import { dimensions, inspect } from "./assets";
import { defaultPage } from "./page";
import { SaxesParser } from "saxes";
import type { JSONContent } from "@tiptap/core";
import { readPackage, safePath } from "./package";
const word = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const rel = "http://schemas.openxmlformats.org/package/2006/relationships";
const types = "http://schemas.openxmlformats.org/package/2006/content-types";
const office =
  "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
function valid(condition: unknown): asserts condition {
  if (!condition) throw Error("Estrutura DOCX não suportada ou insegura.");
}
export async function importDocx(file: Blob) {
  const mimes = new Map<string, string>();
  const styles = new DocStyles(warn);
  let stylePath = "";
  const imageIds = new Set<string>();
  let drawing: JSONContent | undefined;
  const drawings = new Map<
    JSONContent,
    { rid: string; width: number; height: number; alt: string; inline: boolean }
  >();
  const media = new Map<string, Uint8Array<ArrayBuffer>>();
  const parts = await readPackage(file);
  const page = { ...defaultPage, numbered: false };
  const bands = new Map<string, { text: string; fields: string[] }>();
  const targets = new Map<string, string>();
  const refs = new Map<string, string>();
  const warnings = new Map<string, number>();
  function warn(s: string) {
    warnings.set(s, (warnings.get(s) ?? 0) + 1);
  }
  const numbering = new Numbering();
  const links = new Map<string, string>();
  let link: string | undefined;
  let numberingPath = "";
  const content: JSONContent[] = [];
  let nodes = 0,
    chars = 0,
    main = false,
    entry = false,
    body = false;
  function priority(path: string) {
    return path.endsWith(".rels") ? 0 : path === "word/document.xml" ? 2 : 1;
  }
  for (const [path, bytes] of [...parts].sort(
    ([a], [b]) => priority(a) - priority(b),
  )) {
    if (!/\.(xml|rels)$/i.test(path)) {
      if (!path.startsWith("docProps/") && !path.startsWith("word/media/"))
        warn("Imagens omitidas");
      continue;
    }
    const band = /^word\/(header|footer)\d+\.xml$/.test(path)
      ? { text: "", fields: [] as string[] }
      : null;
    if (band) bands.set(path, band);
    const xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    valid(
      !/<!DOCTYPE|<!ENTITY|macroEnabled|vbaProject|oleObject|activeX/i.test(
        xml,
      ),
    );
    const parser = new SaxesParser({ xmlns: true }),
      stack: string[] = [],
      ids = new Set<string>();
    let table: JSONContent | undefined,
      row: JSONContent | undefined,
      cell: JSONContent | undefined,
      header = false;
    const widths: number[] = [];
    let inherited: NonNullable<JSONContent["marks"]> = [];
    let p: JSONContent | undefined,
      marks: NonNullable<JSONContent["marks"]> = [];
    function append(run: JSONContent) {
      // Count expanded link targets too, even if thousands of runs share one ID.
      chars += (run.text?.length ?? 1) + (link?.length ?? 0);
      valid(p && chars <= 4000000);
      if (marks.length) run.marks = [...marks];
      p.content!.push(run);
    }
    parser.on("doctype", () => valid(false));
    parser.on("processinginstruction", () => valid(false));
    parser.on("opentag", (tag) => {
      valid(
        ++nodes <= 300000 &&
          stack.length < 64 &&
          Object.keys(tag.attributes).length <= 128,
      );
      const parent = stack.at(-1),
        name = tag.local;
      stack.push(tag.uri === word ? name : "?");
      const attr = (key: string, uri = "") =>
        Object.values(tag.attributes).find(
          (a) => a.local === key && a.uri === uri,
        )?.value ?? "";
      if (path === "[Content_Types].xml") {
        valid(
          tag.uri === types &&
            (parent
              ? ["Default", "Override"].includes(name)
              : name === "Types"),
        );
        if (parent) {
          const key =
            name === "Default"
              ? attr("Extension").toLowerCase()
              : attr("PartName");
          valid(key && !mimes.has(key));
          mimes.set(key, attr("ContentType"));
        }
        if (attr("PartName") === "/word/document.xml") {
          valid(
            !main &&
              attr("ContentType") ===
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml",
          );
          main = true;
        }
      }
      if (/\.rels$/i.test(path)) {
        valid(
          tag.uri === rel &&
            (parent
              ? name === "Relationship" && stack.length === 2
              : name === "Relationships"),
        );
        if (parent) {
          const id = attr("Id"),
            type = attr("Type");
          let target = attr("Target"),
            base =
              path === "_rels/.rels"
                ? ""
                : path.slice(0, path.lastIndexOf("_rels/"));
          valid(id && !ids.has(id));
          ids.add(id);
          if (
            type === office + "hyperlink" &&
            path === "word/_rels/document.xml.rels"
          ) {
            if (attr("TargetMode") === "External" && safeLink(target))
              links.set(id, target);
            else warn("Link incompatível convertido em texto");
            return;
          }
          while (target.startsWith("../")) {
            valid(base);
            base = base.slice(0, base.slice(0, -1).lastIndexOf("/") + 1);
            target = target.slice(3);
          }
          valid(
            ["", "Internal"].includes(attr("TargetMode")) && safePath(target),
          );
          if (
            type === office + "numbering" &&
            path === "word/_rels/document.xml.rels"
          ) {
            valid(!numberingPath);
            numberingPath = base + target;
          }
          if (
            path === "word/_rels/document.xml.rels" &&
            type === office + "image"
          )
            imageIds.add(id);
          if (
            path === "word/_rels/document.xml.rels" &&
            type === office + "styles"
          ) {
            valid(!stylePath);
            stylePath = base + target;
          }
          if (path === "word/_rels/document.xml.rels")
            targets.set(id, base + target);
          valid(parts.has(base + target));
          if (type === office + "officeDocument") {
            valid(
              !entry &&
                path === "_rels/.rels" &&
                target === "word/document.xml",
            );
            entry = true;
          }
        }
      }
      const get = (key: string) => attr(key, word);
      if (path === stylePath && tag.uri === word)
        styles.read(name, parent, get);
      if (path === numberingPath && tag.uri === word)
        numbering.read(name, parent, (k) => attr(k, word));
      if (band && tag.uri === word && name === "fldSimple")
        band.fields.push(attr("instr", word).trim());
      if (path !== "word/document.xml") return;
      if (!parent) valid(tag.uri === word && name === "document");
      if (name === "drawing" && tag.uri === word) {
        valid(p && parent === "r" && !drawing);
        drawing = {
          type: "inlineImage",
          ...(link
            ? { marks: [{ type: "writerLink", attrs: { href: link } }] }
            : {}),
        };
        p.content!.push(drawing);
        drawings.set(drawing, {
          rid: "",
          width: 0,
          height: 0,
          alt: "",
          inline: false,
        });
        return;
      }
      if (drawing) {
        const image = drawings.get(drawing)!;
        const wp =
          tag.uri ===
          "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing";
        if (name === "anchor") valid(false);
        if (wp && name === "inline") {
          valid(!image.inline && parent === "drawing");
          image.inline = true;
        }
        if (wp && name === "extent") {
          image.width = Math.round(Number(attr("cx")) / 9525);
          image.height = Number(attr("cy")) / 9525;
        }
        if (wp && name === "docPr") image.alt = attr("descr");
        if (
          name === "blip" &&
          tag.uri === "http://schemas.openxmlformats.org/drawingml/2006/main"
        ) {
          valid(!image.rid && !attr("link", office.slice(0, -1)));
          image.rid = attr("embed", office.slice(0, -1));
        }
        return;
      }
      if (tag.uri !== word) {
        warn("Elementos externos omitidos");
        return;
      }
      const val = attr("val", word);
      if (name === "hyperlink") {
        valid(parent === "p" && p);
        link = links.get(attr("id", office.slice(0, -1)));
        if (!link) warn("Link sem destino seguro convertido em texto");
      } else if (name === "numPr" && parent === "pPr" && p) {
        if (cell) warn("Lista em tabela convertida em texto");
        else numbering.refs.set(p, { id: "", depth: 0 });
      } else if (parent === "numPr" && p) {
        const ref = numbering.refs.get(p);
        if (ref && name === "numId") ref.id = val;
        if (ref && name === "ilvl")
          ref.depth = /^[0-8]$/.test(val) ? Number(val) : -1;
      } else if (name === "pgSz" && parent === "sectPr") {
        const w = Number(attr("w", word)),
          h = Number(attr("h", word));
        page.landscape = w > h;
        const short = Math.min(w, h),
          long = Math.max(w, h);
        if (Math.abs(short - 12240) < 5 && Math.abs(long - 15840) < 5)
          page.paper = "LETTER";
        else if (!(Math.abs(short - 11906) < 5 && Math.abs(long - 16838) < 5))
          warn("Tamanho de página adaptado");
      } else if (name === "pgMar" && parent === "sectPr") {
        for (const k of ["top", "right", "bottom", "left"] as const) {
          const mm = Math.round((Number(attr(k, word)) * 25.4) / 1440);
          if (mm >= 15 && mm <= 50) page[k] = mm;
          else warn("Margens adaptadas");
        }
      } else if (name === "headerReference" || name === "footerReference") {
        refs.set(
          name === "headerReference" ? "header" : "footer",
          attr("id", office.slice(0, -1)),
        );
      } else if (name === "pageBreakBefore" && p) {
        p.attrs = {
          ...p.attrs,
          breakBefore: !["0", "false", "off"].includes(val),
        };
      } else if (name === "body") {
        valid(!body && parent === "document");
        body = true;
      } else if (name === "tbl") {
        valid(!table && parent === "body");
        table = { type: "table", content: [] };
        content.push(table);
        widths.length = 0;
      } else if (name === "gridCol" && table) {
        const width = Math.round(Number(attr("w", word)) / 15);
        widths.push(width > 0 && width <= 10000 ? width : 0);
      } else if (name === "tr") {
        valid(table && !row && parent === "tbl");
        row = { type: "tableRow", content: [] };
        table.content!.push(row);
        header = false;
      } else if (name === "tblHeader" && row) {
        header = !["false", "off", "0"].includes(val);
      } else if (name === "tc") {
        valid(row && !cell && parent === "tr");
        const width = widths[row.content!.length];
        cell = {
          type: header ? "tableHeader" : "tableCell",
          attrs: {
            colspan: 1,
            rowspan: 1,
            align: null,
            colwidth: width ? [width] : null,
          },
          content: [],
        };
        row.content!.push(cell);
      } else if (["vMerge", "hMerge", "gridSpan"].includes(name)) {
        valid(false);
      } else if (name === "p") {
        valid((parent === "body" || (parent === "tc" && cell)) && !p);
        inherited = [];
        p = { type: "paragraph", content: [] };
        (cell?.content ?? content).push(p);
      } else if (name === "pStyle" && p) {
        if (/^Heading[123]$/.test(val)) {
          p.type = "heading";
          p.attrs = { ...p.attrs, level: Number(val.at(-1)) };
        } else if (val !== "Normal") styles.apply(val, p, inherited);
      } else if (parent === "pPr" && p && styles.paragraph(p, name, get))
        return;
      else if (name === "r") {
        valid(parent === "p" || parent === "hyperlink");
        marks = inherited.length ? structuredClone(inherited) : [];
        if (link) marks.push({ type: "writerLink", attrs: { href: link } });
      } else if (parent === "rPr" && name === "rStyle")
        styles.apply(val, undefined, marks);
      else if (parent === "rPr" && styles.run(marks, name, get)) {
        return;
      } else if (name === "t") valid(p && parent === "r");
      else if (name === "br" || name === "cr") {
        valid(p && parent === "r");
        if (attr("type", word) === "page")
          warn("Quebras convertidas em linhas");
        append({ type: "hardBreak" });
      } else if (name === "tab" && parent === "r" && p)
        append({ type: "text", text: "\t" });
      else if (
        [
          "altChunk",
          "object",

          "fldChar",
          "pict",
          "subDoc",
          "ins",
          "del",
        ].includes(name)
      )
        throw Error("O DOCX contém objetos ou alterações incompatíveis.");
      else if (!["document", "pPr", "rPr", "sectPr", "proofErr"].includes(name))
        warn("Propriedades omitidas ou adaptadas");
    });
    const text = (s: string) => {
      if (
        band &&
        stack.at(-1) === "t" &&
        !band.fields.length &&
        band.text.length <= 48
      )
        band.text += s;
      if (path !== "word/document.xml" || stack.at(-1) !== "t" || !s) return;
      append({ type: "text", text: s });
    };
    parser.on("text", text);
    parser.on("cdata", text);
    parser.on("closetag", () => {
      const end = stack.pop();
      if (end === "drawing") drawing = undefined;
      if (end === "hyperlink") link = undefined;
      if (end === "p") p = undefined;
      if (end === "tc") cell = undefined;
      if (end === "tr") row = undefined;
      if (end === "tbl") table = undefined;
    });
    parser.write(xml).close();
    if (/^word\/(comments|footnotes|endnotes)/i.test(path))
      warn("Partes auxiliares omitidas");
  }
  valid(main && entry && body && content.length);
  const resolved = new Map<string, Awaited<ReturnType<typeof inspect>>>();
  for (const [node, d] of drawings) {
    valid(
      d.inline &&
        imageIds.has(d.rid) &&
        Number.isFinite(d.height) &&
        d.height > 0 &&
        d.width >= 1 &&
        d.width <= 2000 &&
        d.alt.length <= 512,
    );
    const path = targets.get(d.rid);
    valid(path && path.startsWith("word/media/"));
    let info = resolved.get(path);
    if (!info) {
      const source = parts.get(path);
      valid(source && source.length <= 8388608);
      const mime =
        mimes.get("/" + path) ??
        mimes.get(path.slice(path.lastIndexOf(".") + 1).toLowerCase());
      if (dimensions(source).mime !== mime)
        throw Error("MIME incompatível com a imagem.");
      const bytes = new Uint8Array(source);
      info = await inspect(bytes);
      if (!media.has(info.id)) media.set(info.id, bytes);
      resolved.set(path, info);
    }
    if (Math.abs((info.height * d.width) / info.width - d.height) > 1)
      warn("Proporção original da imagem restaurada");
    node.attrs = { assetId: info.id, width: d.width, alt: d.alt };
  }
  for (const p of content) {
    if (
      p.type === "paragraph" &&
      !p.attrs &&
      !p.content?.[0]?.marks &&
      p.content?.length === 1 &&
      p.content[0].type === "inlineImage" &&
      !numbering.refs.has(p)
    ) {
      p.type = "image";
      p.attrs = p.content[0].attrs;
      delete p.content;
    }
  }
  for (const k of ["header", "footer"] as const) {
    const id = refs.get(k);
    if (!id) continue;
    const band = bands.get(targets.get(id) ?? "");
    valid(band);
    if (band.text.length <= 48) page[k] = band.text;
    else warn("Texto de cabeçalho ou rodapé omitido");
    if (k === "footer" && band.fields.join(",") === "PAGE,NUMPAGES")
      page.numbered = true;
    else if (band.fields.length) warn("Campos omitidos");
    warn("Cabeçalho ou rodapé simplificado");
  }
  return {
    media,
    data: {
      type: "doc",
      attrs: { page },
      content: numbering.group(content, warn),
    },
    warnings: Array.from(
      warnings,
      ([label, count]) => label + " (" + count + ")",
    ),
  };
}
