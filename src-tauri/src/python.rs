use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};

use anyhow::{Ok, Result};
use serde::{Deserialize, Serialize};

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
        let child = Command::new(PathBuf::from(path).join("resources/python/bin/python"))
            .arg(PathBuf::from(path).join("resources/src-model/search.py"))
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .spawn()
            .expect("Failed to spawn Python process");

        Self { child: child }
    }

    pub fn model(path: &PathBuf) -> Self {
        let child = Command::new(PathBuf::from(path).join("resources/python/bin/python"))
            .arg(PathBuf::from(path).join("resources/src-model/model.py"))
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
            let resp: T = serde_json::from_str(&response).unwrap();
            println!("Python 回复: {:?}", resp);
            return Ok(resp);
        }

        Err(anyhow::anyhow!("stdout is None"))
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
