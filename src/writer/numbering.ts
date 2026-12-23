import type { JSONContent } from "@tiptap/core";
type Level = { format: string; start: number; pattern: string };
type Instance = {
  abstract: string;
  starts: Map<number, number>;
  next: Map<number, number>;
};
type Ref = { id: string; depth: number };
function integer(s: string) {
  return /^\d{1,10}$/.test(s) && Number(s) <= 2147483647 ? Number(s) : -1;
}
export class Numbering {
  private definitions = new Map<string, Map<number, Level>>();
  private instances = new Map<string, Instance>();
  private definition?: Map<number, Level>;
  private current?: Instance;
  private level?: Level;
  private override = -1;
  readonly refs = new Map<JSONContent, Ref>();
  read(name: string, parent: string | undefined, attr: (k: string) => string) {
    const val = attr("val");
    if (parent === "numbering" && name === "abstractNum") {
      const id = attr("abstractNumId");
      if (this.definitions.has(id))
        throw Error("Definição de lista duplicada.");
      this.definition = new Map();
      this.definitions.set(id, this.definition);
    } else if (parent === "abstractNum" && name === "lvl") {
      this.level = { format: "", start: 1, pattern: "" };
      this.definition?.set(integer(attr("ilvl")), this.level);
    } else if (parent === "lvl" && this.level) {
      if (name === "numFmt") this.level.format = val;
      if (name === "start") this.level.start = integer(val);
      if (name === "lvlText") this.level.pattern = val;
    } else if (parent === "numbering" && name === "num") {
      const id = attr("numId");
      if (this.instances.has(id)) throw Error("Instância de lista duplicada.");
      this.current = { abstract: "", starts: new Map(), next: new Map() };
      this.instances.set(id, this.current);
    } else if (parent === "num" && this.current) {
      if (name === "abstractNumId") this.current.abstract = val;
      if (name === "lvlOverride") this.override = integer(attr("ilvl"));
    } else if (parent === "lvlOverride" && name === "startOverride")
      this.current?.starts.set(this.override, integer(val));
  }
  group(nodes: JSONContent[], warn: (s: string) => void) {
    const out: JSONContent[] = [];
    const stack: { id: string; list: JSONContent; item: JSONContent }[] = [];
    for (const p of nodes) {
      const ref = this.refs.get(p);
      if (!ref || ref.id === "0") {
        stack.length = 0;
        out.push(p);
        continue;
      }
      const { id, depth } = ref;
      const inst = this.instances.get(id);
      const level = inst && this.definitions.get(inst.abstract)?.get(depth);
      const start =
        inst?.next.get(depth) ?? inst?.starts.get(depth) ?? level?.start ?? -1;
      if (
        !inst ||
        !level ||
        depth < 0 ||
        depth > 8 ||
        depth > stack.length ||
        start < 0 ||
        start > 2147483647 ||
        p.type !== "paragraph" ||
        !["bullet", "decimal"].includes(level.format)
      ) {
        warn("Lista não resolvida, texto preservado");
        stack.length = 0;
        out.push(p);
        continue;
      }
      const ordered = level.format === "decimal";
      if (ordered && level.pattern !== "%" + (depth + 1) + ".")
        warn("Formato de lista adaptado");
      if (ordered) inst.next.set(depth, start + 1);
      for (let d = depth + 1; d <= 8; d++) inst.next.delete(d);
      stack.length = Math.min(stack.length, depth + 1);
      let list = stack[depth]?.list;
      if (!list || stack[depth].id !== id) {
        list = ordered
          ? { type: "orderedList", attrs: { start }, content: [] }
          : { type: "bulletList", content: [] };
        (depth ? stack[depth - 1].item.content! : out).push(list);
      }
      const item = { type: "listItem", content: [p] };
      list.content!.push(item);
      stack[depth] = { id, list, item };
    }
    return out;
  }
}
