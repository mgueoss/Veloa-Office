import { encode } from "./assets";
import { resolveImages } from "../storageImage";
import type { JSONContent } from "@tiptap/core";
import { getPage, pageGeometry } from "./page";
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
export class LayoutError extends Error {}

function narrow(): never {
  throw new LayoutError(
    "Coluna estreita demais. Amplie a coluna, reduza o recuo ou use paisagem.",
  );
}

// PDFMake 0.3.16: 4 pt padding per side, 1 pt rules shared by adjacent columns.
function columnWidths(row: JSONContent, available: number) {
  const weights = (row.content ?? []).map((c) =>
    Number(c.attrs?.colwidth?.[0] ?? 120),
  );
  const sum = weights.reduce((a, b) => a + b, 0);
  return weights.map((weight, i) => {
    const outer = (available * weight) / sum;
    if (!(outer >= 24)) narrow();
    return (
      outer - 9 - (i === 0 ? 0.5 : 0) - (i === weights.length - 1 ? 0.5 : 0)
    );
  });
}
// Keep the image top below the preceding line with the embedded Roboto baseline.
const imageLineHeight = 1.4;
type Picture = {
  id: string;
  width: number;
  height: number;
  index: number;
  repeated: boolean;
};
function blocks(
  picture: (n: JSONContent, width: number, repeated: boolean) => Picture,
) {
  return function block(
    node: JSONContent,
    available: number,
    repeated = false,
  ): Content {
    const children = node.content ?? [];
    switch (node.type) {
      case "orderedList":
      case "bulletList": {
        const start = node.attrs?.start ?? 1;
        // Upper bound for Roboto 12 pt decimal digits, separator and space.
        const digits =
          node.type === "orderedList"
            ? String(start + children.length - 1).length
            : 1;
        const items = children.map((child) =>
          block(child, available - 7 * (digits + 1), repeated),
        );
        return node.type === "orderedList"
          ? { ol: items, start }
          : { ul: items };
      }
      case "listItem":
        return {
          stack: children.map((child) => block(child, available, repeated)),
        };
      case "table": {
        const widths = columnWidths(children[0], available);
        let headerRows = 0;
        while (
          children[headerRows]?.content?.every(
            (cell) => cell.type === "tableHeader",
          )
        )
          headerRows++;
        return {
          table: {
            headerRows,
            keepWithHeaderRows: headerRows ? 1 : 0,
            dontBreakRows: false,
            widths,
            body: children.map((row, i) =>
              (row.content ?? []).map((cell, j) => ({
                stack: (cell.content ?? []).map((child) =>
                  block(child, widths[j], repeated || i < headerRows),
                ),
              })),
            ),
          },
        };
      }
      case "paragraph":
      case "heading": {
        const spacing = node.attrs?.spacing;
        const room = available - (spacing?.indent ?? 0);
        if (room < 12) narrow();
        const level = Number(node.attrs?.level ?? 0);
        return {
          text: children.length
            ? children.flatMap<Content>((run) => {
                if (run.type === "inlineImage") {
                  const box = picture(run, room, repeated);
                  // Allow a break before the indivisible image, even next to a word.
                  return [
                    { text: "\u200b", wordBreak: "break-all" as const },
                    {
                      text: "\u200b",
                      characterSpacing: box.width,
                      fontSize: box.height,
                      lineHeight: imageLineHeight,
                      lineHeightMode: "css" as const,
                      box,
                    },
                  ];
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
  const {
    width,
    height,
    left,
    right,
    top,
    bottom,
    contentWidth: w,
    contentHeight: h,
  } = pageGeometry(p, paper, landscape);
  // Allow the 48-character field and page counter to wrap within the reserved band.
  function band(text: string, space: number): Content {
    const lines = text.length * 10 > w ? 2 : 1;
    return {
      // Imported single-line fields may still contain Unicode line separators.
      text: text.replace(/[\u2028\u2029]/gu, " "),
      alignment: "center",
      fontSize: 9,
      lineHeight: 12 / 9,
      lineHeightMode: "css",
      margin: [left, (space - lines * 12) / 2, right, 0],
    };
  }
  const images: Record<string, string> = {};
  for (const [id, m] of media)
    images[id] = "data:" + m.mime + ";base64," + encode(m.bytes);
  let expected = 0;
  const block = blocks((n, room, repeated) => {
    const id = n.attrs!.assetId;
    const img = media.get(id);
    if (!img) throw Error("Imagem ausente.");
    const width = Math.min(
      n.attrs!.width * 0.75,
      room - 2,
      ((h - 12) * img.width) / (imageLineHeight * img.height),
    );
    return {
      id,
      index: expected++,
      repeated,
      width,
      height: (width * img.height) / img.width,
    };
  });
  const content = (doc.content ?? []).map((n): Content => {
    if (n.type !== "image") return block(n, w);
    return {
      image: n.attrs!.assetId,
      fit: [Math.min(w, n.attrs!.width * 0.75), h - 2],
    };
  });
  const output = pdf.createPdf(
    {
      images,
      pageSize: { width, height },
      pageOrientation: width > height ? "landscape" : "portrait",
      pageMargins: [left, top, right, bottom],
      defaultStyle: { lineHeight: 1.2 },
      content,
      header: band(p.header, top),
      footer: (page, total) =>
        band(
          [p.footer, p.numbered ? page + " / " + total : ""]
            .filter(Boolean)
            .join("   "),
          bottom,
        ),
    },
    { bufferPages: expected > 0 },
  );
  const stream = (await output.getStream().catch((error: unknown) => {
    if (
      error instanceof Error &&
      error.message.startsWith("Table header cannot fit")
    )
      throw new LayoutError(
        "O cabeçalho da tabela não cabe na página. Reduza o conteúdo das linhas de cabeçalho.",
      );
    throw error;
  })) as unknown as {
    _pdfMakePages: RawSheet[];
    switchToPage: (i: number) => void;
    provideImage: (id: string) => unknown;
    image: (
      src: unknown,
      x: number,
      y: number,
      options: { width: number; height: number },
    ) => void;
  };
  const pages = stream._pdfMakePages;
  if (
    !pages?.length ||
    pages.some((p) =>
      p.items.some(
        (i) => i.type !== "image" && i.type !== "line" && i.type !== "vector",
      ),
    )
  )
    throw new LayoutError(
      "Plano de página incompatível. Revise os elementos do documento.",
    );
  if (expected) {
    const seen = new Uint32Array(expected);
    // Draw from the same resolved line positions consumed by the SVG preview.
    for (const [i, page] of stream._pdfMakePages.entries()) {
      stream.switchToPage(i);
      for (const entry of page.items) {
        if (entry.type !== "line") continue;
        const line = entry.item;
        for (const t of line.inlines) {
          if (!t.box) continue;
          const { index, repeated } = t.box;
          if (seen[index] && (!repeated || seen[index] === i + 1))
            throw Error("Imagem duplicada na paginação.");
          seen[index] = i + 1;
          const { id, width, height } = t.box,
            x = line.x + t.x,
            y = line.y + line.getAscenderHeight() - height;
          if (
            x < left - 0.01 ||
            x + width > left + w + 0.01 ||
            y < top - 0.01 ||
            y + height > top + h + 0.01
          )
            throw new LayoutError(
              "Imagem fora da área útil. Reduza a imagem ou ajuste as margens.",
            );
          stream.image(stream.provideImage(id), x, y, { width, height });
          page.items.push({
            type: "image",
            item: { image: id, x, y, _width: width, _height: height },
          });
        }
      }
    }
    if (seen.includes(0)) throw Error("Plano de imagens incompatível.");
  }
  return { output, images, pages };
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
  leadingIndent?: number;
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
        leadingCut?: number;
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
type RawSheet = {
  pageSize: { width: number; height: number };
  items: Item[];
};

export async function paginate(doc: JSONContent) {
  const { output, images, pages } = await compose(doc);
  await output.getBlob();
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
  return pages.map(({ pageSize: { width, height }, items }) => ({
    pageSize: { width, height },
    items: items.map(project),
  }));
}

// Only retain drawing primitives. PDFKit fonts refer back to the document stream.
function project(entry: Item) {
  if (entry.type === "vector") {
    const { type, x, y, r1, r2, x1, x2, y1, y2, lineWidth } = entry.item;
    return {
      type: "vector" as const,
      item: { type, x, y, r1, r2, x1, x2, y1, y2, lineWidth },
    };
  }
  if (entry.type === "image") {
    const { image, x, y, _width, _height, src } = entry.item;
    return {
      type: "image" as const,
      item: { image, x, y, _width, _height, src },
    };
  }
  const line = entry.item;
  return {
    type: "line" as const,
    item: {
      x: line.x,
      y: line.y,
      leadingCut: line.leadingCut,
      height: line.getHeight(),
      ascender: line.getAscenderHeight(),
      inlines: line.inlines.map(
        ({
          x,
          text,
          width,
          fontSize,
          family,
          font,
          background,
          naturalHeight,
          baseline,
          justifyShift,
          leadingIndent,
          color,
          bold,
          italics,
          decoration,
        }) => ({
          x,
          text,
          width,
          fontSize,
          family,
          ascender: font.ascender,
          background,
          naturalHeight,
          baseline,
          justifyShift,
          leadingIndent,
          color,
          bold,
          italics,
          decoration,
        }),
      ),
    },
  };
}
export type Sheet = Awaited<ReturnType<typeof paginate>>[number];

function faceName(t: Inline) {
  return t.font.name.startsWith("LiberationSerif")
    ? "Liberation Serif"
    : "WriterRoboto";
}
