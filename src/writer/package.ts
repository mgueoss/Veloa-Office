// ZIP clássico, sem criptografia, volumes ou extração no disco.
const MiB = 1024 * 1024;
const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  for (let j = 0; j < 8; j++) i = (i >>> 1) ^ (i & 1 ? 0xedb88320 : 0);
  return i;
});
function requireZip(ok: unknown): asserts ok {
  if (!ok)
    throw Error("DOCX danificado, inseguro ou fora dos limites de importação.");
}
export function safePath(s: string) {
  return (
    s.length <= 512 &&
    !/[\\:%?#\p{Cc}]/u.test(s) &&
    s.split("/").every((p) => p && p !== "." && p !== ".." && p.trim() === p)
  );
}
export async function readPackage(file: Blob) {
  requireZip(file.size >= 22 && file.size <= 25 * MiB);
  const bytes = await file.arrayBuffer(),
    view = new DataView(bytes);
  const u16 = (i: number) => view.getUint16(i, true),
    u32 = (i: number) => view.getUint32(i, true);
  let end = bytes.byteLength - 22;
  while (
    end >= Math.max(0, bytes.byteLength - 65557) &&
    (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== bytes.byteLength)
  )
    end--;
  requireZip(end >= Math.max(0, bytes.byteLength - 65557));
  requireZip(u32(end) === 0x06054b50 && !u32(end + 4));
  const count = u16(end + 10),
    directory = u32(end + 16);
  requireZip(
    count > 0 &&
      count <= 2000 &&
      count === u16(end + 8) &&
      directory + u32(end + 12) === end,
  );
  let at = directory,
    total = 0;
  const names = new Set<string>(),
    parts = new Map<string, Uint8Array>();
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  const ranges: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    requireZip(at + 46 <= end && u32(at) === 0x02014b50 && !u16(at + 34));
    const local = u32(at + 42),
      flags = u16(at + 8),
      method = u16(at + 10),
      packed = u32(at + 20),
      size = u32(at + 24),
      len = u16(at + 28);
    total += size;
    requireZip(
      total <= 100 * MiB &&
        !(flags & ~0x80e) &&
        (method === 0 || method === 8) &&
        local + 30 <= directory &&
        u32(local) === 0x04034b50,
    );
    requireZip(
      u16(local + 6) === flags &&
        u16(local + 8) === method &&
        ((flags & 8) !== 0 ||
          (u32(local + 14) === u32(at + 16) &&
            u32(local + 18) === packed &&
            u32(local + 22) === size)) &&
        u16(local + 26) === len,
    );
    const start = local + 30 + len + u16(local + 28),
      stop = start + packed;
    let finish = stop;
    if (flags & 8) {
      if (u32(finish) === 0x08074b50) finish += 4;
      requireZip(
        u32(finish) === u32(at + 16) &&
          u32(finish + 4) === packed &&
          u32(finish + 8) === size,
      );
      finish += 12;
    }
    requireZip(
      finish <= directory &&
        ranges.every(([a, b]) => finish <= a || local >= b),
    );
    ranges.push([local, finish]);
    const name = decoder.decode(bytes.slice(at + 46, at + 46 + len)),
      key = name.normalize("NFC").toLowerCase();
    requireZip(
      safePath(name.endsWith("/") ? name.slice(0, -1) : name) &&
        !names.has(key) &&
        decoder.decode(bytes.slice(local + 30, local + 30 + len)) === name &&
        ((name.endsWith("/") && size === 0) ||
          /\.(xml|rels|png|jpe?g)$/i.test(name)),
    );
    names.add(key);
    const source = new Blob([bytes.slice(start, stop)]).stream();
    const reader = (
      method === 8
        ? source.pipeThrough(new DecompressionStream("deflate-raw"))
        : source
    ).getReader();
    const data = new Uint8Array(size);
    let used = 0,
      crc = -1;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (used + value.length > size) {
        await reader.cancel();
        throw Error("Expansão ZIP inválida.");
      }
      data.set(value, used);
      used += value.length;
      for (const byte of value)
        crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
    }
    requireZip(used === size && ~crc >>> 0 === u32(at + 16));
    if (!name.endsWith("/")) parts.set(name, data);
    at += 46 + len + u16(at + 30) + u16(at + 32);
  }
  requireZip(at === end);
  return parts;
}
