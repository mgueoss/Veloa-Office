import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { create, change, storage, useStorage, native } from "./storage";
import {
  House,
  Files,
  Clock3,
  Star,
  Trash2,
  Settings2,
  Search,
  Menu,
  Plus,
  ChevronDown,
  Folder,
  FileText,
  Ellipsis,
  ArrowUpRight,
  ChevronRight,
  ArrowUpDown,
  FolderPlus,
  PenLine,
  Copy,
  FolderInput,
  Undo2,
  HardDrive,
  X,
  Settings as Gear,
  ListFilter,
} from "lucide-react";
import {
  index,
  visible,
  parents,
  normalize,
  type Item,
  type Prefs,
} from "./store";
import { Modal, pt, errorText, dateText } from "./ui";
import Settings from "./Settings";
import { prepareDocs } from "./registry";
import Offline from "./Offline";
const nav = {
  home: House,
  files: Files,
  recent: Clock3,
  favorites: Star,
  trash: Trash2,
};
type Action =
  "new" | "folder" | "menu" | "rename" | "delete" | "move" | "drawer";
function Art({ folder = false }: { folder?: boolean }) {
  return (
    <svg aria-hidden="true" className="art" viewBox="0 0 94 80">
      <g transform="rotate(-10 46 42)">
        {folder ? (
          <>
            <path fill="#129d93" d="M13 26q0-6 6-6h18l8 8h28q6 0 6 6v29H13Z" />
            <rect x="20" y="31" height="29" width="53" rx="3" fill="#fff" />
            <path
              fill="#51d1bd"
              d="M13 40h67q4 0 3 5l-4 19q-1 5-6 5H19q-5 0-6-5z"
            />
            <path fill="#2eb8a8" d="M14 65 82 44l-3 20q-1 5-6 5H19q-4 0-5-4" />
          </>
        ) : (
          <>
            <rect x="17" y="14" width="45" height="55" rx="6" fill="#a8bfff" />
            <path
              fill="#3974f4"
              d="M31 8h29l14 15v42q0 6-6 6H31q-6 0-6-6V14q0-6 6-6"
            />
            <path fill="#c9deff" d="M60 8v10q0 5 5 5h9" />
            <path
              d="M36 32h25M36 41h25M36 50h16"
              stroke="white"
              strokeWidth="3.3"
              strokeLinecap="round"
            />
          </>
        )}
      </g>
    </svg>
  );
}
export default function Home({
  section,
  folder,
  prefs,
}: {
  section: string;
  folder?: string;
  prefs: Prefs;
}) {
  const rows = useStorage(storage.list);
  const m = useMemo(() => index(rows ?? []), [rows]);
  const [query, search] = useState(""),
    [sort, order] = useState("default"),
    [filter, select] = useState("all"),
    [action, show] = useState<Action>(),
    [target, pick] = useState<Item>(),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [limit, more] = useState(60);
  const go = useNavigate(),
    loc = useLocation();
  useEffect(() => {
    show(undefined);
    search("");
    order("default");
    select("all");
    more(60);
    if (loc.state?.search)
      document.querySelector<HTMLInputElement>("#search")?.focus();
  }, [loc.key]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (native && e.ctrlKey) {
        if (e.key === "n") {
          e.preventDefault();
          doc();
        }
        if (e.key === "o") {
          e.preventDefault();
          go("/settings?import=1", { state: { picker: true } });
        }
        if (e.key === "p") e.preventDefault();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        document.querySelector<HTMLInputElement>("#search")?.focus();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [folder, query, loc.key]);
  const trash = section === "trash",
    home = section === "home",
    settings = section === "settings",
    q = normalize(query);
  const current = folder ? m.get(folder) : undefined;
  const invalid =
    !Object.hasOwn(pt, section) ||
    (folder &&
      (section !== "files" ||
        !current ||
        current.kind !== "folder" ||
        !visible(current, m)));
  const parentId = q ? null : (current?.id ?? null);
  const title = pt[section as keyof typeof pt];
  const list = useMemo(() => {
    const key =
      sort === "default" && !q && (home || section === "recent")
        ? "lastOpenedAt"
        : "updatedAt";
    return [...m.values()]
      .filter((n) => {
        if (trash ? !n.trashedAt : !visible(n, m)) return false;
        if (filter !== "all" && filter !== n.kind) return false;
        if (q) return normalize(n.name).includes(q);
        if (home || section === "recent") return n.lastOpenedAt;
        if (section === "files") return n.parentId === (folder ?? null);
        return trash || (section === "favorites" && n.favorite);
      })
      .sort((a, b) =>
        sort === "name"
          ? a.name.localeCompare(b.name, "pt-BR", { numeric: true })
          : (b[key] ?? "").localeCompare(a[key] ?? ""),
      );
  }, [m, filter, q, section, folder, sort, home, trash]);
  function close() {
    show(undefined);
  }
  function dialog(a: Action, n?: Item) {
    say("");
    pick(n);
    show(a);
  }
  async function run(fn: () => Promise<string | void>) {
    wait(true);
    say("");
    try {
      const result = await fn();
      close();
      if (result) say(result);
    } catch (e) {
      say(errorText(e));
    } finally {
      wait(false);
    }
  }
  function doc() {
    prepareDocs();
    void run(async () => {
      const id = await create("doc", parentId);
      go("/docs/" + id, { state: { from: loc.pathname } });
    });
  }
  const side = (
    <>
      <div className="brand">
        <img src="./veloa.svg" alt="" />
        Veloa <span>Office</span>
      </div>
      <button className="primary create" onClick={() => dialog("new")}>
        <Plus />
        Criar
        <ChevronDown className="ml-auto" />
      </button>
      <nav>
        {Object.entries(nav).map(([key, Icon]) => (
          <Link
            key={key}
            aria-current={key === section ? "page" : undefined}
            to={"/" + key}
          >
            <Icon />
            {pt[key as keyof typeof pt]}
          </Link>
        ))}
      </nav>
      <div className="mt-auto">
        <Link to="/settings" aria-current={settings ? "page" : undefined}>
          <Gear />
          Configurações
        </Link>
        <div className="local">
          <HardDrive />
          <div>
            Armazenamento local<small>Somente neste dispositivo</small>
          </div>
        </div>
      </div>
    </>
  );
  const notice = msg && (
    <div className="notice" role="status">
      {msg}
      <button aria-label="Dispensar" onClick={() => say("")}>
        <X />
      </button>
    </div>
  );
  return (
    <div className="shell">
      <aside>{side}</aside>
      <div className="workspace">
        <header>
          <button
            className="mobile"
            aria-label="Navegação"
            onClick={() => dialog("drawer")}
          >
            <Menu />
          </button>
          <label className="search">
            <Search />
            <input
              id="search"
              type="search"
              aria-label="Pesquisar arquivos"
              placeholder={
                trash ? "Pesquisar na lixeira" : "Pesquisar arquivos e pastas"
              }
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {!query && <kbd>Ctrl K</kbd>}
          </label>
          {native ? (
            <span className="offline">
              <HardDrive />
              Neste computador
            </span>
          ) : (
            <Offline />
          )}
          <Link className="gear" aria-label="Preferências" to="/settings">
            <Settings2 />
          </Link>
        </header>
        <main>
          {!action && notice}
          {native && home && rows?.length === 0 && (
            <button className="accent" onClick={() => go("/settings?import=1")}>
              Importar meus arquivos da versão anterior
            </button>
          )}
          {!rows ? (
            "Carregando…"
          ) : invalid ? (
            <>
              <h1>Página indisponível</h1>
              <Link to="/home">Voltar ao início</Link>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <h1 className="truncate" title={current?.name}>
                  {q ? "Resultados da pesquisa" : (current?.name ?? title)}
                </h1>
                {!trash && !settings && (
                  <button
                    className="mobile primary"
                    onClick={() => dialog("new")}
                  >
                    <Plus />
                    Criar
                  </button>
                )}
              </div>
              {current && !q && (
                <div className="crumb">
                  {[...parents(current, m), current].reduce<React.ReactNode[]>(
                    (a, n) => [
                      ...a,
                      <ChevronRight key={"c" + n.id} />,
                      <Link key={n.id} to={"/files/" + n.id}>
                        {n.name}
                      </Link>,
                    ],
                    [
                      <Link key="root" to="/files">
                        Meus arquivos
                      </Link>,
                    ],
                  )}
                </div>
              )}
              {settings && !q ? (
                <Settings prefs={prefs} />
              ) : (
                <>
                  {home && !q && (
                    <div className="cards">
                      <button
                        disabled={busy}
                        onPointerEnter={prepareDocs}
                        onFocus={prepareDocs}
                        onClick={doc}
                      >
                        <Art />
                        <div>
                          Novo documento<small>Comece um texto em branco</small>
                        </div>
                        <ArrowUpRight />
                      </button>
                      <button onClick={() => dialog("folder")}>
                        <Art folder />
                        <div>
                          Nova pasta<small>Organize seus arquivos</small>
                        </div>
                        <ArrowUpRight />
                      </button>
                    </div>
                  )}
                  <div className="tools">
                    <h2>
                      {home && !q
                        ? "Recentes"
                        : list.length === 1
                          ? "1 item"
                          : list.length + " itens"}
                    </h2>
                    <label>
                      <ListFilter />
                      <select
                        aria-label="Filtrar por tipo"
                        value={filter}
                        onChange={(e) => select(e.target.value)}
                      >
                        <option value="all">Todos</option>
                        <option value="doc">Documentos</option>
                        <option value="folder">Pastas</option>
                      </select>
                    </label>
                    <label>
                      <ArrowUpDown />
                      <select
                        aria-label="Ordenar"
                        value={sort}
                        onChange={(e) => order(e.target.value)}
                      >
                        <option value="default">Ordenar</option>
                        <option value="name">Nome</option>
                        <option value="date">Alteração</option>
                      </select>
                    </label>
                  </div>
                  <section className="tablebox">
                    <div className="row legend">
                      <span>Nome</span>
                      <span>Localização</span>
                      <span>Modificado</span>
                    </div>
                    {!list.length && (
                      <div className="empty">
                        <div className="emptyIcon">
                          <Files />
                        </div>
                        <h3>
                          {q || filter !== "all"
                            ? "Nenhum resultado"
                            : home || section === "recent"
                              ? "Nenhum arquivo recente"
                              : trash
                                ? "Lixeira vazia"
                                : section === "favorites"
                                  ? "Nenhum favorito"
                                  : "Esta pasta está vazia"}
                        </h3>
                        <p>
                          {q || filter !== "all"
                            ? "Tente outro nome ou filtro."
                            : trash
                              ? "Itens excluídos aparecerão aqui."
                              : section === "favorites"
                                ? "Use a estrela ao lado de um arquivo ou pasta."
                                : home || section === "recent"
                                  ? "Os documentos que você abrir aparecerão aqui."
                                  : "Crie um documento ou uma pasta para começar."}
                        </p>
                        {!trash &&
                          !q &&
                          filter === "all" &&
                          section !== "favorites" && (
                            <button
                              disabled={busy}
                              className="accent"
                              onPointerEnter={prepareDocs}
                              onFocus={prepareDocs}
                              onClick={doc}
                            >
                              <Plus />
                              Criar documento
                            </button>
                          )}
                      </div>
                    )}
                    {list.slice(0, limit).map((n) => {
                      const isDoc = n.kind === "doc",
                        Icon = isDoc ? FileText : Folder;
                      return (
                        <div key={n.id} className="row">
                          <button
                            className="name"
                            onPointerEnter={isDoc ? prepareDocs : undefined}
                            onFocus={isDoc ? prepareDocs : undefined}
                            title={n.name}
                            onClick={() =>
                              trash
                                ? dialog("menu", n)
                                : go((isDoc ? "/docs/" : "/files/") + n.id, {
                                    state: { from: loc.pathname },
                                  })
                            }
                          >
                            <span className={isDoc ? "docIcon" : "folderIcon"}>
                              <Icon
                                aria-label={isDoc ? "Documento" : "Pasta"}
                              />
                            </span>
                            <span className="truncate">{n.name}</span>
                          </button>
                          <span className="truncate">
                            {n.parentId ? m.get(n.parentId)?.name : pt.files}
                          </span>
                          <span>{dateText(n.updatedAt)}</span>
                          {trash ? (
                            <span />
                          ) : (
                            <button
                              aria-label={"Favoritar " + n.name}
                              className={n.favorite ? "star" : ""}
                              aria-pressed={n.favorite}
                              onClick={() => run(() => change(n, "favorite"))}
                            >
                              <Star />
                            </button>
                          )}
                          <button
                            aria-label={"Ações de " + n.name}
                            onClick={() => dialog("menu", n)}
                          >
                            <Ellipsis />
                          </button>
                        </div>
                      );
                    })}
                    {list.length > limit && (
                      <button onClick={() => more(limit + 60)}>
                        Mostrar mais
                      </button>
                    )}
                  </section>
                </>
              )}
            </>
          )}
        </main>
      </div>
      {action && (
        <Modal
          key={action}
          drawer={action === "drawer"}
          title={
            {
              drawer: "Navegação",
              new: "Criar",
              folder: "Nova pasta",
              menu: target?.name ?? "",
              move: "Mover para",
              rename: "Renomear",
              delete: "Excluir definitivamente?",
            }[action]
          }
          close={close}
        >
          {notice}
          {action === "drawer" ? (
            side
          ) : action === "new" ? (
            <div className="options">
              <button
                disabled={busy}
                onPointerEnter={prepareDocs}
                onFocus={prepareDocs}
                onClick={doc}
              >
                <FileText />
                Documento
              </button>
              <button onClick={() => dialog("folder")}>
                <FolderPlus />
                Pasta
              </button>
            </div>
          ) : action === "menu" && target ? (
            <div className="options">
              {trash ? (
                <>
                  <button onClick={() => run(() => change(target, "restore"))}>
                    <Undo2 />
                    Restaurar
                  </button>
                  <button onClick={() => dialog("delete", target)}>
                    <Trash2 />
                    Excluir definitivamente
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => dialog("rename", target)}>
                    <PenLine />
                    Renomear
                  </button>
                  {target.kind === "doc" && (
                    <button
                      onClick={() => run(() => change(target, "duplicate"))}
                    >
                      <Copy />
                      Duplicar
                    </button>
                  )}
                  <button onClick={() => dialog("move", target)}>
                    <FolderInput />
                    Mover
                  </button>
                  <button onClick={() => run(() => change(target, "trash"))}>
                    <Trash2 />
                    Mover para a lixeira
                  </button>
                </>
              )}
            </div>
          ) : (
            <form
              key={action}
              onSubmit={(e) => {
                e.preventDefault();
                const v = String(
                  new FormData(e.currentTarget).get("value") ?? "",
                ).trim();
                void run(async () => {
                  if (action === "folder") {
                    if (!v) throw Error("Informe um nome.");
                    const id = await create("folder", parentId, v);
                    go("/files/" + id);
                  } else if (
                    target &&
                    (action === "move" ||
                      action === "rename" ||
                      action === "delete")
                  )
                    return change(target, action, v || null);
                });
              }}
            >
              {action === "delete" ? (
                <p>
                  “{target?.name}” e todo o conteúdo serão apagados deste
                  dispositivo. Esta ação não pode ser desfeita.
                </p>
              ) : action === "move" ? (
                <select aria-label="Destino" name="value">
                  <option value="">Meus arquivos</option>
                  {rows
                    ?.filter(
                      (n) =>
                        n.kind === "folder" &&
                        visible(n, m) &&
                        ![n, ...parents(n, m)].some((p) => p.id === target?.id),
                    )
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        {[...parents(n, m), n].map((p) => p.name).join(" / ")}
                      </option>
                    ))}
                </select>
              ) : (
                <input
                  required
                  data-focus
                  name="value"
                  maxLength={255}
                  aria-label="Nome"
                  placeholder="Nome"
                  defaultValue={target?.name}
                />
              )}
              <footer>
                <button type="button" onClick={close}>
                  Cancelar
                </button>
                <button
                  disabled={busy}
                  className={action === "delete" ? "danger" : "primary"}
                >
                  {action === "delete"
                    ? "Excluir para sempre"
                    : action === "folder"
                      ? "Criar pasta"
                      : action === "move"
                        ? "Mover"
                        : "Salvar"}
                </button>
              </footer>
            </form>
          )}
        </Modal>
      )}
    </div>
  );
}
