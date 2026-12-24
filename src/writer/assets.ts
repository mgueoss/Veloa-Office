import type { JSONContent } from "@tiptap/core";
export function ids(data: JSONContent) {
  const result = new Set<string>();
  function visit(n: JSONContent) {
    if (n.type === "image" || n.type === "inlineImage")
      result.add(String(n.attrs?.assetId));
    n.content?.forEach(visit);
  }
  visit(data);
  return [...result];
}
export function encode(bytes: Uint8Array) {
  let result = "";
  for (let i = 0; i < bytes.length; i += 32768)
    result += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(result);
}
export function dimensions(b: Uint8Array) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  if (
    v.getUint32(0) === 0x89504e47 &&
    v.getUint32(4) === 0x0d0a1a0a &&
    v.getUint32(12) === 0x49484452
  )
    return {
      mime: "image/png",
      width: v.getUint32(16),
      height: v.getUint32(20),
    };
  if (v.getUint16(0) === 0xffd8) {
    let i = 2;
    while (i + 9 < b.length && b[i] === 255) {
      const marker = b[i + 1],
        len = v.getUint16(i + 2);
      if (len < 2 || i + 2 + len > b.length) break;
      if ([192, 193, 194].includes(marker))
        return {
          mime: "image/jpeg",
          width: v.getUint16(i + 7),
          height: v.getUint16(i + 5),
        };
      if (marker === 218) break;
      i += 2 + len;
    }
  }
  throw Error("Use uma imagem PNG ou JPEG válida.");
}
export async function inspect(
  bytes: Uint8Array<ArrayBuffer>,
  expected?: string,
) {
  if (bytes.length > 8388608) throw Error("Imagem acima de 8 MiB.");
  const { width, height, mime } = dimensions(bytes);
  if (!width || !height || width * height > 20000000)
    throw Error("Dimensões inválidas ou acima de 20 MP.");
  const id = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
  if (expected !== undefined && expected !== id)
    throw Error("Imagem adulterada.");
  const image = await createImageBitmap(new Blob([bytes], { type: mime }), {
    imageOrientation: "none",
  });
  const ok = image.width === width && image.height === height;
  image.close();
  if (!ok) throw Error("Dimensões inconsistentes.");
  return { id, width, height, mime };
}
export async function unpack(a: { id: string; encoded: string }) {
  const raw = atob(a.encoded);
  if (btoa(raw) !== a.encoded) throw Error("Base64 inválido.");
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  await inspect(bytes, a.id);
  return bytes;
}
