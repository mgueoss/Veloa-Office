import { cacheFor } from "./previewCache";
import { memo, useState, useEffect } from "react";
import type { Editor } from "@tiptap/core";
import { Modal } from "../ui";
import { getPage, pageSchema } from "./page";
import type { Sheet } from "./pdf";
import { checkDoc } from "../schema";
export function Setup({
  editor,
  close,
}: {
  editor: Editor;
  close: () => void;
}) {
  const [p, change] = useState(() => getPage(editor.state.doc.attrs.page));
  return (
    <Modal title="Configurar página" close={close}>
      <div className="page-form">
        <label>
          Papel
          <select
            value={p.paper}
            onChange={(e) =>
              change({ ...p, paper: e.target.value === "A4" ? "A4" : "LETTER" })
            }
          >
            <option>A4</option>
            <option value="LETTER">Carta</option>
          </select>
        </label>
        <label>
          Orientação
          <select
            value={Number(p.landscape)}
            onChange={(e) =>
              change({ ...p, landscape: e.target.value === "1" })
            }
          >
            <option value="0">Retrato</option>
            <option value="1">Paisagem</option>
          </select>
        </label>
        <p>Margens em mm · 15 a 50</p>
        {(["top", "right", "bottom", "left"] as const).map((side, i) => (
          <label key={side}>
            {["Superior", "Direita", "Inferior", "Esquerda"][i]}
            <input
              type="number"
              min="15"
              max="50"
              value={p[side] || ""}
              onChange={(e) => change({ ...p, [side]: Number(e.target.value) })}
            />
          </label>
        ))}
        <button
          onClick={() =>
            change({ ...p, top: 30, left: 30, right: 20, bottom: 20 })
          }
        >
          Escolar
        </button>
        <button
          onClick={() =>
            change({ ...p, top: 25, left: 25, right: 25, bottom: 25 })
          }
        >
          Normal
        </button>
        {(["header", "footer"] as const).map((k) => (
          <label className="wide" key={k}>
            {k === "header" ? "Cabeçalho" : "Rodapé"}
            <input
              value={p[k]}
              maxLength={48}
              onChange={(e) => change({ ...p, [k]: e.target.value })}
            />
          </label>
        ))}
        <label className="wide">
          <input
            type="checkbox"
            checked={p.numbered}
            onChange={() => change({ ...p, numbered: !p.numbered })}
          />{" "}
          Número da página e total
        </label>
      </div>
      <footer>
        <button onClick={close}>Cancelar</button>
        <button
          className="primary"
          disabled={!pageSchema.safeParse(p).success}
          onClick={() => {
            editor.view.dispatch(editor.state.tr.setDocAttribute("page", p));
            close();
          }}
        >
          Aplicar
        </button>
      </footer>
    </Modal>
  );
}
const Paper = memo(function Paper({ sheet }: { sheet: Sheet }) {
  const { width, height } = sheet.pageSize;
  return (
    <svg
      className="sheet"
      style={{ width: width + "pt", height: height + "pt" }}
      viewBox={`0 0 ${width} ${height}`}
      fontFamily="WriterRoboto"
      fill="#000"
    >
      {sheet.items.map((entry, index) => {
        if (entry.type === "image") {
          const m = entry.item;
          return (
            <image
              key={index}
              href={m.src}
              x={m.x}
              y={m.y}
              width={m._width}
              height={m._height}
            />
          );
        }
        if (entry.type === "vector") {
          const v = entry.item;
          if (v.type === "ellipse")
            return (
              <ellipse key={index} cx={v.x} cy={v.y} rx={v.r1} ry={v.r2} />
            );
          return (
            <line
              key={index}
              x1={v.x1}
              y1={v.y1}
              x2={v.x2}
              y2={v.y2}
              stroke="black"
              strokeWidth={v.lineWidth}
            />
          );
        }
        const line = entry.item;
        return (
          <g key={index}>
            {line.inlines.map((t, i) => {
              if (!t.background) return null;
              // PDFMake trims leading whitespace before painting its background.
              const start = t.x - (t.justifyShift ?? 0);
              const x = line.leadingCut
                ? Math.max(
                    start,
                    Math.min(0, line.inlines[0].leadingIndent ?? 0),
                  )
                : start;
              const width = t.x + t.width - x;
              if (width <= 0) return null;
              return (
                <rect
                  key={i}
                  x={line.x + x}
                  y={
                    t.baseline === undefined
                      ? line.y
                      : line.y +
                        line.ascender -
                        (t.ascender * t.fontSize) / 1000
                  }
                  width={width}
                  height={t.naturalHeight ?? line.height}
                  fill={t.background}
                />
              );
            })}
            {line.inlines.map((t, i) => (
              <text
                key={i}
                x={line.x + t.x}
                y={line.y + line.ascender}
                fill={t.color}
                fontFamily={t.family}
                fontSize={t.fontSize}
                fontWeight={t.bold ? 700 : 400}
                fontStyle={t.italics ? "italic" : "normal"}
                textDecoration={t.decoration
                  ?.map((d) => (d === "lineThrough" ? "line-through" : d))
                  .join(" ")}
                xmlSpace="preserve"
              >
                {t.text}
              </text>
            ))}
          </g>
        );
      })}
    </svg>
  );
});
export function Preview({
  editor,
  close,
}: {
  editor: Editor;
  close: () => void;
}) {
  const [pages, set] = useState<Sheet[]>(),
    [error, fail] = useState(""),
    [zoom, scale] = useState(100);
  useEffect(() => {
    let live = true;
    async function run() {
      const revision = editor.state.doc;
      const cache = cacheFor(editor);
      const hit = cache.get(revision);
      if (hit) {
        set(hit);
        return;
      }
      const doc = editor.getJSON();
      checkDoc(doc);
      const engine = await import("./pdf");
      if (live) {
        try {
          const sheets = await engine.paginate(doc);
          if (live && !editor.isDestroyed && editor.state.doc === revision) {
            cache.save(revision, sheets);
            set(sheets);
          }
        } catch (e) {
          if (!(e instanceof engine.LayoutError)) throw e;
          if (live) fail(e.message);
        }
      }
    }
    const changed = () => {
      live = false;
      set(undefined);
      fail("Documento alterado. Reabra a prévia.");
    };
    editor.on("update", changed);
    run().catch(() => {
      if (live) fail("Não foi possível paginar este documento.");
    });
    return () => {
      editor.off("update", changed);
      live = false;
    };
  }, [editor]);
  const size = pages?.[0].pageSize;
  return (
    <div
      className="preview"
      role="dialog"
      aria-label="Prévia paginada"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <header>
        <button autoFocus onClick={close}>
          Voltar à edição
        </button>
        <strong>Prévia</strong>
        {pages && (
          <>
            <span>{pages.length} pág.</span>
            <select
              aria-label="Zoom"
              value={zoom}
              onChange={(e) => scale(Number(e.target.value))}
            >
              {[50, 75, 100, 125, 150, 200].map((z) => (
                <option key={z} value={z}>
                  {z}%
                </option>
              ))}
            </select>
            <button className="primary" onClick={() => window.print()}>
              Imprimir
            </button>
          </>
        )}
      </header>
      {size && (
        <style>{`@page {size: ${size.width}pt ${size.height}pt; margin:0}`}</style>
      )}
      <div className="sheets" style={{ zoom: zoom / 100 }}>
        {pages?.map((sheet, i) => <Paper key={i} sheet={sheet} />) ?? (
          <p role="status">{error || "Preparando páginas…"}</p>
        )}
      </div>
    </div>
  );
}
