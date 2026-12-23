use crate::{Error, Result};
use serde_json::{json, Value as V};
use std::collections::{BTreeMap, HashSet};
pub type Tree = BTreeMap<String, V>;
pub const LIMIT: usize = 64 * 1024 * 1024;

pub fn require(test: bool) -> Result<()> {
    if test {
        Ok(())
    } else {
        Err(Error::Validation)
    }
}
pub fn string<'a>(v: &'a V, k: &str) -> Result<&'a str> {
    v[k].as_str().ok_or(Error::Validation)
}
fn fields(v: &V, keys: &[&str]) -> Result<()> {
    let obj = v.as_object().ok_or(Error::Validation)?;
    require(obj.len() == keys.len() && keys.iter().all(|k| obj.contains_key(*k)))
}
pub fn id(s: &str) -> Result<()> {
    let u = uuid::Uuid::parse_str(s).map_err(|_| Error::Validation)?;
    require(
        u.to_string().eq_ignore_ascii_case(s)
            && u.get_version_num() == 4
            && u.get_variant() == uuid::Variant::RFC4122,
    )
}
fn time(v: &V) -> bool {
    v.as_str().is_some_and(|t| {
        t.ends_with('Z')
            && time::OffsetDateTime::parse(t, &time::format_description::well_known::Rfc3339)
                .is_ok()
    })
}
pub fn name(s: &str) -> Result<()> {
    require(!s.trim().is_empty() && s.encode_utf16().count() <= 255)
}
pub fn preferences(v: &V) -> Result<()> {
    fields(v, &["theme", "locale"])?;
    require(v["locale"] == "pt-BR" && matches!(string(v, "theme")?, "light" | "dark" | "system"))
}
fn revision(v: &V) -> bool {
    v.as_u64()
        .is_some_and(|n| n > 0 && n < 9_007_199_254_740_991)
}
pub fn node(v: &V) -> Result<()> {
    fields(
        v,
        &[
            "id",
            "kind",
            "name",
            "parentId",
            "createdAt",
            "updatedAt",
            "lastOpenedAt",
            "trashedAt",
            "favorite",
            "revision",
        ],
    )?;
    id(string(v, "id")?)?;
    name(string(v, "name")?)?;
    if !v["parentId"].is_null() {
        id(string(v, "parentId")?)?;
    }
    require(
        matches!(string(v, "kind")?, "doc" | "folder")
            && v["favorite"].is_boolean()
            && revision(&v["revision"])
            && time(&v["createdAt"])
            && time(&v["updatedAt"])
            && ["trashedAt", "lastOpenedAt"]
                .iter()
                .all(|k| v[k].is_null() || time(&v[k])),
    )
}
pub fn ancestors<'a>(tree: &'a Tree, n: &V) -> Result<Vec<&'a V>> {
    let mut path = Vec::new();
    let mut cursor = n["parentId"].as_str();
    while let Some(key) = cursor {
        let p = tree.get(key).ok_or(Error::Validation)?;
        require(path.len() < 64 && p["kind"] == "folder")?;
        path.push(p);
        cursor = p["parentId"].as_str();
    }
    Ok(path)
}
pub fn visible(tree: &Tree, n: &V) -> Result<bool> {
    Ok(n["trashedAt"].is_null() && ancestors(tree, n)?.iter().all(|p| p["trashedAt"].is_null()))
}
fn safe_link(s: &str) -> bool {
    if s.len() > 2048 || !s.bytes().all(|c| c.is_ascii_graphic()) {
        return false;
    }
    let host = if let Some(mail) = s.strip_prefix("mailto:") {
        let Some((user, h)) = mail.split_once('@') else {
            return false;
        };
        if user.is_empty()
            || !user
                .bytes()
                .all(|c| c.is_ascii_alphanumeric() || b"._+-".contains(&c))
        {
            return false;
        }
        h
    } else if let Some(web) = s
        .strip_prefix("https://")
        .or_else(|| s.strip_prefix("http://"))
    {
        let at = web.find(['/', '?', '#']).unwrap_or(web.len());
        if !web[at..]
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || b"._~:/?#@!$&'()*+,;=%-".contains(&c))
        {
            return false;
        }
        &web[..at]
    } else {
        return false;
    };
    host.rsplit_once('.')
        .is_some_and(|(_, tld)| tld.len() >= 2 && tld.bytes().all(|c| c.is_ascii_alphabetic()))
        && host.split('.').all(|part| {
            (1..=63).contains(&part.len())
                && !part.starts_with('-')
                && !part.ends_with('-')
                && part.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'-')
        })
}
fn visit(v: &V, depth: usize, count: &mut usize) -> Result<()> {
    *count += 1;
    require(depth <= 48 && *count <= 100000)?;
    let tag = string(v, "type")?;
    let obj = v.as_object().ok_or(Error::Validation)?;
    require(
        obj.keys()
            .all(|k| matches!(k.as_str(), "type" | "attrs" | "content" | "marks" | "text")),
    )?;
    require((tag == "doc") == (depth == 0) && (tag == "text") == obj.contains_key("text"))?;
    if let Some(marks) = obj.get("marks") {
        require(matches!(tag, "text" | "hardBreak" | "inlineImage"))?;
        let mut seen = HashSet::new();
        for m in marks.as_array().ok_or(Error::Validation)? {
            if m["type"] == "writerLink" {
                fields(m, &["type", "attrs"])?;
                fields(&m["attrs"], &["href"])?;
                require(seen.insert("writerLink") && safe_link(string(&m["attrs"], "href")?))?;
                continue;
            }
            if m["type"] == "typography" {
                fields(m, &["type", "attrs"])?;
                let a = &m["attrs"];
                require(a.as_object().is_some_and(|map| {
                    map.keys()
                        .all(|k| matches!(k.as_str(), "size" | "color" | "family" | "highlight"))
                }))?;
                if let Some(f) = a.get("family") {
                    require(matches!(f.as_str(), Some("Roboto" | "Liberation Serif")))?;
                }
                require(
                    a["highlight"].is_null()
                        || matches!(
                            a["highlight"].as_str(),
                            Some("#fff2a8" | "#c0f4d8" | "#cde5ff" | "#ffd4df")
                        ),
                )?;
                let c = string(a, "color")?;
                require(
                    seen.insert("typography")
                        && matches!(a["size"].as_u64(), Some(6..=96))
                        && c.len() == 7
                        && c.starts_with('#')
                        && c[1..]
                            .bytes()
                            .all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase()),
                )?;
                continue;
            }
            fields(m, &["type"])?;
            let t = string(m, "type")?;
            require(matches!(t, "bold" | "italic" | "underline" | "strike") && seen.insert(t))?;
        }
    }
    if matches!(tag, "tableCell" | "tableHeader") {
        let a = &v["attrs"];
        require(a["colspan"] == 1 && a["rowspan"] == 1 && a.get("colwidth").is_some())?;
    }
    if tag == "image" || tag == "inlineImage" {
        let a = &v["attrs"];
        fields(a, &["assetId", "width", "alt"])?;
        let hash = string(a, "assetId")?;
        return require(
            (if tag == "image" {
                depth == 1
            } else {
                depth >= 2
            }) && !obj.contains_key("content")
                && hash.len() == 64
                && hash
                    .bytes()
                    .all(|b| b.is_ascii_hexdigit() && !b.is_ascii_uppercase())
                && matches!(a["width"].as_u64(), Some(1..=2000))
                && string(a, "alt")?.encode_utf16().count() <= 512,
        );
    }
    if let Some(a) = obj.get("attrs") {
        let attrs = a.as_object().ok_or(Error::Validation)?;
        if tag == "doc" {
            fields(a, &["page"])?;
        }
        require(matches!(
            tag,
            "doc" | "heading" | "paragraph" | "orderedList" | "tableCell" | "tableHeader"
        ))?;
        for (key, value) in attrs {
            require(match (tag, key.as_str()) {
                ("tableCell" | "tableHeader", "colspan" | "rowspan") => value == 1,
                ("tableCell" | "tableHeader", "align") => {
                    value.is_null() || matches!(value.as_str(), Some("left" | "right" | "center"))
                }
                ("tableCell" | "tableHeader", "colwidth") => {
                    value.is_null()
                        || value.as_array().is_some_and(|a| {
                            a.len() == 1 && matches!(a[0].as_u64(), Some(1..=10000))
                        })
                }
                ("doc", "page") => {
                    if !value.is_null() {
                        fields(
                            value,
                            &[
                                "version",
                                "paper",
                                "landscape",
                                "top",
                                "right",
                                "bottom",
                                "left",
                                "header",
                                "footer",
                                "numbered",
                            ],
                        )?;
                        require(
                            value["version"] == 2
                                && matches!(string(value, "paper")?, "A4" | "LETTER")
                                && value["landscape"].is_boolean()
                                && value["numbered"].is_boolean(),
                        )?;
                        for k in ["top", "right", "bottom", "left"] {
                            require(matches!(value[k].as_u64(), Some(15..=50)))?;
                        }
                        for k in ["header", "footer"] {
                            let line = string(value, k)?;
                            require(
                                line.encode_utf16().count() <= 48
                                    && !line.chars().any(char::is_control),
                            )?;
                        }
                    }
                    true
                }
                ("heading" | "paragraph", "spacing") => {
                    if !value.is_null() {
                        fields(value, &["line", "before", "after", "indent"])?;
                        require(
                            matches!(value["line"].as_u64(), Some(100..=300))
                                && matches!(value["before"].as_u64(), Some(0..=72))
                                && matches!(value["after"].as_u64(), Some(0..=72))
                                && matches!(value["indent"].as_u64(), Some(0..=120)),
                        )?;
                    }
                    true
                }
                ("heading" | "paragraph", "breakBefore") => value.is_boolean(),
                ("heading", "level") => matches!(value.as_u64(), Some(1..=3)),
                ("heading" | "paragraph", "textAlign") => {
                    value.is_null()
                        || matches!(
                            value.as_str(),
                            Some("center" | "left" | "right" | "justify")
                        )
                }
                ("orderedList", "start") => value.as_u64().is_some_and(|n| n <= 2147483647),
                ("orderedList", "type") => {
                    value.is_null() || matches!(value.as_str(), Some("1" | "a" | "i" | "A" | "I"))
                }
                _ => false,
            })?;
        }
    }
    if tag == "heading" {
        require(v["attrs"]["level"].is_number())?;
    }
    if tag == "text" {
        require(!string(v, "text")?.is_empty())?;
    }
    let children = match obj.get("content") {
        None => &[][..],
        Some(c) => c.as_array().ok_or(Error::Validation)?.as_slice(),
    };
    require(match tag {
        "table" => {
            let n = children
                .first()
                .and_then(|row| row["content"].as_array())
                .ok_or(Error::Validation)?
                .len();
            (1..=100).contains(&n)
                && children.len() <= 2000
                && children.iter().all(|row| {
                    row["content"]
                        .as_array()
                        .is_some_and(|cells| cells.len() == n)
                })
        }
        "tableCell" | "tableHeader" | "tableRow" | "doc" | "bulletList" | "orderedList" => {
            !children.is_empty()
        }
        "listItem" => children.first().is_some_and(|c| c["type"] == "paragraph"),
        "heading" | "paragraph" => true,
        "text" | "hardBreak" | "inlineImage" => !obj.contains_key("content"),
        _ => false,
    })?;
    for c in children {
        let ct = string(c, "type")?;
        require(match tag {
            "table" => ct == "tableRow",
            "tableRow" => matches!(ct, "tableCell" | "tableHeader"),
            "doc" | "listItem" | "tableHeader" | "tableCell" => {
                matches!(
                    ct,
                    "paragraph" | "heading" | "bulletList" | "orderedList" | "table" | "image"
                )
            }
            "heading" | "paragraph" => matches!(ct, "text" | "hardBreak" | "inlineImage"),
            _ => ct == "listItem",
        })?;
        visit(c, depth + 1, count)?;
    }
    Ok(())
}
pub fn document(v: &V) -> Result<()> {
    visit(v, 0, &mut 0)
}
// Count the exact compact UTF-8 representation without allocating another backup.
#[derive(Default)]
struct BackupSize(usize);
impl std::io::Write for BackupSize {
    fn write(&mut self, buf: &[u8]) -> std::io::Result<usize> {
        self.0 = self.0.saturating_add(buf.len());
        if self.0 > LIMIT {
            return Err(std::io::ErrorKind::FileTooLarge.into());
        }
        Ok(buf.len())
    }
    fn flush(&mut self) -> std::io::Result<()> {
        Ok(())
    }
}
pub fn backup(v: &V) -> Result<()> {
    serde_json::to_writer(BackupSize::default(), v).map_err(|_| Error::TooLarge)?;
    fields(v, &["format", "version", "createdAt", "data"])?;
    require(
        matches!(v["version"].as_u64(), Some(1..=3))
            && v["format"] == "veloa-office-backup"
            && time(&v["createdAt"]),
    )?;
    let d = &v["data"];
    if v["version"] == 3 {
        fields(d, &["nodes", "contents", "settings", "assets"])?;
    } else {
        fields(d, &["nodes", "contents", "settings"])?;
    }
    preferences(&d["settings"])?;
    let ns = d["nodes"].as_array().ok_or(Error::Validation)?;
    let cs = d["contents"].as_array().ok_or(Error::Validation)?;
    require(ns.len() <= 20000 && cs.len() <= ns.len())?;
    let mut tree = Tree::new();
    let mut docs = HashSet::new();
    for n in ns {
        node(n)?;
        let key = string(n, "id")?;
        require(tree.insert(key.into(), n.clone()).is_none())?;
        if n["kind"] == "doc" {
            docs.insert(key);
        }
    }
    for n in ns {
        ancestors(&tree, n)?;
    }
    for c in cs {
        fields(
            c,
            &[
                "nodeId",
                "editorType",
                "schemaVersion",
                "revision",
                "data",
                "updatedAt",
            ],
        )?;
        require(
            (c["schemaVersion"] == json!(1) || (v["version"] != 1 && c["schemaVersion"] == 2))
                && c["editorType"] == "docs"
                && revision(&c["revision"])
                && time(&c["updatedAt"])
                && docs.remove(string(c, "nodeId")?),
        )?;
        document(&c["data"])?;
    }
    crate::assets::validate(d)?;
    require(docs.is_empty())
}
