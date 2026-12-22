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
