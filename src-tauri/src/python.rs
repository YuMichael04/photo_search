use std::io::{self, BufRead, BufReader, Write};
use std::process::{Child, Command, Stdio};
use std::sync::mpsc::SendError;
use std::sync::{Arc, Mutex};
use std::thread;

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
struct PyChild {
    child: Arc<Mutex<Child>>,
    running: Arc<Mutex<bool>>,
    tx: Arc<Mutex<Option<std::sync::mpsc::Sender<PyMessage<String>>>>>,
}

impl PyChild {
    pub fn new() -> Result<Self, anyhow::Error> {
        let child = Command::new("/Users/qmp/Desktop/rag/bin/python")
            .arg("/Users/qmp/Desktop/rag/jina.py")
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .spawn()
            .expect("Failed to spawn Python process");

        Ok(Self {
            child: Arc::new(Mutex::new(child)),
            running: Arc::new(Mutex::new(true)),
            tx: Arc::new(Mutex::new(None)),
        })
    }

    pub fn run(&mut self) -> std::thread::JoinHandle<()> {
        let (tx, rx) = std::sync::mpsc::channel::<PyMessage<String>>();
        self.tx.lock().unwrap().replace(tx);

        let child = Arc::clone(&self.child);
        let running = Arc::clone(&self.running);
        thread::spawn(move || {
            while *running.lock().unwrap() {
                match rx.recv() {
                    Ok(msg) => {
                        // Call _send_inner instead of self._send
                        PyChild::_send_inner(&child, msg).unwrap();
                    },
                    Err(e) => {
                        eprintln!("Error receiving message: {:?}", e);
                        break;
                    }
                }
            }
        })
    }

    pub fn stop(&mut self) {
        *self.running.lock().unwrap() = false;
        let _ = self.child.lock().unwrap().kill();
    }

    fn _send_inner<T>(child: &Arc<Mutex<Child>>, param: PyMessage<T>) -> io::Result<()>
    where
        T: serde::Serialize + std::fmt::Debug,
    {
        let mut child_in = child.lock().unwrap();
        let stdin = child_in.stdin.as_mut().unwrap();
        // Now drop child_guard to release the mutable borrow


        println!("Python 请求: {:?}", param);
        let msg = serde_json::to_string(&param).unwrap() + "\n";
        stdin.write_all(msg.as_bytes()).unwrap();
        stdin.flush()
    }

    fn _recv_inner<T>(child: &Arc<Mutex<Child>>) -> Result<T, String>
    where
        T: serde::de::DeserializeOwned + std::fmt::Debug,
    {
        let mut child_out = child.lock().unwrap(); // Clone the Arc to extend its lifetime
        let stdout = child_out.stdout.as_mut().unwrap();
        // Now drop child_guard to release the mutable borrow

        let mut reader = BufReader::new(stdout);

        let mut response = String::new();
        reader.read_line(&mut response).unwrap();
        let resp: T = serde_json::from_str(&response).unwrap();
        println!("Python 回复: {:?}", resp);

        Ok(resp)
    }

   pub fn send(&self, param: PyMessage<String>) {
    let tx = self.tx.lock().unwrap();
    if let Some(sender) = &*tx {
        if let Err(e) = sender.send(param) {
            eprintln!("Error sending message: {:?}", e);
        } else {
            let child = Arc::clone(&self.child);
            let _: PyMessage<String> = PyChild::_recv_inner(&child).unwrap();
        }
    } else {
        eprintln!("Sender not initialized");
    }
}
}

#[cfg(test)]
mod tests {

    use std::{
        sync::{Arc, Mutex},
        thread,
        time::Duration,
    };

    use super::*;

    #[test]
    fn test_send() {
        let mut py = PyChild::new().unwrap();
        let t1 = py.run();
        let arc = Arc::new(Mutex::new(py));

        let arc_ref = arc.clone();
        let t2 = thread::spawn(move || {
            let param = PyMessage {
                cmd: "test".to_string(),
                data: "test".to_string(),
            };

            arc_ref.lock().unwrap().send(param);
            // println!("Response: {:?}", resp);
        });

        let arc_ref = arc.clone();
        let t3 = thread::spawn(move || {
            let param = PyMessage {
                cmd: "test_1".to_string(),
                data: "test_1".to_string(),
            };
            // let param = "test_1".to_string();

            arc_ref.lock().unwrap().send(param);
            // println!("Response: {:?}", resp);
        });

        t3.join().unwrap();
        t2.join().unwrap();
        // t1.join().unwrap();

        let arc_ref = arc.clone();
        let mut py = arc_ref.lock().unwrap();
        py.stop();
    }
}
