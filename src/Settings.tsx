import { useState } from "react";
import { Sun, Moon, Monitor, Download, Upload } from "lucide-react";
import { db, type Prefs } from "./store";
import { dateText, errorText, Modal } from "./ui";
import type { Backup } from "./backup";
import { download } from "./download";
export default function Settings({ prefs }: { prefs: Prefs }) {
  const [pending, set] = useState<Backup>(),
    [busy, wait] = useState(false),
    [msg, say] = useState("");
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
      const { snapshot, validate, limit } = await import("./backup");
      const b = await snapshot();
      const blob = new Blob([JSON.stringify(b)], { type: "application/json" });
      if (blob.size > limit)
        say(
          "Backup acima de 16 MiB. A restauração excede o limite desta versão.",
        );
      else
        try {
          validate(b);
        } catch {
          say(
            "Dados fora dos limites de restauração. Preserve o arquivo e os originais.",
          );
        }
      download(b.createdAt.slice(0, 10) + ".veloa-backup.json", blob);
    });
  }
  function load(file: File) {
    void run(async () => {
      const worker = new Worker(
        new URL("./validate.worker.ts", import.meta.url),
        { type: "module" },
      );
      try {
        const result = await new Promise<Backup | null>((resolve) => {
          worker.onmessage = (e) => resolve(e.data);
          worker.onerror = () => resolve(null);
          worker.postMessage(file);
        });
        if (!result)
          throw Error(
            "Backup inválido, incompatível ou acima de 16 MiB. Nada foi alterado.",
          );
        set(result);
      } finally {
        worker.terminate();
      }
    });
  }
  const status = <p role="status">{busy ? "Processando…" : msg}</p>;
  return (
    <div className="settings">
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
                  await db.settings.put({ ...prefs, theme }, "prefs");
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
          Seus arquivos ficam apenas neste perfil do navegador. Limpar os dados
          do site pode apagá-los. Guarde cópias em um local seguro. O backup
          inclui a lixeira e as preferências e não é criptografado.
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="primary" disabled={busy} onClick={exportAll}>
            <Download />
            Exportar backup
          </button>
          <button
            disabled={busy}
            className="bordered"
            onClick={() => document.getElementById("import")?.click()}
          >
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
          {navigator.storage?.persist && (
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
      <p>Veloa Office · 0.1.0 Foundation · VeloaLabs</p>
      {pending && (
        <Modal title="Substituir todos os dados?" close={() => set(undefined)}>
          <p>
            Backup de {dateText(pending.createdAt)} com{" "}
            {pending.data.nodes.length} itens. Esta ação substituirá arquivos,
            lixeira e preferências atuais sem opção de desfazer. Feche os outros
            editores antes de continuar.
          </p>
          {status}
          <button disabled={busy} onClick={exportAll}>
            Exportar backup atual
          </button>
          <footer>
            <button onClick={() => set(undefined)}>Cancelar</button>
            <button
              className="danger"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await (await import("./backup")).replace(pending);
                  set(undefined);
                  say("Backup restaurado.");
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
