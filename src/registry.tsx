import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { type Snapshot } from "./store";
import { openDoc, storage, type Draft } from "./storage";
import { Modal, dateText } from "./ui";
const loadDocs = () => import("./Docs");

// Antecipar o carregamento apenas quando houver intenção de abrir o editor.
export function prepareDocs() {
  void loadDocs().catch(() => undefined);
}
export function Docs({ id }: { id: string }) {
  const [doc, set] = useState<{
      Writer: typeof import("./Docs").default;
      initial: Snapshot & { draft?: Draft };
      recovered?: Draft;
    }>(),
    [error, fail] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all([loadDocs(), openDoc(id)])
      .then(([module, s]) => {
        module.checkDoc(s.content.data);
        if (s.draft) module.checkDoc(s.draft.data);
        if (live) set({ Writer: module.default, initial: s });
      })
      .catch(() => fail(true));
    return () => {
      live = false;
    };
  }, [id]);
  return error ? (
    <main>
      <h1>Documento indisponível</h1>
      <p>
        Confira a lixeira e as permissões de armazenamento. Se necessário,
        recupere um backup.
      </p>
      <Link to="/home">Voltar ao início</Link>
    </main>
  ) : doc ? (
    doc.initial.draft ? (
      <Modal
        title="Rascunho encontrado"
        close={() => (location.hash = "/home")}
      >
        <p>
          Rascunho de {dateText(doc.initial.draft.updatedAt)} · revisão{" "}
          {doc.initial.draft.revision}. Última gravação confirmada em{" "}
          {dateText(doc.initial.content.updatedAt)}.
        </p>
        <button onClick={() => (location.hash = "/home")}>Voltar</button>
        <footer>
          <button
            onClick={async () => {
              if (confirm("Descartar o rascunho e abrir a revisão salva?")) {
                try {
                  await storage.discard(id);
                  set({
                    ...doc,
                    initial: { ...doc.initial, draft: undefined },
                  });
                } catch {
                  fail(true);
                }
              }
            }}
          >
            Descartar
          </button>
          <button
            className="primary"
            onClick={() =>
              set({
                ...doc,
                recovered: doc.initial.draft,
                initial: { ...doc.initial, draft: undefined },
              })
            }
          >
            Recuperar
          </button>
        </footer>
      </Modal>
    ) : (
      <doc.Writer initial={doc.initial} recovered={doc.recovered} />
    )
  ) : (
    <main>Carregando…</main>
  );
}
