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
  assert.ok(content.revision > 1);
  console.log("Título e texto confirmados na revisão", content.revision);
} finally {
  db.close();
}
