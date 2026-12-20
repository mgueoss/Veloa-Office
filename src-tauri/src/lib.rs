mod assets;
mod validation;
use rusqlite::{params, Connection, OptionalExtension, TransactionBehavior};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value as V};
use sha2::{Digest, Sha256};
use std::{io::Write, path::Path, time::Duration};
pub use validation::LIMIT;
use validation::*;

#[derive(Debug, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub enum Error {
    Validation,
    Conflict,
    Disk,
    Permission,
    Unavailable,
    Drafts,
    TooLarge,
}
pub type Result<T> = std::result::Result<T, Error>;
impl From<serde_json::Error> for Error {
    fn from(_: serde_json::Error) -> Self {
        Self::Validation
    }
}
impl From<std::io::Error> for Error {
    fn from(e: std::io::Error) -> Self {
        if e.kind() == std::io::ErrorKind::PermissionDenied {
            Self::Permission
        } else {
            Self::Disk
        }
    }
}
impl From<rusqlite::Error> for Error {
    fn from(e: rusqlite::Error) -> Self {
        use rusqlite::ErrorCode::*;
        match e.sqlite_error_code() {
            Some(DiskFull | SystemIoFailure) => Self::Disk,
            Some(ReadOnly | PermissionDenied) => Self::Permission,
            Some(ConstraintViolation) => Self::Validation,
            _ => Self::Unavailable,
        }
    }
}
pub fn now() -> String {
    time::OffsetDateTime::now_utc()
        .format(time::macros::format_description!(
            "[year]-[month]-[day]T[hour]:[minute]:[second].[subsecond digits:3]Z"
        ))
        .expect("formato UTC constante")
}
fn uuid() -> String {
    uuid::Uuid::new_v4().to_string()
}
pub fn open(path: &Path) -> Result<Connection> {
    let mut db = Connection::open(path)?;
    db.busy_timeout(Duration::from_secs(2))?;
    db.execute_batch("PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;")?;
    let version = db.query_row("PRAGMA user_version", [], |r| r.get::<_, i64>(0))?;
    if matches!(version, 1 | 2) {
        let copy = path.with_extension(format!("pre-writer-{}.sqlite", uuid()));
        db.execute("VACUUM INTO ?1", [copy.to_str().ok_or(Error::Permission)?])?;
    }
    let tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
    match tx.query_row("PRAGMA user_version", [], |r| r.get::<_, i64>(0))? {
        0 => {
            tx.execute_batch(include_str!("001.sql"))?;
            tx.execute_batch(include_str!("002.sql"))?;
        }
        1 => {
            for table in ["contents", "drafts"] {
                let sql = format!("SELECT payload FROM {table}");
                let mut stmt = tx.prepare(&sql)?;
                let mut records = stmt.query([])?;
                while let Some(row) = records.next()? {
                    let record: V = serde_json::from_str(&row.get::<_, String>(0)?)?;
                    if table == "contents" {
                        require(record["schemaVersion"] == 1)?;
                    }
                    document(&record["data"])?;
                }
            }
            tx.execute_batch(include_str!("002.sql"))?;
        }
        2 | 3 => (),
        _ => return Err(Error::Unavailable),
    }
    if version < 3 {
        tx.execute_batch(include_str!("003.sql"))?;
    }
    tx.commit()?;
    Ok(db)
}
fn rows(db: &Connection, sql: &str) -> Result<Vec<V>> {
    let mut statement = db.prepare(sql)?;
    let mut result = Vec::new();
    for row in statement.query_map([], |r| r.get::<_, String>(0))? {
        result.push(serde_json::from_str(&row?)?);
    }
    Ok(result)
}
fn tree(db: &Connection) -> Result<Tree> {
    rows(db, "SELECT payload FROM nodes ORDER BY id")?
        .into_iter()
        .map(|n| Ok((string(&n, "id")?.to_owned(), n)))
        .collect()
}
fn put_node(db: &Connection, n: &V) -> Result<()> {
    node(n)?;
    db.execute("INSERT INTO nodes(id,parent,payload) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET parent=excluded.parent,payload=excluded.payload",params![string(n,"id")?,n["parentId"].as_str(),n.to_string()])?;
    Ok(())
}
fn put_body(db: &Connection, c: &V) -> Result<()> {
    db.execute("INSERT INTO contents(id,payload) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload",params![string(c,"nodeId")?,c.to_string()])?;
    assets::link(db, string(c, "nodeId")?, false, &c["data"])?;
    Ok(())
}
fn body(db: &Connection, key: &str) -> Result<V> {
    let s: String = db.query_row("SELECT payload FROM contents WHERE id=?", [key], |r| {
        r.get(0)
    })?;
    Ok(serde_json::from_str(&s)?)
}
fn prefs(db: &Connection) -> Result<V> {
    let s: String = db.query_row("SELECT prefs FROM settings", [], |r| r.get(0))?;
    let v = serde_json::from_str(&s)?;
    preferences(&v)?;
    Ok(v)
}
fn epoch(db: &Connection) -> Result<String> {
    Ok(db.query_row("SELECT epoch FROM settings", [], |r| r.get(0))?)
}
pub fn snapshot(db: &Connection) -> Result<V> {
    let mut data = json!({"nodes":rows(db,"SELECT payload FROM nodes ORDER BY id")?,"contents":rows(db,"SELECT payload FROM contents ORDER BY id")?,"settings":prefs(db)?});
    let version = assets::attach(db, &mut data)?;
    let v = json!({"format":"veloa-office-backup","version":version,"createdAt":now(),"data":data});
    if serde_json::to_vec(&v)?.len() > LIMIT {
        return Err(Error::TooLarge);
    }
    backup(&v)?;
    Ok(v)
}
pub fn atomic_write(path: &Path, bytes: &[u8]) -> Result<()> {
    let mut tmp = tempfile::NamedTempFile::new_in(path.parent().ok_or(Error::Permission)?)?;
    tmp.write_all(bytes)?;
    tmp.as_file().sync_all()?;
    tmp.persist(path).map_err(|e| Error::from(e.error))?;
    Ok(())
}
pub fn export(db: &mut Connection, path: &Path) -> Result<()> {
    let tx = db.transaction()?;
    let data = snapshot(&tx)?;
    tx.commit()?;
    atomic_write(path, &serde_json::to_vec(&data)?)
}
fn digest(data: &V) -> Result<String> {
    let mut hash = Sha256::new();
    for (table, key) in [("nodes", "id"), ("contents", "nodeId")] {
        let mut list: Vec<_> = data[table]
            .as_array()
            .ok_or(Error::Validation)?
            .iter()
            .collect();
        list.sort_by_key(|n| n[key].as_str());
        for n in list {
            hash.update(serde_json::to_vec(n)?);
        }
    }
    if let Some(list) = data["assets"].as_array() {
        let mut hashes: Vec<_> = list
            .iter()
            .map(|a| string(a, "id"))
            .collect::<Result<_>>()?;
        hashes.sort();
        hash.update(serde_json::to_vec(&hashes)?);
    }
    hash.update(serde_json::to_vec(&data["settings"])?);
    Ok(format!("{:x}", hash.finalize()))
}
pub fn restore(db: &mut Connection, input: &V, safety: &Path) -> Result<String> {
    backup(input)?;
    let data = &input["data"];
    let expected = digest(data)?;
    let tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
    if tx.query_row("SELECT EXISTS(SELECT 1 FROM drafts)", [], |r| {
        r.get::<_, bool>(0)
    })? {
        return Err(Error::Drafts);
    }
    atomic_write(safety, &serde_json::to_vec(&snapshot(&tx)?)?)?;
    tx.execute_batch("DELETE FROM contents; DELETE FROM nodes;")?;
    for a in data["assets"].as_array().into_iter().flatten() {
        assets::stage(&tx, string(a, "id")?, string(a, "encoded")?)?;
    }
    for n in data["nodes"].as_array().ok_or(Error::Validation)? {
        put_node(&tx, n)?;
    }
    for c in data["contents"].as_array().ok_or(Error::Validation)? {
        put_body(&tx, c)?;
    }
    tx.execute(
        "UPDATE settings SET prefs=?,epoch=?",
        params![data["settings"].to_string(), uuid()],
    )?;
    require(digest(&snapshot(&tx)?["data"])? == expected)?;
    tx.commit()?;
    Ok(expected)
}
pub fn verify(db: &Connection, expected: &str) -> Result<()> {
    require(digest(&snapshot(db)?["data"])? == expected)
}
pub fn parse_backup(bytes: &[u8]) -> Result<V> {
    if bytes.len() > LIMIT {
        return Err(Error::TooLarge);
    }
    let v = serde_json::from_slice(bytes)?;
    backup(&v)?;
    Ok(v)
}

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "camelCase", deny_unknown_fields)]
pub enum Operation {
    StageAsset {
        id: String,
        encoded: String,
    },
    ReadAsset {
        id: String,
    },
    List {
        offset: usize,
    },
    Preferences {},
    SetPreferences {
        prefs: V,
    },
    Create {
        kind: String,
        parent: Option<String>,
        name: String,
        data: V,
    },
    Change {
        id: String,
        revision: u64,
        action: String,
        value: Option<String>,
    },
    Open {
        id: String,
    },
    Save {
        edit: Edit,
    },
    Draft {
        edit: Edit,
    },
    Discard {
        id: String,
    },
}
#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Edit {
    id: String,
    revision: u64,
    epoch: String,
    original: String,
    name: String,
    data: V,
}

