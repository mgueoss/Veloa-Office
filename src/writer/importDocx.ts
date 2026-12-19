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
  const parts = await readPackage(file);
  const warnings = new Map<string, number>();
  function warn(s: string) {
    warnings.set(s, (warnings.get(s) ?? 0) + 1);
  }
  const content: JSONContent[] = [];
  let nodes = 0,
    chars = 0,
    main = false,
    entry = false,
    body = false;
  for (const [path, bytes] of parts) {
    if (!/\.(xml|rels)$/i.test(path)) {
      warn("Imagens omitidas");
      continue;
    }
    const xml = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    valid(
      !/<!DOCTYPE|<!ENTITY|macroEnabled|vbaProject|oleObject|activeX/i.test(
        xml,
      ),
    );
    const parser = new SaxesParser({ xmlns: true }),
      stack: string[] = [],
      ids = new Set<string>();
    let p: JSONContent | undefined,
      marks: { type: string }[] = [];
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
          while (target.startsWith("../")) {
            valid(base);
            base = base.slice(0, base.slice(0, -1).lastIndexOf("/") + 1);
            target = target.slice(3);
          }
          valid(
            id &&
              !ids.has(id) &&
              ["", "Internal"].includes(attr("TargetMode")) &&
              safePath(target),
          );
          ids.add(id);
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
      if (path !== "word/document.xml") return;
      if (!parent) valid(tag.uri === word && name === "document");
      if (tag.uri !== word) {
        warn("Elementos externos omitidos");
        return;
      }
      const val = attr("val", word);
      if (name === "body") {
        valid(!body && parent === "document");
        body = true;
      } else if (name === "p") {
        valid(parent === "body" && !p);
        p = { type: "paragraph", content: [] };
        content.push(p);
      } else if (name === "pStyle" && p) {
        if (/^Heading[123]$/.test(val)) {
          p.type = "heading";
          p.attrs = { ...p.attrs, level: Number(val.at(-1)) };
        } else if (val !== "Normal") warn("Estilos substituídos");
      } else if (
        name === "jc" &&
        p &&
        ["left", "center", "right", "both"].includes(val)
      ) {
        p.attrs = { ...p.attrs, textAlign: val === "both" ? "justify" : val };
      } else if (name === "r") {
        valid(parent === "p");
        marks = [];
      } else if (parent === "rPr" && ["b", "i", "u"].includes(name)) {
        const type =
          name === "b" ? "bold" : name === "i" ? "italic" : "underline";
        if (
          !["none", "false", "off", "0"].includes(val) &&
          !marks.some((m) => m.type === type)
        )
          marks.push({ type });
      } else if (name === "t") valid(p && parent === "r");
      else if (name === "br" || name === "cr") {
        valid(p && parent === "r");
        if (attr("type", word) === "page")
          warn("Quebras convertidas em linhas");
        p.content!.push({ type: "hardBreak" });
      } else if (name === "tab" && parent === "r" && p)
        p.content!.push({ type: "text", text: "\t" });
      else if (
        [
          "tbl",
          "altChunk",
          "object",
          "drawing",
          "fldChar",
          "pict",
          "subDoc",
          "ins",
          "del",
          "hyperlink",
        ].includes(name)
      )
        throw Error(
          "O DOCX contém tabelas, imagens, links ou objetos ainda incompatíveis.",
        );
      else if (!["document", "pPr", "rPr", "sectPr", "proofErr"].includes(name))
        warn("Propriedades omitidas ou adaptadas");
    });
    const text = (s: string) => {
      if (path !== "word/document.xml" || stack.at(-1) !== "t" || !s) return;
      chars += s.length;
      valid(p && chars <= 4000000);
      p.content!.push({
        type: "text",
        text: s,
        ...(marks.length ? { marks: [...marks] } : {}),
      });
    };
    parser.on("text", text);
    parser.on("cdata", text);
    parser.on("closetag", () => {
      if (stack.pop() === "p") p = undefined;
    });
    parser.write(xml).close();
    if (/^word\/(header|footer|comments|footnotes|endnotes)/i.test(path))
      warn("Partes auxiliares omitidas");
  }
  valid(main && entry && body && content.length);
  return {
    data: { type: "doc", content },
    warnings: Array.from(
      warnings,
      ([label, count]) => label + " (" + count + ")",
    ),
  };
}
