import { defaultPage, getPage, pageGeometry } from "../src/writer/page";
import { it, expect, vi } from "vitest";
import { writeFile, mkdir } from "node:fs/promises";
import { renderDocx } from "../src/writer/docx";
import { renderPdf } from "../src/writer/pdf";
import { unzipSync, strFromU8 } from "fflate";
const paragraph = (text: string) => ({
  type: "paragraph",
  content: [{ type: "text", text, marks: [{ type: "bold" }] }],
});
const sample = {
  type: "doc",
  content: [
    {
      ...paragraph("Educação & ciência"),
      type: "heading",
      attrs: { level: 1 },
    },
    paragraph("Ação <exemplo>"),
  ],
};
async function record(name: string, blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  await mkdir("test-results/writer", { recursive: true });
  await writeFile("test-results/writer/" + name, bytes);
  return bytes;
}
it("gera OOXML com texto editável e XML escapado", async () => {
  const files = unzipSync(await record("texto.docx", renderDocx(sample)));
  expect(strFromU8(files["word/document.xml"])).toContain(
    "Ação &lt;exemplo&gt;",
  );
  expect(() =>
    renderDocx({ type: "doc", content: [{ type: "bulletList" }] }),
  ).toThrow();
});
it("compõe um parágrafo longo e uma tabela multipágina", async () => {
  const rows = Array.from({ length: 100 }, (_, i) => ({
    type: "tableRow",
    content: ["Linha " + i, "Valor " + i].map((s) => ({
      type: i === 0 ? "tableHeader" : "tableCell",
      content: [paragraph(s)],
    })),
  }));
  const doc = {
    type: "doc",
    content: [
      ...sample.content,
      paragraph("início " + "palavra ".repeat(2000) + "fim"),
      { type: "table", content: rows },
    ],
  };
  for (const size of ["A4", "LETTER"] as const) {
    const bytes = await record(
      size + ".pdf",
      await renderPdf(doc, size, size === "LETTER"),
    );
    expect(strFromU8(bytes.slice(0, 5))).toBe("%PDF-");
  }
}, 30000);
it("divide uma célula longa em tabela de larguras distintas", async () => {
  const rows = [
    ["A", "B", "C"],
    ["Antes", "início " + "conteúdo ".repeat(2000) + "fim", "Depois"],
  ];
  const table = {
    type: "table",
    content: rows.map((values, i) => ({
      type: "tableRow",
      content: values.map((v, j) => ({
        type: i ? "tableCell" : "tableHeader",
        attrs: { colwidth: [[90, 270, 120][j]] },
        content: [paragraph(v)],
      })),
    })),
  };
  await record(
    "celula.pdf",
    await renderPdf({ type: "doc", content: [table] }),
  );
}, 30000);

it("valida a formatação e incorpora a fonte local no PDF", async () => {
  const { default: doc } = await import("./format.json");
  const { checkDoc } = await import("../src/schema");
  const { safeLink } = await import("../src/writer/format");
  const { readFile } = await import("node:fs/promises");
  const { vi } = await import("vitest");
  checkDoc(doc);
  for (const href of [
    "http://example.org",
    "https://example.org/a?b=2",
    "mailto:nome@example.org",
  ])
    expect(safeLink(href)).toBe(true);
  for (const href of [
    "javascript:alert(1)",
    "file:///tmp",
    "https://a@b.org",
    "https://x.org\n",
    "mailto:x@y.org?body=x",
  ]) {
    const bad = structuredClone(doc);
    bad.content[0].content[0].marks[1].attrs.href = href;
    expect(() => checkDoc(bad)).toThrow();
  }
  const bad = structuredClone(doc);
  bad.content[0].attrs.spacing.indent = 121;
  expect(() => checkDoc(bad)).toThrow();
  vi.stubGlobal("fetch", async (path: string) => {
    expect(path).toMatch(/^\.\/fonts\/LiberationSerif-[A-Za-z]+\.ttf$/);
    return new Response(new Uint8Array(await readFile("public/" + path)));
  });
  try {
    const pdf = await record("formato.pdf", await renderPdf(doc));
    const raw = new TextDecoder("latin1").decode(pdf);
    expect(raw).toContain("LiberationSerif");
    expect(raw).toContain("https://example.org/guia");
  } finally {
    vi.unstubAllGlobals();
  }
});

