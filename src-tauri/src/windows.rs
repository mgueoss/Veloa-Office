use rusqlite::Connection;
use serde::Deserialize;
use serde_json::{json, Value};
use std::{
    io::Read,
    path::PathBuf,
    sync::{Arc, Mutex},
};
use tauri::Manager;
use veloa_office::{
    atomic_write, execute, export, now, open, parse_backup, restore, verify, Error, Operation,
    Result, LIMIT,
};

struct Store {
    path: PathBuf,
    connection: Option<Connection>,
    pending: Option<(String, Value)>,
}
impl Store {
    fn db(&mut self) -> Result<&mut Connection> {
        if self.connection.is_none() {
            std::fs::create_dir_all(self.path.parent().ok_or(Error::Permission)?)?;
            self.connection = Some(open(&self.path)?);
        }
        self.connection.as_mut().ok_or(Error::Unavailable)
    }
    fn prepare(&mut self, bytes: Vec<u8>) -> Result<Value> {
        let v = parse_backup(&bytes)?;
        let token = uuid::Uuid::new_v4().to_string();
        let preview =
            json!({"token":token,"text":String::from_utf8(bytes).map_err(|_|Error::Validation)?});
        self.pending = Some((token, v));
        Ok(preview)
    }
    fn apply(&mut self, token: String) -> Result<Value> {
        let (expected, v) = self.pending.as_ref().ok_or(Error::Validation)?;
        if token != *expected {
            return Err(Error::Validation);
        }
        let backup = format!("antes-{}.veloa-backup.json", uuid::Uuid::new_v4());
        let path = self.path.with_file_name(&backup);
        let hash = restore(
            self.connection.as_mut().ok_or(Error::Unavailable)?,
            v,
            &path,
        )?;
        self.pending = None;
        self.connection = None;
        verify(self.db()?, &hash)?;
        Ok(json!({"hash":hash,"backup":backup}))
    }
}
type Shared = Arc<Mutex<Store>>;
#[derive(Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase", deny_unknown_fields)]
enum Request {
    Storage {
        operation: Operation,
    },
    Pick {},
    DropBackup {
        text: String,
    },
    Restore {
        token: String,
    },
    Cancel {
        token: String,
    },
    Backup {},
    SaveWriter {
        pdf: bool,
        filename: String,
        encoded: String,
    },
    Export {
        filename: String,
        text: String,
        html: bool,
    },
}
fn choose(filename: &str, ext: &str) -> Result<Option<PathBuf>> {
    if filename.contains(['/', '\\', ':']) || filename.len() > 1024 {
        return Err(Error::Validation);
    }
    let path = rfd::FileDialog::new()
        .set_file_name(filename)
        .add_filter(ext, &[ext])
        .save_file();
    if let Some(p) = &path {
        if !p
            .extension()
            .is_some_and(|s| s.to_string_lossy().eq_ignore_ascii_case(ext))
        {
            return Err(Error::Validation);
        }
    }
    Ok(path)
}
fn process(state: Shared, request: Request) -> std::result::Result<Value, Error> {
    let lock = || state.lock().map_err(|_| Error::Unavailable);
    match request {
        Request::Storage { operation } => execute(lock()?.db()?, operation),
        Request::Pick {} => {
            let Some(path) = rfd::FileDialog::new()
                .add_filter("Backup Veloa", &["json"])
                .pick_file()
            else {
                return Ok(Value::Null);
            };
            if !path
                .extension()
                .is_some_and(|s| s.to_string_lossy().eq_ignore_ascii_case("json"))
            {
                return Err(Error::Validation);
            }
            let mut bytes = Vec::new();
            std::fs::File::open(path)?
                .take(LIMIT as u64 + 1)
                .read_to_end(&mut bytes)?;
            lock()?.prepare(bytes)
        }
        Request::DropBackup { text } => lock()?.prepare(text.into_bytes()),
        Request::Restore { token } => lock()?.apply(token),
        Request::Cancel { token } => {
            let mut store = lock()?;
            if store.pending.as_ref().is_some_and(|(key, _)| *key == token) {
                store.pending = None;
            }
            Ok(Value::Null)
        }
        Request::SaveWriter {
            filename,
            encoded,
            pdf,
        } => {
            use base64::{engine::general_purpose::STANDARD, Engine as _};
            if encoded.len() > LIMIT.div_ceil(3) * 4 {
                return Err(Error::TooLarge);
            }
            let bytes = STANDARD.decode(encoded).map_err(|_| Error::Validation)?;
            let ext = if pdf {
                if bytes.len() > LIMIT
                    || !bytes.starts_with(b"%PDF-")
                    || !bytes.trim_ascii_end().ends_with(b"%%EOF")
                {
                    return Err(Error::Validation);
                }
                "pdf"
            } else {
                if bytes.len() > 25 * 1024 * 1024 || !bytes.starts_with(b"PK\x03\x04") {
                    return Err(Error::Validation);
                }
                "docx"
            };
            let Some(path) = choose(&filename, ext)? else {
                return Ok(json!(false));
            };
            atomic_write(&path, &bytes)?;
            Ok(json!(true))
        }
        Request::Backup {} => {
            if let Some(path) = choose(&format!("{}.veloa-backup.json", &now()[..10]), "json")? {
                export(lock()?.db()?, &path)?;
            }
            Ok(Value::Null)
        }
        Request::Export {
            filename,
            text,
            html,
        } => {
            if let Some(path) = choose(&filename, if html { "html" } else { "txt" })? {
                atomic_write(&path, text.as_bytes())?;
            }
            Ok(Value::Null)
        }
    }
}
#[tauri::command]
async fn office(
    state: tauri::State<'_, Shared>,
    request: Request,
) -> std::result::Result<Value, Error> {
    let shared = state.inner().clone();
    tauri::async_runtime::spawn_blocking(move || process(shared, request))
        .await
        .map_err(|_| Error::Unavailable)?
}
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .on_page_load(|window, _| {
            let _ = window.show();
        })
        .setup(|app| {
            let path = app.path().app_data_dir()?.join("office.sqlite");
            app.manage(Arc::new(Mutex::new(Store {
                path,
                connection: None,
                pending: None,
            })));
            tauri::WebviewWindowBuilder::from_config(app, &app.config().app.windows[0])?
                .on_navigation(|url| {
                    matches!(url.scheme(), "http" | "https")
                        && url.host_str() == Some("tauri.localhost")
                        && url.port().is_none()
                })
                .on_new_window(|_, _| tauri::webview::NewWindowResponse::Deny)
                .build()?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![office])
        .run(tauri::generate_context!())
        .expect("Falha ao iniciar o Veloa Office");
}
