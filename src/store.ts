import { ids } from "./writer/assets";
import Dexie, { type Table } from "dexie";
import type { JSONContent } from "@tiptap/core";
import { z } from "zod";
z.config({ jitless: true });
const uuid = z.uuidv4(),
  date = z.iso.datetime(),
  revision = z.int().positive();
export const item = z.strictObject({
  id: uuid,
  kind: z.enum(["doc", "folder"]),
  name: z
    .string()
    .min(1)
    .max(255)
    .refine((v) => !!v.trim()),
  parentId: uuid.nullable(),
  createdAt: date,
  updatedAt: date,
  lastOpenedAt: date.nullable(),
  trashedAt: date.nullable(),
  favorite: z.boolean(),
  revision,
});
export const body = z.strictObject({
  nodeId: uuid,
  editorType: z.literal("docs"),
  schemaVersion: z.union([z.literal(1), z.literal(2)]),
  revision,
  data: z.custom<JSONContent>((x) => !!x && typeof x === "object"),
  updatedAt: date,
});
export const preferences = z.strictObject({
  theme: z.enum(["system", "dark", "light"]),
  locale: z.literal("pt-BR"),
});
export type Item = z.infer<typeof item>;
export type Body = z.infer<typeof body>;
export type Prefs = z.infer<typeof preferences>;
export const defaults: Prefs = { theme: "system", locale: "pt-BR" };
export const db = new Dexie("VeloaOffice") as Dexie & {
  assets: Table<Uint8Array<ArrayBuffer>, string>;
  nodes: Table<Item, string>;
  contents: Table<Body, string>;
  settings: Table<Prefs, string>;
  meta: Table<string, string>;
};
db.version(1).stores({
  nodes: "id,parentId,kind,updatedAt,lastOpenedAt,trashedAt",
  contents: "nodeId",
  settings: "",
  meta: "",
});
db.version(2)
  .stores({ contents: "nodeId,schemaVersion" })
  .upgrade(async (tx) => {
    await tx
      .table("contents")
      .toCollection()
      .each((row) => {
        if (!body.safeParse(row).success) {
          tx.abort();
          throw Error("Conteúdo incompatível com a migração.");
        }
      });
    await tx.table("meta").put("2", "schema");
  });
db.version(3)
  .stores({ assets: "" })
  .upgrade(async (tx) => {
    await tx.table("meta").put("3", "schema");
  });
db.on("populate", () => db.meta.put("3", "schema"));
async function ensureAssets(data: JSONContent) {
  for (const id of ids(data))
    if (!(await db.assets.where(":id").equals(id).count()))
      throw Error("Imagem ausente.");
}
export const untitled = "Documento sem título";
export const now = () => new Date().toISOString();
export const normalize = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
export function parents(n: Pick<Item, "parentId">, map: Map<string, Item>) {
  const path: Item[] = [];
  let id = n.parentId;
  while (id) {
    const p = map.get(id);
    if (!p || p.kind !== "folder" || path.includes(p) || path.length >= 64)
      throw Error("Hierarquia inválida ou profunda demais.");
    path.unshift(p);
    id = p.parentId;
  }
  return path;
}
export const index = (rows: Item[]) => new Map(rows.map((n) => [n.id, n]));
export const visible = (n: Item, m: Map<string, Item>) =>
  !n.trashedAt && !parents(n, m).some((p) => p.trashedAt);
