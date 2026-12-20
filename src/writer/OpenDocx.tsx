import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { FolderOpen } from "lucide-react";
import { Modal } from "../ui";
import { create } from "../storage";
import type { importDocx } from "./importDocx";
type Result = Awaited<ReturnType<typeof importDocx>>;
export default function OpenDocx({
  parent = null,
  flush,
}: {
  parent?: string | null;
  flush?: () => Promise<boolean>;
}) {
  const input = useRef<HTMLInputElement>(null),
    worker = useRef<Worker | null>(null);
  const [message, set] = useState(""),
    [result, ready] = useState<Result>(),
    [busy, lock] = useState(false);
  const go = useNavigate();
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "o" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        input.current?.click();
      }
    };
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      worker.current?.terminate();
    };
  }, []);
  function close() {
    if (!busy) {
      worker.current?.terminate();
      worker.current = null;
      ready(undefined);
      set("");
    }
  }
  function load(file: File) {
    if (!/\.docx$/i.test(file.name) || file.size > 25 * 1024 * 1024) {
      set("Escolha um DOCX de até 25 MiB.");
      return;
    }
    set("Verificando o arquivo…");
    const task = new Worker(new URL("./docx.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.current = task;
    function stop() {
      task.terminate();
      clearTimeout(timer);
    }
    function fail() {
      stop();
      if (worker.current === task)
        set(
          "Não foi possível abrir o DOCX. Arquivo inválido, inseguro ou com recursos incompatíveis.",
        );
    }
    const timer = setTimeout(fail, 30000);
    task.onerror = fail;
    task.onmessage = async ({ data }: { data: Result | null }) => {
      stop();
      try {
        if (!data) return fail();
        (await import("../schema")).checkDoc(data.data);
        if (worker.current !== task) return;
        ready(data);
        set(
          file.name.slice(0, -5).trim().slice(0, 240) || "Documento importado",
        );
      } catch {
        fail();
      }
    };
    task.postMessage(file);
  }
  async function save() {
    if (!result || busy) return;
    lock(true);
    try {
      if (flush && !(await flush())) throw Error();
      for (const [hash, bytes] of result.media) {
        const { stageImage } = await import("../storageImage");
        if ((await stageImage(new File([bytes], "imagem"))).id !== hash)
          throw Error();
      }
      const id = await create("doc", parent, message + " (cópia)", result.data);
      go("/docs/" + id);
    } catch {
      ready(undefined);
      set(
        "Não foi possível salvar. Verifique a gravação do documento atual e o espaço disponível.",
      );
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <input
        type="file"
        hidden
        ref={input}
        accept=".docx"
        aria-label="Selecionar DOCX"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) load(f);
        }}
      />
      <button
        title="Abrir DOCX (Ctrl+O)"
        aria-label="Abrir DOCX"
        onClick={() => input.current?.click()}
      >
        <FolderOpen />
        {!flush && "Abrir DOCX"}
      </button>
      {message && (
        <Modal title="Abrir DOCX" close={close}>
          <p role="status" style={{ overflowWrap: "anywhere" }}>
            {message}
          </p>
          {result && (
            <>
              <p>
                O original será preservado. A cópia usa os estilos do Writer.
              </p>
              {result.warnings.map((s) => (
                <p key={s}>{s}</p>
              ))}
            </>
          )}
          <footer>
            <button disabled={busy} onClick={close}>
              Cancelar
            </button>
            {result && (
              <button className="primary" disabled={busy} onClick={save}>
                Importar cópia
              </button>
            )}
          </footer>
        </Modal>
      )}
    </>
  );
}