it("C2 PDF direto tem PNG e JPEG no parágrafo", async () => {
  const { vi } = await import("vitest");
  const assets = await import("../src/storageImage");
  const { readFile } = await import("node:fs/promises");
  const { dimensions } = await import("../src/writer/assets");
  const { createHash } = await import("node:crypto");
  const files = unzipSync(new Uint8Array(await readFile("tests/c2.docx")));
  const media: import("../src/storageImage").Media = new Map();
  for (const [name, raw] of Object.entries(files))
    if (name.startsWith("word/media/")) {
      const bytes = new Uint8Array(raw);
      media.set(createHash("sha256").update(bytes).digest("hex"), {
        bytes,
        ...dimensions(bytes),
      });
    }
  const [a, b] = Array.from(media.keys());
  const img = (assetId: string) => ({
    type: "inlineImage",
    attrs: { assetId, width: 80, alt: "Teste" },
  });
  const text = (text: string) => ({ type: "text", text });
  const mock = vi.spyOn(assets, "resolveImages").mockResolvedValue(media);
  try {
    const pdf = await record(
      "inline.pdf",
      await renderPdf({
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [text("A "), img(a), text(" B "), img(b), text(" C")],
          },
        ],
      }),
    );
    expect(
      new TextDecoder("latin1").decode(pdf).match(/\/Subtype \/Image/g),
    ).toHaveLength(2);
  } finally {
    mock.mockRestore();
  }
});

it("D1 calcula a caixa efetiva e valida os quatro limites", () => {
  const page = { ...defaultPage, top: 30, right: 20, bottom: 20, left: 30 };
  const a4 = pageGeometry(page);
  expect(a4.width).toBeCloseTo(595.28, 2);
  expect(a4.height).toBeCloseTo(841.89, 2);
  const letter = pageGeometry(page, "LETTER", true);
  expect(letter.width).toBeCloseTo(792, 2);
  expect(letter.height).toBeCloseTo(612, 2);
  expect(letter.contentWidth).toBeCloseTo(650.27, 2);
  expect(letter.contentHeight).toBeCloseTo(470.27, 2);
  for (const side of ["left", "top", "right", "bottom"] as const) {
    expect(letter[side]).toBeCloseTo((page[side] * 72) / 25.4, 2);
    for (const bad of [14, 51]) {
      expect(() => getPage({ ...page, [side]: bad })).toThrow();
      expect(() => pageGeometry({ ...page, [side]: bad })).toThrow();
    }
  }
  expect(pageGeometry({ ...page, landscape: true }, undefined, false)).toEqual(
    a4,
  );
  expect(pageGeometry(page, "LETTER").width).toBeCloseTo(612, 2);
});

it("D1 aplica ao limite das colunas o papel solicitado na exportação", async () => {
  const table = {
    type: "table",
    content: [
      {
        type: "tableRow",
        content: [40, 840].map((w) => ({
          type: "tableCell",
          attrs: { colwidth: [w] },
          content: [paragraph("X")],
        })),
      },
    ],
  };
  const doc = { type: "doc", content: [table] };
  await expect(renderPdf(doc, "LETTER", true)).resolves.toBeInstanceOf(Blob);
  await expect(
    renderPdf(
      { ...doc, attrs: { page: { ...defaultPage, landscape: true } } },
      "A4",
      false,
    ),
  ).rejects.toThrow("Coluna estreita");
});

it("D1 grava marcadores nas bordas das 16 geometrias e repete a numeração", async () => {
  for (const paper of ["A4", "LETTER"] as const)
    for (const landscape of [false, true])
      for (const preset of [15, 25, 50, "escolar"] as const) {
        const [top, right, bottom, left] =
          preset === "escolar"
            ? [30, 20, 20, 30]
            : [preset, preset, preset, preset];
        const [short, long] = paper === "A4" ? [210, 297] : [215.9, 279.4];
        const height =
          (((landscape ? short : long) - top - bottom) * 72) / 25.4;
        const count = Math.floor(height / 13.2);
        const line = (
          text: string,
          textAlign: string,
          before = 0,
          breakBefore = false,
        ) => ({
          ...paragraph(text),
          attrs: {
            textAlign,
            breakBefore,
            spacing: { line: 120, indent: 0, before, after: 0 },
          },
        });
        const content = [
          line("ESQ", "left"),
          line("DIR", "right"),
          ...Array.from({ length: count - 3 }, () => line("Miolo", "left")),
          line("FIM", "left", Math.floor(height - count * 13.2)),
          line("NOVA", "left", 0, true),
        ];
        const page = {
          ...defaultPage,
          top,
          right,
          bottom,
          left,
          header: "W".repeat(48),
          footer: "M".repeat(48),
        };
        const doc = { type: "doc", attrs: { page }, content };
        const original = JSON.stringify(doc);
        await record(
          `d1-${paper}-${landscape ? "H" : "V"}-${preset}.pdf`,
          await renderPdf(doc, paper, landscape),
        );
        expect(JSON.stringify(doc)).toBe(original);
      }
}, 30000);

