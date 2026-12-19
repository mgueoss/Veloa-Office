-- Os corpos v1 são preservados até a primeira edição, inclusive na lixeira.
CREATE TRIGGER writer_insert BEFORE INSERT ON contents
WHEN json_extract(NEW.payload,'$.schemaVersion') IS NULL
 OR json_extract(NEW.payload,'$.schemaVersion') NOT IN (1,2)
BEGIN SELECT RAISE(ABORT,'schemaVersion'); END;
CREATE TRIGGER writer_update BEFORE UPDATE ON contents
WHEN json_extract(NEW.payload,'$.schemaVersion') IS NULL
 OR json_extract(NEW.payload,'$.schemaVersion') NOT IN (1,2)
BEGIN SELECT RAISE(ABORT,'schemaVersion'); END;
PRAGMA user_version=2;
