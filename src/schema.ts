import { pageSchema } from "./writer/page";
import { Extension, getSchema, type JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { z } from "zod";
export const extensions = [
  Extension.create({
    name: "writerPage",
    addGlobalAttributes() {
      return [
        {
          types: ["paragraph", "heading"],
          attributes: {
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
const node = z.strictObject({
  type: z.enum([
    "doc",
    "paragraph",
    "heading",
    "orderedList",
    "bulletList",
    "listItem",
    "text",
    "hardBreak",
  ]),
  text: z.string().min(1).optional(),
  attrs: z.unknown().optional(),
  marks: z
    .array(
      z.strictObject({
        type: z.enum(["bold", "italic", "underline", "strike"]),
      }),
    )
    .max(4)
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
    if (n.type === "heading") heading.parse(n.attrs);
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
