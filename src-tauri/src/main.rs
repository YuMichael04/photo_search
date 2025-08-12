// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tracing::Level;
use tracing_subscriber::{EnvFilter};

fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::new("sqlx::query=trace"))
        .with_max_level(Level::DEBUG)
        .init();

    app_lib::run()
}
