import type { JSONContent } from "@tiptap/core";
import { getPage } from "./page";
import pdf from "pdfmake/build/pdfmake";
import fonts from "pdfmake/build/vfs_fonts";
import type { Content, Alignment } from "pdfmake/interfaces";

pdf.addVirtualFileSystem(fonts);
pdf.setUrlAccessPolicy(() => false);

function block(node: JSONContent): Content {
  const children = node.content ?? [];
  switch (node.type) {
    case "orderedList":
      return { ol: children.map(block), start: node.attrs?.start ?? 1 };
    case "bulletList":
      return { ul: children.map(block) };
    case "listItem":
      return { stack: children.map(block) };
    case "table":
      return {
        table: {
          headerRows: children[0]?.content?.[0]?.type === "tableHeader" ? 1 : 0,
          dontBreakRows: false,
          widths: children[0]?.content?.map(() => "*"),
          body: children.map((row) =>
            (row.content ?? []).map((cell) => ({
              stack: (cell.content ?? []).map(block),
            })),
          ),
        },
      };
    case "paragraph":
    case "heading": {
      const level = Number(node.attrs?.level ?? 0);
      return {
        text: children.length
          ? children.map((run) => {
              const marks = new Set(run.marks?.map((mark) => mark.type));
              return {
                text: run.type === "hardBreak" ? "\n" : (run.text ?? ""),
                bold: level > 0 || marks.has("bold"),
                italics: marks.has("italic"),
                decoration: [
                  ...(marks.has("underline") ? ["underline" as const] : []),
                  ...(marks.has("strike") ? ["lineThrough" as const] : []),
                ],
              };
            })
          : " ",
        pageBreak: node.attrs?.breakBefore ? "before" : undefined,
        alignment: (node.attrs?.textAlign ?? "left") as Alignment,
        fontSize: [11, 22, 17, 14][level],
        margin: [0, 0, 0, 7],
      };
    }
    default:
      throw Error("Elemento incompatível com a exportação PDF.");
  }
}
const pt = (mm: number) => (mm * 72) / 25.4;
function compose(
  doc: JSONContent,
  paper?: "A4" | "LETTER",
  landscape?: boolean,
) {
  const p = getPage(doc.attrs?.page);
  return pdf.createPdf({
    pageSize: paper ?? p.paper,
    pageOrientation: (landscape ?? p.landscape) ? "landscape" : "portrait",
    pageMargins: [pt(p.left), pt(p.top), pt(p.right), pt(p.bottom)],
    defaultStyle: { lineHeight: 1.2 },
    content: (doc.content ?? []).map(block),
    header: {
      text: p.header,
      alignment: "center",
      fontSize: 9,
      margin: [12, pt(p.top) / 2 - 6, 12, 0],
    },
    footer: (page, total) => ({
      text: [p.footer, p.numbered ? page + " / " + total : ""]
        .filter(Boolean)
        .join("   "),
      alignment: "center",
      fontSize: 9,
      margin: [12, pt(p.bottom) / 2 - 6, 12, 0],
    }),
  });
}
export function renderPdf(
  doc: JSONContent,
  paper?: "A4" | "LETTER",
  landscape?: boolean,
) {
  return compose(doc, paper, landscape).getBlob();
}
// Adaptador do plano interno de pdfmake 0.3.16. Falhar explicitamente se a API mudar.
type Inline = {
  x: number;
  text: string;
  width: number;
  fontSize: number;
  bold?: boolean;
  italics?: boolean;
  decoration?: string[];
};
type Item =
  | {
      type: "line";
      item: {
        x: number;
        y: number;
        getAscenderHeight: () => number;
        inlines: Inline[];
      };
    }
  | {
      type: "vector";
      item: {
        type: string;
        x: number;
        y: number;
        r1: number;
        r2: number;
        x1: number;
        y1: number;
        x2: number;
        y2: number;
        lineWidth: number;
      };
    };
export type Sheet = {
  pageSize: { width: number; height: number };
  items: Item[];
};
let faces: Promise<unknown> | undefined;
export async function paginate(doc: JSONContent) {
  const output = compose(doc);
  const stream = (await output.getStream()) as unknown as {
    _pdfMakePages: Sheet[];
  };
  const pages = stream._pdfMakePages;
  await output.getBlob();
  if (
    !pages?.length ||
    pages.some((p) =>
      p.items.some((i) => i.type !== "line" && i.type !== "vector"),
    )
  )
    throw Error("Plano incompatível");
  faces ??= Promise.all(
    Object.entries(fonts)
      .filter(([key]) => key.endsWith(".ttf"))
      .map(async ([key, data]) => {
        if (typeof data !== "string") throw Error("Fonte incompatível");
        const face = new FontFace(
          "WriterRoboto",
          Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
          {
            weight: key.includes("Medium") ? "700" : "400",
            style: key.includes("Italic") ? "italic" : "normal",
          },
        );
        document.fonts.add(await face.load());
      }),
  );
  await faces;
  return pages;
}
