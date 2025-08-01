use std::env;
use std::fs;
use std::sync::Arc;
use std::sync::LazyLock;
use std::sync::Mutex;

use base64::engine::general_purpose;
use base64::Engine;
use pyo3::ffi::c_str;
use pyo3::prelude::*;
use pyo3::prepare_freethreaded_python;
use serde::Deserialize;
use serde::Serialize;
use tauri::State;

use crate::python::PyChild;
use crate::python::PyMessage;

static PY_MODEL: LazyLock<Arc<Mutex<Option<Py<PyModule>>>>> = LazyLock::new(|| {
    env::set_var(
        "PYTHONHOME",
        "/Users/qmp/.local/share/uv/python/cpython-3.11.11-macos-aarch64-none/bin",
    );
    env::set_var(
        "PYTHONPATH",
        "/Users/qmp/.local/share/uv/python/cpython-3.11.11-macos-aarch64-none/lib/python3.11:/Users/qmp/Desktop/photo_search/src-model/.venv/lib/python3.11/site-packages",
    );
    prepare_freethreaded_python(); // 初始化解释器（线程安全）

    let model: Mutex<Option<Py<PyModule>>> = Mutex::new(None);

    // let _ = Python::with_gil(|py| -> PyResult<()> {
    //     let sys = py.import("sys").unwrap();
    //     let version: String = sys.getattr("version")?.extract()?;
    //     println!("Python version: {}", version);

    //     let m = PyModule::from_code(
    //         py,
    //         c_str!(include_str!(
    //             "/Users/qmp/Desktop/photo_search/src-model/model.py"
    //         )),
    //         c_str!("model.py"),
    //         c_str!("model"),
    //     )?;

    //     let py_model: Py<PyModule> = m.into();

    //     let mut model_guard = model.lock().unwrap();
    //     *model_guard = Some(py_model);
    //     Ok(())
    // });
    println!("Init Python...");

    Arc::new(model)
});

fn _init_python() -> Arc<Mutex<Option<Py<PyModule>>>> {
    env::set_var(
        "PYTHONHOME",
        "/Users/qmp/.local/share/uv/python/cpython-3.11.11-macos-aarch64-none/bin",
    );
    env::set_var(
        "PYTHONPATH",
        "/Users/qmp/.local/share/uv/python/cpython-3.11.11-macos-aarch64-none/lib/python3.11:/Users/qmp/Desktop/photo_search/src-model/.venv/lib/python3.11/site-packages",
    );
    prepare_freethreaded_python(); // 初始化解释器（线程安全）

    let model: Mutex<Option<Py<PyModule>>> = Mutex::new(None);

    let _ = Python::with_gil(|py| -> PyResult<()> {
        let sys = py.import("sys").unwrap();
        let version: String = sys.getattr("version")?.extract()?;
        println!("Python version: {}", version);

        let m = PyModule::from_code(
            py,
            c_str!(include_str!(
                "/Users/qmp/Desktop/photo_search/src-model/model.py"
            )),
            c_str!("model.py"),
            c_str!("model"),
        )?;

        let py_model: Py<PyModule> = m.into();

        let mut model_guard = model.lock().unwrap();
        *model_guard = Some(py_model);
        Ok(())
    });
    println!("Init Python...");

    Arc::new(model)
}

#[derive(Debug, FromPyObject, Serialize, Deserialize)]
pub struct SearchItem {
    pub path: String,
    pub img: String,
    pub content: String,
    pub score: f32,
}

#[tauri::command]
pub async fn search(
    state: State<'_, tokio::sync::Mutex<PyChild>>,
    query: &str,
) -> Result<Vec<SearchItem>, String> {
    // let mut list: Vec<SearchItem> = vec![];

    // let py = init_python();
    // py.lock().unwrap().as_ref().map(|model| {
    //     Python::with_gil(|py| -> PyResult<()> {
    //         let result = model.getattr(py, "search")?.call1(py, (query,))?;
    //         let items: Vec<SearchItem> = result.extract(py)?;
    //         list.extend(items);
    //         Ok(())
    //     })
    // });

    let mut list: Vec<SearchItem> = state
        .lock()
        .await
        .send(PyMessage {
            cmd: "search".to_string(),
            data: query.to_string(),
        })
        .map_err(|_| "Failed to send message to Python")?;

    for item in &mut list {
        if let Ok(data) = fs::read(item.path.clone().as_str()) {
            let base64_string = general_purpose::STANDARD.encode(&data);
            let mime_type = if item.path.ends_with(".png") {
                "image/png"
            } else if item.path.ends_with(".jpg") || item.path.ends_with(".jpeg") {
                "image/jpeg"
            } else if item.path.ends_with(".gif") {
                "image/gif"
            } else if item.path.ends_with(".webp") {
                "image/webp"
            } else {
                "application/octet-stream"
            }
            .to_string();
            item.img = format!("data:{};base64,{}", mime_type, base64_string);
        }
    }
    Ok(list)
}

#[derive(Debug, IntoPyObject, Serialize)]
pub struct ImageVector {
    pub path: String,
    pub vector: Vec<Vec<f32>>,
    pub content: String,
}

pub(crate) fn _save_vector_db(paths: Vec<String>) {
    let mut images: Vec<ImageVector> = vec![];
    for path in paths {
        let content = _vision(&path);
        let vector = _embedding(&content);
        images.push(ImageVector {
            path: path,
            vector: vector,
            content: content,
        });
    }

    PY_MODEL.lock().unwrap().as_ref().map(|model| {
        Python::with_gil(|py| -> PyResult<()> {
            let _ = model.getattr(py, "save_vector")?.call1(py, (images,))?;
            Ok(())
        })
    });
}

fn _embedding(query: &str) -> Vec<Vec<f32>> {
    let mut embed: Vec<Vec<f32>> = vec![];

    PY_MODEL.lock().unwrap().as_ref().map(|model| {
        Python::with_gil(|py| -> PyResult<()> {
            let result = model.getattr(py, "embed")?.call1(py, (query,))?;
            let items: Vec<Vec<f32>> = result.extract(py)?;
            embed.extend(items);
            Ok(())
        })
    });

    embed
}

fn _vision(url: &str) -> String {
    let mut s = String::new();

    PY_MODEL.lock().unwrap().as_ref().map(|model| {
        Python::with_gil(|py| -> PyResult<()> {
            let result = model.getattr(py, "infer")?.call1(py, (url,))?;
            let items: &str = result.extract(py)?;
            s.push_str(items);
            Ok(())
        })
    });

    s
}

#[cfg(test)]
mod test {

    use super::*;

    #[test]
    fn test_vision() {
        _vision("https://qtable.oss-cn-beijing.aliyuncs.com/personal/2024/11/04/e18984e8398b5dc58a24b430c15a7cd1/1fba3024_image.png");
        //     eprintln!("Error during vision_smol test: {}", e);
        // }
    }

    #[test]
    fn test_embedding() {
        _embedding("test");
    }

    // #[tokio::test]
    // async fn test_search() {
    //     if let Err(e) = search("身份证").await {
    //         eprintln!("Error during search test: {}", e);
    //     }
    // }
}
