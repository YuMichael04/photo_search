use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

/// 获取语言资源文件内容
/// 
/// # Arguments
/// * `app_handle` - Tauri应用句柄
/// * `lang` - 语言代码，如 "zh" 或 "en"
/// 
/// # Returns
/// * `Result<String, String>` - 成功返回语言资源JSON字符串，失败返回错误信息
#[tauri::command]
pub fn get_language_resource(app_handle: AppHandle, lang: String) -> Result<String, String> {
    // 构建语言资源文件路径
    let resource_path = app_handle
        .path().resource_dir()
        .map(|resource_dir| PathBuf::from(resource_dir).join("resources/i18n").join(format!("{}.json", lang)))
        .map_err(|_| format!("无法解析语言资源路径: {}", lang))?;

    // 读取语言资源文件
    fs::read_to_string(&resource_path)
        .map_err(|e| format!("读取语言资源文件失败: {}", e))
}

/// 保存语言偏好设置
/// 
/// # Arguments
/// * `app_handle` - Tauri应用句柄
/// * `lang` - 语言代码，如 "zh" 或 "en"
/// 
/// # Returns
/// * `Result<(), String>` - 成功返回空，失败返回错误信息
#[tauri::command]
pub fn save_language_preference(app_handle: AppHandle, lang: String) -> Result<(), String> {
    // 获取应用数据目录
    let app_data_dir = app_handle
        .path()
        .resource_dir()
        .map_err(|_| "无法获取应用数据目录".to_string())?;
    
    // 确保目录存在
    fs::create_dir_all(&app_data_dir)
        .map_err(|e| format!("创建应用数据目录失败: {}", e))?;
    
    // 构建偏好设置文件路径
    let pref_file = app_data_dir.join("language_preference.txt");
    
    // 写入语言偏好
    fs::write(pref_file, lang)
        .map_err(|e| format!("保存语言偏好失败: {}", e))
}

/// 获取语言偏好设置
/// 
/// # Arguments
/// * `app_handle` - Tauri应用句柄
/// 
/// # Returns
/// * `Result<String, String>` - 成功返回语言代码，失败返回错误信息
#[tauri::command]
pub fn get_language_preference(app_handle: AppHandle) -> Result<String, String> {
    // 获取应用数据目录
    let app_data_dir = app_handle
        .path()
        .resource_dir()
        .map_err(|_| "无法获取应用数据目录".to_string())?;
    
    // 构建偏好设置文件路径
    let pref_file = app_data_dir.join("language_preference.txt");
    
    // 如果文件存在，读取语言偏好
    if pref_file.exists() {
        fs::read_to_string(pref_file)
            .map_err(|e| format!("读取语言偏好失败: {}", e))
    } else {
        // 默认返回中文
        Ok("zh".to_string())
    }
}