mod backtest;
mod db;
mod error;
mod handlers;
mod import;
mod models;
mod providers;

use std::env;

use axum::extract::DefaultBodyLimit;
use axum::http::Uri;
use axum::response::{IntoResponse, Response};
use axum::routing::{delete, get, patch, post, put};
use axum::Router;
use tokio::net::TcpListener;

use crate::db::Db;
use crate::handlers::*;
use crate::import::{commit_bank_import, commit_portfolio_import, import_pdf};
use crate::providers::Providers;

#[derive(Clone)]
pub struct AppState {
    pub db: Db,
    pub providers: Providers,
    pub db_path: String,
}

#[tokio::main]
async fn main() {
    let addr = env::var("STONX_ADDR").unwrap_or_else(|_| "0.0.0.0:2119".to_string());
    let db_path = env::var("STONX_DB_PATH").unwrap_or_else(|_| "data/stonx.db".to_string());

    let db = match db::init(&db_path) {
        Ok(db) => db,
        Err(e) => {
            eprintln!("Stonx could not open the database at {db_path}: {e}");
            std::process::exit(1);
        }
    };
    let providers = Providers::new(db.clone());
    let state = AppState {
        db,
        providers,
        db_path: db_path.clone(),
    };

    let app = Router::new()
        .route("/", get(index))
        .route("/favicon.svg", get(favicon))
        .route("/favicon.ico", get(favicon))
        .route("/static/app.js", get(app_js))
        .route("/static/styles.css", get(styles_css))
        .route("/static/fonts/{file}", get(font))
        .route("/samples/bank-statement.pdf", get(sample_bank_pdf))
        .route(
            "/samples/portfolio-statement.pdf",
            get(sample_portfolio_pdf),
        )
        .route("/api/health", get(health))
        .route("/api/search", get(search))
        .route("/api/research/assets", get(research_assets))
        .route("/api/instruments/{key}", get(instrument_detail))
        .route("/api/instruments/{key}/history", get(instrument_history))
        .route("/api/instruments/{key}/fundamentals", get(instrument_fundamentals))
        .route("/api/instruments/{key}/profile", get(instrument_profile))
        .route("/api/portfolio", get(portfolio))
        .route("/api/portfolio/performance", get(portfolio_performance))
        .route(
            "/api/portfolios",
            get(portfolios).post(add_portfolio),
        )
        .route("/api/portfolios/compare", get(compare_portfolios))
        .route(
            "/api/portfolios/{id}",
            put(update_portfolio).delete(delete_portfolio),
        )
        .route("/api/inflation", get(inflation))
        .route("/api/holdings", post(add_holding))
        .route(
            "/api/holdings/{id}",
            put(update_holding).delete(delete_holding),
        )
        .route("/api/watchlist", get(watchlist).post(add_watch))
        .route(
            "/api/watchlist/{id}",
            patch(update_watch).delete(delete_watch),
        )
        .route("/api/cash", get(cash_overview))
        .route("/api/accounts", get(accounts).post(add_account))
        .route("/api/accounts/compare", get(compare_portfolios))
        .route(
            "/api/accounts/{id}",
            put(update_account).delete(delete_account),
        )
        .route(
            "/api/accounts/{id}/items",
            get(account_items).post(add_account_item),
        )
        .route("/api/items/{id}", put(update_item).delete(delete_item))
        .route("/api/transactions", post(add_transaction))
        .route(
            "/api/transactions/{id}",
            put(update_transaction).delete(delete_transaction),
        )
        .route("/api/backtest", post(backtest::run_backtest_handler))
        .route("/api/import/pdf", post(import_pdf))
        .route("/api/import/bank/commit", post(commit_bank_import))
        .route(
            "/api/import/portfolio/commit",
            post(commit_portfolio_import),
        )
        .route("/api/settings", get(settings))
        .route("/api/export", get(export_data))
        .route("/api/data", delete(clear_data))
        .route("/api/demo/seed", post(load_demo))
        .fallback(fallback)
        .layer(DefaultBodyLimit::max(16 * 1024 * 1024))
        .with_state(state);

    let listener = match TcpListener::bind(&addr).await {
        Ok(l) => l,
        Err(e) => {
            eprintln!("Stonx could not bind to {addr}: {e}");
            std::process::exit(1);
        }
    };
    println!("Stonx {} is running at http://{addr}", env!("CARGO_PKG_VERSION"));
    println!("Database: {db_path}");
    println!("Open the URL in your browser. Use Ctrl+C to stop.");

    if let Err(e) = axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
    {
        eprintln!("Server error: {e}");
        std::process::exit(1);
    }
}

async fn fallback(uri: Uri) -> Response {
    if uri.path().starts_with("/api/") {
        api_not_found().await.into_response()
    } else {
        index().await
    }
}

async fn shutdown_signal() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };
    #[cfg(unix)]
    let terminate = async {
        if let Ok(mut sig) = tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        {
            sig.recv().await;
        }
    };
    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }
}
