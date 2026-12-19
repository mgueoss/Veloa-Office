CREATE TABLE nodes(
 id TEXT PRIMARY KEY NOT NULL,
 parent TEXT REFERENCES nodes(id) DEFERRABLE INITIALLY DEFERRED,
 payload TEXT NOT NULL CHECK(json_valid(payload))
);
CREATE INDEX by_parent ON nodes(parent);
CREATE TABLE contents(id TEXT PRIMARY KEY REFERENCES nodes(id) ON DELETE CASCADE,payload TEXT NOT NULL CHECK(json_valid(payload)));
CREATE TABLE drafts(id TEXT PRIMARY KEY REFERENCES contents(id) ON DELETE CASCADE,payload TEXT NOT NULL CHECK(json_valid(payload)));
CREATE TABLE settings(singleton INTEGER PRIMARY KEY CHECK(singleton=1),prefs TEXT NOT NULL,epoch TEXT NOT NULL);
INSERT INTO settings VALUES(1,'{"theme":"system","locale":"pt-BR"}','initial');
PRAGMA user_version=1;
