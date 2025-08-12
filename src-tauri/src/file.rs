use crate::database::{Database, DirSetting, PaginatedResponse};
use crate::python::{PyChild, PyMessage};
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager, State};
use tokio::sync::Mutex;
use uuid::Uuid;

#[derive(Debug, Serialize, Deserialize)]
pub struct PaginationParams {
    pub page: i32,
    pub per_page: i32,
    pub album_id: Option<String>,
}

#[tauri::command]
pub async fn get_images_paginated(
    db: State<'_, Mutex<Database>>,
    params: PaginationParams,
) -> Result<PaginatedResponse, String> {
    db.lock().await.get_images_paginated(params.page, params.per_page, params.album_id.as_deref())
        .await
        .map_err(|e| format!("Query error: {}", e))
}

#[tauri::command]
pub async fn scan_directories(app: AppHandle, directories: Vec<String>) -> Result<usize, String> {
    let state = app.state::<Mutex<Database>>();
    let db = state.lock().await;

    let existing_dirs = db
        .list_dir_settings()
        .await
        .map_err(|e| format!("List directories error: {}", e))?;

    // 如果已经扫描过且目录相同，则跳过扫描
    if !existing_dirs.is_empty() && directories == existing_dirs {
        // 返回现有图片数量
        return db
            .get_total_count()
            .await
            .map(|count| count as usize)
            .map_err(|e| format!("Count error: {}", e));
    }

    for dir in &directories {
        let mut insert = false;
        for exist in &existing_dirs {
            if exist.contains(dir) {
                break;
            }
            insert = true;
        }
        if insert {
            db.insert_dir(DirSetting {
                id: Uuid::new_v4().to_string(),
                file_dir: dir.to_string(),
            })
            .await
            .map_err(|e| format!("Insert error: {}", e))?;
        }
    }

    let (count, increment) = db
        .scan_and_store_images(directories)
        .await
        .map_err(|e| format!("Scan error: {}", e))?;

    if increment.len() > 0 {
        let app_ref = app.clone();
        tokio::task::spawn(async move {
            increment_sync(app_ref.clone(), increment).await;
        });
    }

    Ok(count)
}

#[derive(Debug, Serialize, Deserialize)]
struct VisionItem {
    pub path: String,
    pub content: String,
}

#[tauri::command]
pub async fn get_total_count(db: State<'_, Mutex<Database>>) -> Result<i64, String> {

    db.lock().await.get_total_count()
        .await
        .map_err(|e| format!("Count error: {}", e))
}

#[tauri::command]
pub async fn clear_path_images(db: State<'_, Mutex<Database>>, path: &str) -> Result<(), String> {

    db.lock().await.delete_dir(path)
        .await
        .map_err(|e| format!("Delete directory error: {}", e))?;

    db.lock().await.clear_all_images(path)
        .await
        .map_err(|e| format!("Clear error: {}", e))
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ScanProgress {
    pub current: usize,
    pub total: usize,
    pub current_file: String,
}

#[tauri::command]
pub async fn get_album_dirs(db: State<'_, Mutex<Database>>) -> Result<Vec<String>, String> {

    db.lock().await.list_dir_settings()
        .await
        .map_err(|e| format!("List directories error: {}", e))
}

// 初始化数据库
#[tauri::command]
pub async fn init_database(app: AppHandle) -> Result<(), String> {
    let state = app.state::<Mutex<Database>>();
    let db = state.lock().await;

    let exist_dirs = db
        .list_dir_settings()
        .await
        .map_err(|e| format!("List directories error: {}", e))?;

    // 如果存在数据则转为后台任务扫描并录入数据库
    if exist_dirs.len() > 0 {
        let app_ref = app.clone();
        let exist_dirs_clone = exist_dirs.clone();
        tokio::task::spawn(async move {
            let state = app_ref.state::<Mutex<Database>>();
            let db = state.lock().await;
            if let Ok((_, increment)) = db.scan_and_store_images(exist_dirs_clone).await {
                increment_sync(app_ref.clone(), increment).await;
            }
        });
    } else {
        let (_, increment) = db
            .scan_and_store_images(exist_dirs)
            .await
            .map_err(|e| format!("Scan and store images error: {}", e))?;

        increment_sync(app.clone(), increment).await;
    }

    Ok(())
}

async fn increment_sync(app: AppHandle, increment: Vec<String>) {
    if increment.len() == 0 {
        return;
    }

    let path_result = app.path().resource_dir();
    if path_result.is_err() {
        tracing::error!("Failed to get resource directory");
        return;
    }

    let mut model = PyChild::new(&path_result.unwrap());
    if let Ok(res) = model.send::<Vec<String>, String>(PyMessage {
        cmd: "vision".to_string(),
        data: increment,
    }) {
        let data: Vec<VisionItem> = serde_json::from_str(&res).unwrap();
        let state_ref = app.state::<Mutex<PyChild>>();
        let mut milvus = state_ref.lock().await;
        let res: String = milvus
            .send(PyMessage {
                cmd: String::from("save"),
                data: data,
            })
            .unwrap();
        println!("save done, response: {:?}", res);
    }
}

// 工具函数
pub fn is_image_file(path: &std::path::Path) -> bool {
    if let Some(ext) = path.extension() {
        match ext.to_str().unwrap_or("").to_lowercase().as_str() {
            "jpg" | "jpeg" | "png" | "gif" | "bmp" | "webp" | "tiff" => true,
            _ => false,
        }
    } else {
        false
    }
}

#[tauri::command]
pub async fn has_directories_set(db: State<'_, Mutex<Database>>) -> Result<bool, String> {

    let dirs = db.lock().await
        .list_dir_settings()
        .await
        .map_err(|e| format!("List directories error: {}", e))?;

    Ok(!dirs.is_empty())
}
