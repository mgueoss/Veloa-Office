import { families, highlights, safeLink, spacing } from "./writer/format";
import { TableKit } from "@tiptap/extension-table";
import { pageSchema } from "./writer/page";
import {
  Mark,
  Node,
  Extension,
  getSchema,
  type JSONContent,
} from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { z } from "zod";
const typography = z.strictObject({
  family: z.enum(families).optional(),
  highlight: z.enum(highlights).nullable().optional(),
  size: z.int().min(6).max(96),
  color: z.string().regex(/^#[a-f0-9]{6}$/),
});
export const extensions = [
  Mark.create({
    name: "typography",
    addAttributes() {
      return {
        family: { default: "Roboto" },
        highlight: { default: null },
        size: { default: 11 },
        color: { default: "#191c30" },
      };
    },
    renderHTML({ mark }) {
      const a = typography.parse(mark.attrs);
      return [
        "span",
        {
          style:
            "font-size:" +
            a.size +
            "pt;color:" +
            a.color +
            ";font-family:" +
            (a.family === "Liberation Serif"
              ? "'Liberation Serif',serif"
              : "WriterRoboto,sans-serif") +
            (a.highlight ? ";background-color:" + a.highlight : ""),
        },
        0,
      ];
    },
  }),
  Mark.create({
    name: "writerLink",
    inclusive: false,
    addAttributes() {
      return { href: { default: null } };
    },
    renderHTML({ mark }) {
      const href = mark.attrs.href;
      if (typeof href !== "string" || !safeLink(href))
        throw Error("Link inválido.");
      return ["span", { class: "writer-link", title: href }, 0];
    },
  }),
  Node.create({
    name: "image",
    group: "block",
    atom: true,
    draggable: false,
    addAttributes() {
      return {
        assetId: { default: null },
        width: { default: 320 },
        alt: { default: "" },
      };
    },
    renderHTML({ node }) {
      return ["p", {}, node.attrs.alt || "[Imagem]"];
    },
    addNodeView() {
      return ({ node }) => {
        const dom = document.createElement("img");
        dom.alt = node.attrs.alt;
        dom.width = node.attrs.width;
        let dead = false,
          url = "";
        import("./storageImage")
          .then((m) => m.readImage(node.attrs.assetId))
          .then((blob) => {
            if (!dead) {
              url = URL.createObjectURL(blob);
              dom.src = url;
            }
          })
          .catch(() => {
            dom.alt = "Imagem indisponível";
          });
        return {
          dom,
          destroy() {
            dead = true;
            if (url) URL.revokeObjectURL(url);
          },
        };
      };
    },
  }),
  Extension.create({
    name: "writerPage",
    addGlobalAttributes() {
      return [
        {
          types: ["paragraph", "heading"],
          attributes: {
            spacing: {
              default: null,
              parseHTML: () => null,
              renderHTML: (a) => {
                if (!a.spacing) return {};
                const { line, before, after, indent } = spacing.parse(
                  a.spacing,
                );
                return {
                  style: `line-height:${line / 100};margin-top:${before}pt;margin-bottom:${after}pt;margin-left:${indent}pt`,
                };
              },
            },
            breakBefore: {
              default: false,
              parseHTML: () => false,
              renderHTML: (a) =>
                a.breakBefore ? { "data-break": "page" } : {},
            },
          },
        },
        {
          types: ["doc"],
          attributes: { page: { default: null, rendered: false } },
        },
      ];
    },
  }),
  TableKit.configure({ table: { resizable: true, cellMinWidth: 36 } }),
  StarterKit.configure({
    link: false,
    code: false,
    codeBlock: false,
    blockquote: false,
    horizontalRule: false,

    trailingNode: false,
    heading: { levels: [1, 2, 3] },
  }),
  TextAlign.configure({ types: ["paragraph", "heading"] }),
];
const schema = getSchema(extensions);
const attrs = z.strictObject({
  spacing: spacing.nullable().optional(),
  breakBefore: z.boolean().optional(),
  textAlign: z
    .enum(["left", "right", "center", "justify"])
    .nullable()
    .optional(),
});
const list = z.strictObject({
  start: z.int().min(0).max(2147483647).optional(),
  type: z.enum(["1", "a", "A", "i", "I"]).nullable().optional(),
});
const cell = z.strictObject({
  colspan: z.literal(1),
  rowspan: z.literal(1),
  colwidth: z.tuple([z.int().positive().max(10000)]).nullable(),
  align: z.enum(["left", "center", "right"]).nullable().optional(),
});
const node = z.strictObject({
  type: z.enum([
    "doc",
    "image",
    "paragraph",
    "heading",
    "orderedList",
    "bulletList",
    "listItem",
    "table",
    "tableRow",
    "tableHeader",
    "tableCell",
    "text",
    "hardBreak",
  ]),
  text: z.string().min(1).optional(),
  attrs: z.unknown().optional(),
  marks: z
    .array(
      z.union([
        z.strictObject({
          type: z.literal("writerLink"),
          attrs: z.strictObject({ href: z.string().refine(safeLink) }),
        }),
        z.strictObject({ type: z.literal("typography"), attrs: typography }),
        z.strictObject({
          type: z.enum(["bold", "italic", "underline", "strike"]),
        }),
      ]),
    )
    .max(6)
    .optional(),
  content: z.array(z.unknown()).optional(),
});
const heading = attrs.extend({
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
});
export function checkDoc(data: JSONContent) {
  let count = 0;
  function visit(value: unknown, depth: number) {
    if (depth > 48 || ++count > 100000) throw Error("Texto muito complexo.");
    const n = node.parse(value);
    if (
      (depth === 0) !== (n.type === "doc") ||
      (n.type === "text") !== (n.text !== undefined) ||
      (n.type === "text" && n.content)
    )
      throw Error("Estrutura inválida.");
    if (n.type === "table") {
      const rows = (value as JSONContent).content ?? [],
        cols = rows[0]?.content?.length;
      if (
        !cols ||
        cols > 100 ||
        rows.length > 2000 ||
        rows.some((row) => row.content?.length !== cols)
      )
        throw Error("Tabela irregular ou muito grande.");
    }
    if (n.type === "image") {
      if (depth !== 1 || n.content || n.marks) throw Error("Imagem inválida.");
      z.strictObject({
        assetId: z.string().regex(/^[a-f0-9]{64}$/),
        width: z.int().min(1).max(2000),
        alt: z.string().max(512),
      }).parse(n.attrs);
    } else if (n.type === "tableCell" || n.type === "tableHeader")
      cell.parse(n.attrs);
    else if (n.type === "heading") heading.parse(n.attrs);
    else if (n.attrs !== undefined) {
      if (n.type === "doc")
        z.strictObject({ page: pageSchema.nullable() }).parse(n.attrs);
      else if (n.type === "paragraph") attrs.parse(n.attrs);
      else if (n.type === "orderedList") list.parse(n.attrs);
      else throw Error("Atributos inválidos.");
    }
    n.content?.forEach((c) => visit(c, depth + 1));
  }
  visit(data, 0);
  schema.nodeFromJSON(data).check();
}
