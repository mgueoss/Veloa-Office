import { encode } from "./assets";
import { resolveImages } from "../storageImage";
import type { JSONContent } from "@tiptap/core";
import { getPage } from "./page";
import pdf from "pdfmake/build/pdfmake";
import fonts from "pdfmake/build/vfs_fonts";
import type { Content, Alignment } from "pdfmake/interfaces";

pdf.addVirtualFileSystem(fonts);
pdf.setUrlAccessPolicy(() => false);

let serif: Promise<void> | undefined;
async function registerSerif() {
  const variants = {
    normal: "LiberationSerif-Regular.ttf",
    bold: "LiberationSerif-Bold.ttf",
    italics: "LiberationSerif-Italic.ttf",
    bolditalics: "LiberationSerif-BoldItalic.ttf",
  };
  const files = await Promise.all(
    Object.values(variants).map(async (file) => {
      const response = await fetch("./fonts/" + file);
      if (!response.ok) throw Error("Fonte local indisponível.");
      return [
        file,
        encode(new Uint8Array(await response.arrayBuffer())),
      ] as const;
    }),
  );
  pdf.addVirtualFileSystem(Object.fromEntries(files));
  pdf.addFonts({ "Liberation Serif": variants });
}
function usesSerif(n: JSONContent): boolean {
  return (
    !!n.marks?.some(
      (m) => m.type === "typography" && m.attrs?.family === "Liberation Serif",
    ) || !!n.content?.some(usesSerif)
  );
}
function widths(row: JSONContent) {
  const values = (row.content ?? []).map((c) =>
    Number(c.attrs?.colwidth?.[0] ?? 120),
  );
  const sum = values.reduce((a, b) => a + b, 0);
  return values.map((v) => (v / sum) * 100 + "%");
}
type Picture = { id: string; width: number; height: number };
function blocks(picture: (n: JSONContent) => Picture) {
  return function block(node: JSONContent): Content {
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
            headerRows:
              children[0]?.content?.[0]?.type === "tableHeader" ? 1 : 0,
            dontBreakRows: false,
            widths: widths(children[0]),
            body: children.map((row) =>
              (row.content ?? []).map((cell) => ({
                stack: (cell.content ?? []).map(block),
              })),
            ),
          },
        };
      case "paragraph":
      case "heading": {
        const spacing = node.attrs?.spacing;
        const level = Number(node.attrs?.level ?? 0);
        return {
          text: children.length
            ? children.map((run) => {
                if (run.type === "inlineImage") {
                  const box = picture(run);
                  // Reserve one indivisible advance in the real line layout.
                  return {
                    text: "\u200b",
                    characterSpacing: box.width,
                    fontSize: box.height,
                    lineHeight: 1.25,
                    lineHeightMode: "css" as const,
                    box,
                  };
                }
                const style = run.marks?.find(
                  (m) => m.type === "typography",
                )?.attrs;
                const marks = new Set(run.marks?.map((mark) => mark.type));
                return {
                  ...(style
                    ? {
                        fontSize: style.size,
                        color: style.color,
                        font: style.family ?? "Roboto",
                        background: style.highlight ?? undefined,
                      }
                    : {}),
                  link: run.marks?.find((m) => m.type === "writerLink")?.attrs
                    ?.href,
                  text: run.type === "hardBreak" ? "\n" : (run.text ?? ""),
                  bold: level > 0 || marks.has("bold"),
                  italics: marks.has("italic"),
                  decoration: [
                    ...(marks.has("underline") || marks.has("writerLink")
                      ? ["underline" as const]
                      : []),
                    ...(marks.has("strike") ? ["lineThrough" as const] : []),
                  ],
                };
              })
            : " ",
          pageBreak: node.attrs?.breakBefore ? "before" : undefined,
          alignment: (node.attrs?.textAlign ?? "left") as Alignment,
          fontSize: [11, 22, 17, 14][level],
          ...(spacing
            ? { lineHeight: spacing.line / 100, lineHeightMode: "css" as const }
            : {}),
          margin: spacing
            ? [spacing.indent, spacing.before, 0, spacing.after]
            : [0, 0, 0, 7],
        };
      }
      default:
        throw Error("Elemento incompatível com a exportação PDF.");
    }
  };
}
const pt = (mm: number) => (mm * 72) / 25.4;
async function compose(
  doc: JSONContent,
  paper?: "A4" | "LETTER",
  landscape?: boolean,
) {
  if (usesSerif(doc)) {
    serif ??= registerSerif().catch((e) => {
      serif = undefined;
      throw e;
    });
    await serif;
  }
  const p = getPage(doc.attrs?.page);
  const media = await resolveImages(doc);
  const [short, long] = p.paper === "A4" ? [210, 297] : [215.9, 279.4];
  const w = pt((p.landscape ? long : short) - p.left - p.right),
    h = pt((p.landscape ? short : long) - p.top - p.bottom);
  const images: Record<string, string> = {};
  for (const [id, m] of media)
    images[id] = "data:" + m.mime + ";base64," + encode(m.bytes);
  let expected = 0;
  const block = blocks((n) => {
    const id = n.attrs!.assetId;
    const img = media.get(id);
    if (!img) throw Error("Imagem ausente.");
    const width = Math.min(
      n.attrs!.width * 0.75,
      w - 2,
      ((h - 12) * 0.75 * img.width) / img.height,
    );
    expected++;
    return { id, width, height: (width * img.height) / img.width };
  });
  const content = (doc.content ?? []).map((n): Content => {
    if (n.type === "table") {
      const cols = n.content?.[0]?.content ?? [];
      const weights = cols.map((c) => Number(c.attrs?.colwidth?.[0] ?? 120));
      const sum = weights.reduce((a, b) => a + b, 0);
      if (weights.some((x) => (x * w) / sum < 24))
        throw Error(
          "Coluna estreita demais. Ajuste a largura ou use paisagem.",
        );
    }
    if (n.type !== "image") return block(n);
    return {
      image: n.attrs!.assetId,
      fit: [Math.min(w, n.attrs!.width * 0.75), h - 2],
    };
  });
  const output = pdf.createPdf(
    {
      images,
      pageSize: paper ?? p.paper,
      pageOrientation: (landscape ?? p.landscape) ? "landscape" : "portrait",
      pageMargins: [pt(p.left), pt(p.top), pt(p.right), pt(p.bottom)],
      defaultStyle: { lineHeight: 1.2 },
      content,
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
    },
    { bufferPages: expected > 0 },
  );
  if (expected) {
    const stream = (await output.getStream()) as unknown as {
      _pdfMakePages: Sheet[];
      switchToPage: (i: number) => void;
      provideImage: (id: string) => unknown;
      image: (
        src: unknown,
        x: number,
        y: number,
        options: { width: number; height: number },
      ) => void;
    };
    // Draw from the same resolved line positions consumed by the SVG preview.
    for (const [i, page] of stream._pdfMakePages.entries()) {
      stream.switchToPage(i);
      for (const entry of page.items) {
        if (entry.type !== "line") continue;
        const line = entry.item;
        for (const t of line.inlines) {
          if (!t.box) continue;
          const { id, width, height } = t.box,
            x = line.x + t.x,
            y = line.y + line.getAscenderHeight() - height;
          stream.image(stream.provideImage(id), x, y, { width, height });
          page.items.push({
            type: "image",
            item: { image: id, x, y, _width: width, _height: height },
          });
          expected--;
        }
      }
    }
    if (expected !== 0) throw Error("Plano de imagens incompatível.");
  }
  return { output, images };
}
export async function renderPdf(
  doc: JSONContent,
  paper?: "A4" | "LETTER",
  landscape?: boolean,
) {
  return (await compose(doc, paper, landscape)).output.getBlob();
}
// Adaptador do plano interno de pdfmake 0.3.16. Falhar explicitamente se a API mudar.
type Inline = {
  box?: Picture;
  x: number;
  text: string;
  width: number;
  fontSize: number;
  family?: string;
  font: { name: string; ascender: number };
  background?: string;
  naturalHeight?: number;
  baseline?: number;
  justifyShift?: number;
  color?: string;
  bold?: boolean;
  italics?: boolean;
  decoration?: string[];
};
type Item =
  | {
      type: "image";
      item: {
        image: string;
        x: number;
        y: number;
        _width: number;
        _height: number;
        src?: string;
      };
    }
  | {
      type: "line";
      item: {
        x: number;
        y: number;
        getHeight: () => number;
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

export async function paginate(doc: JSONContent) {
  const { output, images } = await compose(doc);
  const stream = (await output.getStream()) as unknown as {
    _pdfMakePages: Sheet[];
  };
  const pages = stream._pdfMakePages;
  await output.getBlob();
  if (
    !pages?.length ||
    pages.some((p) =>
      p.items.some(
        (i) => i.type !== "image" && i.type !== "line" && i.type !== "vector",
      ),
    )
  )
    throw Error("Plano incompatível");
  for (const p of pages)
    for (const entry of p.items)
      if (entry.type === "image") {
        const src = images[entry.item.image];
        if (!src) throw Error("Imagem ausente");
        entry.item.src = src;
      }
  const faces = new Set<string>();
  for (const page of pages)
    for (const item of page.items)
      if (item.type === "line")
        for (const t of item.item.inlines) {
          t.family = faceName(t);
          faces.add(
            (t.italics ? "italic " : "") +
              (t.bold ? "700 " : "400 ") +
              "12pt " +
              t.family,
          );
        }
  await Promise.all(Array.from(faces, (f) => document.fonts.load(f)));
  return pages;
}
function faceName(t: Inline) {
  return t.font.name.startsWith("LiberationSerif")
    ? "Liberation Serif"
    : "WriterRoboto";
}
