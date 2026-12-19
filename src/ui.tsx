import { useRef, useLayoutEffect, type ReactNode } from "react";
export function Modal({
  title,
  close,
  children,
  drawer = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  drawer?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!,
      source = document.activeElement;
    d.showModal();
    d.querySelector<HTMLElement>("[data-focus]")?.focus();
    return () => {
      d.close();
      if (source instanceof HTMLElement) source.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={drawer ? "drawer" : ""}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        {!drawer && <h2>{title}</h2>}
        {children}
      </div>
    </dialog>
  );
}
export const pt = {
  home: "Início",
  files: "Meus arquivos",
  recent: "Recentes",
  favorites: "Favoritos",
  trash: "Lixeira",
  settings: "Configurações",
};
export const dateText = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
export function errorText(e: unknown) {
  return e instanceof Error && e.name === "Error" && e.message.length < 160
    ? e.message
    : "Falha ao acessar os dados locais. Verifique o espaço e as permissões.";
}
