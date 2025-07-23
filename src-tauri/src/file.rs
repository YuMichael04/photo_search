use crate::database::{Database, PaginatedResponse};
use directories::ProjectDirs;
use serde::{Deserialize, Serialize};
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
    static ref HAS_SCANNED: Arc<Mutex<bool>> = Arc::new(Mutex::new(false));
}

#[tauri::command]
pub async fn get_images_paginated(params: PaginationParams) -> Result<PaginatedResponse, String> {
    let db = {
        let mut db_guard = DB.lock().await;
        if db_guard.is_none() {
            *db_guard = Some(
                Database::new(format!("sqlite://{}", get_db_path("photos.db")).as_str())
                    .await
                    .map_err(|e| format!("Database connection error: {}", e))?,
            );
        }
        db_guard.as_ref().unwrap().clone()
    };

    db.get_images_paginated(params.page, params.per_page, params.album_id.as_deref())
        .await
        .map_err(|e| format!("Query error: {}", e))
}

#[tauri::command]
pub async fn scan_directories(directories: Vec<String>) -> Result<usize, String> {
    // 检查是否已经扫描过
    let has_scanned = {
        let scanned = HAS_SCANNED.lock().await;
        *scanned
    };

    // 检查目录是否已设置
    let existing_dirs = {
        let album_dirs = ALBUM_DIRS.lock().await;
        album_dirs.get("default").cloned().unwrap_or_else(|| vec![])
    };

    // 如果已经扫描过且目录相同，则跳过扫描
    if has_scanned && !existing_dirs.is_empty() && directories == existing_dirs {
        // 返回现有图片数量
        let db = {
            let mut db_guard = DB.lock().await;
            if db_guard.is_none() {
                *db_guard = Some(
                    Database::new(format!("sqlite://{}", get_db_path("photos.db")).as_str())
                        .await
                        .map_err(|e| format!("Database connection error: {}", e))?,
                );
            }
            db_guard.as_ref().unwrap().clone()
        };

        return db
            .get_total_count()
            .await
            .map(|count| count as usize)
            .map_err(|e| format!("Count error: {}", e));
    }

    let db = {
        let mut db_guard = DB.lock().await;
        if db_guard.is_none() {
            *db_guard = Some(
                Database::new(format!("sqlite://{}", get_db_path("photos.db")).as_str())
                    .await
                    .map_err(|e| format!("Database connection error: {}", e))?,
            );
        }
        db_guard.as_ref().unwrap().clone()
    };

    // 保存目录到本地存储
    {
        let mut album_dirs = ALBUM_DIRS.lock().await;
        album_dirs.insert("default".to_string(), directories.clone());
    }

    // 清空现有图片并重新扫描
    for directory in &directories {
        db.clear_all_images(directory)
            .await
            .map_err(|e| format!("Clear error: {}", e))?;
    }

    let count = db
        .scan_and_store_images(directories)
        .await
        .map_err(|e| format!("Scan error: {}", e))?;

    // 标记为已扫描
    {
        let mut scanned = HAS_SCANNED.lock().await;
        *scanned = true;
    }

    Ok(count)
}

#[tauri::command]
pub async fn get_total_count() -> Result<i64, String> {
    let db = {
        let mut db_guard = DB.lock().await;
        if db_guard.is_none() {
            *db_guard = Some(
                Database::new(format!("sqlite://{}", get_db_path("photos.db")).as_str())
                    .await
                    .map_err(|e| format!("Database connection error: {}", e))?,
            );
        }
        db_guard.as_ref().unwrap().clone()
    };

    db.get_total_count()
        .await
        .map_err(|e| format!("Count error: {}", e))
}

#[tauri::command]
pub async fn clear_path_images(path: &str) -> Result<(), String> {
    let db = {
        let mut db_guard = DB.lock().await;
        if db_guard.is_none() {
            *db_guard = Some(
                Database::new(format!("sqlite://{}", get_db_path("photos.db")).as_str())
                    .await
                    .map_err(|e| format!("Database connection error: {}", e))?,
            );
        }
        db_guard.as_ref().unwrap().clone()
    };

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

// 向后兼容的函数
#[tauri::command]
pub async fn read_files() -> Vec<String> {
    let params = PaginationParams {
        page: 1,
        per_page: 50,
        album_id: None,
    };

    match get_images_paginated(params).await {
        Ok(response) => response.data,
        Err(_) => vec![],
    }
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ScanProgress {
    pub current: usize,
    pub total: usize,
    pub current_file: String,
}

#[tauri::command]
pub async fn get_album_dirs() -> Result<Vec<String>, String> {
    let album_dirs = ALBUM_DIRS.lock().await;
    Ok(album_dirs.get("default").cloned().unwrap_or_else(|| vec![]))
}

// 初始化数据库
#[tauri::command]
pub async fn init_database() -> Result<(), String> {
    let _ = Database::new(format!("sqlite://{}", get_db_path("photos.db")).as_str())
        .await
        .map_err(|e| format!("Database initialization error: {}", e))?;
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
pub async fn has_scan_completed() -> Result<bool, String> {
    let scanned = HAS_SCANNED.lock().await;
    Ok(*scanned)
}

#[tauri::command]
pub async fn has_directories_set() -> Result<bool, String> {
    let album_dirs = ALBUM_DIRS.lock().await;
    let dirs = album_dirs.get("default").cloned().unwrap_or_else(|| vec![]);
    Ok(!dirs.is_empty())
}
