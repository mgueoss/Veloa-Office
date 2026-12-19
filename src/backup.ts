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
  version: z.union([z.literal(1), z.literal(2)]),
  createdAt: z.iso.datetime(),
  data: z.strictObject({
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
  return b;
}
export function snapshot() {
  return db.transaction("r", db.tables, async () => ({
    format: "veloa-office-backup" as const,
    version: 2 as const,
    createdAt: now(),
    data: {
      nodes: await db.nodes.toArray(),
      contents: await db.contents.toArray(),
      settings: (await db.settings.get("prefs")) ?? defaults,
    },
  }));
}
export function replace({ data }: Backup) {
  return write(async () => {
    await db.nodes.clear();
    await db.contents.clear();
    await db.settings.clear();
    await db.nodes.bulkAdd(data.nodes);
    await db.contents.bulkAdd(data.contents);
    await db.settings.put(data.settings, "prefs");
    await db.meta.put(crypto.randomUUID(), "epoch");
  });
}
