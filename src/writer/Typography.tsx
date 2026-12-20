import { useState } from "react";
import { type Editor } from "@tiptap/react";
import { Type } from "lucide-react";
import { Modal } from "../ui";
export function Typography({ editor }: { editor: Editor }) {
  const [open, show] = useState(false),
    [size, setSize] = useState(11),
    [color, setColor] = useState("#191c30");
  return (
    <>
      <button
        title="Tamanho e cor"
        aria-label="Tamanho e cor"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          const attrs = editor.getAttributes("typography");
          setSize(attrs.size ?? 11);
          setColor(attrs.color ?? "#191c30");
          show(true);
        }}
      >
        <Type />
      </button>
      {open && (
        <Modal title="Tamanho e cor" close={() => show(false)}>
          <div className="page-form">
            <label>
              Tamanho em pontos
              <input
                type="number"
                min="6"
                max="96"
                value={size || ""}
                onChange={(e) => setSize(Number(e.target.value))}
              />
            </label>
            <label>
              Cor do texto
              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </label>
          </div>
          <footer>
            <button onClick={() => show(false)}>Cancelar</button>
            <button
              className="primary"
              disabled={!Number.isInteger(size) || size < 6 || size > 96}
              onClick={() => {
                show(false);
                editor
                  .chain()
                  .focus()
                  .setMark("typography", { size, color })
                  .run();
              }}
            >
              Aplicar
            </button>
          </footer>
        </Modal>
      )}
    </>
  );
}
