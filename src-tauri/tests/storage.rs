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

#[test]
fn foundation_exports_survive_migration_and_rollback() {
    let dir = tempdir().unwrap();
    let path = dir.path().join("workspace");
    let previous = dir.path().join("before.json");
    let mut db = open(&path).unwrap();
    for (bytes, theme) in [
        (
            include_bytes!("../../tests/web-v1.json").as_slice(),
            "light",
        ),
        (
            include_bytes!("../../tests/electron-v1.json").as_slice(),
            "dark",
        ),
    ] {
        let source = parse_backup(bytes).unwrap();
        let hash = restore(&mut db, &source, &previous).unwrap();
        drop(db);
        db = open(&path).unwrap();
        verify(&db, &hash).unwrap();
        assert_eq!(snapshot(&db).unwrap()["data"], source["data"]);
        assert_eq!(
            call(&mut db, json!({"op":"preferences"})).unwrap()["theme"],
            theme
        );
    }
    let web = parse_backup(&std::fs::read(previous).unwrap()).unwrap();
    assert_eq!(web["data"]["settings"]["theme"], "light");
}

#[test]
fn disk_full_rejects_save_and_retains_previous_revision() {
    let dir = tempdir().unwrap();
    let mut db = open(&dir.path().join("full")).unwrap();
    let b = parse_backup(LEGACY).unwrap();
    restore(&mut db, &b, &dir.path().join("before")).unwrap();
    let id = &b["data"]["nodes"][0]["id"];
    let s = call(&mut db, json!({"op":"open","id":id})).unwrap();
    let pages: i64 = db.query_row("PRAGMA page_count", [], |r| r.get(0)).unwrap();
    db.pragma_update(None, "max_page_count", pages).unwrap();
    let mut data = s["content"]["data"].clone();
    data["content"][0]["content"][0]["text"] = json!("x".repeat(100000));
    let edit = json!({"id":id,"name":"Novo","original":s["name"],"epoch":s["epoch"],"revision":1,"data":data});
    assert_eq!(
        call(&mut db, json!({"op":"save","edit":edit})),
        Err(Error::Disk)
    );
    assert_eq!(call(&mut db, json!({"op":"open","id":id})).unwrap(), s);
}

