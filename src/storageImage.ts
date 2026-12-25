import { native, office } from "./storage";
import { db } from "./store";
import { inspect, encode } from "./writer/assets";
export async function stageImage(file: File) {
  if (file.size > 8388608) throw Error("Imagem acima de 8 MiB.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const info = await inspect(bytes);
  if (native)
    await office({
      kind: "storage",
      operation: { op: "stageAsset", id: info.id, encoded: encode(bytes) },
    });
  else await db.assets.put(bytes, info.id);
  return info;
}
async function checkedImage(id: string) {
  const bytes = native
    ? Uint8Array.from(
        atob(
          await office<string>({
            kind: "storage",
            operation: { op: "readAsset", id },
          }),
        ),
        (c) => c.charCodeAt(0),
      )
    : await db.assets.get(id);
  if (!bytes) throw Error("Imagem ausente.");
  return { bytes, ...(await inspect(bytes, id)) };
}

type Entry = { refs: number; ready: Promise<string> };
const images = new WeakMap<object, Map<string, Entry>>();
export function acquireImage(editor: object, id: string) {
  const pool = images.get(editor) ?? new Map<string, Entry>();
  images.set(editor, pool);
  let entry = pool.get(id);
  if (!entry) {
    const ready = checkedImage(id).then(({ bytes, mime }) =>
      URL.createObjectURL(new Blob([bytes], { type: mime })),
    );
    entry = { refs: 0, ready };
    pool.set(id, entry);
    ready.catch(() => {
      if (pool.get(id) === entry) pool.delete(id);
    });
  }
  const current = entry;
  current.refs++;
  let released = false;
  return {
    ready: current.ready,
    release() {
      if (released) return;
      released = true;
      if (--current.refs === 0) {
        if (pool.get(id) === current) pool.delete(id);
        void current.ready.then(
          (url) => URL.revokeObjectURL(url),
          () => {},
        );
      }
    },
  };
}
export async function resolveImages(doc: import("@tiptap/core").JSONContent) {
  const { ids } = await import("./writer/assets");
  const media = new Map<
    string,
    {
      bytes: Uint8Array<ArrayBuffer>;
      width: number;
      height: number;
      mime: string;
    }
  >();
  for (const id of ids(doc)) {
    media.set(id, await checkedImage(id));
  }
  return media;
}
export type Media = Awaited<ReturnType<typeof resolveImages>>;
