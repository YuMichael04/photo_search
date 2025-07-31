use crate::database::{Database, DirSetting, PaginatedResponse};
use directories::ProjectDirs;
use serde::{Deserialize, Serialize};
use uuid::Uuid;
use std::sync::Arc;
use std::{collections::HashMap, fs};
use tokio::sync::Mutex;

#[derive(Debug, Serialize, Deserialize)]
pub struct PaginationParams {
    pub page: i32,
    pub per_page: i32,
    pub album_id: Option<String>,
}

lazy_static::lazy_static! {
    static ref DB: Arc<Mutex<Option<Database>>> = Arc::new(Mutex::new(None));
    static ref ALBUM_DIRS: Arc<Mutex<HashMap<String, Vec<String>>>> = Arc::new(Mutex::new(HashMap::new()));
}

async fn get_db() -> Result<Database, String> {
    let mut db_guard = DB.lock().await;
    if db_guard.is_none() {
        *db_guard = Some(
            Database::new(format!("sqlite://{}", get_db_path("photos.db")).as_str())
                .await
                .map_err(|e| format!("Database connection error: {}", e))?,
        );
    }
    Ok(db_guard.as_ref().unwrap().clone())
}

#[tauri::command]
pub async fn get_images_paginated(params: PaginationParams) -> Result<PaginatedResponse, String> {
    match get_db().await {
        Ok(db) => db
            .get_images_paginated(params.page, params.per_page, params.album_id.as_deref())
            .await
            .map_err(|e| format!("Query error: {}", e)),
        Err(e) => Err(e),
    }
}

#[tauri::command]
pub async fn scan_directories(directories: Vec<String>) -> Result<usize, String> {
    let db = get_db().await?;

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
            db.insert_dir(DirSetting{id: Uuid::new_v4().to_string(), file_dir: dir.to_string()})
            .await
            .map_err(|e| format!("Insert error: {}", e))?;
        }
    }

    let count = db
        .scan_and_store_images(directories)
        .await
        .map_err(|e| format!("Scan error: {}", e))?;

    Ok(count)
}

#[tauri::command]
pub async fn get_total_count() -> Result<i64, String> {
    let db = get_db().await?;

    db.get_total_count()
        .await
        .map_err(|e| format!("Count error: {}", e))
}

#[tauri::command]
pub async fn clear_path_images(path: &str) -> Result<(), String> {
    let db = get_db().await?;

    db.delete_dir(path)
        .await
        .map_err(|e| format!("Delete directory error: {}", e))?;

    db.clear_all_images(path)
        .await
        .map_err(|e| format!("Clear error: {}", e))
}

fn get_db_path(db: &str) -> String {
    // 获取合适的 app 数据目录
    let proj_dirs =
        ProjectDirs::from("com", "yxf", "photo_search").expect("Failed to get project dirs");
    let data_dir = proj_dirs.data_dir();

    // 创建路径（如果不存在）
    fs::create_dir_all(data_dir).expect("Create dir error");

    data_dir.join(db).to_string_lossy().to_string()
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ScanProgress {
    pub current: usize,
    pub total: usize,
    pub current_file: String,
}

#[tauri::command]
pub async fn get_album_dirs() -> Result<Vec<String>, String> {
    let db = get_db().await?;

    db.list_dir_settings()
        .await
        .map_err(|e| format!("List directories error: {}", e))
}

// 初始化数据库
#[tauri::command]
pub async fn init_database() -> Result<(), String> {
    let db = Database::new(format!("sqlite://{}", get_db_path("photos.db")).as_str())
        .await
        .map_err(|e| format!("Database initialization error: {}", e))?;

    let exist_dirs = db
        .list_dir_settings()
        .await
        .map_err(|e| format!("List directories error: {}", e))?;
    // 如果存在数据则转为后台任务扫描并录入数据库
    if exist_dirs.len() > 0 {
        tokio::task::spawn(async move { db.scan_and_store_images(exist_dirs).await });
    } else {
        db.scan_and_store_images(exist_dirs)
            .await
            .map_err(|e| format!("Scan and store images error: {}", e))?;
    }

    Ok(())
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
pub async fn has_directories_set() -> Result<bool, String> {
    let db = get_db().await?;

    let dirs = db
        .list_dir_settings()
        .await
        .map_err(|e| format!("List directories error: {}", e))?;

    Ok(!dirs.is_empty())
}
