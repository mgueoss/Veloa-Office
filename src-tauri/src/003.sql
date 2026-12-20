CREATE TABLE assets(id TEXT PRIMARY KEY NOT NULL CHECK(length(id)=64), bytes BLOB NOT NULL CHECK(length(bytes) BETWEEN 1 AND 8388608));
CREATE TABLE asset_refs(doc TEXT NOT NULL REFERENCES contents(id) ON DELETE CASCADE, draft INTEGER NOT NULL CHECK(draft IN (0,1)), asset TEXT NOT NULL REFERENCES assets(id), PRIMARY KEY(doc,draft,asset));
PRAGMA user_version=3;
