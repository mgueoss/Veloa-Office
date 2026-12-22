import { useState } from "react";
import { type Editor } from "@tiptap/react";
import { Type } from "lucide-react";
import { Modal } from "../ui";
import { families, highlights, safeLink, spacing, standard } from "./format";

function Formatting({ editor, close }: { editor: Editor; close: () => void }) {
  const attrs = editor.getAttributes("typography");
  const [changes, change] = useState<
    Partial<{
      size: number;
      color: string;
      highlight: string | null;
      family: string;
    }>
  >({});
  const text = {
    size: attrs.size ?? 11,
    color: attrs.color ?? "#191c30",
    family: attrs.family ?? "Roboto",
    ...changes,
    highlight:
      changes.highlight === undefined
        ? (attrs.highlight ?? "")
        : (changes.highlight ?? ""),
  };
  const [paragraph, setParagraph] = useState<typeof standard>(
    editor.state.selection.$from.parent.attrs.spacing ?? standard,
  );
  const [paragraphChanged, setParagraphChanged] = useState(false);
  const original: string = editor.getAttributes("writerLink").href ?? "";
  const [href, setHref] = useState(original);
  const canLink = !!original || !editor.state.selection.empty;
  const invalid = !!href && !safeLink(href);
  function apply() {
    if (editor.view.composing) return;
    const chain = editor.chain().focus();
    if (paragraphChanged) {
      chain
        .updateAttributes("paragraph", { spacing: paragraph })
        .updateAttributes("heading", { spacing: paragraph });
    }
    if (Object.keys(changes).length) chain.setMark("typography", changes);
    if (href !== original) {
      if (editor.state.selection.empty) chain.extendMarkRange("writerLink");
      if (href) chain.setMark("writerLink", { href });
      else chain.unsetMark("writerLink");
    }
    chain.run();
    close();
  }
  return (
    <Modal title="Texto e parágrafo" close={close}>
      <div className="page-form">
        <label>
          Fonte
          <select
            data-focus
            value={text.family}
            onChange={(e) => {
              change({ ...changes, family: e.target.value });
            }}
          >
            {families.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        <label>
          Tamanho em pontos
          <input
            type="number"
            min="6"
            max="96"
            value={text.size || ""}
            onChange={(e) => {
              change({ ...changes, size: Number(e.target.value) });
            }}
          />
        </label>
        <label>
          Cor do texto
          <input
            type="color"
            value={text.color}
            onChange={(e) => {
              change({ ...changes, color: e.target.value });
            }}
          />
        </label>
        <label>
          Destaque
          <select
            value={text.highlight}
            onChange={(e) => {
              change({ ...changes, highlight: e.target.value || null });
            }}
          >
            <option value="">Sem destaque</option>
            {highlights.map((h, i) => (
              <option key={h} value={h}>
                {["Amarelo", "Verde", "Azul", "Rosa"][i]}
              </option>
            ))}
          </select>
        </label>
        {(["line", "indent", "before", "after"] as const).map((key, i) => (
          <label key={key}>
            {
              [
                "Entrelinhas (%)",
                "Recuo esquerdo (pt)",
                "Antes (pt)",
                "Depois (pt)",
              ][i]
            }
            <input
              type="number"
              min={i === 0 ? 100 : 0}
              max={[300, 120, 72, 72][i]}
              value={Number.isNaN(paragraph[key]) ? "" : paragraph[key]}
              onChange={(e) => {
                setParagraph({ ...paragraph, [key]: e.target.valueAsNumber });
                setParagraphChanged(true);
              }}
            />
          </label>
        ))}
        <label className="wide">
          Link
          <input
            disabled={!canLink}
            value={href}
            aria-invalid={invalid}
            maxLength={2048}
            placeholder={
              canLink
                ? "https://exemplo.com"
                : "Selecione o texto para criar um link"
            }
            onChange={(e) => setHref(e.target.value)}
          />
        </label>
        {invalid && (
          <p role="alert">
            Use https://, http:// ou mailto: com domínio válido, sem
            credenciais.
          </p>
        )}
        {original && (
          <button className="wide" onClick={() => setHref("")}>
            Remover link
          </button>
        )}
      </div>
      <footer>
        <button onClick={close}>Cancelar</button>
        <button
          className="primary"
          disabled={
            invalid ||
            !spacing.safeParse(paragraph).success ||
            !Number.isInteger(text.size) ||
            text.size < 6 ||
            text.size > 96
          }
          onClick={apply}
        >
          Aplicar
        </button>
      </footer>
    </Modal>
  );
}
export function Typography({ editor }: { editor: Editor }) {
  const [open, show] = useState(false);
  return (
    <>
      <button
        title="Fonte, tamanho e cor, parágrafo e link"
        aria-label="Tamanho e cor, fonte, parágrafo e link"
        aria-haspopup="dialog"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (!editor.view.composing) show(true);
        }}
      >
        <Type />
      </button>
      {open && <Formatting editor={editor} close={() => show(false)} />}
    </>
  );
}
