import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
if (!process.env.GITHUB_ACTIONS) throw Error("Somente no runner descartável");
const db = new DatabaseSync(process.argv[2], { readOnly: true });
try {
  const rows = db
    .prepare(
      "SELECT n.payload AS meta, c.payload AS body FROM nodes n JOIN contents c ON c.id=n.id",
    )
    .all();
  assert.equal(rows.length, 1);
  const item = JSON.parse(rows[0].meta);
  const content = JSON.parse(rows[0].body);
  const migrated = process.argv.includes("--migrated");
  assert.equal(item.name, migrated ? "Amostra legado" : "Notas de teste");
  assert.equal(
    content.data.content[0].content[0].text,
    migrated ? "Conteúdo sintético do Electron" : "Persistencia SQLite",
  );
  if (process.argv.includes("--image")) {
    const pixel = JSON.parse(readFileSync("tests/pixel.json", "utf8"));
    const image = content.data.content[0].content.find(
      (n) => n.type === "inlineImage",
    );
    assert.equal(image.attrs.alt, "PixelR4");
    assert.equal(image.attrs.assetId, pixel.id);
    const row = db
      .prepare(
        "SELECT bytes FROM assets JOIN asset_refs ON asset_refs.asset=assets.id WHERE doc=? AND draft=0 AND asset=?",
      )
      .get(item.id, pixel.id);
    assert.equal(
      createHash("sha256").update(row.bytes).digest("hex"),
      pixel.id,
    );
    assert.equal(Buffer.from(row.bytes).toString("base64"), pixel.encoded);
    console.log("PNG íntegro após interrupção", pixel.id);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM drafts").get().n, 0);
  }
  assert.ok(content.revision > 1);
  console.log("Título e texto confirmados na revisão", content.revision);
} finally {
  db.close();
}
