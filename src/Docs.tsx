import { ids } from "./writer/assets";
import { Setup, Preview } from "./writer/Pages";
import OpenDocx from "./writer/OpenDocx";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useBlocker, useLocation } from "react-router-dom";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import DOMPurify from "dompurify";
import {
  ArrowLeft,
  Download,
  Printer,
  Settings2,
  FileText,
  CheckCheck,
  FileCode2,
} from "lucide-react";
import { extensions, checkDoc } from "./schema";
import { untitled, type Snapshot, Conflict } from "./store";
import {
  storage,
  native,
  save,
  create,
  office,
  StorageError,
  type Draft,
} from "./storage";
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
export default function Writer({
  initial,
  recovered,
}: {
  initial: Snapshot;
  recovered?: Draft;
}) {
  const ref = useRef(initial),
    title = useRef<HTMLInputElement>(null),
    bypass = useRef(false);
  const [setup, configure] = useState(false),
    [preview, view] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState("");
  const [status, report] = useState<"saved" | "saving" | Error>("saved"),
    [popup, show] = useState(false),
    [copying, wait] = useState(false),
    [copyError, warn] = useState(false);
  const go = useNavigate(),
    loc = useLocation();
  const name = () => title.current?.value.trim() || untitled;
  const editor = useEditor({
    extensions,
    content: recovered?.data ?? initial.content.data,
    enableContentCheck: true,
    autofocus: false,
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
            "s",
            "ul",
            "ol",
            "li",
            "br",
          ],
          ALLOWED_ATTR: ["data-veloa"],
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
  useEffect(() => {
    if (editor && document.activeElement === document.body) {
      editor.commands.setTextSelection(editor.state.doc.content.size - 1);
      editor.view.focus();
    }
  }, [editor]);
  useEffect(() => {
    if (!editor) return;
    const print = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "p")
        return;
      event.preventDefault();
      if (event.repeat || document.querySelector("dialog[open]")) return;
      if (!preview) view(true);
      else if (document.querySelector(".preview .sheet")) window.print();
    };
    window.addEventListener("keydown", print, true);
    return () => window.removeEventListener("keydown", print, true);
  }, [editor, preview]);
  useEffect(() => {
    if (!editor || !native) return;
    if (recovered) queue.changed();
    let draftTimer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      if (draftTimer) return;
      draftTimer = setTimeout(() => {
        draftTimer = undefined;
        if (queue.pending && !editor.isDestroyed)
          void storage
            .draft(ref.current, name(), editor.getJSON())
            .catch(() => void queue.flush());
      }, 250);
    };
    editor.on("update", schedule);
    const input = title.current;
    input?.addEventListener("input", schedule);
    const key = async (e: KeyboardEvent) => {
      if (!e.ctrlKey || document.querySelector("dialog[open]")) return;
      const k = e.key.toLowerCase();
      if (!["s", "n", "k"].includes(k)) return;
      e.preventDefault();
      if (!(await queue.flush())) return;
      if (k === "n") {
        try {
          go("/docs/" + (await create("doc", null)));
        } catch {
          alert("Falha ao criar documento.");
        }
      }
      if (k === "k") go("/home", { state: { search: true } });
    };
    window.addEventListener("keydown", key, true);
    const unlisten = import("@tauri-apps/api/window").then(
      ({ getCurrentWindow }) =>
        getCurrentWindow().onCloseRequested(async (event) => {
          event.preventDefault();
          if (await queue.flush()) await getCurrentWindow().destroy();
        }),
    );
    return () => {
      clearTimeout(draftTimer);
      editor.off("update", schedule);
      input?.removeEventListener("input", schedule);
      window.removeEventListener("keydown", key, true);
      void unlisten.then((stop) => stop());
    };
  }, [editor, queue, go, recovered]);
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
  async function exportWriter(pdf: boolean) {
    if (!editor || exporting) return;
    setExporting(true);
    setExportMessage("Preparando arquivo…");
    try {
      const snapshot = verified(editor);
      const target = filename(name()) + (pdf ? ".pdf" : ".docx");
      const blob = pdf
        ? await (await import("./writer/pdf")).renderPdf(snapshot)
        : (await import("./writer/docx")).renderDocx(
            snapshot,
            await (await import("./storageImage")).resolveImages(snapshot),
          );
      if (!native) {
        download(target, blob);
        show(false);
        return;
      }
      if (blob.size > 64 * 1024 * 1024) throw Error("Arquivo acima de 64 MiB.");
      const encoded = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
      });
      const saved = await office<boolean>({
        kind: "saveWriter",
        filename: target,
        encoded,
        pdf,
      });
      setExportMessage(saved ? "Arquivo salvo." : "Exportação cancelada.");
    } catch (error) {
      setExportMessage(
        error instanceof Error ? error.message : "Falha na exportação.",
      );
    } finally {
      setExporting(false);
    }
  }
  async function output(html: boolean) {
    if (!editor) return;
    if (
      ids(editor.getJSON()).length &&
      !confirm("Este formato omite as imagens. Continuar?")
    )
      return;
    const escaped = document.createElement("span");
    escaped.textContent = name();
    const content = html
      ? `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>` +
        escaped.innerHTML +
        "</title><body>" +
        DOMPurify.sanitize(editor.getHTML(), {
          ALLOWED_TAGS: [
            "span",
            "table",
            "tr",
            "th",
            "td",
            "tbody",
            "colgroup",
            "col",
            "p",
            "h1",
            "h2",
            "h3",
            "strong",
            "em",
            "u",
            "s",
            "ul",
            "ol",
            "li",
            "br",
          ],
          ALLOW_DATA_ATTR: false,
          ALLOWED_ATTR: ["style", "start", "type"],
        }) +
        "</body></html>"
      : editor.getText({ blockSeparator: "\n" });
    if (native) {
      try {
        await office({
          kind: "export",
          filename: filename(name()) + (html ? ".html" : ".txt"),
          html,
          text: content,
        });
      } catch {
        alert("Falha na exportação. Confira a extensão e a pasta de destino.");
        return;
      }
    } else
      download(
        filename(name()) + (html ? ".html" : ".txt"),
        new Blob([content], {
          type: html ? "text/html;charset=utf-8" : "text/plain;charset=utf-8",
        }),
      );
    show(false);
  }
  return (
    <>
      {" "}
      {setup && <Setup editor={editor} close={() => configure(false)} />}{" "}
      {preview && (
        <Preview
          editor={editor}
          close={() => {
            view(false);
            requestAnimationFrame(() => {
              if (!editor.isDestroyed) editor.view.focus();
            });
          }}
        />
      )}{" "}
      <div
        className="writer"
        inert={preview}
        style={preview ? { display: "none" } : undefined}
      >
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
            defaultValue={recovered?.name ?? initial.name}
            onChange={() => queue.changed()}
            onKeyDown={(e) => {
              if (e.key === "Enter") editor.commands.focus();
            }}
            onBlur={(e) => {
              e.target.value = name();
            }}
          />
          <button
            title="Configurar página"
            aria-label="Configurar página"
            onClick={() => configure(true)}
          >
            <Settings2 />
          </button>
          <OpenDocx flush={() => queue.flush()} />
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
            onClick={() => view(true)}
          >
            <Printer />
          </button>
          <button
            className="primary"
            aria-label="Exportar"
            onClick={() => {
              setExportMessage("");
              show(true);
            }}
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
                : status instanceof StorageError
                  ? status.message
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
                    confirm(
                      "Descartar alterações locais e abrir a versão salva?",
                    )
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
          <Modal
            title="Exportar documento"
            close={() => {
              if (!exporting) show(false);
            }}
          >
            <fieldset className="options" disabled={exporting}>
              <button onClick={() => exportWriter(false)}>
                <FileText />
                Documento Word (.docx)
              </button>
              <button onClick={() => exportWriter(true)}>
                <Download />
                PDF com texto selecionável (.pdf)
              </button>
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
                  view(true);
                }}
              >
                <Printer />
                Imprimir ou salvar como PDF
              </button>
            </fieldset>
            <p>
              O DOCX usa a paleta de destaque do Word. Fontes ausentes no
              destino podem ser substituídas. Guarde um backup.
            </p>
            <p role="status">{exportMessage}</p>
          </Modal>
        )}
      </div>
    </>
  );
}
