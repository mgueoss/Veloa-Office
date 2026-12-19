import { useState } from "react";
import { type Editor, useEditorState } from "@tiptap/react";
import { Table2 } from "lucide-react";
import { Modal } from "../ui";
export function Tables({ editor: e }: { editor: Editor }) {
  const [open, show] = useState(false),
    [rows, setRows] = useState(3),
    [cols, setCols] = useState(3),
    [header, setHeader] = useState(true);
  const inside = useEditorState({
    editor: e,
    selector: ({ editor }) => editor.isActive("table"),
  });
  const chain = () => e.chain().focus();
  const close = () => show(false);
  function change(fn: () => unknown, ask = false) {
    if (!ask || confirm("Remover e excluir o conteúdo selecionado?")) {
      close();
      fn();
    }
  }
  return (
    <>
      <button
        title="Tabela"
        aria-label="Tabela"
        aria-pressed={inside}
        onMouseDown={(ev) => ev.preventDefault()}
        onClick={() => show(true)}
      >
        <Table2 />
      </button>
      {open && (
        <Modal
          title={inside ? "Editar tabela" : "Inserir tabela"}
          close={close}
        >
          {inside ? (
            <div className="page-form">
              <button onClick={() => change(() => chain().addRowAfter().run())}>
                Inserir linha
              </button>
              <button
                onClick={() => change(() => chain().addColumnAfter().run())}
              >
                Inserir coluna
              </button>
              <button
                onClick={() => change(() => chain().deleteRow().run(), true)}
              >
                Excluir linha
              </button>
              <button
                onClick={() => change(() => chain().deleteColumn().run(), true)}
              >
                Excluir coluna
              </button>
              <button
                onClick={() => change(() => chain().toggleHeaderRow().run())}
              >
                Alternar cabeçalho
              </button>
              <button
                onClick={() => change(() => chain().deleteTable().run(), true)}
              >
                Excluir tabela
              </button>
            </div>
          ) : (
            <div className="page-form">
              <label>
                Linhas
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={rows || ""}
                  onChange={(ev) => setRows(Number(ev.target.value))}
                />
              </label>
              <label>
                Colunas
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={cols || ""}
                  onChange={(ev) => setCols(Number(ev.target.value))}
                />
              </label>
              <label className="wide">
                <input
                  type="checkbox"
                  checked={header}
                  onChange={() => setHeader(!header)}
                />{" "}
                Primeira linha como cabeçalho
              </label>
            </div>
          )}
          <footer>
            <button onClick={close}>Cancelar</button>
            {!inside && (
              <button
                className="primary"
                disabled={
                  !Number.isInteger(rows) ||
                  rows < 1 ||
                  rows > 30 ||
                  !Number.isInteger(cols) ||
                  cols < 1 ||
                  cols > 20
                }
                onClick={() =>
                  change(() =>
                    chain()
                      .insertTable({ rows, cols, withHeaderRow: header })
                      .run(),
                  )
                }
              >
                Inserir tabela
              </button>
            )}
          </footer>
        </Modal>
      )}
    </>
  );
}
