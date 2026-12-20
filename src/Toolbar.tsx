import { Typography } from "./writer/Typography";
import { Images } from "./writer/Images";
import { Tables } from "./writer/Tables";
import { useEditorState, type Editor } from "@tiptap/react";
import {
  Undo2,
  Redo2,
  Bold,
  Strikethrough,
  BetweenHorizontalStart,
  Italic,
  Underline,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  RemoveFormatting,
  Ellipsis,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
const align = ["left", "center", "right", "justify"];
export default function Toolbar({ editor: e }: { editor: Editor }) {
  const [expanded, toggle] = useState(false);
  const s = useEditorState({
    editor: e,
    selector: ({ editor: a }) => ({
      heading: a.getAttributes("heading").level ?? 0,
      b: a.isActive("bold"),
      i: a.isActive("italic"),
      strike: a.isActive("strike"),
      breakBefore: !!a.state.selection.$from.parent.attrs.breakBefore,
      u: a.isActive("underline"),
      ol: a.isActive("orderedList"),
      ul: a.isActive("bulletList"),
      alignment: align.findIndex((textAlign) => a.isActive({ textAlign })),
      undo: a.can().undo(),
      redo: a.can().redo(),
    }),
  });
  const cmd = () => e.chain().focus();
  function tool(
    label: string,
    Icon: LucideIcon,
    run: () => unknown,
    active?: boolean,
    disabled = false,
  ) {
    return (
      <button
        key={label}
        title={label}
        aria-label={label}
        aria-pressed={active}
        disabled={disabled}
        onMouseDown={(ev) => ev.preventDefault()}
        onClick={() => run()}
      >
        <Icon />
      </button>
    );
  }
  return (
    <div className="toolbar" role="group" aria-label="Formatação">
      {tool("Desfazer", Undo2, () => cmd().undo().run(), undefined, !s.undo)}
      {tool("Refazer", Redo2, () => cmd().redo().run(), undefined, !s.redo)}
      <i />
      <select
        title="Estilo de texto"
        aria-label="Estilo de texto"
        value={s.heading}
        onChange={(ev) => {
          const level = Number(ev.target.value) as 1 | 2 | 3;
          if (level) cmd().setHeading({ level }).run();
          else cmd().setParagraph().run();
        }}
      >
        {["Parágrafo", "Título 1", "Título 2", "Título 3"].map((v, i) => (
          <option key={v} value={i}>
            {v}
          </option>
        ))}
      </select>
      <i />
      {tool("Negrito (Ctrl+B)", Bold, () => cmd().toggleBold().run(), s.b)}
      {tool("Itálico (Ctrl+I)", Italic, () => cmd().toggleItalic().run(), s.i)}
      {tool(
        "Sublinhado (Ctrl+U)",
        Underline,
        () => cmd().toggleUnderline().run(),
        s.u,
      )}
      <button
        className="mobile"
        aria-expanded={expanded}
        aria-label="Mais opções"
        onClick={() => toggle(!expanded)}
      >
        <Ellipsis />
      </button>
      <div className={expanded ? "extra expanded" : "extra"}>
        <i />
        {[AlignLeft, AlignCenter, AlignRight, AlignJustify].map((Icon, i) =>
          tool(
            ["À esquerda", "Centralizar", "À direita", "Justificar"][i],
            Icon,
            () => cmd().setTextAlign(align[i]).run(),
            Math.max(0, s.alignment) === i,
          ),
        )}
        <i />
        {tool(
          "Lista com marcadores",
          List,
          () => cmd().toggleBulletList().run(),
          s.ul,
        )}
        {tool(
          "Lista numerada",
          ListOrdered,
          () => cmd().toggleOrderedList().run(),
          s.ol,
        )}
        <i />
        {tool(
          "Tachado",
          Strikethrough,
          () => cmd().toggleStrike().run(),
          s.strike,
        )}
        {tool(
          "Quebra antes do parágrafo",
          BetweenHorizontalStart,
          () =>
            cmd()
              .updateAttributes(s.heading ? "heading" : "paragraph", {
                breakBefore: !s.breakBefore,
              })
              .run(),
          s.breakBefore,
        )}
        <Typography editor={e} />
        <Tables editor={e} />
        <Images editor={e} />
        {tool("Limpar formatação", RemoveFormatting, () =>
          cmd().unsetAllMarks().clearNodes().unsetTextAlign().run(),
        )}
      </div>
    </div>
  );
}
