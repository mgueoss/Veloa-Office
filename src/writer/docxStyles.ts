import { families, highlights, standard } from "./format";
import type { JSONContent } from "@tiptap/core";
export const colors = ["yellow", "green", "cyan", "magenta"];
type Attr = (key: string) => string;
type Marks = NonNullable<JSONContent["marks"]>;
type Property = { name: string; attrs: Record<string, string> };
type Style = { base: string; props: Property[] };
export class DocStyles {
  private styles = new Map<string, Style>();
  private current?: Style;
  private cache = new Map<string, Property[]>();
  constructor(private warn: (msg: string) => void) {}
  read(name: string, parent: string | undefined, get: Attr) {
    if (name === "style" && parent === "styles") {
      const id = get("styleId");
      if (!id || this.styles.has(id))
        throw Error("Estilo inválido ou duplicado.");
      this.current = { base: "", props: [] };
      this.styles.set(id, this.current);
    } else if (this.current && name === "basedOn" && parent === "style")
      this.current.base = get("val");
    else if (
      this.current &&
      (parent === "rPr" || parent === "pPr") &&
      [
        "rFonts",
        "color",
        "sz",
        "highlight",
        "b",
        "i",
        "strike",
        "u",
        "jc",
        "spacing",
        "ind",
      ].includes(name)
    ) {
      const attrs: Record<string, string> = {};
      for (const k of [
        "val",
        "ascii",
        "hAnsi",
        "before",
        "after",
        "left",
        "start",
        "line",
        "lineRule",
        "firstLine",
        "hanging",
      ])
        if (get(k)) attrs[k] = get(k);
      if (
        this.current.props.length >= 32 ||
        Object.values(attrs).some((v) => v.length > 128)
      )
        throw Error("Estilo muito complexo.");
      this.current.props.push({ name, attrs });
    }
  }
  apply(id: string, p: JSONContent | undefined, marks: Marks) {
    let props = this.cache.get(id);
    if (!props) {
      props = [];
      const seen = new Set<string>();
      let key = id;
      while (key) {
        const style = this.styles.get(key);
        if (!style || seen.has(key) || seen.size >= 12) {
          this.warn("Estilo ausente, cíclico ou profundo");
          break;
        }
        seen.add(key);
        props.unshift(...style.props);
        key = style.base;
      }
      if (this.cache.size < 2048) this.cache.set(id, props);
    }
    for (const prop of props) {
      const get = (k: string) => prop.attrs[k] ?? "";
      if (p && this.paragraph(p, prop.name, get)) continue;
      this.run(marks, prop.name, get);
    }
  }
  paragraph(p: JSONContent, name: string, get: Attr) {
    if (name === "jc") {
      const a = get("val");
      if (["left", "right", "center", "both"].includes(a))
        p.attrs = { ...p.attrs, textAlign: a === "both" ? "justify" : a };
      else this.warn("Alinhamento adaptado");
      return true;
    }
    if (name !== "ind" && name !== "spacing") return false;
    const s = { ...standard, ...p.attrs?.spacing };
    const set = (
      key: keyof typeof standard,
      v: string,
      scale: number,
      min: number,
      max: number,
    ) => {
      if (!v) return;
      const n = Number(v) / scale;
      if (!Number.isInteger(n) || n < min || n > max)
        this.warn("Medida de parágrafo adaptada");
      if (Number.isFinite(n) && n >= min && n <= max) s[key] = Math.round(n);
    };
    if (name === "ind") {
      set("indent", get("start") || get("left"), 20, 0, 120);
      if (get("firstLine") || get("hanging"))
        this.warn("Recuo especial omitido");
    } else {
      set("before", get("before"), 20, 0, 72);
      set("after", get("after"), 20, 0, 72);
      if (get("lineRule") && get("lineRule") !== "auto")
        this.warn("Entrelinha fixa ou mínima adaptada");
      else set("line", get("line"), 2.4, 100, 300);
    }
    p.attrs = { ...p.attrs, spacing: s };
    return true;
  }
  run(marks: Marks, name: string, get: Attr) {
    const val = get("val");
    const type = (
      { b: "bold", i: "italic", u: "underline", strike: "strike" } as Record<
        string,
        string
      >
    )[name];
    if (typeof type === "string") {
      const i = marks.findIndex((m) => m.type === type);
      if (["none", "off", "0", "false"].includes(val)) {
        if (i >= 0) marks.splice(i, 1);
      } else if (i < 0) marks.push({ type });
      return true;
    }
    if (!["rFonts", "sz", "color", "highlight"].includes(name)) return false;
    let style = marks.find((m) => m.type === "typography");
    if (!style) {
      style = { type: "typography", attrs: { size: 11, color: "#191c30" } };
      marks.push(style);
    }
    const a = style.attrs!;
    if (name === "rFonts") {
      const family = get("ascii") || get("hAnsi");
      a.family = families.find((f) => f.toLowerCase() === family.toLowerCase());
      if (!a.family) {
        a.family = "Roboto";
        this.warn("Fonte substituída por Roboto");
      }
    } else if (name === "highlight") {
      a.highlight = highlights[colors.indexOf(val)] ?? null;
      if (!a.highlight && val !== "none")
        this.warn("Destaque não suportado omitido");
    } else if (name === "sz") {
      const n = Number(val) / 2;
      if (!Number.isInteger(n) || n < 6 || n > 96)
        this.warn("Tamanho de fonte adaptado");
      if (n >= 6 && n <= 96) a.size = Math.round(n);
    } else if (/^[a-fA-F0-9]{6}$/.test(val)) a.color = "#" + val.toLowerCase();
    else this.warn("Cor adaptada");
    return true;
  }
}
