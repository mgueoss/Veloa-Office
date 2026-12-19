export function filename(name: string) {
  const clean = name
    .replace(/[<>:"/\\|?*\p{C}]/gu, "_")
    .slice(0, 120)
    .replace(/^[. ]+|[. ]+$/g, "");
  return /^(con|nul|prn|aux|com\d|lpt\d)(\.|$)/i.test(clean)
    ? "_" + clean
    : clean || "Documento";
}
export function download(name: string, blob: Blob) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
