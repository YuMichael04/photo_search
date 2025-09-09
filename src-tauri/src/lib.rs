// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/

use tauri::Manager;
use tokio::sync::Mutex;
use tracing::Level;
use tracing_subscriber::EnvFilter;

mod database;
mod file;
mod i18n;
mod model;
mod python;
mod utils;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            match app.path().resource_dir() {
                Ok(resource_dir) => {
                    #[cfg(debug_assertions)]
                    {
                        tracing_subscriber::fmt()
                            .with_env_filter(EnvFilter::new("sqlx::query=trace"))
                            .with_max_level(Level::INFO)
                            .init();
                    }

                    #[cfg(not(debug_assertions))]
                    {
                        use std::path::PathBuf;
                        use tracing_appender;
                        
                        let file_appender = tracing_appender::rolling::never(
                            PathBuf::from(&resource_dir).join("resources/data"),
                            "app.log",
                        );
                        let (non_blocking, _guard) = tracing_appender::non_blocking(file_appender);
                        tracing_subscriber::fmt()
                            .with_writer(non_blocking)
                            .with_env_filter(EnvFilter::new("sqlx::query=trace"))
                            .with_ansi(false)
                            .with_max_level(Level::INFO)
                            .init();
                        std::mem::forget(_guard);
                    }

                    app.manage(Mutex::new(python::PyChild::new(&resource_dir)));

                    let rt = tokio::runtime::Runtime::new().unwrap();
                    rt.block_on(async {
                        let db_res = database::Database::new(&resource_dir, "photos.db");
                        if let Ok(db) = db_res.await {
                            app.manage(Mutex::new(db));
                        }
                    });
                }
                Err(_) => {
                    println!("Failed to get resource directory");
                }
            }
            Ok(())
        })
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            file::get_images_paginated,
            file::scan_directories,
            file::get_total_count,
            file::clear_path_images,
            file::get_album_dirs,
            file::init_database,
            file::has_directories_set,
            model::search,
            i18n::get_language_resource,
            i18n::save_language_preference,
            i18n::get_language_preference,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
