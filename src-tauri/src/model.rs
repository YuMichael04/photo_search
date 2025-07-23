use anyhow::Result;
use mistralrs::{IsqType, ModelDType, TextMessageRole, VisionMessages, VisionModelBuilder};
use pyo3::prelude::*;
use pyo3::ffi::c_str;
use pyo3::prepare_freethreaded_python;
use std::env;

fn vision_smol() -> PyResult<()> {
    // 设置 PYTHONHOME 等（也可直接 hardcode）
    env::set_var("PYTHONHOME", "/Users/qmp/.local/share/uv/python/cpython-3.11.11-macos-aarch64-none/bin/python3.11");
    env::set_var("PYTHONPATH", "/Users/qmp/Desktop/photo_search/src-model/.venv/lib/python3.11/site-packages");

    prepare_freethreaded_python(); // 初始化解释器（线程安全）

    Python::with_gil(|py| -> PyResult<()> {
        let sys = py.import("sys").unwrap();
        let version: String = sys.getattr("version")?.extract()?;
        println!("Python version: {}", version);

        let model = PyModule::from_code(py, c_str!(include_str!("/Users/qmp/Desktop/photo_search/src-model/model.py")), c_str!("model.py"), c_str!("model"))?;
        let result = model.getattr("infer")?.call1(("https://qtable.oss-cn-beijing.aliyuncs.com/personal/2024/11/04/e18984e8398b5dc58a24b430c15a7cd1/1fba3024_image.png",))?;
        println!("Generated: {}", result.extract::<&str>()?);
        Ok(())
    })
}

async fn vision() -> Result<()> {
    let model = VisionModelBuilder::new("/Users/qmp/.cache/modelscope/hub/models/google/gemma-3n-E2B-it")
        .with_isq(IsqType::Q2K)
        .with_max_num_seqs(512)
        .with_logging()
        .with_dtype(ModelDType::BF16)
        .build()
        .await?;

    let bytes = match reqwest::blocking::get(
        "https://cdn.britannica.com/45/5645-050-B9EC0205/head-treasure-flower-disk-flowers-inflorescence-ray.jpg",
    ) {
        Ok(http_resp) => http_resp.bytes()?.to_vec(),
        Err(e) => anyhow::bail!(e),
    };
    let image = image::load_from_memory(&bytes)?;

    let messages = VisionMessages::new().add_image_message(
        TextMessageRole::User,
        "What is depicted here? Please describe the scene in detail.",
        vec![image],
        &model,
    )?;

    let response = model.send_chat_request(messages).await?;

    println!("{}", response.choices[0].message.content.as_ref().unwrap());
    dbg!(
        response.usage.avg_prompt_tok_per_sec,
        response.usage.avg_compl_tok_per_sec
    );

    Ok(())
}

#[cfg(test)]
mod test {

    use super::*;

    #[tokio::test]
    async fn test_vision() {
        if let Err(e) = vision().await {
            eprintln!("Error during vision test: {}", e);
        }
    }

    #[test]
    fn test_vision_smol() {
        if let Err(e) = vision_smol() {
            eprintln!("Error during vision_smol test: {}", e);
        }
    }
}