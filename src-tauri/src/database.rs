use base64::engine::general_purpose;
use base64::Engine;
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::{
    sqlite::{SqliteConnectOptions, SqlitePoolOptions},
    SqlitePool,
};
use std::{collections::HashMap, fs, path::{Path, PathBuf}, str::FromStr};

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct ImageRecord {
    pub id: String,
    pub file_path: String,
    pub file_name: String,
    pub file_size: i64,
    pub mime_type: String,
    pub width: Option<i32>,
    pub height: Option<i32>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
    pub thumbnail_data: Option<String>,
    pub full_data: Option<String>,
    pub album_id: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, sqlx::FromRow)]
pub struct DirSetting {
    pub id: String,
    pub file_dir: String,
}

#[derive(Debug, Serialize)]
pub struct PaginatedResponse {
    pub data: Vec<String>,
    pub total: i64,
    pub page: i32,
    pub per_page: i32,
    pub has_more: bool,
}

#[derive(Clone)]
pub struct Database {
    pool: SqlitePool,
}

impl Database {
    pub async fn new(base_path: &PathBuf, name: &str) -> Result<Self, sqlx::Error> {
        let db_dir = base_path.join(crate::python::DB_PATH);
        // 创建路径（如果不存在）
        if !db_dir.exists() {
            fs::create_dir_all(&db_dir).expect("Create dir error");
        }

        let db_path = db_dir.join(name).to_string_lossy().to_string();
        let option = SqliteConnectOptions::from_str(format!("sqlite://{}", db_path).as_str())?.create_if_missing(true);
        let pool = SqlitePoolOptions::new()
            .max_connections(5)
            .connect_with(option)
            .await?;

        let db = Database { pool };
        db.migrate().await?;

        Ok(db)
    }

    async fn migrate(&self) -> Result<(), sqlx::Error> {
        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS images (
                id TEXT PRIMARY KEY,
                file_path TEXT NOT NULL,
                file_name TEXT NOT NULL,
                file_size INTEGER NOT NULL,
                mime_type TEXT NOT NULL,
                width INTEGER,
                height INTEGER,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                thumbnail_data TEXT,
                full_data TEXT,
                album_id TEXT
            )
            "#,
        )
        .execute(&self.pool)
        .await?;

        sqlx::query(
            r#"
            CREATE TABLE IF NOT EXISTS dir_settings (
                id TEXT PRIMARY KEY,
                file_dir TEXT NOT NULL
            )
            "#,
        )
        .execute(&self.pool)
        .await?;

        // 创建索引优化查询性能
        sqlx::query("CREATE INDEX IF NOT EXISTS idx_images_album_id ON images(album_id)")
            .execute(&self.pool)
            .await?;

        sqlx::query("CREATE INDEX IF NOT EXISTS idx_images_created_at ON images(created_at DESC)")
            .execute(&self.pool)
            .await?;

