import { z } from "zod";
const mm = z.int().min(15).max(50);
const line = z
  .string()
  .max(48)
  .regex(/^[^\p{Cc}]*$/u);
export const pageSchema = z.strictObject({
  version: z.literal(2),
  paper: z.enum(["A4", "LETTER"]),
  landscape: z.boolean(),
  top: mm,
  right: mm,
  bottom: mm,
  left: mm,
  header: line,
  footer: line,
  numbered: z.boolean(),
});
export type PageConfig = z.infer<typeof pageSchema>;
export const defaultPage: PageConfig = {
  version: 2,
  paper: "A4",
  landscape: false,
  top: 25,
  right: 25,
  bottom: 25,
  left: 25,
  header: "",
  footer: "",
  numbered: true,
};
export const getPage = (value: unknown) =>
  pageSchema.parse(value ?? defaultPage);

const pt = (mm: number) => (mm * 72) / 25.4;

export function pageGeometry(
  config: PageConfig,
  paper = config.paper,
  landscape = config.landscape,
) {
  const page = pageSchema.parse({ ...config, paper, landscape });
  const [short, long] = page.paper === "A4" ? [210, 297] : [215.9, 279.4];
  // Match PDFMake standard paper sizes to a hundredth of a point.
  const width = Number(pt(landscape ? long : short).toFixed(2));
  const height = Number(pt(landscape ? short : long).toFixed(2));
  const left = pt(page.left),
    right = pt(page.right);
  const top = pt(page.top),
    bottom = pt(page.bottom);
  return {
    width,
    height,
    left,
    right,
    top,
    bottom,
    contentWidth: width - left - right,
    contentHeight: height - top - bottom,
  };
}