#[test]
fn folder_trash_restore_duplicate_and_cascade() {
    let mut db = open(std::path::Path::new(":memory:")).unwrap();
    let folder = call(
        &mut db,
        json!({"op":"create","kind":"folder","name":"Estudos","data":null}),
    )
    .unwrap();
    let doc=call(&mut db,json!({"op":"create","kind":"doc","name":"Notas","parent":folder,"data":{"type":"doc","content":[{"type":"paragraph"}]}})).unwrap();
    for (id, action, revision) in [
        (&doc, "favorite", 1),
        (&doc, "duplicate", 2),
        (&folder, "trash", 1),
    ] {
        call(
            &mut db,
            json!({"op":"change","id":id,"revision":revision,"action":action}),
        )
        .unwrap();
    }
    assert_eq!(
        call(&mut db, json!({"op":"open","id":doc})),
        Err(Error::Conflict)
    );
    call(
        &mut db,
        json!({"op":"change","id":folder,"revision":2,"action":"restore"}),
    )
    .unwrap();
    assert_eq!(
        call(&mut db, json!({"op":"open","id":doc})).unwrap()["name"],
        "Notas"
    );
    let items = call(&mut db, json!({"op":"list","offset":0})).unwrap();
    assert_eq!(items.as_array().unwrap().len(), 3);
    assert!(items
        .as_array()
        .unwrap()
        .iter()
        .any(|x| x["id"] == doc && x["favorite"] == true));
    for (action, revision) in [("trash", 3), ("delete", 4)] {
        call(
            &mut db,
            json!({"op":"change","id":folder,"revision":revision,"action":action}),
        )
        .unwrap();
    }
    assert_eq!(snapshot(&db).unwrap()["data"]["contents"], json!([]));
}
#[test]
fn writer_upgrade_copy_and_rollback() {
    let dir = tempdir().unwrap();
    let path = dir.path().join("old.sqlite");
    let db = rusqlite::Connection::open(&path).unwrap();
    db.execute_batch(include_str!("../src/001.sql")).unwrap();
    let b = parse_backup(LEGACY).unwrap();
    let n = &b["data"]["nodes"][0];
    let c = &b["data"]["contents"][0];
    let id = n["id"].as_str().unwrap();
    db.execute("INSERT INTO nodes VALUES(?1,NULL,?2)", [id, &n.to_string()])
        .unwrap();
    db.execute("INSERT INTO contents VALUES(?1,?2)", [id, &c.to_string()])
        .unwrap();
    db.execute("INSERT INTO drafts VALUES(?1,'{}')", [id])
        .unwrap();
    assert!(open(&path).is_err());
    assert_eq!(
        db.query_row("PRAGMA user_version", [], |r| r.get::<_, i64>(0))
            .unwrap(),
        1
    );
    db.execute(
        "UPDATE drafts SET payload=?1",
        [json!({"revision":1,"name":"Pendente","data":c["data"]}).to_string()],
    )
    .unwrap();
    drop(db);
    let mut db = open(&path).unwrap();
    assert_eq!(
        db.query_row("PRAGMA user_version", [], |r| r.get::<_, i64>(0))
            .unwrap(),
        3
    );
    let doc = call(&mut db, json!({"op":"open","id":id})).unwrap();
    assert_eq!(doc["content"], *c);
    assert_eq!(doc["draft"]["name"], "Pendente");
    let mut data = c["data"].clone();
    data["attrs"] = json!({"page":{"version":2,"paper":"LETTER","landscape":true,"top":30,"left":30,"right":20,"bottom":20,"header":"Ensaio","footer":"","numbered":true}});
    let mut edit = json!({"id":id,"name":n["name"],"original":n["name"],"epoch":doc["epoch"],"revision":c["revision"],"data":data});
    call(&mut db, json!({"op":"draft","edit":edit})).unwrap();
    drop(db);
    let mut db = open(&path).unwrap();
    assert_eq!(
        call(&mut db, json!({"op":"open","id":id})).unwrap()["draft"]["data"],
        data
    );
    edit["data"]["attrs"]["page"]["left"] = json!(0);
    assert_eq!(
        call(&mut db, json!({"op":"save","edit":edit})),
        Err(Error::Validation)
    );
    edit["data"] = data.clone();
    call(&mut db, json!({"op":"save","edit":edit})).unwrap();
    drop(db);
    let db = open(&path).unwrap();
    let snap = snapshot(&db).unwrap();
    assert_eq!(snap["version"], 2);
    assert_eq!(snap["data"]["contents"][0]["data"], data);
    let copies: Vec<_> = std::fs::read_dir(dir.path())
        .unwrap()
        .flatten()
        .filter(|f| f.file_name().to_string_lossy().contains("pre-writer"))
        .collect();
    assert_eq!(copies.len(), 2);
    for copy in copies {
        let db = rusqlite::Connection::open(copy.path()).unwrap();
        assert_eq!(
            db.query_row("PRAGMA user_version", [], |r| r.get::<_, i64>(0))
                .unwrap(),
            1
        );
    }
}
#[test]
fn table_contract_survives_backup() {
    let dir = tempdir().unwrap();
    let mut db = open(&dir.path().join("writer")).unwrap();
    let mut table: Value =
        serde_json::from_slice(include_bytes!("../../tests/table.json")).unwrap();
    let create =
        |t: &Value| json!({"op":"create","kind":"doc","name":"Tabela","parent":null,"data":t});
    call(&mut db, create(&table)).unwrap();
    let copy = snapshot(&db).unwrap();
    restore(&mut db, &copy, &dir.path().join("before")).unwrap();
    assert_eq!(snapshot(&db).unwrap()["data"]["contents"][0]["data"], table);
    table["content"][0]["content"][0]["content"]
        .as_array_mut()
        .unwrap()
        .pop();
    assert_eq!(call(&mut db, create(&table)), Err(Error::Validation));
}
#[test]
fn assets_roundtrip() {
    let dir = tempdir().unwrap();
    let path = dir.path().join("base");
    let mut db = open(&path).unwrap();
    let a: Value = serde_json::from_slice(include_bytes!("../../tests/pixel.json")).unwrap();
    let data = json!({"type":"doc","content":[{"type":"image","attrs":{"assetId":a["id"],"width":40,"alt":"Teste"}}]});
    let create = json!({"op":"create","name":"Teste","kind":"doc","parent":null,"data":data});
    assert!(call(&mut db, create.clone()).is_err());
    for _ in 0..2 {
        call(
            &mut db,
            json!({"op":"stageAsset","id":a["id"],"encoded":a["encoded"]}),
        )
        .unwrap();
    }
    let id = call(&mut db, create).unwrap();
    let s = call(&mut db, json!({"op":"open","id":id})).unwrap();
    call(&mut db,json!({"op":"draft","edit":{"id":id,"name":"Teste","original":"Teste","epoch":s["epoch"],"revision":1,"data":data}})).unwrap();
    drop(db);
    let mut db = open(&path).unwrap();
    assert_eq!(
        call(&mut db, json!({"op":"open","id":id})).unwrap()["draft"]["data"],
        data
    );
    let mut revised = data.clone();
    revised["content"][0]["attrs"]["alt"] = json!("Revisão");
    let save = json!({"op":"save","edit":{"id":id,"name":"Teste","original":"Teste","epoch":s["epoch"],"revision":1,"data":revised}});
    call(&mut db, save.clone()).unwrap();
    assert_eq!(call(&mut db, save), Err(Error::Conflict));
    drop(db);
    let mut db = open(&path).unwrap();
    let reopened = call(&mut db, json!({"op":"open","id":id})).unwrap();
    assert!(reopened["draft"].is_null());
    assert_eq!(reopened["content"]["revision"], 2);
    assert_eq!(reopened["content"]["data"], revised);
    let copy = snapshot(&db).unwrap();
    assert_eq!(copy["version"], 3);
    assert_eq!(copy["data"]["assets"], json!([a]));
    let mut fresh = open(&dir.path().join("nova")).unwrap();
    let safety = dir.path().join("safe");
    restore(&mut fresh, &copy, &safety).unwrap();
    assert_eq!(snapshot(&fresh).unwrap()["data"], copy["data"]);
    let before = restore(&mut fresh, &parse_backup(LEGACY).unwrap(), &safety).unwrap();
    let mut bad = copy.clone();
    bad["data"]["assets"][0]["encoded"] = json!("AA==");
    assert!(restore(&mut fresh, &bad, &safety).is_err());
    verify(&fresh, &before).unwrap();
    use sha2::{Digest, Sha256};
    let invalid = json!(format!("{:x}", Sha256::digest([0])));
    bad["data"]["assets"][0]["id"] = invalid.clone();
    bad["data"]["contents"][0]["data"]["content"][0]["attrs"]["assetId"] = invalid;
    assert!(restore(&mut fresh, &bad, &safety).is_err());
    verify(&fresh, &before).unwrap();
    bad["data"]["assets"] = copy["data"]["assets"].clone();
    assert!(restore(&mut fresh, &bad, &safety).is_err());
    verify(&fresh, &before).unwrap();
    fresh.execute_batch("CREATE TRIGGER abort_restore BEFORE INSERT ON contents BEGIN SELECT RAISE(ABORT,'fixture'); END;").unwrap();
    assert!(restore(&mut fresh, &copy, &safety).is_err());
    verify(&fresh, &before).unwrap();
}
#[test]
fn backup_utf8_boundary() {
    let dir = tempdir().unwrap();
    let mut db = open(&dir.path().join("db")).unwrap();
    let mut v = parse_backup(LEGACY).unwrap();
    v["version"] = json!(2);
    let before = restore(&mut db, &v, &dir.path().join("safe")).unwrap();
    let a: Value = serde_json::from_slice(include_bytes!("../../tests/pixel.json")).unwrap();
    v["version"] = json!(3);
    v["data"]["assets"] = json!([a]);
    let blocks = v["data"]["contents"][0]["data"]["content"]
        .as_array_mut()
        .unwrap();
    blocks.push(json!({"type":"image","attrs":{"assetId":a["id"],"width":40,"alt":"Ação"}}));
    blocks.push(json!({"type":"paragraph","content":[{"type":"text","text":"á"}]}));
    let index = blocks.len() - 1;
    let padding = LIMIT - 1 - serde_json::to_vec(&v).unwrap().len();
    let mut text = String::with_capacity(padding + 4);
    text.push('á');
    text.extend(std::iter::repeat_n('x', padding));
    v["data"]["contents"][0]["data"]["content"][index]["content"][0]["text"] = Value::String(text);
    for size in LIMIT - 1..=LIMIT + 1 {
        let bytes = serde_json::to_vec(&v).unwrap();
        assert_eq!(bytes.len(), size);
        if size > LIMIT {
            assert_eq!(parse_backup(&bytes), Err(Error::TooLarge));
            assert_eq!(
                restore(&mut db, &v, &dir.path().join("safe")),
                Err(Error::TooLarge)
            );
            verify(&db, &before).unwrap();
            break;
        }
        assert!(parse_backup(&bytes).is_ok());
        let Value::String(text) =
            &mut v["data"]["contents"][0]["data"]["content"][index]["content"][0]["text"]
        else {
            unreachable!()
        };
        text.push('x');
    }
}
#[test]
fn large_asset_backup() {
    use base64::{engine::general_purpose::STANDARD, Engine};
    use sha2::{Digest, Sha256};
    let dir = tempdir().unwrap();
    let mut db = open(&dir.path().join("base")).unwrap();
    let mut content = Vec::new();
    for i in 1..=2 {
        let mut state = i as u32;
        let pixels = image::RgbImage::from_fn(1500, 1500, |_, _| {
            state = state.wrapping_mul(1664525).wrapping_add(1013904223);
            let [_, r, g, b] = state.to_le_bytes();
            image::Rgb([r, g, b])
        });
        let mut bytes = std::io::Cursor::new(Vec::new());
        pixels
            .write_to(&mut bytes, image::ImageFormat::Png)
            .unwrap();
        let id = format!("{:x}", Sha256::digest(bytes.get_ref()));
        call(
            &mut db,
            json!({"op":"stageAsset","id":id,"encoded":STANDARD.encode(bytes.get_ref())}),
        )
        .unwrap();
        content.push(json!({"type":"image","attrs":{"assetId":id,"width":640,"alt":"Teste"}}))
    }
    call(&mut db,json!({"op":"create","name":"Grande","kind":"doc","parent":null,"data":{"type":"doc","content":content}})).unwrap();
    let path = dir.path().join("out.json");
    export(&mut db, &path).unwrap();
    assert!(path.metadata().unwrap().len() > 16 * 1024 * 1024);
    let backup = parse_backup(&std::fs::read(path).unwrap()).unwrap();
    let mut fresh = open(&dir.path().join("fresh")).unwrap();
    let digest = restore(&mut fresh, &backup, &dir.path().join("safe")).unwrap();
    verify(&fresh, &digest).unwrap()
}

