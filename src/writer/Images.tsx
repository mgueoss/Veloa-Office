import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { type Editor, useEditorState } from "@tiptap/react";
import { Modal } from "../ui";
import { stageImage } from "../storageImage";
export function Images({ editor: e }: { editor: Editor }) {
  const inside = useEditorState({
    editor: e,
    selector: ({ editor }) =>
      editor.isActive("table") || editor.isActive("listItem"),
  });
  const selected = useEditorState({
    editor: e,
    selector: ({ editor }) =>
      editor.isActive("inlineImage")
        ? "inlineImage"
        : editor.isActive("image")
          ? "image"
          : null,
  });
  const [open, show] = useState(false),
    [file, pick] = useState<File>(),
    [alt, label] = useState(""),
    [width, size] = useState(320),
    [error, report] = useState(""),
    [busy, wait] = useState(false);
  const close = () => {
    if (!busy) show(false);
  };
  async function apply() {
    wait(true);
    try {
      if (selected)
        e.chain().focus().updateAttributes(selected, { width, alt }).run();
      else if (file) {
        const { id } = await stageImage(file);
        if (e.isDestroyed) return;
        if (
          !e
            .chain()
            .focus()
            .insertContent({
              type: "inlineImage",
              attrs: { assetId: id, width, alt },
            })
            .run()
        )
          throw Error();
      }
      show(false);
    } catch {
      report(
        "Não foi possível inserir a imagem. Use PNG ou JPEG de até 8 MiB e 20 MP.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button
        title="Imagem"
        aria-label="Imagem"
        disabled={inside}
        onMouseDown={(ev) => ev.preventDefault()}
        onClick={() => {
          const a = e.getAttributes(selected ?? "inlineImage");
          label(a.alt ?? "");
          size(a.width ?? 320);
          pick(undefined);
          report("");
          show(true);
        }}
      >
        <ImagePlus />
      </button>
      {open && (
        <Modal
          title={selected ? "Editar imagem" : "Inserir imagem"}
          close={close}
        >
          <fieldset disabled={busy} className="page-form">
            {!selected && (
              <input
                className="wide"
                aria-label="Arquivo de imagem"
                type="file"
                accept="image/png,image/jpeg"
                onChange={(ev) => pick(ev.target.files?.[0])}
              />
            )}
            <label className="wide">
              Texto alternativo
              <input
                maxLength={512}
                value={alt}
                onChange={(ev) => label(ev.target.value)}
              />
            </label>
            <label className="wide">
              Largura em pixels
              <input
                type="number"
                min={1}
                max={2000}
                value={width || ""}
                onChange={(ev) => size(Number(ev.target.value))}
              />
            </label>
            <p>
              A altura acompanha a largura. Na impressão, a imagem cabe na área
              útil.
            </p>
            {error && <p role="alert">{error}</p>}
          </fieldset>
          <footer>
            <button disabled={busy} onClick={close}>
              Cancelar
            </button>
            <button
              className="primary"
              disabled={
                busy ||
                (!selected && !file) ||
                !Number.isInteger(width) ||
                width < 1 ||
                width > 2000
              }
              onClick={apply}
            >
              Aplicar
            </button>
          </footer>
        </Modal>
      )}
    </>
  );
}
