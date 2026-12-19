import { invoke, isTauri } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import type { JSONContent } from "@tiptap/core";
import * as web from "./store";
import type { Item, Prefs, Snapshot } from "./store";
export const native = import.meta.env.MODE === "native";
const messages = {
  disk: "Falha de gravação. Verifique o espaço em disco.",
  permission: "Sem permissão para acessar o arquivo.",
  validation: "Arquivo ou operação inválida.",
  unavailable:
    "SQLite indisponível. Feche outras instâncias e tente novamente.",
  drafts: "Recupere ou descarte os rascunhos antes de substituir a base.",
  tooLarge: "O backup excede 64 MiB. Exporte documentos individuais.",
};
export class StorageError extends Error {
  constructor(public readonly code: keyof typeof messages) {
    super(messages[code]);
  }
}
export async function office<T>(request: Record<string, unknown>): Promise<T> {
  if (!native || !isTauri()) throw new StorageError("unavailable");
  try {
    return await invoke<T>("office", { request });
  } catch (e) {
    if (e === "conflict") throw new web.Conflict();
    throw new StorageError(
      typeof e === "string" && Object.hasOwn(messages, e)
        ? (e as keyof typeof messages)
        : "unavailable",
    );
  }
}
export function refresh() {
  window.dispatchEvent(new Event("workspace-changed"));
}
async function command<T>(
  op: string,
  args: Record<string, unknown> = {},
  notify = false,
) {
  const result = await office<T>({
    kind: "storage",
    operation: { op, ...args },
  });
  if (notify) refresh();
  return result;
}
function edit(s: Snapshot, name: string, data: JSONContent) {
  return {
    id: s.content.nodeId,
    revision: s.content.revision,
    original: s.name,
    epoch: s.epoch,
    name,
    data,
  };
}
export type Draft = {
  name: string;
  data: JSONContent;
  updatedAt: string;
  revision: number;
};
interface StorageAdapter {
  list: () => Promise<Item[]>;
  preferences: () => Promise<Prefs>;
  setPreferences: (prefs: Prefs) => Promise<void>;
  create: (...args: Parameters<typeof web.create>) => Promise<string>;
  change: (...args: Parameters<typeof web.change>) => Promise<string>;
  openDoc: (id: string) => Promise<Snapshot & { draft?: Draft }>;
  save: (...args: Parameters<typeof web.save>) => Promise<Snapshot>;
  draft: (s: Snapshot, name: string, data: JSONContent) => Promise<void>;
  discard: (id: string) => Promise<void>;
}
const sqlite: StorageAdapter = {
  async list() {
    const all: Item[] = [];
    for (;;) {
      const page = await command<Item[]>("list", { offset: all.length });
      all.push(...page.map((n) => web.item.parse(n)));
      if (page.length < 500) return all;
    }
  },
  preferences: async () => web.preferences.parse(await command("preferences")),
  setPreferences: (prefs) => command("setPreferences", { prefs }, true),
  create: (
    kind,
    parent,
    name = web.untitled,
    data = { type: "doc", content: [{ type: "paragraph" }] },
  ) => command("create", { kind, parent, name, data }, true),
  change: (row, action, value = null) =>
    command(
      "change",
      { id: row.id, revision: row.revision, action, value },
      true,
    ),
  openDoc: (id) => command("open", { id }),
  save: (s, name, data) => command("save", { edit: edit(s, name, data) }),
  draft: (s, name, data) => command("draft", { edit: edit(s, name, data) }),
  discard: (id) => command("discard", { id }),
};
const browser: StorageAdapter = {
  list: () => web.db.nodes.toArray(),
  preferences: async () => (await web.db.settings.get("prefs")) ?? web.defaults,
  setPreferences: async (prefs) => {
    await web.db.settings.put(prefs, "prefs");
  },
  create: web.create,
  change: web.change,
  openDoc: web.openDoc,
  save: web.save,
  draft: async () => {},
  discard: async () => {},
};
export const storage = native ? sqlite : browser;
export const { create, change, save, openDoc } = storage;
export function useStorage<T>(load: () => Promise<T>) {
  const [version, update] = useState(0);
  useEffect(() => {
    if (!native) return;
    const changed = () => update((x) => x + 1);
    window.addEventListener("workspace-changed", changed);
    return () => window.removeEventListener("workspace-changed", changed);
  }, []);
  return useLiveQuery(load, [version]);
}
