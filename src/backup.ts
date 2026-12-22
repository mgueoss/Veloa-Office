import { ids as assetIds, encode, unpack } from "./writer/assets";
import { z } from "zod";
import {
  item,
  body,
  preferences,
  index,
  parents,
  db,
  defaults,
  now,
  write,
} from "./store";
import { checkDoc } from "./schema";
export const limit = 64 * 1024 * 1024;
const envelope = z.strictObject({
  format: z.literal("veloa-office-backup"),
  version: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  createdAt: z.iso.datetime(),
  data: z.strictObject({
    assets: z
      .array(
        z.strictObject({
          id: z.string().regex(/^[a-f0-9]{64}$/),
          encoded: z.string().max(11184812),
        }),
      )
      .min(1)
      .optional(),
    nodes: z.array(item).max(20000),
    contents: z.array(body).max(20000),
    settings: preferences,
  }),
});
export type Backup = z.infer<typeof envelope>;
export function validate(raw: unknown) {
  const b = envelope.parse(raw),
    { nodes, contents } = b.data;
  const m = index(nodes),
    ids = new Set(contents.map((c) => c.nodeId));
  if (
    m.size !== nodes.length ||
    ids.size !== contents.length ||
    nodes.filter((n) => n.kind === "doc").length !== ids.size
  )
    throw Error("Contagem inválida.");
  for (const n of nodes) {
    parents(n, m);
    if ((n.kind === "doc") !== ids.has(n.id)) throw Error("Relação inválida.");
  }
  for (const c of contents) {
    if (c.schemaVersion > b.version) throw Error("Versão incompatível.");
    checkDoc(c.data);
  }
  const needed = new Set(contents.flatMap((c) => assetIds(c.data)));
  if ((b.version === 3) !== !!b.data.assets) throw Error("Formato inválido.");
  for (const a of b.data.assets ?? [])
    if (!needed.delete(a.id)) throw Error("Imagem inesperada.");
  if (needed.size) throw Error("Imagem ausente.");
  return b;
}
export async function serializeBackup(raw: unknown) {
  const b = validate(raw);
  const blob = new Blob([JSON.stringify(b)], { type: "application/json" });
  if (blob.size > limit) throw Error("Backup acima de 64 MiB.");
  for (const a of b.data.assets ?? []) await unpack(a);
  return { backup: b, blob };
}
export async function checked(raw: unknown) {
  return (await serializeBackup(raw)).backup;
}
export function snapshot(): Promise<Backup> {
  return db.transaction("r", db.tables, async () => {
    const contents = await db.contents.toArray(),
      assets = [];
    let size = 0;
    for (const id of new Set(contents.flatMap((c) => assetIds(c.data)))) {
      const bytes = await db.assets.get(id);
      if (!bytes) throw Error("Imagem ausente.");
      size += 4 * Math.ceil(bytes.length / 3);
      if (size > limit) throw Error("Backup acima de 64 MiB.");
      assets.push({ id, encoded: encode(bytes) });
    }
    const result: Backup = {
      format: "veloa-office-backup",
      version: assets.length ? 3 : 2,
      createdAt: now(),
      data: {
        nodes: await db.nodes.toArray(),
        contents,
        settings: (await db.settings.get("prefs")) ?? defaults,
        ...(assets.length ? { assets } : {}),
      },
    };
    return result;
  });
}
export async function replace(input: Backup) {
  const { data } = await checked(input);
  return write(async () => {
    for (const a of data.assets ?? [])
      await db.assets.put(
        Uint8Array.from(atob(a.encoded), (c) => c.charCodeAt(0)),
        a.id,
      );
    await db.nodes.clear();
    await db.contents.clear();
    await db.settings.clear();
    await db.nodes.bulkAdd(data.nodes);
    await db.contents.bulkAdd(data.contents);
    await db.settings.put(data.settings, "prefs");
    await db.meta.put(crypto.randomUUID(), "epoch");
  });
}
