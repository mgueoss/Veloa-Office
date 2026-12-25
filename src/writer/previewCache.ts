import type { Editor } from "@tiptap/core";
import type { Sheet } from "./pdf";

// Limit the lifetime and size of the last successful plan, including inline media.
function fits(pages: Sheet[]) {
  if (pages.length > 60) return false;
  let units = 0,
    characters = 0;
  const images = new Set<string>();
  for (const page of pages)
    for (const { type, item } of page.items) {
      units++;
      if (type === "line") {
        units += item.inlines.length;
        for (const t of item.inlines) characters += t.text.length;
      } else if (type === "image" && !images.has(item.image)) {
        images.add(item.image);
        characters += item.src?.length ?? 0;
      }
      if (units > 20000 || characters > 2 * 1024 * 1024) return false;
    }
  return true;
}

export function previewCache() {
  let last: { revision: object; pages: Sheet[] } | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function clear() {
    clearTimeout(timer);
    last = undefined;
  }
  return {
    clear,
    get: (revision: object) =>
      last?.revision === revision ? last.pages : undefined,
    save(revision: object, pages: Sheet[]) {
      clear();
      if (!fits(pages)) return;
      last = { revision, pages };
      timer = setTimeout(clear, 5000);
    },
  };
}

const caches = new WeakMap<Editor, ReturnType<typeof previewCache>>();
export function cacheFor(editor: Editor) {
  let cache = caches.get(editor);
  if (!cache) {
    cache = previewCache();
    caches.set(editor, cache);
    editor.on("update", cache.clear);
    editor.on("destroy", cache.clear);
  }
  return cache;
}
