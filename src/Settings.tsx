import { useState, useEffect } from "react";
import { Sun, Moon, Monitor, Download, Upload } from "lucide-react";
import { type Prefs } from "./store";
import { dateText, errorText, Modal } from "./ui";
import { useLocation } from "react-router-dom";
import { storage, native, office, refresh } from "./storage";
import type { Backup } from "./backup";
import { download } from "./download";
export default function Settings({ prefs }: { prefs: Prefs }) {
  const { key, search } = useLocation();
  const [token, stage] = useState<string>(),
    [source, origin] = useState("Web ou Electron");
  const [pending, set] = useState<Backup>(),
    [busy, wait] = useState(false),
    [msg, say] = useState("");
  useEffect(
    () => () => {
      if (native && token)
        void office({ kind: "cancel", token }).catch(() => {});
    },
    [token],
  );
  function cancel() {
    if (busy) return;
    set(undefined);
    stage(undefined);
  }
  async function run(fn: () => Promise<void>) {
    wait(true);
    say("");
    try {
      await fn();
    } catch (e) {
      say(errorText(e));
    } finally {
      wait(false);
    }
  }
  function exportAll() {
    void run(async () => {
      if (native) {
        await office({ kind: "backup" });
        return;
      }
      const { snapshot, checked, limit } = await import("./backup");
      const b = await snapshot();
      const blob = new Blob([JSON.stringify(b)], { type: "application/json" });
      if (blob.size > limit)
        throw Error(
          "Backup acima de 64 MiB. Exporte os documentos individualmente.",
        );
      try {
        await checked(b);
      } catch {
        throw Error(
          "Dados acima dos limites de restauração. Exporte documentos individuais.",
        );
      }
      download(b.createdAt.slice(0, 10) + ".veloa-backup.json", blob);
    });
  }
  function load(file?: File) {
    void run(async () => {
      if (
        file &&
        ((native && !file.name.toLowerCase().endsWith(".json")) ||
          file.size > 64 * 1024 * 1024)
      )
        throw Error("Selecione um backup .json de até 64 MiB.");
      let input: Blob | undefined = file;
      if (native) {
        const selection = await office<{ token: string; text: string } | null>(
          file
            ? { kind: "dropBackup", text: await file.text() }
            : { kind: "pick" },
        );
        if (!selection) return;
        stage(selection.token);
        input = new Blob([selection.text]);
      }
      if (!input) return;
      const worker = new Worker(
        new URL("./validate.worker.ts", import.meta.url),
        { type: "module" },
      );
      try {
        const result = await new Promise<Backup | null>((resolve) => {
          worker.onmessage = (e) => resolve(e.data);
          worker.onerror = () => resolve(null);
          worker.postMessage(input);
        });
        if (!result)
          throw Error(
            "Backup inválido, incompatível ou acima de 64 MiB. Nada foi alterado.",
          );
        set(result);
      } catch (error) {
        stage(undefined);
        throw error;
      } finally {
        worker.terminate();
      }
    });
  }
  function pick() {
    if (native) load();
    else document.getElementById("import")?.click();
  }
  useEffect(() => {
    if (search === "?import=1") pick();
  }, [key, search]);
  const status = <p role="status">{busy ? "Processando…" : msg}</p>;
  return (
    <div
      className="settings"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (!busy && !pending && e.dataTransfer.files.length === 1)
          load(e.dataTransfer.files[0]);
      }}
    >
      <section>
        <h2>Aparência</h2>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["light", "Claro", Sun],
              ["dark", "Escuro", Moon],
              ["system", "Sistema", Monitor],
            ] as const
          ).map(([theme, label, Icon]) => (
            <button
              key={theme}
              className="bordered"
              aria-pressed={prefs.theme === theme}
              onClick={() =>
                run(async () => {
                  await storage.setPreferences({ ...prefs, theme });
                })
              }
            >
              <Icon />
              {label}
            </button>
          ))}
        </div>
      </section>
      <section>
        <h2>Dados neste dispositivo</h2>
        <p>
          {native
            ? "O Veloa usa SQLite neste computador. Para migrar, exporte o backup JSON no navegador ou no Electron antigo. Você também pode soltar o arquivo aqui."
            : "Seus arquivos ficam apenas neste perfil do navegador. Limpar os dados do site pode apagá-los."}{" "}
          Guarde cópias em um local seguro. O backup inclui a lixeira e as
          preferências e não é criptografado.
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="primary" disabled={busy} onClick={exportAll}>
            <Download />
            Exportar backup
          </button>
          <button disabled={busy} className="bordered" onClick={pick}>
            <Upload />
            Importar backup
          </button>
          <input
            hidden
            id="import"
            type="file"
            accept=".json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) load(f);
              e.target.value = "";
            }}
          />
          {!native && navigator.storage?.persist && (
            <button
              onClick={() =>
                run(async () =>
                  say(
                    (await navigator.storage.persist())
                      ? "Armazenamento persistente autorizado."
                      : "O navegador negou a persistência. Faça backups regulares.",
                  ),
                )
              }
            >
              Solicitar persistência
            </button>
          )}
        </div>
        {!pending && status}
      </section>
      <p>Veloa Office · 0.2.0 {native ? "Native" : "Web"} · VeloaLabs</p>
      {pending && (
        <Modal title="Substituir todos os dados?" close={cancel}>
          <p>
            Backup de {dateText(pending.createdAt)} com{" "}
            {pending.data.nodes.length} itens. Esta ação substituirá arquivos,
            lixeira e preferências atuais. Não haverá mesclagem. Feche os outros
            editores antes de continuar.
          </p>
          <label>
            Origem informada{" "}
            <select value={source} onChange={(e) => origin(e.target.value)}>
              {["Web ou Electron", "Navegador", "Electron 0.1.0", "Native"].map(
                (n) => (
                  <option key={n}>{n}</option>
                ),
              )}
            </select>
          </label>
          <p>
            {source === "Electron 0.1.0" &&
              "Mantenha o aplicativo antigo instalado até conferir a migração. "}
            {source === "Navegador" &&
              "Preserve os dados do site no perfil original. "}
            {pending.data.contents.length} documentos e{" "}
            {pending.data.nodes.length - pending.data.contents.length} pastas.{" "}
            {native &&
              "Uma cópia de segurança será gravada junto ao banco antes da substituição."}
          </p>
          {status}
          <button disabled={busy} onClick={exportAll}>
            Exportar backup atual
          </button>
          <footer>
            <button disabled={busy} onClick={cancel}>
              Cancelar
            </button>
            <button
              className="danger"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  if (native) {
                    const result = await office<{
                      hash: string;
                      backup: string;
                    }>({ kind: "restore", token });
                    refresh();
                    say(
                      "Backup restaurado e conferido. Cópia anterior em " +
                        result.backup +
                        " · SHA-256 " +
                        result.hash,
                    );
                  } else {
                    await (await import("./backup")).replace(pending);
                    say("Backup restaurado.");
                  }
                  set(undefined);
                  stage(undefined);
                })
              }
            >
              Substituir tudo
            </button>
          </footer>
        </Modal>
      )}
    </div>
  );
}
