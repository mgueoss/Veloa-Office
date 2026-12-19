import { useEffect, useRef, useState } from "react";
import { useNavigate, useBlocker, useLocation } from "react-router-dom";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import DOMPurify from "dompurify";
import {
  ArrowLeft,
  Download,
  Printer,
  FileText,
  CheckCheck,
  FileCode2,
} from "lucide-react";
import { extensions, checkDoc } from "./schema";
import { untitled, save, create, type Snapshot, Conflict } from "./store";
import { download, filename } from "./download";
import { Modal } from "./ui";
import { Autosave } from "./autosave";
import Toolbar from "./Toolbar";
export { checkDoc };
class InvalidContent extends Error {}
function verified(editor: Editor) {
  const data = editor.getJSON();
  try {
    checkDoc(data);
  } catch {
    throw new InvalidContent();
  }
  return data;
}
function Counter({ editor }: { editor: Editor }) {
  const [text, set] = useState(() => editor.getText({ blockSeparator: "\n" }));
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(t);
      t = setTimeout(() => set(editor.getText({ blockSeparator: "\n" })), 180);
    };
    editor.on("update", update);
    return () => {
      editor.off("update", update);
      clearTimeout(t);
    };
  }, [editor]);
  const words = text.match(/\S+/gu)?.length ?? 0;
  return (
    <span>
      {words} {words === 1 ? "palavra" : "palavras"} · {Array.from(text).length}{" "}
      caracteres
    </span>
  );
}
export default function Writer({ initial }: { initial: Snapshot }) {
  const ref = useRef(initial),
    title = useRef<HTMLInputElement>(null),
    bypass = useRef(false);
  const [status, report] = useState<"saved" | "saving" | Error>("saved"),
    [popup, show] = useState(false),
    [copying, wait] = useState(false),
    [copyError, warn] = useState(false);
  const go = useNavigate(),
    loc = useLocation();
  const name = () => title.current?.value.trim() || untitled;
  const editor = useEditor({
    extensions,
    content: initial.content.data,
    enableContentCheck: true,
    autofocus: "end",
    shouldRerenderOnTransaction: false,
    editorProps: {
      transformPastedHTML: (html) =>
        DOMPurify.sanitize(html, {
          ALLOWED_TAGS: [
            "p",
            "div",
            "span",
            "h1",
            "h2",
            "h3",
            "strong",
            "b",
            "em",
            "i",
            "u",
            "ul",
            "ol",
            "li",
            "br",
          ],
          ALLOWED_ATTR: [],
        }),
      attributes: {
        "aria-label": "Conteúdo do documento",
        role: "textbox",
        "aria-multiline": "true",
        spellcheck: "true",
      },
    },
    onUpdate: () => queue.changed(),
  });
  const [queue] = useState(
    () =>
      new Autosave(async () => {
        if (!editor) throw Error();
        ref.current = await save(ref.current, name(), verified(editor));
      }, report),
  );
  const blocker = useBlocker(() => !bypass.current && queue.pending);
  useEffect(() => {
    if (blocker.state !== "blocked") return;
    let live = true;
    queue.flush().then((ok) => {
      if (live) {
        if (ok) blocker.proceed();
        else blocker.reset();
      }
    });
    return () => {
      live = false;
    };
  }, [blocker, queue]);
  useEffect(() => {
    function unload(e: BeforeUnloadEvent) {
      if (!bypass.current && queue.pending) {
        e.preventDefault();
        e.returnValue = true;
        void queue.flush();
      }
    }
    const hide = () => {
      if (document.hidden) void queue.flush();
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [queue]);
  if (!editor) return null;
  async function copy() {
    if (!editor) return;
    wait(true);
    editor.setEditable(false, false);
    try {
      const id = await create(
        "doc",
        null,
        "Cópia de " + name().slice(0, 245),
        verified(editor),
      );
      bypass.current = true;
      go("/docs/" + id, { replace: true });
    } catch {
      editor.setEditable(true, false);
      warn(true);
      wait(false);
    }
  }
  function output(html: boolean) {
    if (!editor) return;
    const escaped = document.createElement("span");
    escaped.textContent = name();
    const content = html
      ? '<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>' +
        escaped.innerHTML +
        "</title><body>" +
        DOMPurify.sanitize(editor.getHTML(), {
          ALLOWED_TAGS: [
            "p",
            "h1",
            "h2",
            "h3",
            "strong",
            "em",
            "u",
            "ul",
            "ol",
            "li",
            "br",
          ],
          ALLOWED_ATTR: ["style", "start", "type"],
        }) +
        "</body></html>"
      : editor.getText({ blockSeparator: "\n" });
    download(
      filename(name()) + (html ? ".html" : ".txt"),
      new Blob([content], {
        type: html ? "text/html;charset=utf-8" : "text/plain;charset=utf-8",
      }),
    );
    show(false);
  }
  return (
    <div className="writer">
      <header>
        <button
          aria-label="Voltar"
          title="Voltar"
          onClick={() => go(loc.state?.from ?? "/home")}
        >
          <ArrowLeft />
        </button>
        <span className="docIcon">
          <FileText />
        </span>
        <input
          readOnly={copying}
          ref={title}
          aria-label="Título do documento"
          maxLength={255}
          defaultValue={initial.name}
          onChange={() => queue.changed()}
          onKeyDown={(e) => {
            if (e.key === "Enter") editor.commands.focus();
          }}
          onBlur={(e) => {
            e.target.value = name();
          }}
        />
        <span className="saved" role="status">
          {status === "saved" ? (
            <>
              <CheckCheck />
              Salvo neste dispositivo
            </>
          ) : status === "saving" ? (
            "Salvando…"
          ) : (
            "Não salvo"
          )}
        </span>
        <button
          title="Imprimir ou salvar como PDF"
          aria-label="Imprimir ou salvar como PDF"
          onClick={() => window.print()}
        >
          <Printer />
        </button>
        <button
          className="primary"
          aria-label="Exportar"
          onClick={() => show(true)}
        >
          <Download />
          <span>Exportar</span>
        </button>
      </header>
      {status instanceof Error && (
        <div role="alert" className="failure">
          {status instanceof Conflict
            ? "Conflito de versões."
            : status instanceof InvalidContent
              ? "Estrutura muito complexa. Simplifique o documento."
              : "Falha ao salvar. Verifique o espaço disponível."}{" "}
          Seu texto está em memória. Exporte uma cópia antes de sair.
          <button onClick={() => queue.flush()}>Tentar novamente</button>
          <button disabled={copying} onClick={copy}>
            Criar cópia
          </button>
          {status instanceof Conflict && (
            <button
              onClick={() => {
                if (
                  confirm("Descartar alterações locais e abrir a versão salva?")
                ) {
                  bypass.current = true;
                  location.reload();
                }
              }}
            >
              Recarregar versão salva
            </button>
          )}
          {copyError && "Falha na cópia. Use Exportar."}
        </div>
      )}
      <Toolbar editor={editor} />
      <div className="canvas">
        <EditorContent editor={editor} className="paper" />
      </div>
      <footer>
        <span>
          <FileText />
          Veloa Docs
        </span>
        <Counter editor={editor} />
      </footer>
      {popup && (
        <Modal title="Exportar documento" close={() => show(false)}>
          <div className="options">
            <button onClick={() => output(false)}>
              <FileText />
              Texto simples (.txt)
            </button>
            <button onClick={() => output(true)}>
              <FileCode2 />
              Página HTML (.html)
            </button>
            <button
              onClick={() => {
                show(false);
                setTimeout(() => window.print(), 100);
              }}
            >
              <Printer />
              Imprimir ou salvar como PDF
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
