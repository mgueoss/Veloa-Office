use super::*;
use base64::{engine::general_purpose::STANDARD, Engine};
use image::{ImageFormat, ImageReader};
use std::collections::BTreeSet;
use std::io::Cursor;

pub fn ids(data: &V) -> BTreeSet<String> {
    let mut set = BTreeSet::new();
    fn walk(v: &V, out: &mut BTreeSet<String>) {
        if v["type"] == "image" || v["type"] == "inlineImage" {
            out.insert(
                v["attrs"]["assetId"]
                    .as_str()
                    .unwrap_or_default()
                    .to_owned(),
            );
        }
        if let Some(children) = v["content"].as_array() {
            for child in children {
                walk(child, out)
            }
        }
    }
    walk(data, &mut set);
    set
}
fn decode(id: &str, s: &str) -> Result<Vec<u8>> {
    require(s.len() <= 8388608usize.div_ceil(3) * 4)?;
    let bytes = STANDARD.decode(s).map_err(|_| Error::Validation)?;
    require(bytes.len() <= 8388608 && format!("{:x}", Sha256::digest(&bytes)) == id)?;
    let format = image::guess_format(&bytes).map_err(|_| Error::Validation)?;
    require(matches!(format, ImageFormat::Png | ImageFormat::Jpeg))?;
    let reader = || ImageReader::with_format(Cursor::new(&bytes), format);
    let (w, h) = reader().into_dimensions().map_err(|_| Error::Validation)?;
    require(w > 0 && h > 0 && u64::from(w) * u64::from(h) <= 20_000_000)?;
    let mut r = reader();
    let mut limits = image::Limits::default();
    limits.max_alloc = Some(192 * 1024 * 1024);
    r.limits(limits);
    r.decode().map_err(|_| Error::Validation)?;
    Ok(bytes)
}
pub fn stage(db: &Connection, id: &str, s: &str) -> Result<()> {
    let bytes = decode(id, s)?;
    db.execute(
        "INSERT INTO assets VALUES(?,?) ON CONFLICT(id) DO NOTHING",
        params![id, bytes],
    )?;
    Ok(())
}
pub fn read(db: &Connection, id: &str) -> Result<String> {
    let bytes: Vec<u8> = db.query_row("SELECT bytes FROM assets WHERE id=?", [id], |r| r.get(0))?;
    require(format!("{:x}", Sha256::digest(&bytes)) == id)?;
    Ok(STANDARD.encode(bytes))
}
pub fn link(db: &Connection, id: &str, draft: bool, data: &V) -> Result<()> {
    db.execute(
        "DELETE FROM asset_refs WHERE doc=? AND (draft=? OR ?=0)",
        params![id, draft, draft],
    )?;
    for hash in ids(data) {
        db.execute(
            "INSERT INTO asset_refs VALUES(?,?,?)",
            params![id, draft, hash],
        )?;
    }
    Ok(())
}
fn used(data: &V) -> BTreeSet<String> {
    data["contents"]
        .as_array()
        .into_iter()
        .flatten()
        .flat_map(|c| ids(&c["data"]))
        .collect()
}
pub fn attach(db: &Connection, data: &mut V) -> Result<u8> {
    let mut list = Vec::new();
    let mut size = 0;
    for id in used(data) {
        let encoded = read(db, &id)?;
        size += encoded.len();
        if size > LIMIT {
            return Err(Error::TooLarge);
        }
        list.push(json!({"id":id,"encoded":encoded}));
    }
    if list.is_empty() {
        return Ok(2);
    }
    data["assets"] = V::Array(list);
    Ok(3)
}
pub fn validate(data: &V) -> Result<()> {
    let mut missing = used(data);
    if let Some(list) = data.get("assets") {
        let rows = list.as_array().ok_or(Error::Validation)?;
        require(!rows.is_empty())?;
        for a in rows {
            let id = string(a, "id")?;
            require(a.as_object().is_some_and(|m| m.len() == 2) && missing.remove(id))?;
            decode(id, string(a, "encoded")?)?;
        }
    }
    require(missing.is_empty())
}