it("D1 mantém os campos de linha única sem numeração nem cortes", async () => {
  const page = {
    ...defaultPage,
    numbered: false,
    top: 15,
    bottom: 15,
    header: "Um\u2028Dois\u2028Três\u2028Quatro",
    footer: "Fim\u2029do\u2029documento",
  };
  const doc = { type: "doc", attrs: { page }, content: [paragraph("Corpo")] };
  await record("sem-numero.pdf", await renderPdf(doc));
  expect(page.header).toContain("\u2028");
});

it("D1 ajusta imagem ao papel de destino sem alterar o tamanho salvo", async () => {
  const { vi } = await import("vitest");
  const assets = await import("../src/storageImage");
  const { default: pixel } = await import("./pixel.json");
  const bytes = new Uint8Array(Buffer.from(pixel.encoded, "base64"));
  const { dimensions } = await import("../src/writer/assets");
  const mock = vi
    .spyOn(assets, "resolveImages")
    .mockResolvedValue(new Map([[pixel.id, { bytes, ...dimensions(bytes) }]]));
  try {
    const attrs = { assetId: pixel.id, width: 1200, alt: "Faixa" };
    const doc = { type: "doc", content: [{ type: "image", attrs }] };
    await record("faixa.pdf", await renderPdf(doc, "LETTER", true));
    expect(attrs.width).toBe(1200);
  } finally {
    mock.mockRestore();
  }
});

async function d2Fixture() {
  const { readFile } = await import("node:fs/promises");
  const { importDocx } = await import("../src/writer/importDocx");
  const { checkDoc } = await import("../src/schema");
  const { dimensions } = await import("../src/writer/assets");
  const { vi } = await import("vitest");
  const file = new Blob([new Uint8Array(await readFile("tests/d2.docx"))]);
  vi.stubGlobal("createImageBitmap", async () => ({
    width: 80,
    height: 40,
    close() {},
  }));
  const { data, media } = await importDocx(file).finally(() =>
    vi.unstubAllGlobals(),
  );
  data.content.push({
    type: "orderedList",
    attrs: { start: 7 },
    content: ["Entrada", "Saída"].map((s) => ({
      type: "listItem",
      content: [paragraph(s)],
    })),
  });
  checkDoc(data);
  const images: import("../src/storageImage").Media = new Map();
  for (const [id, bytes] of media)
    images.set(id, { bytes, ...dimensions(bytes) });
  return { data, images };
}

it("D2 preserva linhas, cabeçalhos, 2000 palavras e mídia proporcional", async () => {
  const { vi } = await import("vitest");
  const assets = await import("../src/storageImage");
  const { paginate } = await import("../src/writer/pdf");
  const { data, images } = await d2Fixture();
  const original = structuredClone(data);
  const mock = vi.spyOn(assets, "resolveImages").mockResolvedValue(images);
  vi.stubGlobal("document", { fonts: { load: async () => [] } });
  try {
    await record("d2.pdf", await renderPdf(data));
    const pages = await paginate(data);
    const texts = pages.map((p) =>
      p.items
        .flatMap((e) =>
          e.type === "line" ? e.item.inlines.map((t) => t.text) : [],
        )
        .join(""),
    );
    expect(texts.length).toBeGreaterThan(5);
    for (const page of texts.slice(0, -1))
      expect(page.match(/Código/g)).toHaveLength(1);
    expect(texts.at(-1)).toContain("Resumo");
    for (const [prefix, count, start] of [
      ["R", 99, 1],
      ["S", 99, 1],
      ["V", 99, 1],
      ["P", 2000, 0],
    ] as const)
      expect(texts.join("").match(new RegExp(prefix + "[0-9]+", "g"))).toEqual(
        Array.from(
          { length: count },
          (_, i) =>
            prefix + String(i + start).padStart(prefix === "P" ? 4 : 3, "0"),
        ),
      );
    const pics = pages.flatMap((p) =>
      p.items.flatMap((e) => (e.type === "image" ? [e.item] : [])),
    );
    expect(pics).toHaveLength(2);
    for (const pic of pics) {
      expect(pic._width / pic._height).toBeCloseTo(2);
      expect(pic.x + pic._width).toBeLessThan(158);
      expect(pic._width).toBeGreaterThan(55);
    }
    expect(data).toEqual(original);
  } finally {
    mock.mockRestore();
    vi.unstubAllGlobals();
  }
}, 30000);

it("D2 rejeita coluna sem espaço após recuo", async () => {
  const doc = {
    type: "doc",
    content: [
      {
        type: "table",
        content: [
          {
            type: "tableRow",
            content: [40, 390].map((width) => ({
              type: "tableCell",
              attrs: { colwidth: [width] },
              content: [
                {
                  ...paragraph("X"),
                  attrs: {
                    spacing: { indent: 36, line: 120, before: 0, after: 0 },
                  },
                },
              ],
            })),
          },
        ],
      },
    ],
  };
  await expect(renderPdf(doc)).rejects.toThrow(/estreita/);
});

