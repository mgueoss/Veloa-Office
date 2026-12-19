use serde_json::{json, Value};
use tempfile::tempdir;
use veloa_office::*;
const LEGACY: &[u8] = include_bytes!("../../tests/backup-example.json");
fn call(db: &mut rusqlite::Connection, v: Value) -> Result<Value> {
    execute(db, serde_json::from_value(v)?)
}
#[test]
fn round_trip_reopen_and_safety_copy() {
    let dir = tempdir().unwrap();
    let path = dir.path().join("data");
    let safety = dir.path().join("previous.json");
    let mut b = parse_backup(LEGACY).unwrap();
    let mut db = open(&path).unwrap();
    let old = restore(&mut db, &b, &safety).unwrap();
    b["data"]["contents"][0]["data"]["content"][0]["content"][0]["text"] =
        json!("x".repeat(17 * 1024 * 1024));
    let stamp = restore(&mut db, &b, &safety).unwrap();
    let copy = dir.path().join("copy.json");
    export(&mut db, &copy).unwrap();
    assert!(copy.metadata().unwrap().len() > 16 * 1024 * 1024);
    drop(db);
    let mut db = open(&path).unwrap();
    verify(&db, &stamp).unwrap();
    let previous = parse_backup(&std::fs::read(safety).unwrap()).unwrap();
    let tmp = dir.path().join("rollback.json");
    assert_eq!(restore(&mut db, &previous, &tmp).unwrap(), old);
    assert_eq!(
        restore(
            &mut db,
            &parse_backup(&std::fs::read(copy).unwrap()).unwrap(),
            &tmp
        )
        .unwrap(),
        stamp
    );
}
#[test]
fn rejects_corruption_and_migration_rolls_back() {
    let dir = tempdir().unwrap();
    let path = dir.path().join("data");
    std::fs::write(&path, b"invalid sqlite").unwrap();
    assert!(open(&path).is_err());
    let path = dir.path().join("old");
    let db = rusqlite::Connection::open(&path).unwrap();
    db.execute_batch("CREATE TABLE contents(id INTEGER); INSERT INTO contents VALUES(42);")
        .unwrap();
    assert!(open(&path).is_err());
    assert!(db.prepare("SELECT * FROM nodes").is_err());
    assert_eq!(
        db.query_row("SELECT id FROM contents", [], |r| r.get::<_, i64>(0))
            .unwrap(),
        42
    );
}
#[test]
fn faults_do_not_replace_committed_workspace() {
    let dir = tempdir().unwrap();
    let path = dir.path().join("db");
    let mut db = open(&path).unwrap();
    let b = parse_backup(LEGACY).unwrap();
    let tmp = dir.path().join("safe");
    let before = restore(&mut db, &b, &tmp).unwrap();
    db.execute_batch(
        "CREATE TRIGGER fail BEFORE INSERT ON contents BEGIN SELECT RAISE(ABORT,'test'); END;",
    )
    .unwrap();
    assert!(restore(&mut db, &b, &tmp).is_err());
    verify(&db, &before).unwrap();
    let mut other = open(&path).unwrap();
    db.execute_batch("BEGIN IMMEDIATE").unwrap();
    assert!(call(&mut other, json!({"op":"preferences"})).is_err());
    db.execute_batch("ROLLBACK").unwrap();
    db.execute_batch("PRAGMA query_only=ON").unwrap();
    assert!(call(
        &mut db,
        json!({"op":"setPreferences","prefs":{"theme":"dark","locale":"pt-BR"}})
    )
    .is_err());
    verify(&db, &before).unwrap();
}
#[test]
fn hierarchy_and_native_validation() {
    let mut db = open(std::path::Path::new(":memory:")).unwrap();
    let folder = call(
        &mut db,
        json!({"op":"create","kind":"folder","name":"Folder","data":null}),
    )
    .unwrap();
    let inner = call(
        &mut db,
        json!({"op":"create","kind":"folder","name":"Inner","parent":folder,"data":null}),
    )
    .unwrap();
    assert!(call(
        &mut db,
        json!({"op":"change","action":"move","id":folder,"revision":1,"value":inner})
    )
    .is_err());
    let mut b = parse_backup(LEGACY).unwrap();
    b["data"]["contents"][0]["data"]["content"][0]["attrs"] = json!({"onclick":"no"});
    assert!(parse_backup(&serde_json::to_vec(&b).unwrap()).is_err());
    assert!(call(&mut db, json!({"op":"preferences","sql":"invalid"})).is_err());
}
#[test]
fn recover_then_commit_and_refuse_stale_revision() {
    let dir = tempdir().unwrap();
    let path = dir.path().join("db");
    let mut db = open(&path).unwrap();
    let b = parse_backup(LEGACY).unwrap();
    let id = &b["data"]["nodes"][0]["id"];
    let original = &b["data"]["nodes"][0]["name"];
    restore(&mut db, &b, &dir.path().join("safe")).unwrap();
    let request = json!({"op":"open","id":id});
    let opened = call(&mut db, request.clone()).unwrap();
    let edit = json!({"id":id,"name":"Novo","original":original,"epoch":opened["epoch"],"revision":1,"data":opened["content"]["data"]});
    call(&mut db, json!({"op":"draft","edit":edit})).unwrap();
    drop(db);
    let mut db = open(&path).unwrap();
    let restored = call(&mut db, request.clone()).unwrap();
    assert_eq!(restored["draft"]["name"], "Novo");
    assert_eq!(&restored["name"], original);
    let save = json!({"op":"save","edit":edit});
    call(&mut db, save.clone()).unwrap();
    assert_eq!(call(&mut db, save), Err(Error::Conflict));
    assert!(call(&mut db, request).unwrap()["draft"].is_null());
}