#[test]
fn writer_format_reopen() {
    let dir = tempdir().unwrap();
    let path = dir.path().join("base");
    let mut db = open(&path).unwrap();
    let data: Value = serde_json::from_slice(include_bytes!("../../tests/format.json")).unwrap();
    let request = json!({"op":"create","kind":"doc","name":"Formato","parent":null,"data":data});
    let id = call(&mut db, request.clone()).unwrap();
    drop(db);
    let mut db = open(&path).unwrap();
    assert_eq!(
        call(&mut db, json!({"op":"open","id":id})).unwrap()["content"]["data"],
        data
    );
    let copy = snapshot(&db).unwrap();
    let mut fresh = open(&dir.path().join("nova")).unwrap();
    restore(&mut fresh, &copy, &dir.path().join("safe")).unwrap();
    assert_eq!(snapshot(&fresh).unwrap()["data"], copy["data"]);
    for bad in [
        "javascript:alert(1)",
        "file:///tmp",
        "https://a@b.org",
        "https://x.org\n",
        "mailto:x@y.org?body=x",
    ] {
        let mut v = request.clone();
        v["data"]["content"][0]["content"][0]["marks"][1]["attrs"]["href"] = json!(bad);
        assert_eq!(call(&mut db, v), Err(Error::Validation));
    }
    for (key, val) in [("indent", 121), ("line", 99), ("before", -1), ("after", 73)] {
        let mut v = request.clone();
        v["data"]["content"][0]["attrs"]["spacing"][key] = json!(val);
        assert_eq!(call(&mut db, v), Err(Error::Validation));
    }
    for key in ["family", "highlight"] {
        let mut v = request.clone();
        v["data"]["content"][0]["content"][0]["marks"][0]["attrs"][key] = json!("url(x)");
        assert_eq!(call(&mut db, v), Err(Error::Validation));
    }
}

#[test]
fn inline_asset_backup() {
    let dir = tempdir().unwrap();
    let mut db = open(&dir.path().join("base")).unwrap();
    let a: Value = serde_json::from_slice(include_bytes!("../../tests/pixel.json")).unwrap();
    let img = json!({"type":"inlineImage","attrs":{"assetId":a["id"],"width":40,"alt":"Imagem"}});
    let create = json!({"op":"create","name":"Imagem","kind":"doc","parent":null,"data":{"type":"doc","content":[{"type":"paragraph","content":[img,{"type":"text","text":"Ação"},img]}]}});
    assert!(call(&mut db, create.clone()).is_err());
    call(
        &mut db,
        json!({"op":"stageAsset","id":a["id"],"encoded":a["encoded"]}),
    )
    .unwrap();
    call(&mut db, create).unwrap();
    let copy = snapshot(&db).unwrap();
    assert_eq!(copy["data"]["assets"], json!([a]));
    let mut fresh = open(&dir.path().join("nova")).unwrap();
    restore(&mut fresh, &copy, &dir.path().join("safe")).unwrap();
    assert_eq!(snapshot(&fresh).unwrap()["data"], copy["data"]);
}
