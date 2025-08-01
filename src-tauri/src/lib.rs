// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/

// use std::sync::{Arc, Mutex};

use tokio::sync::{Mutex};
// use tauri::{Manager};

// use crate::python::PyMessage;
// use tauri_plugin_shell::process::{CommandChild, CommandEvent};
// use tauri_plugin_shell::ShellExt;
// use tokio::signal;

mod database;
mod file;
mod model;
mod python;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // 用 Arc<Mutex<Option<...>>> 存储子进程
    // let child_process: Arc<Mutex<Option<CommandChild>>> = Arc::new(Mutex::new(None));

    // let child_process_clone = child_process.clone();

    // let (tx, mut rx) = broadcast::channel::<()>(1);

    tauri::Builder::default()
        .manage(Mutex::new(python::PyChild::new()))
        // .setup(move |app| {
        //     let handle = app.handle().clone();
        //     let child_ref = child_process_clone.clone();
        //     tauri::async_runtime::spawn(async move {
        //         let (mut rx, child) = handle
        //             .shell()
        //             .command("/Users/qmp/Desktop/rag/bin/python")
        //             .arg("/Users/qmp/Desktop/rag/jina.py")
        //             .spawn()
        //             .expect("Failed to spawn python");

        //         // 保存子进程句柄
        //         *child_ref.lock().unwrap() = Some(child);

        //         // 可选：监听输出（如 print()）
        //         while let Some(event) = rx.recv().await {
        //             if let CommandEvent::Stdout(line) = event {
        //                 println!("[Python]: {:?}", String::from_utf8(line));
        //             }
        //         }
        //     });

        //     tauri::async_runtime::spawn(async {
        //         signal::ctrl_c()
        //             .await
        //             .expect("Failed to install Ctrl+C handler");

        //         println!("Ctrl+C received. Exiting...");
        //         std::process::exit(0);
        //     });
        //     Ok(())
        // })
        // .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_fs::init())
        // .plugin(tauri_plugin_devtools::init())
        // .on_window_event(move |window, event| {
            // let child_process = child_process.clone();

            // // 在主窗口关闭时尝试终止子进程
            // match event {
                // tauri::WindowEvent::Destroyed { .. }
                // | tauri::WindowEvent::CloseRequested { .. } => {
                    // if let Some(child) = child_process.lock().unwrap().take() {
                    //     let _ = child.kill(); // 尝试结束子进程
                    //     println!("Subprocess killed.");
                    // }
                    // let app = window.app_handle().clone();
                    // let tx_clone = tx.clone();
                    // tokio::spawn(async move {
                    //     let state= app.state::<Mutex<python::PyChild>>();
                    //     let mut state = state.lock().await;
                    //     let _ = state.send::<String, String>(PyMessage {cmd: "exit".to_string(), data: "".to_string()});
                    //     // 发送信号表示任务完成
                    //     let _ = tx_clone.send(());
                    // });
                // }
                // _ => {}
            // }
        // })
        .invoke_handler(tauri::generate_handler![
            file::get_images_paginated,
            file::scan_directories,
            file::get_total_count,
            file::clear_path_images,
            file::get_album_dirs,
            file::init_database,
            file::has_directories_set,
            model::search,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");

    // 在异步上下文中等待完成
    // tauri::async_runtime::block_on(async {
    //     let _ = rx.recv().await;
    // });
}
