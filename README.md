# Photo Search - 智能图片搜索应用

这是一个基于 Tauri 框架的桌面图片搜索应用，结合了 Rust 后端的高性能和 React 前端的现代化界面，并集成了 AI 视觉模型实现智能图片搜索功能。

## 技术架构

### 整体架构
- **框架**: Tauri 2.0
- **前端**: React 18 + TypeScript + Vite
- **后端**: Rust
- **AI模型**: MLX-VLM (Python) + Transformers.js (Node.js)
- **数据库**: SQLite

### 前端架构
- **技术栈**: React 18 + TypeScript + Vite 构建工具
- **UI框架**: TailwindCSS + DaisyUI
- **核心组件**:
  - `App.tsx`: 主应用组件，负责状态管理和路由
  - `HeaderBar`: 顶部导航栏，包含搜索和操作按钮
  - `ImageGrid`: 图片展示网格组件
  - `Notification`: 通知组件

### 后端架构
- **核心框架**: Tauri 2.0 (Rust)
- **主要功能模块**:
  - `file.rs`: 文件处理模块，负责图片扫描和分页获取
  - `database.rs`: 数据库模块，使用 SQLite 存储图片元数据
  - `model.rs`: AI模型相关功能

### 数据存储层
- 使用 SQLite 数据库存储图片元数据
- 表结构包含: id, file_path, file_name, file_size, mime_type 等字段
- 支持分页查询和索引优化

### AI模型集成
项目采用了两种方式集成AI模型：
- **Python模型服务** (`src-model`): 使用 MLX-VLM 框架加载 gemma 模型
- **Node.js Sidecar** (`src-sidecar`): 使用 @huggingface/transformers 库处理图像理解任务

## 核心功能流程

1. **图片扫描**: 
   - 用户选择目录 
   - Rust后端递归扫描图片文件 
   - 元数据存储到SQLite数据库

2. **图片展示**: 
   - 分页加载数据库中的图片路径
   - 读取文件并转换为base64数据URL
   - 前端渲染展示

3. **图片搜索**: 
   - 调用AI模型分析图片内容
   - 基于分析结果进行匹配搜索

## 项目特点
- **跨平台**: 基于 Tauri，可构建 Windows、macOS 和 Linux 应用
- **高性能**: Rust 后端保证了高效的文件处理能力
- **现代化UI**: 使用 React 和 TailwindCSS 构建响应式界面
- **AI集成**: 集成视觉语言模型实现智能图片搜索功能

## 推荐的IDE设置

- [VS Code](https://code.visualstudio.com/) + [Tauri](https://marketplace.visualstudio.com/items?itemName=tauri-apps.tauri-vscode) + [rust-analyzer](https://marketplace.visualstudio.com/items?itemName=rust-lang.rust-analyzer)