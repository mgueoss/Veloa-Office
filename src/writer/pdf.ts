import type { JSONContent } from "@tiptap/core";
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
          headerRows: 1,
          dontBreakRows: true,
          widths: ["*", "*"],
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
                decoration: marks.has("underline")
                  ? ("underline" as const)
                  : undefined,
              };
            })
          : " ",
        alignment: (node.attrs?.textAlign ?? "left") as Alignment,
        fontSize: [11, 22, 17, 14][level],
        margin: [0, 0, 0, 7],
      };
    }
    default:
      throw Error("Elemento incompatível com a exportação PDF.");
  }
}
export async function renderPdf(
  document: JSONContent,
  paper: "A4" | "LETTER" = "A4",
  landscape = false,
) {
  const margin = (25 * 72) / 25.4;
  return pdf
    .createPdf({
      pageSize: paper,
      pageOrientation: landscape ? "landscape" : "portrait",
      pageMargins: margin,
      defaultStyle: { lineHeight: 1.2 },
      content: (document.content ?? []).map(block),
      footer: (page, total) => ({
        text: page + " / " + total,
        alignment: "center",
        fontSize: 9,
        margin: [0, 24, 0, 0],
      }),
    })
    .getBlob();
}