        Ok(())
    }

    pub async fn insert_image(&self, image: ImageRecord) -> Result<(), sqlx::Error> {
        sqlx::query(
            r#"
            INSERT OR REPLACE INTO images (
                id, file_path, file_name, file_size, mime_type, 
                width, height, created_at, updated_at, 
                thumbnail_data, album_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            "#,
        )
        .bind(&image.id)
        .bind(&image.file_path)
        .bind(&image.file_name)
        .bind(image.file_size)
        .bind(&image.mime_type)
        .bind(image.width)
        .bind(image.height)
        .bind(image.created_at.to_rfc3339())
        .bind(image.updated_at.to_rfc3339())
        .bind(&image.thumbnail_data)
        .bind(&image.album_id)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    pub async fn insert_dir(&self, dir: DirSetting) -> Result<(), sqlx::Error> {
        sqlx::query(
            r#"
            INSERT OR REPLACE INTO dir_settings (
                id, file_dir
            ) VALUES (?, ?)
            "#,
        )
        .bind(&dir.id)
        .bind(&dir.file_dir)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    pub async fn get_images_paginated(
        &self,
        page: i32,
        per_page: i32,
        album_id: Option<&str>,
    ) -> Result<PaginatedResponse, sqlx::Error> {
        let offset = (page - 1) * per_page;

        let mut total_query = String::from("SELECT COUNT(*) FROM images WHERE file_path != ''");

        if let Some(_album) = album_id {
            total_query.push_str(" AND album_id = ?");
        }

        let total: i64 = if let Some(album) = album_id {
            sqlx::query_scalar(&total_query)
                .bind(album)
                .fetch_one(&self.pool)
                .await?
        } else {
            sqlx::query_scalar(&total_query)
                .fetch_one(&self.pool)
                .await?
        };

        let mut data_query = String::from("SELECT file_path FROM images WHERE file_path != ''");

        if let Some(_album) = album_id {
            data_query.push_str(" AND album_id = ?");
        }

        data_query.push_str(" ORDER BY created_at DESC LIMIT ? OFFSET ?");

        let path: Vec<String> = if let Some(album) = album_id {
            sqlx::query_scalar(&data_query)
                .bind(album)
                .bind(per_page)
                .bind(offset)
                .fetch_all(&self.pool)
                .await?
        } else {
            sqlx::query_scalar(&data_query)
                .bind(per_page)
                .bind(offset)
                .fetch_all(&self.pool)
                .await?
        };

        let has_more = (offset + per_page as i32) < total as i32;

        let mut images: Vec<String> = Vec::new();
        for image in path {
            if let Ok(data) = fs::read(image.clone().as_str()) {
                let base64_string = general_purpose::STANDARD.encode(&data);
                let mime_type = if image.ends_with(".png") {
                    "image/png"
                } else if image.ends_with(".jpg") || image.ends_with(".jpeg") {
                    "image/jpeg"
                } else if image.ends_with(".gif") {
                    "image/gif"
                } else if image.ends_with(".webp") {
                    "image/webp"
                } else {
                    "application/octet-stream"
                }
                .to_string();
                let data_url = format!("data:{};base64,{}", mime_type, base64_string);
                images.push(data_url);
            }
        }

        Ok(PaginatedResponse {
            data: images,
            total,
            page,
            per_page,
            has_more,
        })
    }

    pub async fn scan_and_store_images(
        &self,
        directories: Vec<String>,
    ) -> Result<(usize, Vec<String>), sqlx::Error> {
        use crate::file::is_image_file;
        use std::fs;
        use walkdir::WalkDir;

        let all = self.list_all_path().await?;
        let all_map = all.iter().map(|p| (p, true)).collect::<HashMap<_, _>>();
        let mut increment: Vec<String> = vec![];

        for dir_path in directories {
            let path = Path::new(&dir_path);
            if !path.is_dir() {
                continue;
            }

            for entry in WalkDir::new(path) {
                if let Ok(entry) = entry {
                    let path = entry.path();

                    if all_map.contains_key(&path.to_string_lossy().to_string()) {
                        continue;
                    }

                    if path.is_file() && is_image_file(path) {
                        let file_size = fs::metadata(path).map(|m| m.len() as i64).unwrap_or(0);

                        let file_name = path
                            .file_name()
                            .and_then(|n| n.to_str())
                            .unwrap_or("unknown")
                            .to_string();

                        let mime_type = if path.ends_with(".png") {
                            "image/png"
                        } else if path.ends_with(".jpg") || path.ends_with(".jpeg") {
                            "image/jpeg"
                        } else if path.ends_with(".gif") {
                            "image/gif"
                        } else if path.ends_with(".webp") {
                            "image/webp"
                        } else {
                            "application/octet-stream"
                        }
                        .to_string();

                        if let Ok(_) = fs::exists(path) {
                            let image = ImageRecord {
                                id: format!(
                                    "{:x}",
                                    md5::compute(path.to_string_lossy().as_bytes())
                                ),
                                file_path: path.to_string_lossy().to_string(),
                                file_name,
                                file_size,
                                mime_type,
                                width: None,
                                height: None,
                                created_at: chrono::Utc::now(),
                                updated_at: chrono::Utc::now(),
                                thumbnail_data: None,
                                full_data: None,
                                album_id: None,
                            };

                            self.insert_image(image).await?;
                            increment.push(path.to_string_lossy().to_string());
                        }
                    }
                }
            }
        }

        Ok((all.len() + increment.len(), increment))
    }

    pub async fn get_total_count(&self) -> Result<i64, sqlx::Error> {
        let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM images")
            .fetch_one(&self.pool)
            .await?;
        Ok(count)
    }

    pub async fn list_all_path(&self) -> Result<Vec<String>, sqlx::Error> {
        let dirs: Vec<String> = sqlx::query_scalar("SELECT file_path FROM images")
            .fetch_all(&self.pool)
            .await?;
        Ok(dirs)
    }

    pub async fn list_dir_settings(&self) -> Result<Vec<String>, sqlx::Error> {
        let dirs: Vec<String> = sqlx::query_scalar("SELECT file_dir FROM dir_settings")
            .fetch_all(&self.pool)
            .await?;
        Ok(dirs)
    }

    pub async fn clear_all_images(&self, path: &str) -> Result<(), sqlx::Error> {
        sqlx::query("DELETE FROM images WHERE file_path LIKE ?")
            .bind(format!("{}%", path))
            .execute(&self.pool)
            .await?;
        Ok(())
    }

    pub async fn delete_dir(&self, path: &str) -> Result<(), sqlx::Error> {
        sqlx::query("DELETE FROM dir_settings WHERE file_dir LIKE ?")
            .bind(format!("{}%", path))
            .execute(&self.pool)
            .await?;
        Ok(())
    }
}
