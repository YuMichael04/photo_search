// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/

mod database;
mod file;
mod model;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            file::read_files,
            file::get_images_paginated,
            file::scan_directories,
            file::get_total_count,
            file::clear_path_images,
            file::get_album_dirs,
            file::init_database,
            file::has_directories_set,
            file::has_scan_completed
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
