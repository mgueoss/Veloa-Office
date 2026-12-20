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
export async function readImage(id: string) {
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
  const { mime } = await inspect(bytes, id);
  return new Blob([bytes], { type: mime });
}
export async function resolveImages(doc: import("@tiptap/core").JSONContent) {
  const { ids, dimensions } = await import("./writer/assets");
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
    const bytes = new Uint8Array(await (await readImage(id)).arrayBuffer());
    media.set(id, { bytes, ...dimensions(bytes) });
  }
  return media;
}
export type Media = Awaited<ReturnType<typeof resolveImages>>;
