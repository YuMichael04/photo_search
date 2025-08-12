use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, ChildStdout, Command, Stdio};

use anyhow::{Ok, Result};
use serde::{Deserialize, Serialize};

static EMBEDDING_MODEL: &str = "Qwen/Qwen3-Embedding-0.6B";
static VISION_MODEL: &str = "mlx-community/gemma-3n-E2B-it-4bit";
static BASE_PATH: &str = "resources";
static PYTHON_EXE: &str = "resources/python/bin/python";
static PYTHON_SRC: &str = "resources/src-model";
pub static DB_PATH: &str = "resources/data";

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
            println!("Python 请求: {:?}", param);
            let msg = serde_json::to_string(&param).unwrap() + "\n";
            stdin.write_all(msg.as_bytes()).unwrap();
        } else {
            return Err(anyhow::anyhow!("stdin is None"));
        }

        if let Some(stdout) = self.child.stdout.as_mut() {
            let mut reader = BufReader::new(stdout);

            let mut response = String::new();
            reader.read_line(&mut response).unwrap();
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
            println!("Python 请求: {:?}", param);
            let msg = serde_json::to_string(&param).unwrap() + "\n";
            stdin.write_all(msg.as_bytes()).unwrap();
        } else {
            return Err(anyhow::anyhow!("stdin is None"));
        }

        return Ok(self.child.stdout.take());

        // if let Some(stdout) = self.child.stdout.as_mut() {
        //     let mut reader = BufReader::new(stdout);

        //     let mut response = String::new();
        //     reader.read_line(&mut response).unwrap();
            // let resp: T = serde_json::from_str(&response).unwrap();
        //     println!("Python 回复: {:?}", response);
        //     return Ok(response);
        // }

        // Err(anyhow::anyhow!("stdout is None"))
    }
}

#[derive(Debug, Serialize, Deserialize)]
struct DownloadModelResponse {
    status: String,
    message: String,
}

fn download_model(path: &PathBuf, model_id: &str) {
    let mut py = PyChild::new(path);
    let res = py.send_with_reader(PyMessage {
        cmd: "download".to_string(),
        data: model_id.to_string(),
    });
    if res.is_err() {
        println!("{}", res.err().unwrap());
        return;
    }
    if let Some(child) = res.unwrap().as_mut() {
        let mut reader = BufReader::new(child);
        loop {
            let mut response = String::new();
            reader.read_line(&mut response).unwrap();
            if !response.starts_with("{") && !response.ends_with("}") {
                println!("Python 回复: {:?}", response);
                continue;
            }
            let resp: DownloadModelResponse = serde_json::from_str(&response).unwrap();
            println!("Python 回复: {:?}", resp);
            if resp.status == "done" {
                break;
            }
        }
    }
}

pub fn init_model(path: &PathBuf) {
    if !path.join(DB_PATH).exists() {
        std::fs::create_dir_all(path.join(DB_PATH)).unwrap();
    }

    if !path.join(BASE_PATH).join("models").join(EMBEDDING_MODEL).exists() {
        println!("开始下载 embedding model path: {:?}", path);
        download_model(path, EMBEDDING_MODEL);
    }

    if !path.join(BASE_PATH).join("models").join(VISION_MODEL).exists() {
        // download_model(path, VISION_MODEL);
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
}