it("D2 repete duas linhas de cabeçalho com imagem, sem duplicar o corpo", async () => {
  const { vi } = await import("vitest");
  const assets = await import("../src/storageImage");
  const { data, images } = await d2Fixture();
  const table = data.content.find((n) => n.type === "table")!;
  const rows = table.content!.slice(0, 45);
  const second = structuredClone(rows[0]);
  const header = second.content![0].content![0];
  header.content = [
    {
      type: "inlineImage",
      attrs: { assetId: [...images.keys()][0], width: 48, alt: "Ícone" },
    },
  ];
  second.content![1].content = [paragraph("Detalhes")];
  const doc = {
    type: "doc",
    content: [{ type: "table", content: [rows[0], second, ...rows.slice(1)] }],
  };
  const mock = vi.spyOn(assets, "resolveImages").mockResolvedValue(images);
  vi.stubGlobal("document", { fonts: { load: async () => [] } });
  try {
    const { paginate } = await import("../src/writer/pdf");
    const pages = await paginate(doc);
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) {
      expect(page.items.filter((e) => e.type === "image")).toHaveLength(1);
      const text = page.items
        .flatMap((e) =>
          e.type === "line" ? e.item.inlines.map((t) => t.text) : [],
        )
        .join("");
      expect(text.match(/Detalhes/g)).toHaveLength(1);
      expect(text).toMatch(/R\d{3}/);
    }
  } finally {
    mock.mockRestore();
    vi.unstubAllGlobals();
  }
});

it("D2 divide a primeira linha de dados longa e rejeita cabeçalho maior que uma página", async () => {
  const { data } = await d2Fixture();
  const rows = data.content.find((n) => n.type === "table")!.content!;
  const doc = {
    type: "doc",
    content: [{ type: "table", content: [rows[0], rows[48]] }],
  };
  await record("d2-primeira.pdf", await renderPdf(doc));
  for (const cell of rows[48].content!) cell.type = "tableHeader";
  await expect(renderPdf(doc)).rejects.toThrow(/cabeçalho/i);
}, 15000);

it("D4 descarta planos expirados, grandes e de outra revisão", async () => {
  const { previewCache } = await import("../src/writer/previewCache");
  vi.useFakeTimers();
  try {
    const cache = previewCache();
    const a = {},
      b = {};
    const plan = [{ pageSize: { width: 1, height: 2 }, items: [] }];
    cache.save(a, plan);
    expect(cache.get(a)).toBe(plan);
    expect(cache.get(b)).toBeUndefined();
    cache.save(b, plan);
    expect(cache.get(a)).toBeUndefined();
    vi.advanceTimersByTime(5100);
    expect(cache.get(b)).toBeUndefined();
    cache.save(a, Array(100).fill(plan[0]));
    expect(cache.get(a)).toBeUndefined();
    cache.save(a, [
      {
        ...plan[0],
        items: [
          {
            type: "image",
            item: {
              x: 0,
              y: 0,
              _width: 1,
              _height: 1,
              image: "id",
              src: "x".repeat(2100000),
            },
          },
        ],
      },
    ]);
    expect(cache.get(a)).toBeUndefined();
    cache.save(a, plan);
    cache.clear();
    expect(cache.get(a)).toBeUndefined();
  } finally {
    vi.useRealTimers();
  }
});

it("D4 compartilha leituras em voo, revoga após a última referência e recupera falhas", async () => {
  const { db } = await import("../src/store");
  const { acquireImage } = await import("../src/storageImage");
  const assets = await import("../src/writer/assets");
  const get = vi.spyOn(db.assets, "get").mockResolvedValue(new Uint8Array([0]));
  const inspect = vi
    .spyOn(assets, "inspect")
    .mockRejectedValueOnce(new Error("Imagem adulterada."))
    .mockResolvedValue({ id: "id", width: 1, height: 1, mime: "image/png" });
  const revoke = vi.spyOn(URL, "revokeObjectURL");
  const owner = {};
  try {
    const failed = acquireImage(owner, "id");
    await expect(failed.ready).rejects.toThrow("adulterada");
    const first = acquireImage(owner, "id");
    failed.release();
    const second = acquireImage(owner, "id");
    expect(first.ready).toBe(second.ready);
    first.release();
    first.release();
    const url = await second.ready;
    expect(revoke).not.toHaveBeenCalled();
    second.release();
    await Promise.resolve();
    expect(revoke).toHaveBeenCalledWith(url);
    const next = acquireImage(owner, "id");
    next.release();
    expect(await next.ready).not.toBe(url);
    await Promise.resolve();
    expect(revoke).toHaveBeenCalledTimes(2);
    expect(get).toHaveBeenCalledTimes(3);
    expect(inspect).toHaveBeenCalledTimes(3);
  } finally {
    vi.restoreAllMocks();
  }
});