fn create(db: &Connection, kind: &str, parent: Option<String>, title: &str, data: V) -> Result<V> {
    let key = uuid();
    let t = now();
    let n = json!({"id":key,"kind":kind,"name":title,"parentId":parent,"createdAt":t,"updatedAt":t,"favorite":false,"trashedAt":null,"lastOpenedAt":null,"revision":1});
    if parent.is_some() {
        require(visible(&tree(db)?, &n)?)?;
    }
    put_node(db, &n)?;
    if kind == "doc" {
        document(&data)?;
        put_body(
            db,
            &json!({"nodeId":key,"editorType":"docs","schemaVersion":2,"updatedAt":t,"revision":1,"data":data}),
        )?;
    }
    Ok(json!(key))
}
fn change(
    db: &Connection,
    key: &str,
    revision: u64,
    action: &str,
    value: Option<String>,
) -> Result<V> {
    let mut map = tree(db)?;
    let mut n = map.get(key).ok_or(Error::Conflict)?.clone();
    if n["revision"] != revision {
        return Err(Error::Conflict);
    }
    let mut msg = "";
    if matches!(action, "restore" | "delete") {
        require(!n["trashedAt"].is_null())?;
        if action == "delete" {
            for (k, row) in &map {
                if key == k || ancestors(&map, row)?.iter().any(|p| p["id"] == key) {
                    db.execute("DELETE FROM nodes WHERE id=?", [k])?;
                }
            }
            return Ok(json!("Exclusão concluída."));
        }
        n["trashedAt"] = V::Null;
        if !visible(&map, &n)? {
            n["parentId"] = V::Null;
            msg = "Restaurado na raiz de Meus arquivos.";
        }
    } else {
        require(visible(&map, &n)?)?;
        match action {
            "rename" => n["name"] = json!(value.ok_or(Error::Validation)?),
            "trash" => {
                n["trashedAt"] = json!(now());
                msg = "Enviado para a lixeira."
            }
            "favorite" => {
                n["favorite"] = json!(!n["favorite"].as_bool().ok_or(Error::Validation)?)
            }
            "move" => {
                n["parentId"] = json!(value);
                map.insert(key.into(), n.clone());
                require(visible(&map, &n)?)?;
                for row in map.values() {
                    ancestors(&map, row)?;
                }
                msg = "Item movido.";
            }
            "duplicate" => {
                require(n["kind"] == "doc")?;
                let mut title = format!("Cópia de {}", string(&n, "name")?);
                while title.encode_utf16().count() > 255 {
                    title.pop();
                }
                create(
                    db,
                    "doc",
                    n["parentId"].as_str().map(String::from),
                    &title,
                    body(db, key)?["data"].take(),
                )?;
                return Ok(json!("Cópia criada."));
            }
            _ => return Err(Error::Validation),
        }
    }
    n["revision"] = json!(revision + 1);
    if action != "favorite" {
        n["updatedAt"] = json!(now());
    }
    put_node(db, &n)?;
    Ok(json!(msg))
}
fn active(db: &Connection, key: &str) -> Result<V> {
    id(key)?;
    let raw: Option<String> = db
        .query_row("SELECT payload FROM nodes WHERE id=?", [key], |r| r.get(0))
        .optional()?;
    let n: V = serde_json::from_str(&raw.ok_or(Error::Conflict)?)?;
    if n["kind"] != "doc"
        || !n["trashedAt"].is_null()
        || (!n["parentId"].is_null() && !visible(&tree(db)?, &n)?)
    {
        return Err(Error::Conflict);
    }
    Ok(n)
}
fn edit(db: &Connection, e: Edit, draft: bool) -> Result<V> {
    let mut n = active(db, &e.id)?;
    let mut c = body(db, &e.id)?;
    if epoch(db)? != e.epoch || c["revision"] != e.revision || n["name"] != e.original {
        return Err(Error::Conflict);
    }
    name(&e.name)?;
    document(&e.data)?;
    let t = now();
    if draft {
        assets::link(db, &e.id, true, &e.data)?;
        let d = json!({"data":e.data,"name":e.name,"updatedAt":t,"revision":e.revision});
        db.execute("INSERT INTO drafts(id,payload) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload",params![e.id,d.to_string()])?;
        return Ok(V::Null);
    }
    n["name"] = json!(e.name);
    n["updatedAt"] = json!(t);
    n["revision"] = json!(n["revision"].as_u64().ok_or(Error::Validation)? + 1);
    c["schemaVersion"] = json!(2);
    c["data"] = e.data;
    c["updatedAt"] = json!(t);
    c["revision"] = json!(e.revision + 1);
    put_node(db, &n)?;
    put_body(db, &c)?;
    db.execute("DELETE FROM drafts WHERE id=?", [&e.id])?;
    Ok(json!({"name":e.name,"epoch":e.epoch,"content":c}))
}
pub fn execute(db: &mut Connection, op: Operation) -> Result<V> {
    let tx = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let v = match op {
        Operation::StageAsset { id, encoded } => {
            assets::stage(&tx, &id, &encoded)?;
            V::Null
        }
        Operation::ReadAsset { id } => V::String(assets::read(&tx, &id)?),
        Operation::List { offset } => {
            require(offset <= i32::MAX as usize)?;
            let mut q = tx.prepare("SELECT payload FROM nodes ORDER BY id LIMIT 500 OFFSET ?")?;
            let mut items = Vec::new();
            for row in q.query_map([offset as i64], |r| r.get::<_, String>(0))? {
                items.push(serde_json::from_str::<V>(&row?)?);
            }
            V::Array(items)
        }
        Operation::Preferences {} => prefs(&tx)?,
        Operation::SetPreferences { prefs: p } => {
            preferences(&p)?;
            tx.execute("UPDATE settings SET prefs=?", [p.to_string()])?;
            V::Null
        }
        Operation::Create {
            kind,
            parent,
            name,
            data,
        } => create(&tx, &kind, parent, &name, data)?,
        Operation::Change {
            id,
            revision,
            action,
            value,
        } => change(&tx, &id, revision, &action, value)?,
        Operation::Open { id } => {
            let mut n = active(&tx, &id)?;
            n["lastOpenedAt"] = json!(now());
            put_node(&tx, &n)?;
            let raw: Option<String> = tx
                .query_row("SELECT payload FROM drafts WHERE id=?", [&id], |r| r.get(0))
                .optional()?;
            let draft = raw.map(|s| serde_json::from_str::<V>(&s)).transpose()?;
            json!({"name":n["name"],"epoch":epoch(&tx)?,"content":body(&tx,&id)?,"draft":draft})
        }
        Operation::Save { edit: e } => edit(&tx, e, false)?,
        Operation::Draft { edit: e } => edit(&tx, e, true)?,
        Operation::Discard { id } => {
            tx.execute("DELETE FROM asset_refs WHERE doc=? AND draft=1", [&id])?;
            tx.execute("DELETE FROM drafts WHERE id=?", [id])?;
            V::Null
        }
    };
    tx.commit()?;
    Ok(v)
}