function destination(parentId: string | null, m: Map<string, Item>) {
  if (parents({ parentId }, m).some((p) => p.trashedAt))
    throw Error("Destino na lixeira.");
}
export function write<T>(work: () => Promise<T>) {
  return db.transaction("rw", db.tables, work);
}
export function create(
  kind: Item["kind"],
  parentId: string | null,
  name = untitled,
  data: JSONContent = { type: "doc", content: [{ type: "paragraph" }] },
) {
  return write(async () => {
    await ensureAssets(data);
    if (parentId) destination(parentId, index(await db.nodes.toArray()));
    const id = crypto.randomUUID(),
      t = now();
    await db.nodes.add(
      item.parse({
        id,
        kind,
        parentId,
        name,
        createdAt: t,
        updatedAt: t,
        lastOpenedAt: null,
        trashedAt: null,
        favorite: false,
        revision: 1,
      }),
    );
    if (kind === "doc")
      await db.contents.add({
        nodeId: id,
        editorType: "docs",
        schemaVersion: 2,
        revision: 1,
        data,
        updatedAt: t,
      });
    return id;
  });
}
export class Conflict extends Error {}
export function change(
  row: Item,
  action:
    | "rename"
    | "move"
    | "favorite"
    | "trash"
    | "restore"
    | "delete"
    | "duplicate",
  value: string | null = null,
) {
  return write(async () => {
    const rows = await db.nodes.toArray(),
      m = index(rows),
      n = m.get(row.id);
    if (!n || n.revision !== row.revision)
      throw Error("Este item mudou. Tente novamente.");
    let message = "";
    if (action === "restore" || action === "delete") {
      if (!n.trashedAt) throw Error("Item fora da lixeira.");
      if (action === "delete") {
        const ids = rows
          .filter((r) => r === n || parents(r, m).includes(n))
          .map((r) => r.id);
        await db.contents.bulkDelete(ids);
        await db.nodes.bulkDelete(ids);
        return "Exclusão concluída.";
      }
      if (
        n.parentId &&
        (!m.has(n.parentId) || !visible(m.get(n.parentId)!, m))
      ) {
        n.parentId = null;
        message = "Restaurado na raiz de Meus arquivos.";
      }
      n.trashedAt = null;
    } else {
      if (!visible(n, m)) throw Error("Item na lixeira.");
      switch (action) {
        case "duplicate": {
          const c = await db.contents.get(n.id);
          if (!c) throw Error("Documento indisponível.");
          await create(
            "doc",
            n.parentId,
            "Cópia de " + n.name.slice(0, 245),
            c.data,
          );
          return "Cópia criada em Meus arquivos.";
        }
        case "move":
          destination(value, m);
          n.parentId = value;
          for (const r of rows) parents(r, m);
          message = "Item movido.";
          break;
        case "favorite":
          n.favorite = !n.favorite;
          break;
        case "trash":
          n.trashedAt = now();
          message = "Enviado para a lixeira.";
          break;
        case "rename":
          n.name = value?.trim() || untitled;
      }
    }
    if (action !== "favorite") n.updatedAt = now();
    n.revision++;
    await db.nodes.put(item.parse(n));
    return message;
  });
}
async function active(id: string) {
  const n = await db.nodes.get(id);
  if (
    !n ||
    n.kind !== "doc" ||
    n.trashedAt ||
    (n.parentId && !visible(n, index(await db.nodes.toArray())))
  )
    throw new Conflict("Documento indisponível ou na lixeira.");
  return n;
}
export function openDoc(id: string) {
  return write(async () => {
    const n = await active(id),
      content = body.parse(await db.contents.get(id));
    await db.nodes.update(id, { lastOpenedAt: now() });
    return { name: n.name, content, epoch: await db.meta.get("epoch") };
  });
}
export type Snapshot = Awaited<ReturnType<typeof openDoc>>;
export function save(s: Snapshot, name: string, data: JSONContent) {
  return write(async () => {
    const id = s.content.nodeId,
      n = await active(id),
      c = await db.contents.get(id);
    if (
      !c ||
      c.revision !== s.content.revision ||
      n.name !== s.name ||
      s.epoch !== (await db.meta.get("epoch"))
    )
      throw new Conflict("Outra versão foi salva.");
    const updatedAt = now(),
      content = {
        ...c,
        schemaVersion: 2 as const,
        data,
        updatedAt,
        revision: c.revision + 1,
      };
    await ensureAssets(data);
    await db.contents.put(content);
    await db.nodes.put(
      item.parse({ ...n, name, updatedAt, revision: n.revision + 1 }),
    );
    return { name, content, epoch: s.epoch };
  });
}
