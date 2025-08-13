use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdout, Command, Stdio};

use anyhow::{Ok, Result};
use serde::{Deserialize, Serialize};

const EMBEDDING_MODEL: &str = "Qwen/Qwen3-Embedding-0.6B";
const VISION_MODEL: &str = "mlx-community/gemma-3n-E2B-it-4bit";
const BASE_PATH: &str = "resources";
const PYTHON_EXE: &str = "resources/python/bin/python";
const PYTHON_SRC: &str = "resources/src-model";
pub const DB_PATH: &str = "resources/data";
pub const MODEL_PATH: &str = "resources/models";

#[derive(Debug, Serialize, Deserialize)]
pub struct PyMessage<T>
where
    T: Serialize + std::fmt::Debug,
{
    pub cmd: String,
    pub data: T,
}

#[derive(Debug)]
pub struct PyChild {
    child: Child,
}

impl PyChild {
    pub fn new(path: &PathBuf) -> Self {
        let child = Command::new(PathBuf::from(path).join(PYTHON_EXE))
            .arg(PathBuf::from(path).join(PYTHON_SRC).join("model.py"))
            .env("PHOTO_SEARCH_PATH", PathBuf::from(path).join(BASE_PATH))
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .spawn()
            .expect("Failed to spawn Python process");

        Self { child: child }
    }

    pub fn send<P, T>(&mut self, param: PyMessage<P>) -> Result<T>
    where
        P: serde::Serialize + std::fmt::Debug,
        T: serde::de::DeserializeOwned + std::fmt::Debug,
    {
        if let Some(stdin) = self.child.stdin.as_mut() {
            tracing::info!("PyChild send req: {:?}", param);
            let msg = serde_json::to_string(&param).unwrap() + "\n";
            stdin.write_all(msg.as_bytes()).unwrap();
        } else {
            return Err(anyhow::anyhow!("stdin is None"));
        }

        if let Some(stdout) = self.child.stdout.as_mut() {
            let mut reader = BufReader::new(stdout);

            let mut response = String::new();
            reader.read_line(&mut response).unwrap();
            tracing::info!("PyChild send response: {:?}", &response);
            let resp: T = serde_json::from_str(&response)?;
            return Ok(resp);
        }

        Err(anyhow::anyhow!("stdout is None"))
    }

    pub fn send_with_reader<T>(&mut self, param: PyMessage<T>) -> Result<Option<ChildStdout>>
    where
        T: serde::Serialize + std::fmt::Debug,
    {
        if let Some(stdin) = self.child.stdin.as_mut() {
            tracing::info!("PyChild send_with_reader req: {:?}", param);
            let msg = serde_json::to_string(&param).unwrap() + "\n";
            stdin.write_all(msg.as_bytes()).unwrap();
        } else {
            return Err(anyhow::anyhow!("stdin is None"));
        }

        return Ok(self.child.stdout.take());
    }
}

#[derive(Debug, Serialize, Deserialize)]
struct DownloadModelResponse {
    status: String,
    message: Option<String>,
    current: Option<usize>,
    total: Option<usize>,
}

fn download_model(path: &PathBuf, model_id: &str) {
    let mut py = PyChild::new(path);
    let res = py.send_with_reader(PyMessage {
        cmd: "download".to_string(),
        data: model_id.to_string(),
    });
    if res.is_err() {
        tracing::error!("download_model error: {}", res.err().unwrap());
        return;
    }
    if let Some(child) = res.unwrap().as_mut() {
        let mut reader = BufReader::new(child);
        loop {
            let mut response = String::new();
            reader.read_line(&mut response).unwrap();
            if !response.starts_with("{") && !response.ends_with("}") {
                tracing::info!("download_model output: {:?}", response);
                continue;
            }
            let resp_result = serde_json::from_str::<DownloadModelResponse>(&response);
            match resp_result {
                core::result::Result::Ok(resp) => {
                    tracing::info!("download_model response: {:?}", resp);
                    if resp.status == "done" {
                        break;
                    }
                }
                core::result::Result::Err(err) => {
                    tracing::error!("download_model error: {:?}", err);
                }
            }
        }
    }
}

pub fn init_model(path: &PathBuf) {
    if !path.join(DB_PATH).exists() {
        std::fs::create_dir_all(path.join(DB_PATH)).unwrap();
    }

    if !path.join(MODEL_PATH).join(EMBEDDING_MODEL).exists() {
        tracing::info!("download embedding model path: {:?}", path);
        download_model(path, EMBEDDING_MODEL);
    }

    if !path.join(MODEL_PATH).join(VISION_MODEL).exists() {
        tracing::info!("download vision model path: {:?}", path);
        download_model(path, VISION_MODEL);
    }
}

#[cfg(test)]
mod tests {

    use super::*;

    #[test]
    fn test_send() {
        let mut py = PyChild::new(&PathBuf::from("/Users/qmp/Downloads/python/bin/python"));

        let param = PyMessage {
            cmd: "test".to_string(),
            data: "test".to_string(),
        };

        let resp: PyMessage<String> = py.send(param).unwrap();
        println!("Response: {:?}", resp);

        let param = PyMessage {
            cmd: "test_1".to_string(),
            data: "test_1".to_string(),
        };
        let resp: PyMessage<String> = py.send(param).unwrap();

        println!("Response: {:?}", resp);
    }

    #[test]
    fn test_download() {
        download_model(
            &PathBuf::from("/Users/qmp/Desktop/photo_search/src-tauri/target/debug"),
            EMBEDDING_MODEL,
        );
    }

    #[derive(Debug, Serialize, Deserialize)]
    struct VisionItem {
        pub path: String,
        pub content: String,
    }

    #[test]
    fn test_vision() {
        let path = PathBuf::from("/Applications/PhotoSO.app/Contents/Resources");
        let mut model = PyChild::new(&path);
        let resp = model.send::<Vec<String>, Vec<VisionItem>>(PyMessage {
            cmd: "vision".to_string(),
            data: vec![
                "/Users/qmp/Downloads/photo/test/IMG_0029.JPG".to_string(),
                // "/Users/qmp/Downloads/photo/test/IMG_0407.PNG".to_string(),
                // "/Users/qmp/Downloads/photo/test/913af7f2e39f90122e29a46105eb9cb5.png".to_string(),
            ],
        });

        if let core::result::Result::Ok(data) = resp {
            let res: Result<String> = model
                .send(PyMessage {
                    cmd: String::from("save"),
                    data: data,
                });
            tracing::info!("save done, response: {:?}", res);
        }
    }
}
