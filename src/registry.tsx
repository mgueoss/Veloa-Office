import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { openDoc, type Snapshot } from "./store";
const loadDocs = () => import("./Docs");

// Antecipar o carregamento apenas quando houver intenção de abrir o editor.
export function prepareDocs() {
  void loadDocs().catch(() => undefined);
}
export function Docs({ id }: { id: string }) {
  const [doc, set] = useState<{
      Writer: typeof import("./Docs").default;
      initial: Snapshot;
    }>(),
    [error, fail] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all([loadDocs(), openDoc(id)])
      .then(([module, s]) => {
        module.checkDoc(s.content.data);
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
        Confira a lixeira e as permissões do navegador. Se necessário, recupere
        um backup.
      </p>
      <Link to="/home">Voltar ao início</Link>
    </main>
  ) : doc ? (
    <doc.Writer initial={doc.initial} />
  ) : (
    <main>Carregando…</main>
  );
}
