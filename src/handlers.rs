use std::collections::BTreeMap;
use std::sync::MutexGuard;

use axum::extract::{Path, Query, State};
use axum::http::header;
use axum::response::{IntoResponse, Response};
use axum::Json;
use chrono::{Datelike, Duration, Local, Months, NaiveDate, NaiveTime, Utc};
use futures::future::join_all;
use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Deserializer, Serialize};
use serde_json::{json, Value};

use crate::backtest::{run_engine, EngineAsset, EngineInput, Rebalance};
use crate::db::{clear_workspace, meta_get, record_holding_event, seed_demo};
use crate::error::{AppError, AppResult};
use crate::models::*;
use crate::providers::{inflation_options, Providers};
use crate::AppState;

const COLORS: [&str; 10] = [
    "#8b5cf6", "#2dd4bf", "#fbbf24", "#fb7185", "#60a5fa", "#a3e635", "#f97316", "#e879f9",
    "#38bdf8", "#facc15",
];

const ALLOWED_CATEGORIES: [&str; 18] = [
    "Salary",
    "Freelance",
    "Investments",
    "Rent",
    "Groceries",
    "Transport",
    "Dining",
    "Shopping",
    "Bills",
    "Health",
    "Leisure",
    "Insurance",
    "Education",
    "Subscriptions",
    "Travel",
    "Family",
    "Other Income",
    "Other Expense",
];

// ---------------------------------------------------------------------------
// Static assets
// ---------------------------------------------------------------------------

static INDEX_HTML: &str = include_str!("../static/index.html");
static APP_JS: &str = include_str!("../static/app.js");
static STYLES_CSS: &str = include_str!("../static/styles.css");
static FONT_SANS: &[u8] = include_bytes!("../static/fonts/Geist-Variable.woff2");
static FONT_MONO: &[u8] = include_bytes!("../static/fonts/GeistMono-Variable.woff2");
static SAMPLE_BANK_PDF: &[u8] = include_bytes!("../samples/bank-statement.pdf");
static SAMPLE_PORTFOLIO_PDF: &[u8] = include_bytes!("../samples/portfolio-statement.pdf");
const FAVICON_SVG: &str = r##"<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c2244"/><stop offset="1" stop-color="#0d1123"/></linearGradient><linearGradient id="g" x1="32" y1="14.55" x2="32" y2="49.45" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#a78bfa"/><stop offset="0.46" stop-color="#2dd4bf"/><stop offset="1" stop-color="#fbbf24"/></linearGradient><radialGradient id="glow" cx=".28" cy=".2" r=".9"><stop offset="0" stop-color="#8b5cf6" stop-opacity=".3"/><stop offset=".55" stop-color="#2dd4bf" stop-opacity=".06"/><stop offset="1" stop-color="#0b0e17" stop-opacity="0"/></radialGradient><radialGradient id="glow2" cx=".82" cy=".88" r=".65"><stop offset="0" stop-color="#2dd4bf" stop-opacity=".14"/><stop offset="1" stop-color="#2dd4bf" stop-opacity="0"/></radialGradient></defs><rect width="64" height="64" rx="19" fill="#111629"/><rect width="64" height="64" rx="19" fill="url(#bg)"/><rect width="64" height="64" rx="19" fill="url(#glow)"/><rect width="64" height="64" rx="19" fill="url(#glow2)"/><rect x="1.5" y="1.5" width="61" height="61" rx="17.5" fill="none" stroke="rgba(165,180,252,.24)" stroke-width="1.5"/><path d="M16 16 L48 48" fill="none" stroke="url(#g)" stroke-width="7.6" stroke-linecap="round"/><path d="M16 48 L48 16" fill="none" stroke="url(#g)" stroke-width="7.6" stroke-linecap="round"/><path d="M36.4 15.3 H48.7 V27.6" fill="none" stroke="url(#g)" stroke-width="7.6" stroke-linecap="round" stroke-linejoin="round"/></svg>"##;

pub async fn index() -> Response {
    (
        [
            (header::CONTENT_TYPE, "text/html; charset=utf-8"),
            (header::CACHE_CONTROL, "no-cache"),
        ],
        INDEX_HTML,
    )
        .into_response()
}

pub async fn app_js() -> Response {
    (
        [
            (header::CONTENT_TYPE, "application/javascript; charset=utf-8"),
            (header::CACHE_CONTROL, "no-cache"),
        ],
        APP_JS,
    )
        .into_response()
}

pub async fn styles_css() -> Response {
    (
        [
            (header::CONTENT_TYPE, "text/css; charset=utf-8"),
            (header::CACHE_CONTROL, "no-cache"),
        ],
        STYLES_CSS,
    )
        .into_response()
}

pub async fn favicon() -> Response {
    (
        [
            (header::CONTENT_TYPE, "image/svg+xml"),
            (header::CACHE_CONTROL, "no-cache"),
        ],
        FAVICON_SVG,
    )
        .into_response()
}

pub async fn font(Path(file): Path<String>) -> Response {
    let bytes: &'static [u8] = match file.as_str() {
        "Geist-Variable.woff2" => FONT_SANS,
        "GeistMono-Variable.woff2" => FONT_MONO,
        _ => return AppError::not_found("Font not found.").into_response(),
    };
    (
        [
            (header::CONTENT_TYPE, "font/woff2"),
            (header::CACHE_CONTROL, "public, max-age=31536000, immutable"),
        ],
        bytes,
    )
        .into_response()
}

pub async fn sample_bank_pdf() -> Response {
    (
        [
            (header::CONTENT_TYPE, "application/pdf"),
            (
                header::CONTENT_DISPOSITION,
                "inline; filename=\"stonx-bank-statement-sample.pdf\"",
            ),
            (header::CACHE_CONTROL, "public, max-age=3600"),
        ],
        SAMPLE_BANK_PDF,
    )
        .into_response()
}

pub async fn sample_portfolio_pdf() -> Response {
    (
        [
            (header::CONTENT_TYPE, "application/pdf"),
            (
                header::CONTENT_DISPOSITION,
                "inline; filename=\"stonx-portfolio-statement-sample.pdf\"",
            ),
            (header::CACHE_CONTROL, "public, max-age=3600"),
        ],
        SAMPLE_PORTFOLIO_PDF,
    )
        .into_response()
}

pub async fn api_not_found() -> AppError {
    AppError::not_found("API endpoint not found.")
}

#[derive(Debug, Deserialize)]
pub struct InflationQuery {
    pub series: Option<String>,
}

/// Inflation series options and, when requested, the index values of one series.
pub async fn inflation(
    State(state): State<AppState>,
    Query(query): Query<InflationQuery>,
) -> AppResult<Json<Value>> {
    let options = inflation_options();
    let series = match query
        .series
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
    {
        Some(id) => Some(state.providers.get_inflation(id).await?),
        None => None,
    };
    Ok(Json(json!({ "options": options, "series": series })))
}

pub async fn health(State(state): State<AppState>) -> AppResult<Json<Value>> {
    let ok: i64 = {
        let conn = lock_db(&state)?;
        conn.query_row("SELECT 1", [], |r| r.get(0)).unwrap_or(0)
    };
    Ok(Json(json!({
        "status": if ok == 1 { "ok" } else { "degraded" },
        "app": "Stonx",
        "version": env!("CARGO_PKG_VERSION"),
        "base_currency": "EUR",
        "providers": ["Onvista", "OpenFIGI", "Yahoo Finance", "justETF", "extraETF", "8MarketCap", "Frankfurter (ECB)", "Eurostat", "Destatis"]
    })))
}

// ---------------------------------------------------------------------------
// Research / search
// ---------------------------------------------------------------------------

#[derive(Debug, Deserialize)]
pub struct SearchQuery {
    pub q: Option<String>,
    pub limit: Option<usize>,
}

pub async fn search(
    State(state): State<AppState>,
    Query(query): Query<SearchQuery>,
) -> AppResult<Json<Value>> {
    let q = query.q.unwrap_or_default();
    let q = q.trim();
    if q.is_empty() {
        return Ok(Json(json!({ "query": q, "results": [] })));
    }
    let limit = query.limit.unwrap_or(8).clamp(1, 20);
    let results = state.providers.search(q, limit).await?;
    Ok(Json(json!({ "query": q, "results": results })))
}

pub async fn research_assets(State(state): State<AppState>) -> AppResult<Json<Value>> {
    let assets = state.providers.research_assets().await?;
    Ok(Json(json!({
        "count": assets.len(),
        "assets": assets
    })))
}

pub async fn instrument_detail(
    State(state): State<AppState>,
    Path(key): Path<String>,
) -> AppResult<Json<InstrumentDetail>> {
    let detail = state.providers.instrument_detail(&key).await?;
    Ok(Json(detail))
}

pub async fn instrument_fundamentals(
    State(state): State<AppState>,
    Path(key): Path<String>,
) -> AppResult<Json<InstrumentFundamentals>> {
    let instrument = state.providers.resolve_instrument(&key).await?;
    let fundamentals = state.providers.get_fundamentals(&instrument).await;
    Ok(Json(fundamentals))
}

pub async fn instrument_profile(
    State(state): State<AppState>,
    Path(key): Path<String>,
) -> AppResult<Json<Option<InstrumentProfile>>> {
    let instrument = match state.providers.resolve_instrument(&key).await {
        Ok(instrument) => instrument,
        Err(_) => return Ok(Json(None)),
    };
    let profile = state.providers.get_profile(&instrument).await;
    Ok(Json(profile))
}

#[derive(Debug, Deserialize)]
pub struct HistoryQuery {
    pub range: Option<String>,
    pub start: Option<String>,
    pub end: Option<String>,
}

pub async fn instrument_history(
    State(state): State<AppState>,
    Path(key): Path<String>,
    Query(query): Query<HistoryQuery>,
) -> AppResult<Json<Value>> {
    let custom = match (query.start.as_deref(), query.end.as_deref()) {
        (Some(s), Some(e)) => Some(parse_custom_period(s, e)?),
        _ => None,
    };
    let range = query.range.unwrap_or_else(|| "1y".to_string());
    if custom.is_none()
        && !matches!(range.as_str(), "1mo" | "3mo" | "6mo" | "1y" | "3y" | "5y" | "10y" | "max")
    {
        return Err(AppError::bad_request("Unsupported range."));
    }
    let instrument = state.providers.resolve_instrument(&key).await?;
    let symbol = instrument
        .symbol
        .clone()
        .ok_or_else(|| AppError::provider("No price symbol available."))?;
    let currency = instrument.currency.clone().unwrap_or_default();
    let history = match custom {
        Some((start, end)) => {
            state
                .providers
                .get_history_period(&symbol, start, end)
                .await?
        }
        None => state.providers.get_history(&symbol, &currency, &range).await?,
    };
    Ok(Json(json!({
        "instrument": instrument,
        "history": history
    })))
}

/// Parse a custom `start`/`end` date pair from query parameters.
fn parse_custom_period(start: &str, end: &str) -> AppResult<(NaiveDate, NaiveDate)> {
    let start = NaiveDate::parse_from_str(start, "%Y-%m-%d")
        .map_err(|_| AppError::bad_request("Invalid start date. Use YYYY-MM-DD."))?;
    let end = NaiveDate::parse_from_str(end, "%Y-%m-%d")
        .map_err(|_| AppError::bad_request("Invalid end date. Use YYYY-MM-DD."))?;
    if start >= end {
        return Err(AppError::bad_request(
            "The end date must be after the start date.",
        ));
    }
    Ok((start, end))
}

// ---------------------------------------------------------------------------
// Portfolio and watchlist
// ---------------------------------------------------------------------------

fn lock_db<'a>(state: &'a AppState) -> AppResult<MutexGuard<'a, Connection>> {
    state
        .db
        .lock()
        .map_err(|_| AppError::internal("Database lock failed."))
}

fn holding_from_db_row(row: &rusqlite::Row) -> rusqlite::Result<Holding> {
    Ok(Holding {
        id: row.get(0)?,
        portfolio_id: row.get(1)?,
        isin: row.get(2)?,
        wkn: row.get(3)?,
        name: row.get(4)?,
        asset_type: row.get(5)?,
        symbol: row.get(6)?,
        currency: row.get(7)?,
        quantity: row.get(8)?,
        buy_price: row.get(9)?,
        fees: row.get(10)?,
        buy_date: row.get(11)?,
        buy_time: row.get(12)?,
        created_at: row.get(13)?,
    })
}

const HOLDING_COLUMNS: &str = "id, portfolio_id, isin, wkn, name, asset_type, yahoo_symbol, currency,
    quantity, buy_price, fees, buy_date, buy_time, created_at";

fn load_holdings(conn: &Connection, portfolio_id: i64) -> AppResult<Vec<Holding>> {
    let mut stmt = conn.prepare(&format!(
        "SELECT {HOLDING_COLUMNS} FROM holdings WHERE portfolio_id = ?1 ORDER BY id"
    ))?;
    let rows = stmt.query_map([portfolio_id], holding_from_db_row)?;
    let mut out = Vec::new();
    for r in rows {
        out.push(r?);
    }
    Ok(out)
}

fn load_all_holdings(conn: &Connection) -> AppResult<Vec<Holding>> {
    let mut stmt = conn.prepare(&format!(
        "SELECT {HOLDING_COLUMNS} FROM holdings ORDER BY portfolio_id, id"
    ))?;
    let rows = stmt.query_map([], holding_from_db_row)?;
    let mut out = Vec::new();
    for r in rows {
        out.push(r?);
    }
    Ok(out)
}

fn load_portfolios(conn: &Connection) -> AppResult<Vec<Portfolio>> {
    let mut stmt = conn.prepare(
        "SELECT p.id, p.name, p.kind, p.institution, p.opening_balance, p.color, p.created_at,
                CASE p.kind
                    WHEN 'depot' THEN (SELECT COUNT(*) FROM holdings h WHERE h.portfolio_id = p.id)
                    WHEN 'items' THEN (SELECT COUNT(*) FROM portfolio_items i WHERE i.portfolio_id = p.id)
                    ELSE (SELECT COUNT(*) FROM transactions t WHERE t.account_id = p.id)
                END AS positions
         FROM portfolios p ORDER BY p.id",
    )?;
    let rows = stmt.query_map([], |row| {
        Ok(Portfolio {
            id: row.get(0)?,
            name: row.get(1)?,
            kind: row.get(2)?,
            institution: row.get(3)?,
            opening_balance: row.get(4)?,
            color: row.get(5)?,
            created_at: row.get(6)?,
            positions: row.get::<_, i64>(7)? as usize,
        })
    })?;
    let mut out = Vec::new();
    for r in rows {
        out.push(r?);
    }
    Ok(out)
}

/// Accounts that hold securities (Depots). Used for holding and import targets.
fn load_depot_portfolios(conn: &Connection) -> AppResult<Vec<Portfolio>> {
    Ok(load_portfolios(conn)?
        .into_iter()
        .filter(|p| is_depot_kind(&p.kind))
        .collect())
}

/// Pick the requested account, or the first Depot when none is given.
fn resolve_portfolio(conn: &Connection, requested: Option<i64>) -> AppResult<Portfolio> {
    let portfolios = load_portfolios(conn)?;
    if let Some(id) = requested {
        if let Some(p) = portfolios.iter().find(|p| p.id == id) {
            return Ok(p.clone());
        }
        return Err(AppError::not_found("Account not found."));
    }
    portfolios
        .iter()
        .find(|p| is_depot_kind(&p.kind))
        .or_else(|| portfolios.first())
        .cloned()
        .ok_or_else(|| AppError::internal("No account exists."))
}

/// Holdings can only live in a Depot.
fn resolve_depot_portfolio(conn: &Connection, requested: Option<i64>) -> AppResult<Portfolio> {
    let p = resolve_portfolio(conn, requested)?;
    if !is_depot_kind(&p.kind) {
        return Err(AppError::bad_request(
            "Holdings can only be stored in a Depot account.",
        ));
    }
    Ok(p)
}

fn load_account_items(conn: &Connection, portfolio_id: i64) -> AppResult<Vec<AccountItem>> {
    let mut stmt = conn.prepare(
        "SELECT id, portfolio_id, name, quantity, unit_value, buy_price, note, created_at
         FROM portfolio_items WHERE portfolio_id = ?1 ORDER BY id",
    )?;
    let rows = stmt.query_map([portfolio_id], |row| {
        Ok(AccountItem {
            id: row.get(0)?,
            portfolio_id: row.get(1)?,
            name: row.get(2)?,
            quantity: row.get(3)?,
            unit_value: row.get(4)?,
            buy_price: row.get(5)?,
            note: row.get(6)?,
            created_at: row.get(7)?,
        })
    })?;
    let mut out = Vec::new();
    for r in rows {
        out.push(r?);
    }
    Ok(out)
}

/// Balance of a money account: opening balance plus income minus expenses.
fn cash_balance(conn: &Connection, account_id: i64) -> AppResult<f64> {
    let opening: f64 = conn
        .query_row(
            "SELECT opening_balance FROM portfolios WHERE id = ?1",
            [account_id],
            |r| r.get(0),
        )
        .optional()?
        .unwrap_or(0.0);
    let net: f64 = conn.query_row(
        "SELECT COALESCE(SUM(CASE WHEN kind='income' THEN amount ELSE -amount END), 0)
         FROM transactions WHERE account_id = ?1",
        [account_id],
        |r| r.get(0),
    )?;
    Ok(opening + net)
}

fn load_watchlist(conn: &Connection) -> AppResult<Vec<WatchItem>> {
    let mut stmt = conn.prepare(
        "SELECT id, isin, wkn, name, asset_type, yahoo_symbol, currency, target_price, note, created_at
         FROM watchlist ORDER BY id",
    )?;
    let rows = stmt.query_map([], |row| {
        Ok(WatchItem {
            id: row.get(0)?,
            isin: row.get(1)?,
            wkn: row.get(2)?,
            name: row.get(3)?,
            asset_type: row.get(4)?,
            symbol: row.get(5)?,
            currency: row.get(6)?,
            target_price: row.get(7)?,
            note: row.get(8)?,
            created_at: row.get(9)?,
        })
    })?;
    let mut out = Vec::new();
    for r in rows {
        out.push(r?);
    }
    Ok(out)
}

fn holding_from_row(conn: &Connection, id: i64) -> AppResult<Holding> {
    let h = conn
        .query_row(
            &format!("SELECT {HOLDING_COLUMNS} FROM holdings WHERE id = ?1"),
            [id],
            holding_from_db_row,
        )
        .optional()?
        .ok_or_else(|| AppError::not_found("Holding not found."))?;
    Ok(h)
}

fn load_holding_history(conn: &Connection, portfolio_id: Option<i64>, limit: i64) -> AppResult<Vec<HoldingEvent>> {
    let mut out = Vec::new();
    if let Some(pid) = portfolio_id {
        let mut stmt = conn.prepare(
            "SELECT id, holding_id, portfolio_id, isin, name, action, quantity, buy_price, fees, total_cost,
                    buy_date, buy_time, detail, created_at
             FROM holding_history WHERE portfolio_id = ?1 ORDER BY created_at DESC, id DESC LIMIT ?2",
        )?;
        let rows = stmt.query_map(params![pid, limit], event_from_row)?;
        for r in rows {
            out.push(r?);
        }
    } else {
        let mut stmt = conn.prepare(
            "SELECT id, holding_id, portfolio_id, isin, name, action, quantity, buy_price, fees, total_cost,
                    buy_date, buy_time, detail, created_at
             FROM holding_history ORDER BY created_at DESC, id DESC LIMIT ?1",
        )?;
        let rows = stmt.query_map([limit], event_from_row)?;
        for r in rows {
            out.push(r?);
        }
    }
    Ok(out)
}

fn event_from_row(row: &rusqlite::Row) -> rusqlite::Result<HoldingEvent> {
    Ok(HoldingEvent {
        id: row.get(0)?,
        holding_id: row.get(1)?,
        portfolio_id: row.get(2)?,
        isin: row.get(3)?,
        name: row.get(4)?,
        action: row.get(5)?,
        quantity: row.get(6)?,
        buy_price: row.get(7)?,
        fees: row.get(8)?,
        total_cost: row.get(9)?,
        buy_date: row.get(10)?,
        buy_time: row.get(11)?,
        detail: row.get(12)?,
        created_at: row.get(13)?,
    })
}

fn watch_from_row(conn: &Connection, id: i64) -> AppResult<WatchItem> {
    let w = conn
        .query_row(
            "SELECT id, isin, wkn, name, asset_type, yahoo_symbol, currency, target_price, note, created_at
             FROM watchlist WHERE id = ?1",
            [id],
            |row| {
                Ok(WatchItem {
                    id: row.get(0)?,
                    isin: row.get(1)?,
                    wkn: row.get(2)?,
                    name: row.get(3)?,
                    asset_type: row.get(4)?,
                    symbol: row.get(5)?,
                    currency: row.get(6)?,
                    target_price: row.get(7)?,
                    note: row.get(8)?,
                    created_at: row.get(9)?,
                })
            },
        )
        .optional()?
        .ok_or_else(|| AppError::not_found("Watchlist item not found."))?;
    Ok(w)
}

async fn build_holding_views(
    providers: &Providers,
    holdings: Vec<Holding>,
) -> AppResult<(Vec<HoldingView>, PortfolioSummary, Vec<AllocationSlice>, Vec<AllocationSlice>)> {
    let quotes = join_all(holdings.iter().map(|h| {
        let providers = providers.clone();
        let isin = h.isin.clone();
        let symbol = h.symbol.clone();
        async move { providers.get_quote(&isin, &symbol, false).await }
    }))
    .await;

    let mut views: Vec<HoldingView> = Vec::with_capacity(holdings.len());
    for (holding, quote_res) in holdings.into_iter().zip(quotes.into_iter()) {
        let cost_basis = holding.quantity * holding.buy_price + holding.fees;
        match quote_res {
            Ok(quote) => {
                let price_eur = quote.price_eur;
                let market_value = price_eur.map(|p| holding.quantity * p);
                let error = if market_value.is_none() {
                    Some(format!(
                        "No EUR conversion is available for {}.",
                        quote.currency
                    ))
                } else {
                    None
                };
                let mv = market_value.unwrap_or(0.0);
                let priced = market_value.is_some();
                let pnl = if priced { mv - cost_basis } else { 0.0 };
                let fx = quote.fx_rate.unwrap_or(1.0);
                let day_change_eur = if priced {
                    holding.quantity * quote.change.unwrap_or(0.0) * fx
                } else {
                    0.0
                };
                views.push(HoldingView {
                    holding,
                    price_native: Some(quote.price),
                    quote_currency: Some(quote.currency.clone()),
                    price_eur,
                    market_value: mv,
                    cost_basis,
                    pnl,
                    pnl_percent: if priced && cost_basis > 0.0 {
                        pnl / cost_basis * 100.0
                    } else {
                        0.0
                    },
                    day_change_eur,
                    day_change_percent: quote.change_percent,
                    weight: 0.0,
                    quote: Some(quote),
                    error,
                });
            }
            Err(e) => {
                views.push(HoldingView {
                    holding,
                    price_native: None,
                    quote_currency: None,
                    price_eur: None,
                    market_value: 0.0,
                    cost_basis,
                    pnl: 0.0,
                    pnl_percent: 0.0,
                    day_change_eur: 0.0,
                    day_change_percent: None,
                    weight: 0.0,
                    quote: None,
                    error: Some(e.message),
                });
            }
        }
    }

    let total_value: f64 = views.iter().map(|v| v.market_value).sum();
    // Only priced holdings count towards cost basis, so a missing quote does not
    // look like a total loss.
    let total_cost: f64 = views
        .iter()
        .filter(|v| v.price_eur.is_some())
        .map(|v| v.cost_basis)
        .sum();
    let day_change: f64 = views.iter().map(|v| v.day_change_eur).sum();
    for v in views.iter_mut() {
        v.weight = if total_value > 0.0 {
            v.market_value / total_value * 100.0
        } else {
            0.0
        };
    }

    let total_pnl = total_value - total_cost;
    let top = views
        .iter()
        .max_by(|a, b| a.market_value.partial_cmp(&b.market_value).unwrap_or(std::cmp::Ordering::Equal));
    let mut asset_types: Vec<String> = views.iter().map(|v| v.holding.asset_type.clone()).collect();
    asset_types.sort();
    asset_types.dedup();
    let mut currencies: Vec<String> = views
        .iter()
        .filter_map(|v| v.quote_currency.clone())
        .collect();
    currencies.sort();
    currencies.dedup();
    let stale_prices = views
        .iter()
        .filter(|v| v.quote.as_ref().map(|q| q.stale).unwrap_or(false))
        .count();

    let summary = PortfolioSummary {
        total_value,
        total_cost,
        total_pnl,
        total_pnl_percent: if total_cost > 0.0 { total_pnl / total_cost * 100.0 } else { 0.0 },
        day_change,
        day_change_percent: {
            let prev = total_value - day_change;
            if prev > 0.0 { day_change / prev * 100.0 } else { 0.0 }
        },
        positions: views.len(),
        top_position_weight: top.map(|v| v.weight).unwrap_or(0.0),
        top_position_name: top.map(|v| v.holding.name.clone()),
        asset_class_count: asset_types.len(),
        currency_count: currencies.len(),
        weighted_volatility: None,
        weighted_max_drawdown: None,
        stale_prices,
    };

    // Position allocation, largest first.
    let mut sorted: Vec<&HoldingView> = views.iter().collect();
    sorted.sort_by(|a, b| {
        b.market_value
            .partial_cmp(&a.market_value)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    let allocation: Vec<AllocationSlice> = sorted
        .iter()
        .enumerate()
        .map(|(i, v)| AllocationSlice {
            label: v.holding.name.clone(),
            value: v.market_value,
            weight: v.weight,
            color: COLORS[i % COLORS.len()].to_string(),
        })
        .collect();

    // Asset class allocation.
    let mut by_type: BTreeMap<String, f64> = BTreeMap::new();
    for v in &views {
        *by_type.entry(v.holding.asset_type.clone()).or_insert(0.0) += v.market_value;
    }
    let mut type_vec: Vec<(String, f64)> = by_type.into_iter().collect();
    type_vec.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap_or(std::cmp::Ordering::Equal));
    let type_allocation: Vec<AllocationSlice> = type_vec
        .iter()
        .enumerate()
        .map(|(i, (label, value))| AllocationSlice {
            label: label.clone(),
            value: *value,
            weight: if total_value > 0.0 { value / total_value * 100.0 } else { 0.0 },
            color: COLORS[(i + 3) % COLORS.len()].to_string(),
        })
        .collect();

    Ok((views, summary, allocation, type_allocation))
}

async fn build_watch_views(providers: &Providers, items: Vec<WatchItem>) -> Vec<WatchItemView> {
    let quotes = join_all(items.iter().map(|w| {
        let providers = providers.clone();
        let isin = w.isin.clone();
        let symbol = w.symbol.clone();
        async move { providers.get_quote(&isin, &symbol, false).await }
    }))
    .await;

    items
        .into_iter()
        .zip(quotes.into_iter())
        .map(|(item, quote_res)| match quote_res {
            Ok(quote) => {
                let price_eur = quote.price_eur;
                let at_target = match (item.target_price, price_eur) {
                    (Some(target), Some(price)) => target > 0.0 && price <= target,
                    _ => false,
                };
                let distance_to_target_percent = match (item.target_price, price_eur) {
                    (Some(target), Some(price)) if target > 0.0 => {
                        Some((price - target) / target * 100.0)
                    }
                    _ => None,
                };
                WatchItemView {
                    item,
                    price_eur,
                    price_native: Some(quote.price),
                    quote_currency: Some(quote.currency.clone()),
                    change_percent: quote.change_percent,
                    at_target,
                    distance_to_target_percent,
                    quote: Some(quote),
                    error: None,
                }
            }
            Err(e) => WatchItemView {
                item,
                price_eur: None,
                price_native: None,
                quote_currency: None,
                change_percent: None,
                at_target: false,
                distance_to_target_percent: None,
                quote: None,
                error: Some(e.message),
            },
        })
        .collect()
}

#[derive(Debug, Deserialize)]
pub struct PortfolioQuery {
    pub portfolio_id: Option<i64>,
}

pub async fn portfolio(
    State(state): State<AppState>,
    Query(query): Query<PortfolioQuery>,
) -> AppResult<Json<PortfolioView>> {
    let (active, portfolios, holdings, items, history) = {
        let conn = lock_db(&state)?;
        let active = resolve_portfolio(&conn, query.portfolio_id)?;
        let is_depot = is_depot_kind(&active.kind);
        (
            active.clone(),
            load_portfolios(&conn)?,
            if is_depot {
                load_holdings(&conn, active.id)?
            } else {
                Vec::new()
            },
            load_watchlist(&conn)?,
            if is_depot {
                load_holding_history(&conn, Some(active.id), 100)?
            } else {
                Vec::new()
            },
        )
    };
    let (views, summary, allocation, type_allocation) =
        build_holding_views(&state.providers, holdings).await?;
    let watchlist = build_watch_views(&state.providers, items).await;
    Ok(Json(PortfolioView {
        portfolio_id: active.id,
        portfolio_name: active.name.clone(),
        account: active,
        portfolios,
        summary,
        holdings: views,
        allocation,
        type_allocation,
        watchlist,
        history,
    }))
}

fn validate_portfolio_name(name: &str) -> AppResult<String> {
    let name = name.trim();
    if name.is_empty() || name.chars().count() > 60 {
        return Err(AppError::bad_request(
            "Account name must be 1–60 characters.",
        ));
    }
    Ok(name.to_string())
}

fn validate_account_kind(kind: &str) -> AppResult<String> {
    let kind = kind.trim().to_lowercase();
    if ACCOUNT_KINDS.contains(&kind.as_str()) {
        Ok(kind)
    } else {
        Err(AppError::bad_request(
            "Account type must be Depot, Girokonto, Tageskonto, Sparbuch, Bar, PayPal-Konto, Kreditkarte, or CSGO-Skins.",
        ))
    }
}

fn clean_institution(institution: Option<&str>) -> Option<String> {
    institution
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| s.chars().take(80).collect::<String>())
}

fn clean_color(color: Option<&str>, fallback: &str) -> String {
    color
        .map(str::trim)
        .filter(|c| {
            c.len() == 7
                && c.starts_with('#')
                && c[1..].chars().all(|ch| ch.is_ascii_hexdigit())
        })
        .unwrap_or(fallback)
        .to_string()
}

/// Empty accounts can change their type. Accounts with data must keep a
/// matching type so holdings, transactions, and items do not get orphaned.
fn ensure_kind_change_allowed(conn: &Connection, account: &Portfolio, new_kind: &str) -> AppResult<()> {
    if account.kind == new_kind {
        return Ok(());
    }
    let holdings: i64 = conn.query_row(
        "SELECT COUNT(*) FROM holdings WHERE portfolio_id = ?1",
        [account.id],
        |r| r.get(0),
    )?;
    let transactions: i64 = conn.query_row(
        "SELECT COUNT(*) FROM transactions WHERE account_id = ?1",
        [account.id],
        |r| r.get(0),
    )?;
    let items: i64 = conn.query_row(
        "SELECT COUNT(*) FROM portfolio_items WHERE portfolio_id = ?1",
        [account.id],
        |r| r.get(0),
    )?;
    if holdings > 0 && !is_depot_kind(new_kind) {
        return Err(AppError::bad_request(
            "This Depot still has holdings. Move or delete them before you change the account type.",
        ));
    }
    if transactions > 0 && !is_cash_kind(new_kind) {
        return Err(AppError::bad_request(
            "This account still has transactions. Delete them before you change the account type.",
        ));
    }
    if items > 0 && new_kind != "items" {
        return Err(AppError::bad_request(
            "This account still has items. Delete them before you change the account type.",
        ));
    }
    if is_depot_kind(&account.kind) && !is_depot_kind(new_kind) {
        let depots: i64 = conn.query_row(
            "SELECT COUNT(*) FROM portfolios WHERE kind = 'depot'",
            [],
            |r| r.get(0),
        )?;
        if depots <= 1 {
            return Err(AppError::bad_request("Keep at least one Depot account."));
        }
    }
    Ok(())
}

fn create_account_row(
    conn: &Connection,
    name: &str,
    kind: &str,
    institution: Option<&str>,
    opening_balance: f64,
    color: Option<&str>,
) -> AppResult<Portfolio> {
    let name = validate_portfolio_name(name)?;
    let kind = validate_account_kind(kind)?;
    let duplicate: i64 = conn.query_row(
        "SELECT COUNT(*) FROM portfolios WHERE lower(name) = lower(?1)",
        [&name],
        |r| r.get(0),
    )?;
    if duplicate > 0 {
        return Err(AppError::bad_request(
            "An account with this name already exists.",
        ));
    }
    let opening = if is_cash_kind(&kind) { opening_balance } else { 0.0 };
    if !opening.is_finite() || opening.abs() > 1e12 {
        return Err(AppError::bad_request("Opening balance is out of range."));
    }
    let color = clean_color(color, "#8b5cf6");
    conn.execute(
        "INSERT INTO portfolios(name, kind, institution, opening_balance, color, created_at)
         VALUES(?1, ?2, ?3, ?4, ?5, ?6)",
        params![
            name,
            kind,
            clean_institution(institution),
            opening,
            color,
            Utc::now().to_rfc3339()
        ],
    )?;
    let id = conn.last_insert_rowid();
    load_portfolios(conn)?
        .into_iter()
        .find(|p| p.id == id)
        .ok_or_else(|| AppError::internal("Could not reload the new account."))
}

fn update_account_row(
    conn: &Connection,
    id: i64,
    input: &PortfolioInput,
) -> AppResult<Portfolio> {
    let existing = load_portfolios(conn)?
        .into_iter()
        .find(|p| p.id == id)
        .ok_or_else(|| AppError::not_found("Account not found."))?;
    let name = validate_portfolio_name(&input.name)?;
    let kind = match input.kind.as_deref() {
        Some(k) if !k.trim().is_empty() => validate_account_kind(k)?,
        _ => existing.kind.clone(),
    };
    let duplicate: i64 = conn.query_row(
        "SELECT COUNT(*) FROM portfolios WHERE lower(name) = lower(?1) AND id <> ?2",
        params![name, id],
        |r| r.get(0),
    )?;
    if duplicate > 0 {
        return Err(AppError::bad_request(
            "An account with this name already exists.",
        ));
    }
    ensure_kind_change_allowed(conn, &existing, &kind)?;
    let opening = match input.opening_balance {
        Some(v) if is_cash_kind(&kind) => v,
        _ => {
            if is_cash_kind(&kind) {
                existing.opening_balance
            } else {
                0.0
            }
        }
    };
    if !opening.is_finite() || opening.abs() > 1e12 {
        return Err(AppError::bad_request("Opening balance is out of range."));
    }
    let institution = match input.institution.as_deref() {
        Some(v) => clean_institution(Some(v)),
        None => existing.institution.clone(),
    };
    let color = clean_color(input.color.as_deref(), &existing.color);
    conn.execute(
        "UPDATE portfolios SET name = ?1, kind = ?2, institution = ?3, opening_balance = ?4, color = ?5
         WHERE id = ?6",
        params![name, kind, institution, opening, color, id],
    )?;
    load_portfolios(conn)?
        .into_iter()
        .find(|p| p.id == id)
        .ok_or_else(|| AppError::not_found("Account not found."))
}

fn delete_account_row(conn: &Connection, id: i64) -> AppResult<()> {
    let accounts = load_portfolios(conn)?;
    let Some(account) = accounts.iter().find(|p| p.id == id) else {
        return Err(AppError::not_found("Account not found."));
    };
    if accounts.len() <= 1 {
        return Err(AppError::bad_request("Keep at least one account."));
    }
    if is_depot_kind(&account.kind) {
        let depots = accounts.iter().filter(|p| is_depot_kind(&p.kind)).count();
        if depots <= 1 {
            return Err(AppError::bad_request("Keep at least one Depot account."));
        }
    }
    conn.execute("DELETE FROM portfolios WHERE id = ?1", [id])?;
    conn.execute("DELETE FROM holding_history WHERE portfolio_id = ?1", [id])?;
    Ok(())
}

/// Depots only. Used to fill holding and import target pickers.
pub async fn portfolios(State(state): State<AppState>) -> AppResult<Json<Vec<Portfolio>>> {
    let conn = lock_db(&state)?;
    Ok(Json(load_depot_portfolios(&conn)?))
}

/// All accounts: Depots, money accounts, and collections.
pub async fn accounts(State(state): State<AppState>) -> AppResult<Json<Vec<Portfolio>>> {
    let conn = lock_db(&state)?;
    Ok(Json(load_portfolios(&conn)?))
}

pub async fn add_portfolio(
    State(state): State<AppState>,
    Json(input): Json<PortfolioInput>,
) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    let kind = input
        .kind
        .as_deref()
        .filter(|k| !k.trim().is_empty())
        .unwrap_or(ACCOUNT_KIND_DEPOT);
    let created = create_account_row(
        &conn,
        &input.name,
        kind,
        input.institution.as_deref(),
        input.opening_balance.unwrap_or(0.0),
        input.color.as_deref(),
    )?;
    Ok(Json(json!({ "portfolio": created, "account": created })))
}

pub async fn update_portfolio(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(input): Json<PortfolioInput>,
) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    let updated = update_account_row(&conn, id, &input)?;
    Ok(Json(json!({ "portfolio": updated, "account": updated })))
}

pub async fn delete_portfolio(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    delete_account_row(&conn, id)?;
    Ok(Json(json!({ "deleted": true })))
}

/// Compare all accounts side by side with live values.
pub async fn compare_portfolios(
    State(state): State<AppState>,
) -> AppResult<Json<Vec<AccountCompareView>>> {
    let (accounts, holdings) = {
        let conn = lock_db(&state)?;
        let accounts = load_portfolios(&conn)?;
        let holdings = load_all_holdings(&conn)?;
        (accounts, holdings)
    };
    let mut out = Vec::with_capacity(accounts.len());
    for p in accounts {
        match p.kind.as_str() {
            "depot" => {
                let own: Vec<Holding> = holdings
                    .iter()
                    .filter(|h| h.portfolio_id == p.id)
                    .cloned()
                    .collect();
                let (_, summary, _, type_allocation) =
                    build_holding_views(&state.providers, own).await?;
                out.push(AccountCompareView {
                    account: p,
                    value: summary.total_value,
                    invested: Some(summary.total_cost),
                    pnl: Some(summary.total_pnl),
                    pnl_percent: Some(summary.total_pnl_percent),
                    day_change: Some(summary.day_change),
                    day_change_percent: Some(summary.day_change_percent),
                    count: summary.positions,
                    count_label: if summary.positions == 1 { "position".into() } else { "positions".into() },
                    type_allocation,
                });
            }
            "items" => {
                let conn = lock_db(&state)?;
                let items = load_account_items(&conn, p.id)?;
                let positions = items.len();
                let value: f64 = items.iter().map(|i| i.quantity * i.unit_value).sum();
                let cost: f64 = items.iter().map(|i| i.quantity * i.buy_price).sum();
                let pnl = value - cost;
                out.push(AccountCompareView {
                    account: p,
                    value,
                    invested: Some(cost),
                    pnl: Some(pnl),
                    pnl_percent: Some(if cost > 0.0 { pnl / cost * 100.0 } else { 0.0 }),
                    day_change: None,
                    day_change_percent: None,
                    count: positions,
                    count_label: if positions == 1 { "item".into() } else { "items".into() },
                    type_allocation: Vec::new(),
                });
            }
            _ => {
                let conn = lock_db(&state)?;
                let balance = cash_balance(&conn, p.id)?;
                let tx_count: i64 = conn.query_row(
                    "SELECT COUNT(*) FROM transactions WHERE account_id = ?1",
                    [p.id],
                    |r| r.get(0),
                )?;
                out.push(AccountCompareView {
                    account: p,
                    value: balance,
                    invested: None,
                    pnl: None,
                    pnl_percent: None,
                    day_change: None,
                    day_change_percent: None,
                    count: tx_count as usize,
                    count_label: if tx_count == 1 { "transaction".into() } else { "transactions".into() },
                    type_allocation: Vec::new(),
                });
            }
        }
    }
    Ok(Json(out))
}

#[derive(Debug, Deserialize)]
pub struct PerfQuery {
    pub range: Option<String>,
    pub start: Option<String>,
    pub end: Option<String>,
    pub portfolio_id: Option<i64>,
}

#[derive(Debug, Serialize)]
pub struct PerfPoint {
    pub date: String,
    pub index: f64,
    pub drawdown: f64,
}

#[derive(Debug, Serialize)]
pub struct PerfMetrics {
    pub period_return_percent: f64,
    pub annual_return_percent: f64,
    pub volatility_percent: f64,
    pub sharpe: Option<f64>,
    pub max_drawdown_percent: f64,
}

#[derive(Debug, Serialize)]
pub struct PerfResponse {
    pub range: String,
    pub start_date: String,
    pub end_date: String,
    pub series: Vec<PerfPoint>,
    pub metrics: Option<PerfMetrics>,
    pub warnings: Vec<String>,
}

/// Analyse the current portfolio allocation over a historical window using the
/// same engine as the backtester. Weights are the live market-value weights.
pub async fn portfolio_performance(
    State(state): State<AppState>,
    Query(query): Query<PerfQuery>,
) -> AppResult<Json<PerfResponse>> {
    let custom = match (query.start.as_deref(), query.end.as_deref()) {
        (Some(s), Some(e)) => Some(parse_custom_period(s, e)?),
        _ => None,
    };
    let range = if custom.is_some() {
        "custom".to_string()
    } else {
        query.range.unwrap_or_else(|| "1y".to_string())
    };
    let (start, end) = match custom {
        Some((start, end)) => (start, end),
        None => {
            let days = match range.as_str() {
                "6mo" => 183,
                "1y" => 365,
                "3y" => 1095,
                "5y" => 1825,
                _ => return Err(AppError::bad_request("Unsupported range. Use 6mo, 1y, 3y, or 5y.")),
            };
            let end = Utc::now().date_naive();
            (end - Duration::days(days), end)
        }
    };
    let holdings = {
        let conn = lock_db(&state)?;
        let active = resolve_portfolio(&conn, query.portfolio_id)?;
        load_holdings(&conn, active.id)?
    };
    if holdings.is_empty() {
        return Ok(Json(PerfResponse {
            range,
            start_date: String::new(),
            end_date: String::new(),
            series: Vec::new(),
            metrics: None,
            warnings: vec!["Add holdings to see portfolio risk and performance.".to_string()],
        }));
    }

    let (views, summary, _, _) = build_holding_views(&state.providers, holdings).await?;
    let mut weights: Vec<(String, f64, String, String, String)> = Vec::new();
    let mut warnings: Vec<String> = Vec::new();
    for v in &views {
        if v.market_value <= 0.0 {
            warnings.push(format!(
                "{} was left out of the risk analysis because no EUR price is available.",
                v.holding.name
            ));
            continue;
        }
        weights.push((
            v.holding.name.clone(),
            v.market_value,
            v.holding.isin.clone(),
            v.holding.asset_type.clone(),
            v.holding.symbol.clone(),
        ));
    }
    if weights.is_empty() {
        return Err(AppError::provider(
            "No live prices are available for the risk analysis right now.",
        ));
    }
    let total: f64 = weights.iter().map(|w| w.1).sum();

    // Load histories and FX in parallel per position.
    let providers = state.providers.clone();
    let loads = join_all(weights.iter().map(|(name, _, isin, asset_type, symbol)| {
        let providers = providers.clone();
        let name = name.clone();
        let isin = isin.clone();
        let asset_type = asset_type.clone();
        let symbol = symbol.clone();
        async move {
            let hist = providers.get_history_period(&symbol, start, end).await?;
            let currency = hist.currency.clone();
            let fx = if currency.eq_ignore_ascii_case("EUR") || currency.is_empty() {
                Vec::new()
            } else {
                providers.fx_history(&currency, start, end).await?
            };
            let mut dates = Vec::with_capacity(hist.points.len());
            let mut values = Vec::with_capacity(hist.points.len());
            for p in &hist.points {
                let Ok(d) = NaiveDate::parse_from_str(&p.date, "%Y-%m-%d") else {
                    continue;
                };
                let rate = if fx.is_empty() {
                    1.0
                } else {
                    let idx = fx.partition_point(|(fd, _)| *fd <= d);
                    if idx == 0 {
                        fx.first().map(|(_, r)| *r).unwrap_or(1.0)
                    } else {
                        fx[idx - 1].1
                    }
                };
                dates.push(d);
                values.push(p.close * rate);
            }
            Ok::<(String, String, String, crate::backtest::EurSeries), AppError>((
                isin,
                name,
                asset_type,
                crate::backtest::EurSeries { dates, values },
            ))
        }
    }))
    .await;

    let mut eur_assets: Vec<EngineAsset> = Vec::new();
    for (idx, res) in loads.into_iter().enumerate() {
        match res {
            Ok((isin, name, asset_type, series)) => {
                let weight = weights[idx].1 / total;
                if series.dates.len() >= 2 {
                    eur_assets.push(EngineAsset {
                        isin,
                        name,
                        asset_type,
                        weight,
                        series,
                    });
                } else {
                    warnings.push(format!(
                        "{} was left out because it has too little price history in this period.",
                        name
                    ));
                }
            }
            Err(e) => {
                warnings.push(format!(
                    "{} was left out of the risk analysis: {}",
                    weights[idx].0, e.message
                ));
            }
        }
    }
    if eur_assets.is_empty() {
        return Err(AppError::provider(
            "Not enough price history is available to analyse this portfolio yet.",
        ));
    }
    let wsum: f64 = eur_assets.iter().map(|a| a.weight).sum();
    for a in eur_assets.iter_mut() {
        a.weight /= wsum;
    }

    let input = EngineInput {
        assets: eur_assets,
        initial_amount: summary.total_value.max(1.0),
        monthly_contribution: 0.0,
        rebalance: Rebalance::None,
        benchmark: None,
        start,
        end,
    };
    let output = run_engine(&input).map_err(|e| AppError::provider(e.message))?;
    let series: Vec<PerfPoint> = output
        .points
        .iter()
        .map(|p| PerfPoint {
            date: p.date.format("%Y-%m-%d").to_string(),
            index: p.index,
            drawdown: p.drawdown * 100.0,
        })
        .collect();
    let m = &output.metrics;
    let metrics = PerfMetrics {
        period_return_percent: m.total_return_percent,
        annual_return_percent: m.annual_return_percent,
        volatility_percent: m.volatility_percent,
        sharpe: m.sharpe,
        max_drawdown_percent: m.max_drawdown_percent,
    };
    Ok(Json(PerfResponse {
        range,
        start_date: output.actual_start.format("%Y-%m-%d").to_string(),
        end_date: output.actual_end.format("%Y-%m-%d").to_string(),
        series,
        metrics: Some(metrics),
        warnings,
    }))
}

pub fn validate_quantity(value: f64) -> AppResult<()> {
    if !value.is_finite() || value <= 0.0 || value > 1e9 {
        return Err(AppError::bad_request(
            "Quantity must be a positive number (up to 1 billion).",
        ));
    }
    Ok(())
}

pub fn validate_price(value: f64, label: &str) -> AppResult<()> {
    if !value.is_finite() || value < 0.0 || value > 1e12 {
        return Err(AppError::bad_request(format!(
            "{label} must be zero or a positive number."
        )));
    }
    Ok(())
}

pub fn validate_date(value: Option<&str>, label: &str, allow_future: bool) -> AppResult<Option<String>> {
    let Some(raw) = value.map(str::trim).filter(|s| !s.is_empty()) else {
        return Ok(None);
    };
    let date = NaiveDate::parse_from_str(raw, "%Y-%m-%d")
        .map_err(|_| AppError::bad_request(format!("{label} must use YYYY-MM-DD.")))?;
    if !allow_future && date > Local::now().date_naive() {
        return Err(AppError::bad_request(format!("{label} cannot be in the future.")));
    }
    if date < NaiveDate::from_ymd_opt(1970, 1, 1).unwrap() {
        return Err(AppError::bad_request(format!("{label} is too far in the past.")));
    }
    Ok(Some(date.format("%Y-%m-%d").to_string()))
}

pub fn validate_time(value: Option<&str>, label: &str) -> AppResult<Option<String>> {
    let Some(raw) = value.map(str::trim).filter(|s| !s.is_empty()) else {
        return Ok(None);
    };
    let time = NaiveTime::parse_from_str(raw, "%H:%M")
        .or_else(|_| NaiveTime::parse_from_str(raw, "%H:%M:%S"))
        .map_err(|_| AppError::bad_request(format!("{label} must use HH:MM.")))?;
    Ok(Some(time.format("%H:%M").to_string()))
}

fn eur_text(value: f64) -> String {
    format!("{value:.2} EUR")
}

fn qty_text(value: f64) -> String {
    let s = format!("{value:.6}");
    s.trim_end_matches('0').trim_end_matches('.').to_string()
}

/// Per-share price with up to four decimals, so small edits stay visible in the history.
fn price_text(value: f64) -> String {
    let s = format!("{value:.4}");
    format!("{} EUR", s.trim_end_matches('0').trim_end_matches('.'))
}

pub async fn add_holding(
    State(state): State<AppState>,
    Json(input): Json<HoldingInput>,
) -> AppResult<Json<Value>> {
    validate_quantity(input.quantity)?;
    validate_price(input.buy_price, "Buy price")?;
    let fees = input.fees.unwrap_or(0.0);
    validate_price(fees, "Fees")?;
    let buy_date = validate_date(input.buy_date.as_deref(), "Buy date", false)?;
    let buy_time = validate_time(input.buy_time.as_deref(), "Buy time")?;
    let key = input
        .key
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::bad_request("Enter an ISIN or WKN for the holding."))?;
    let inst = state.providers.resolve_instrument(key).await?;
    let symbol = inst
        .symbol
        .clone()
        .ok_or_else(|| AppError::provider("No price source is available for this security."))?;
    let currency = inst.currency.clone().unwrap_or_else(|| "EUR".to_string());

    let conn = lock_db(&state)?;
    let target_portfolio = resolve_depot_portfolio(&conn, input.portfolio_id)?;
    let existing = conn
        .query_row(
            "SELECT id, quantity, buy_price, buy_date, fees, buy_time FROM holdings
             WHERE isin = ?1 AND portfolio_id = ?2",
            params![&inst.isin, target_portfolio.id],
            |row| {
                Ok((
                    row.get::<_, i64>(0)?,
                    row.get::<_, f64>(1)?,
                    row.get::<_, f64>(2)?,
                    row.get::<_, Option<String>>(3)?,
                    row.get::<_, f64>(4)?,
                    row.get::<_, Option<String>>(5)?,
                ))
            },
        )
        .optional()?;

    let now = Utc::now().to_rfc3339();
    let (id, merged) = if let Some((id, old_qty, old_price, old_date, old_fees, old_time)) = existing {
        let new_qty = old_qty + input.quantity;
        let new_price = (old_qty * old_price + input.quantity * input.buy_price) / new_qty;
        let new_fees = old_fees + fees;
        // Keep the earliest purchase date (and its time) after merging lots.
        let (new_date, new_time) = match (&old_date, &buy_date) {
            (Some(a), Some(b)) if b < a => (Some(b.clone()), buy_time.clone()),
            (Some(a), _) => (Some(a.clone()), old_time.clone()),
            (None, _) => (buy_date.clone(), buy_time.clone()),
        };
        conn.execute(
            "UPDATE holdings SET quantity = ?1, buy_price = ?2, fees = ?3, buy_date = ?4, buy_time = ?5, wkn = ?6,
                    name = ?7, asset_type = ?8, yahoo_symbol = ?9, currency = ?10 WHERE id = ?11",
            params![
                new_qty,
                new_price,
                new_fees,
                new_date,
                new_time,
                inst.wkn,
                inst.name,
                inst.asset_type,
                symbol,
                currency,
                id
            ],
        )?;
        let detail = format!(
            "Added to the existing position. New quantity {}, average buy price {} per share, total fees {}.",
            qty_text(new_qty),
            price_text(new_price),
            eur_text(new_fees)
        );
        record_holding_event(
            &conn,
            Some(id),
            target_portfolio.id,
            &inst.isin,
            &inst.name,
            "merged",
            Some(input.quantity),
            Some(input.buy_price),
            Some(fees),
            buy_date.as_deref(),
            buy_time.as_deref(),
            Some(&detail),
            &now,
        )?;
        (id, true)
    } else {
        conn.execute(
            "INSERT INTO holdings(portfolio_id, isin, wkn, name, asset_type, yahoo_symbol, currency, quantity, buy_price, fees, buy_date, buy_time, created_at)
             VALUES(?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)",
            params![
                target_portfolio.id,
                inst.isin,
                inst.wkn,
                inst.name,
                inst.asset_type,
                symbol,
                currency,
                input.quantity,
                input.buy_price,
                fees,
                buy_date,
                buy_time,
                now
            ],
        )?;
        let id = conn.last_insert_rowid();
        record_holding_event(
            &conn,
            Some(id),
            target_portfolio.id,
            &inst.isin,
            &inst.name,
            "added",
            Some(input.quantity),
            Some(input.buy_price),
            Some(fees),
            buy_date.as_deref(),
            buy_time.as_deref(),
            None,
            &now,
        )?;
        (id, false)
    };
    let holding = holding_from_row(&conn, id)?;
    Ok(Json(json!({ "holding": holding, "merged": merged })))
}

pub async fn update_holding(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(input): Json<HoldingInput>,
) -> AppResult<Json<Value>> {
    validate_quantity(input.quantity)?;
    validate_price(input.buy_price, "Buy price")?;
    let fees = input.fees.unwrap_or(0.0);
    validate_price(fees, "Fees")?;
    let buy_date = validate_date(input.buy_date.as_deref(), "Buy date", false)?;
    let buy_time = validate_time(input.buy_time.as_deref(), "Buy time")?;
    let conn = lock_db(&state)?;
    let old = holding_from_row(&conn, id)?;
    let target_portfolio = resolve_depot_portfolio(&conn, input.portfolio_id)?;
    if target_portfolio.id != old.portfolio_id {
        let duplicate: bool = conn.query_row(
            "SELECT EXISTS(SELECT 1 FROM holdings WHERE portfolio_id = ?1 AND isin = ?2 AND id <> ?3)",
            params![target_portfolio.id, &old.isin, id],
            |r| r.get(0),
        )?;
        if duplicate {
            return Err(AppError::bad_request(format!(
                "{} is already in “{}”.",
                old.name, target_portfolio.name
            )));
        }
    }

    let mut changes: Vec<String> = Vec::new();
    if (old.quantity - input.quantity).abs() > 1e-9 {
        changes.push(format!(
            "Quantity {} → {}",
            qty_text(old.quantity),
            qty_text(input.quantity)
        ));
    }
    if (old.buy_price - input.buy_price).abs() > 1e-9 {
        changes.push(format!(
            "Buy price {} → {} per share",
            price_text(old.buy_price),
            price_text(input.buy_price)
        ));
    }
    if (old.fees - fees).abs() > 1e-9 {
        changes.push(format!(
            "Fees {} → {}",
            eur_text(old.fees),
            eur_text(fees)
        ));
    }
    if old.buy_date != buy_date {
        let fmt_date = |d: &Option<String>| {
            d.clone()
                .unwrap_or_else(|| "none".to_string())
        };
        changes.push(format!(
            "Buy date {} → {}",
            fmt_date(&old.buy_date),
            fmt_date(&buy_date)
        ));
    }
    if old.buy_time != buy_time {
        let fmt_time = |t: &Option<String>| {
            t.clone().unwrap_or_else(|| "none".to_string())
        };
        changes.push(format!(
            "Buy time {} → {}",
            fmt_time(&old.buy_time),
            fmt_time(&buy_time)
        ));
    }
    if target_portfolio.id != old.portfolio_id {
        changes.push(format!(
            "Moved to portfolio “{}”",
            target_portfolio.name
        ));
    }
    if changes.is_empty() {
        return Ok(Json(json!({ "holding": old })));
    }

    conn.execute(
        "UPDATE holdings SET quantity = ?1, buy_price = ?2, fees = ?3, buy_date = ?4, buy_time = ?5,
                portfolio_id = ?6 WHERE id = ?7",
        params![
            input.quantity,
            input.buy_price,
            fees,
            buy_date,
            buy_time,
            target_portfolio.id,
            id
        ],
    )?;
    let detail = changes.join("; ");
    record_holding_event(
        &conn,
        Some(id),
        target_portfolio.id,
        &old.isin,
        &old.name,
        "updated",
        Some(input.quantity),
        Some(input.buy_price),
        Some(fees),
        buy_date.as_deref(),
        buy_time.as_deref(),
        Some(&detail),
        &Utc::now().to_rfc3339(),
    )?;
    let holding = holding_from_row(&conn, id)?;
    Ok(Json(json!({ "holding": holding })))
}

pub async fn delete_holding(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    let old = holding_from_row(&conn, id)?;
    conn.execute("DELETE FROM holdings WHERE id = ?1", [id])?;
    record_holding_event(
        &conn,
        Some(id),
        old.portfolio_id,
        &old.isin,
        &old.name,
        "removed",
        Some(old.quantity),
        Some(old.buy_price),
        Some(old.fees),
        old.buy_date.as_deref(),
        old.buy_time.as_deref(),
        Some("Position removed from the portfolio."),
        &Utc::now().to_rfc3339(),
    )?;
    Ok(Json(json!({ "deleted": true })))
}

fn validate_target(value: Option<f64>) -> AppResult<Option<f64>> {
    match value {
        None => Ok(None),
        Some(v) if !v.is_finite() || v <= 0.0 || v > 1e12 => Err(AppError::bad_request(
            "Target price must be a positive number (in EUR).",
        )),
        Some(v) => Ok(Some(v)),
    }
}

pub async fn watchlist(State(state): State<AppState>) -> AppResult<Json<Vec<WatchItemView>>> {
    let items = {
        let conn = lock_db(&state)?;
        load_watchlist(&conn)?
    };
    Ok(Json(build_watch_views(&state.providers, items).await))
}

pub async fn add_watch(
    State(state): State<AppState>,
    Json(input): Json<WatchInput>,
) -> AppResult<Json<Value>> {
    let target = validate_target(input.target_price)?;
    let note = input
        .note
        .map(|n| n.trim().chars().take(500).collect::<String>())
        .filter(|n| !n.is_empty());
    let key = input.key.trim();
    if key.is_empty() {
        return Err(AppError::bad_request("Enter an ISIN or WKN."));
    }
    let inst = state.providers.resolve_instrument(key).await?;
    let symbol = inst
        .symbol
        .clone()
        .ok_or_else(|| AppError::provider("No price source is available for this security."))?;
    let currency = inst.currency.clone().unwrap_or_else(|| "EUR".to_string());
    let conn = lock_db(&state)?;
    let existing: Option<i64> = conn
        .query_row("SELECT id FROM watchlist WHERE isin = ?1", [&inst.isin], |r| r.get(0))
        .optional()?;
    let id = if let Some(id) = existing {
        conn.execute(
            "UPDATE watchlist SET wkn = ?1, name = ?2, asset_type = ?3, yahoo_symbol = ?4, currency = ?5,
                    target_price = COALESCE(?6, target_price), note = COALESCE(?7, note) WHERE id = ?8",
            params![inst.wkn, inst.name, inst.asset_type, symbol, currency, target, note, id],
        )?;
        id
    } else {
        conn.execute(
            "INSERT INTO watchlist(isin, wkn, name, asset_type, yahoo_symbol, currency, target_price, note, created_at)
             VALUES(?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![
                inst.isin,
                inst.wkn,
                inst.name,
                inst.asset_type,
                symbol,
                currency,
                target,
                note,
                Utc::now().to_rfc3339()
            ],
        )?;
        conn.last_insert_rowid()
    };
    let item = watch_from_row(&conn, id)?;
    Ok(Json(json!({ "item": item })))
}

fn double_option<'de, T, D>(deserializer: D) -> Result<Option<Option<T>>, D::Error>
where
    T: Deserialize<'de>,
    D: Deserializer<'de>,
{
    // Distinguishes three PATCH cases: field omitted (None, keep), field null
    // (Some(None), clear), and field with a value (Some(Some(value)), set).
    Option::<T>::deserialize(deserializer).map(Some)
}

#[derive(Debug, Deserialize)]
pub struct WatchUpdate {
    #[serde(default, deserialize_with = "double_option")]
    pub target_price: Option<Option<f64>>,
    #[serde(default, deserialize_with = "double_option")]
    pub note: Option<Option<String>>,
}

pub async fn update_watch(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(input): Json<WatchUpdate>,
) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    let existing = watch_from_row(&conn, id)?;
    let target = match input.target_price {
        Some(v) => validate_target(v)?,
        None => existing.target_price,
    };
    let note = match input.note {
        Some(v) => v
            .map(|n| n.trim().chars().take(500).collect::<String>())
            .filter(|n| !n.is_empty()),
        None => existing.note,
    };
    conn.execute(
        "UPDATE watchlist SET target_price = ?1, note = ?2 WHERE id = ?3",
        params![target, note, id],
    )?;
    let item = watch_from_row(&conn, id)?;
    Ok(Json(json!({ "item": item })))
}

pub async fn delete_watch(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    let changed = conn.execute("DELETE FROM watchlist WHERE id = ?1", [id])?;
    if changed == 0 {
        return Err(AppError::not_found("Watchlist item not found."));
    }
    Ok(Json(json!({ "deleted": true })))
}

// ---------------------------------------------------------------------------
// Cash accounts and transactions
// ---------------------------------------------------------------------------

fn cash_account_from_row(conn: &Connection, id: i64) -> AppResult<Account> {
    let account = conn
        .query_row(
            "SELECT id, name, institution, kind, opening_balance, color, created_at
             FROM portfolios WHERE id = ?1 AND kind IN ('checking','daily','savings','cash','paypal','credit')",
            [id],
            |row| {
                Ok(Account {
                    id: row.get(0)?,
                    name: row.get(1)?,
                    institution: row.get(2)?,
                    kind: row.get(3)?,
                    opening_balance: row.get(4)?,
                    color: row.get(5)?,
                    created_at: row.get(6)?,
                    balance: 0.0,
                    income_month: 0.0,
                    expense_month: 0.0,
                })
            },
        )
        .optional()?
        .ok_or_else(|| AppError::not_found("Account not found."))?;
    let balance: f64 = conn.query_row(
        "SELECT COALESCE(SUM(CASE WHEN kind='income' THEN amount ELSE -amount END), 0)
         FROM transactions WHERE account_id = ?1",
        [id],
        |r| r.get(0),
    )?;
    let (income, expense): (f64, f64) = conn.query_row(
        "SELECT
            COALESCE(SUM(CASE WHEN kind='income' AND substr(date,1,7)=?2 THEN amount ELSE 0 END),0),
            COALESCE(SUM(CASE WHEN kind='expense' AND substr(date,1,7)=?2 THEN amount ELSE 0 END),0)
         FROM transactions WHERE account_id = ?1",
        params![id, Local::now().format("%Y-%m").to_string()],
        |r| Ok((r.get(0)?, r.get(1)?)),
    )?;
    Ok(Account {
        balance: account.opening_balance + balance,
        income_month: income,
        expense_month: expense,
        ..account
    })
}

pub async fn add_account(
    State(state): State<AppState>,
    Json(input): Json<AccountInput>,
) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    let created = create_account_row(
        &conn,
        &input.name,
        &input.kind,
        input.institution.as_deref(),
        input.opening_balance,
        input.color.as_deref(),
    )?;
    Ok(Json(json!({ "account": created })))
}

pub async fn update_account(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(input): Json<AccountInput>,
) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    let payload = PortfolioInput {
        name: input.name,
        kind: Some(input.kind),
        institution: input.institution,
        opening_balance: Some(input.opening_balance),
        color: input.color,
    };
    let updated = update_account_row(&conn, id, &payload)?;
    Ok(Json(json!({ "account": updated })))
}

pub async fn delete_account(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    delete_account_row(&conn, id)?;
    Ok(Json(json!({ "deleted": true })))
}

// ---------------------------------------------------------------------------
// Collection items (for example CSGO skins)
// ---------------------------------------------------------------------------

fn validate_item_input(input: &AccountItemInput) -> AppResult<(String, f64, f64, f64, Option<String>)> {
    let name = input.name.trim().to_string();
    if name.is_empty() || name.chars().count() > 120 {
        return Err(AppError::bad_request("Item name must be 1–120 characters."));
    }
    if !input.quantity.is_finite() || input.quantity <= 0.0 || input.quantity > 1e9 {
        return Err(AppError::bad_request("Quantity must be greater than zero."));
    }
    if !input.unit_value.is_finite() || input.unit_value < 0.0 || input.unit_value > 1e12 {
        return Err(AppError::bad_request("Item value is out of range."));
    }
    if !input.buy_price.is_finite() || input.buy_price < 0.0 || input.buy_price > 1e12 {
        return Err(AppError::bad_request("Buy price is out of range."));
    }
    let note = input
        .note
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| s.chars().take(240).collect::<String>());
    Ok((name, input.quantity, input.unit_value, input.buy_price, note))
}

fn item_from_row(conn: &Connection, id: i64) -> AppResult<AccountItem> {
    conn.query_row(
        "SELECT id, portfolio_id, name, quantity, unit_value, buy_price, note, created_at
         FROM portfolio_items WHERE id = ?1",
        [id],
        |row| {
            Ok(AccountItem {
                id: row.get(0)?,
                portfolio_id: row.get(1)?,
                name: row.get(2)?,
                quantity: row.get(3)?,
                unit_value: row.get(4)?,
                buy_price: row.get(5)?,
                note: row.get(6)?,
                created_at: row.get(7)?,
            })
        },
    )
    .optional()?
    .ok_or_else(|| AppError::not_found("Item not found."))
}

pub async fn account_items(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> AppResult<Json<Vec<AccountItem>>> {
    let conn = lock_db(&state)?;
    let exists: bool = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM portfolios WHERE id = ?1)",
        [id],
        |r| r.get(0),
    )?;
    if !exists {
        return Err(AppError::not_found("Account not found."));
    }
    Ok(Json(load_account_items(&conn, id)?))
}

pub async fn add_account_item(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(input): Json<AccountItemInput>,
) -> AppResult<Json<Value>> {
    let (name, quantity, unit_value, buy_price, note) = validate_item_input(&input)?;
    let conn = lock_db(&state)?;
    let account = load_portfolios(&conn)?
        .into_iter()
        .find(|p| p.id == id)
        .ok_or_else(|| AppError::not_found("Account not found."))?;
    if account.kind != "items" {
        return Err(AppError::bad_request(
            "Items can only be added to a CSGO-Skins (items) account.",
        ));
    }
    conn.execute(
        "INSERT INTO portfolio_items(portfolio_id, name, quantity, unit_value, buy_price, note, created_at)
         VALUES(?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![id, name, quantity, unit_value, buy_price, note, Utc::now().to_rfc3339()],
    )?;
    let item_id = conn.last_insert_rowid();
    Ok(Json(json!({ "item": item_from_row(&conn, item_id)? })))
}

pub async fn update_item(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(input): Json<AccountItemInput>,
) -> AppResult<Json<Value>> {
    let (name, quantity, unit_value, buy_price, note) = validate_item_input(&input)?;
    let conn = lock_db(&state)?;
    let changed = conn.execute(
        "UPDATE portfolio_items SET name = ?1, quantity = ?2, unit_value = ?3, buy_price = ?4, note = ?5
         WHERE id = ?6",
        params![name, quantity, unit_value, buy_price, note, id],
    )?;
    if changed == 0 {
        return Err(AppError::not_found("Item not found."));
    }
    Ok(Json(json!({ "item": item_from_row(&conn, id)? })))
}

pub async fn delete_item(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    let changed = conn.execute("DELETE FROM portfolio_items WHERE id = ?1", [id])?;
    if changed == 0 {
        return Err(AppError::not_found("Item not found."));
    }
    Ok(Json(json!({ "deleted": true })))
}

fn transaction_from_row(conn: &Connection, id: i64) -> AppResult<Transaction> {
    let tx = conn
        .query_row(
            "SELECT t.id, t.account_id, a.name, t.date, t.description, t.payee, t.category, t.kind,
                    t.amount, t.source, t.created_at
             FROM transactions t JOIN portfolios a ON a.id = t.account_id
             WHERE t.id = ?1",
            [id],
            |row| {
                Ok(Transaction {
                    id: row.get(0)?,
                    account_id: row.get(1)?,
                    account_name: row.get(2)?,
                    date: row.get(3)?,
                    description: row.get(4)?,
                    payee: row.get(5)?,
                    category: row.get(6)?,
                    kind: row.get(7)?,
                    amount: row.get(8)?,
                    source: row.get(9)?,
                    created_at: row.get(10)?,
                })
            },
        )
        .optional()?
        .ok_or_else(|| AppError::not_found("Transaction not found."))?;
    Ok(tx)
}

pub fn validate_transaction_input(conn: &Connection, input: &TransactionInput) -> AppResult<(i64, String, String, Option<String>, String, String, f64, String)> {
    let account_exists: bool = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM portfolios WHERE id = ?1
                       AND kind IN ('checking','daily','savings','cash','paypal','credit'))",
        [input.account_id],
        |r| r.get(0),
    )?;
    if !account_exists {
        return Err(AppError::bad_request(
            "Select an existing money account (Girokonto, Tageskonto, Sparbuch, Bar, PayPal, or credit card).",
        ));
    }
    let date = validate_date(Some(&input.date), "Transaction date", true)?
        .ok_or_else(|| AppError::bad_request("Transaction date is required."))?;
    let description = input.description.trim().to_string();
    if description.is_empty() || description.chars().count() > 200 {
        return Err(AppError::bad_request(
            "Description must be 1–200 characters.",
        ));
    }
    let payee = input
        .payee
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty())
        .map(|s| s.chars().take(120).collect::<String>());
    let kind = input.kind.trim().to_lowercase();
    if !matches!(kind.as_str(), "income" | "expense") {
        return Err(AppError::bad_request("Type must be income or expense."));
    }
    let mut category = input.category.trim().to_string();
    if category.is_empty() {
        category = if kind == "income" {
            "Other Income".to_string()
        } else {
            "Other Expense".to_string()
        };
    }
    if !ALLOWED_CATEGORIES.contains(&category.as_str()) {
        return Err(AppError::bad_request(format!(
            "Unknown category “{category}”."
        )));
    }
    if !input.amount.is_finite() || input.amount <= 0.0 || input.amount > 1e12 {
        return Err(AppError::bad_request(
            "Amount must be a positive number (up to 1 trillion).",
        ));
    }
    let source = match input.source.as_deref().unwrap_or("manual") {
        "pdf" => "pdf",
        "demo" => "demo",
        _ => "manual",
    }
    .to_string();
    Ok((
        input.account_id,
        date,
        description,
        payee,
        category,
        kind,
        input.amount,
        source,
    ))
}

pub async fn add_transaction(
    State(state): State<AppState>,
    Json(input): Json<TransactionInput>,
) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    let (account_id, date, description, payee, category, kind, amount, source) =
        validate_transaction_input(&conn, &input)?;
    conn.execute(
        "INSERT INTO transactions(account_id, date, description, payee, category, kind, amount, source, created_at)
         VALUES(?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
        params![
            account_id,
            date,
            description,
            payee,
            category,
            kind,
            amount,
            source,
            Utc::now().to_rfc3339()
        ],
    )?;
    let id = conn.last_insert_rowid();
    Ok(Json(json!({ "transaction": transaction_from_row(&conn, id)? })))
}

pub async fn update_transaction(
    State(state): State<AppState>,
    Path(id): Path<i64>,
    Json(input): Json<TransactionInput>,
) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    let (account_id, date, description, payee, category, kind, amount, source) =
        validate_transaction_input(&conn, &input)?;
    let changed = conn.execute(
        "UPDATE transactions SET account_id = ?1, date = ?2, description = ?3, payee = ?4,
                category = ?5, kind = ?6, amount = ?7, source = ?8 WHERE id = ?9",
        params![
            account_id,
            date,
            description,
            payee,
            category,
            kind,
            amount,
            source,
            id
        ],
    )?;
    if changed == 0 {
        return Err(AppError::not_found("Transaction not found."));
    }
    Ok(Json(json!({ "transaction": transaction_from_row(&conn, id)? })))
}

pub async fn delete_transaction(
    State(state): State<AppState>,
    Path(id): Path<i64>,
) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    let changed = conn.execute("DELETE FROM transactions WHERE id = ?1", [id])?;
    if changed == 0 {
        return Err(AppError::not_found("Transaction not found."));
    }
    Ok(Json(json!({ "deleted": true })))
}

pub async fn cash_overview(State(state): State<AppState>) -> AppResult<Json<CashView>> {
    let conn = lock_db(&state)?;
    let mut stmt = conn.prepare(
        "SELECT id FROM portfolios
         WHERE kind IN ('checking','daily','savings','cash','paypal','credit') ORDER BY id",
    )?;
    let raw_ids: Vec<i64> = stmt
        .query_map([], |row| row.get(0))?
        .collect::<Result<Vec<_>, _>>()?;
    let mut accounts = Vec::with_capacity(raw_ids.len());
    for id in raw_ids {
        accounts.push(cash_account_from_row(&conn, id)?);
    }

    let mut stmt = conn.prepare(
        "SELECT t.id, t.account_id, a.name, t.date, t.description, t.payee, t.category, t.kind,
                t.amount, t.source, t.created_at
         FROM transactions t JOIN portfolios a ON a.id = t.account_id
         ORDER BY t.date DESC, t.id DESC",
    )?;
    let transactions: Vec<Transaction> = stmt
        .query_map([], |row| {
            Ok(Transaction {
                id: row.get(0)?,
                account_id: row.get(1)?,
                account_name: row.get(2)?,
                date: row.get(3)?,
                description: row.get(4)?,
                payee: row.get(5)?,
                category: row.get(6)?,
                kind: row.get(7)?,
                amount: row.get(8)?,
                source: row.get(9)?,
                created_at: row.get(10)?,
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;

    let today = Local::now().date_naive();
    let current_month = today.format("%Y-%m").to_string();
    let prev_month_date = first_of_month(today)
        .checked_sub_months(Months::new(1))
        .unwrap_or(first_of_month(today));
    let prev_month = prev_month_date.format("%Y-%m").to_string();

    let (mut inc_cur, mut exp_cur, mut inc_prev, mut exp_prev) = (0.0, 0.0, 0.0, 0.0);
    for t in &transactions {
        let m = t.date.get(0..7).unwrap_or("");
        if m == current_month.as_str() {
            if t.kind == "income" {
                inc_cur += t.amount;
            } else {
                exp_cur += t.amount;
            }
        } else if m == prev_month.as_str() {
            if t.kind == "income" {
                inc_prev += t.amount;
            } else {
                exp_prev += t.amount;
            }
        }
    }
    let net_cur = inc_cur - exp_cur;
    let savings_rate = if inc_cur > 0.0 { net_cur / inc_cur * 100.0 } else { 0.0 };
    let summary = CashSummary {
        total_balance: accounts.iter().map(|a| a.balance).sum(),
        income_month: inc_cur,
        expenses_month: exp_cur,
        net_month: net_cur,
        savings_rate_month: savings_rate,
        income_prev_month: inc_prev,
        expenses_prev_month: exp_prev,
        current_month: current_month.clone(),
    };

    // Last six months, oldest first.
    let mut monthly: Vec<MonthlyCashflow> = Vec::new();
    let mut month_keys: Vec<String> = Vec::new();
    for offset in (0..6u32).rev() {
        if let Some(m) = first_of_month(today).checked_sub_months(Months::new(offset)) {
            let key = m.format("%Y-%m").to_string();
            monthly.push(MonthlyCashflow {
                month: key.clone(),
                label: m.format("%b %Y").to_string(),
                income: 0.0,
                expenses: 0.0,
                net: 0.0,
            });
            month_keys.push(key);
        }
    }
    for t in &transactions {
        let key = t.date.get(0..7).unwrap_or("");
        if let Some(pos) = month_keys.iter().position(|k| k == key) {
            if t.kind == "income" {
                monthly[pos].income += t.amount;
            } else {
                monthly[pos].expenses += t.amount;
            }
        }
    }
    for m in monthly.iter_mut() {
        m.net = m.income - m.expenses;
    }

    // Current-month spend by category.
    let mut cats: BTreeMap<String, (f64, usize)> = BTreeMap::new();
    for t in &transactions {
        if t.kind == "expense" && t.date.get(0..7) == Some(current_month.as_str()) {
            let entry = cats.entry(t.category.clone()).or_insert((0.0, 0));
            entry.0 += t.amount;
            entry.1 += 1;
        }
    }
    let mut cat_vec: Vec<(String, f64, usize)> = cats
        .into_iter()
        .map(|(k, (v, c))| (k, v, c))
        .collect();
    cat_vec.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap_or(std::cmp::Ordering::Equal));
    let categories_month: Vec<CategorySpend> = cat_vec
        .into_iter()
        .map(|(category, amount, count)| CategorySpend {
            category,
            amount,
            share: if exp_cur > 0.0 { amount / exp_cur * 100.0 } else { 0.0 },
            count,
        })
        .collect();

    Ok(Json(CashView {
        summary,
        accounts,
        transactions,
        monthly,
        categories_month,
    }))
}

fn first_of_month(date: NaiveDate) -> NaiveDate {
    NaiveDate::from_ymd_opt(date.year(), date.month(), 1).unwrap_or(date)
}

// ---------------------------------------------------------------------------
// Settings and demo data
// ---------------------------------------------------------------------------

pub async fn settings(State(state): State<AppState>) -> AppResult<Json<SettingsView>> {
    let conn = lock_db(&state)?;
    let count = |table: &str| -> AppResult<i64> {
        Ok(conn.query_row(&format!("SELECT COUNT(*) FROM {table}"), [], |r| r.get(0))?)
    };
    let counts = Counts {
        holdings: count("holdings")?,
        watchlist: count("watchlist")?,
        accounts: count("portfolios")?,
        transactions: count("transactions")?,
    };
    let mut stmt = conn.prepare(
        "SELECT id, filename, kind, item_count, created_at FROM imports ORDER BY id DESC LIMIT 10",
    )?;
    let imports: Vec<ImportRecord> = stmt
        .query_map([], |row| {
            Ok(ImportRecord {
                id: row.get(0)?,
                filename: row.get(1)?,
                kind: row.get(2)?,
                item_count: row.get(3)?,
                created_at: row.get(4)?,
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    let demo_loaded = meta_get(&conn, "demo_mode").ok().flatten().as_deref() == Some("1");

    let providers = vec![
        ProviderInfo {
            name: "Onvista".into(),
            role: "Security search: ISIN, WKN, and name → master data".into(),
            auth: "No API key".into(),
            note: "Public search endpoint. Results are cached for one hour. WKN lookups and name search are resolved here first.".into(),
        },
        ProviderInfo {
            name: "OpenFIGI".into(),
            role: "FIGI, security type, market sector, and exchange listings".into(),
            auth: "No API key".into(),
            note: "Adds listing metadata and helps find a Yahoo Finance ticker for the instrument.".into(),
        },
        ProviderInfo {
            name: "Yahoo Finance".into(),
            role: "Quotes, daily adjusted price history, and shareholder data".into(),
            auth: "No API key".into(),
            note: "Quotes are cached for five minutes; history is cached for 30 minutes. The same source supplies institutional holders and insider/institution ownership where available.".into(),
        },
        ProviderInfo {
            name: "justETF".into(),
            role: "Top holdings, country weights, and sector weights for ETFs".into(),
            auth: "No API key".into(),
            note: "Public ETF profile pages. Composition is cached for 24 hours; Yahoo Finance is used as a fallback when an ETF is not covered.".into(),
        },
        ProviderInfo {
            name: "extraETF".into(),
            role: "Fund asset list, asset mix, bond stats, sustainability, and yearly returns".into(),
            auth: "No API key".into(),
            note: "Public fund profile pages and list API. Adds the fund asset list sorted by market cap, the stock/bond/cash split, government and corporate bond exposure, duration, credit ratings, yield, sustainability labels, and annualised returns. Cached for 24 hours.".into(),
        },
        ProviderInfo {
            name: "8MarketCap".into(),
            role: "World stocks, commodities, and cryptocurrencies by market cap".into(),
            auth: "No API key".into(),
            note: "Public ranking pages. Adds the top 1,000 world assets (single stocks, gold and other precious metals, and major cryptocurrencies) to the research asset list. Market caps are in USD and are converted to EUR with ECB rates. Cached for 24 hours.".into(),
        },
        ProviderInfo {
            name: "Frankfurter (ECB)".into(),
            role: "EUR conversion for quotes, holdings, and backtests".into(),
            auth: "No API key".into(),
            note: "Uses ECB reference rates. Historical backtests convert each day's price with the latest available ECB rate.".into(),
        },
    ];

    Ok(Json(SettingsView {
        base_currency: "EUR".into(),
        storage: state.db_path.clone(),
        demo_loaded,
        providers,
        counts,
        imports,
    }))
}

pub async fn clear_data(State(state): State<AppState>) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    clear_workspace(&conn)?;
    Ok(Json(json!({ "cleared": true })))
}

pub async fn load_demo(State(state): State<AppState>) -> AppResult<Json<Value>> {
    let conn = lock_db(&state)?;
    seed_demo(&conn)?;
    Ok(Json(json!({ "seeded": true })))
}

/// Download the whole workspace as one JSON file.
pub async fn export_data(State(state): State<AppState>) -> AppResult<Response> {
    let conn = lock_db(&state)?;
    let holdings = load_all_holdings(&conn)?;
    let history = load_holding_history(&conn, None, 100_000)?;
    let watchlist = load_watchlist(&conn)?;
    let portfolios = load_portfolios(&conn)?;
    let cash_accounts: Vec<Value> = portfolios
        .iter()
        .filter(|p| is_cash_kind(&p.kind))
        .map(|p| {
            json!({
                "id": p.id,
                "name": p.name,
                "institution": p.institution,
                "kind": p.kind,
                "opening_balance": p.opening_balance,
                "color": p.color,
                "created_at": p.created_at,
            })
        })
        .collect();

    let mut stmt = conn.prepare(
        "SELECT id, portfolio_id, name, quantity, unit_value, buy_price, note, created_at
         FROM portfolio_items ORDER BY portfolio_id, id",
    )?;
    let items: Vec<AccountItem> = stmt
        .query_map([], |row| {
            Ok(AccountItem {
                id: row.get(0)?,
                portfolio_id: row.get(1)?,
                name: row.get(2)?,
                quantity: row.get(3)?,
                unit_value: row.get(4)?,
                buy_price: row.get(5)?,
                note: row.get(6)?,
                created_at: row.get(7)?,
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;

    let mut stmt = conn.prepare(
        "SELECT id, account_id, date, description, payee, category, kind, amount, source, created_at
         FROM transactions ORDER BY date, id",
    )?;
    let transactions: Vec<Value> = stmt
        .query_map([], |row| {
            Ok(json!({
                "id": row.get::<_, i64>(0)?,
                "account_id": row.get::<_, i64>(1)?,
                "date": row.get::<_, String>(2)?,
                "description": row.get::<_, String>(3)?,
                "payee": row.get::<_, Option<String>>(4)?,
                "category": row.get::<_, String>(5)?,
                "kind": row.get::<_, String>(6)?,
                "amount": row.get::<_, f64>(7)?,
                "source": row.get::<_, String>(8)?,
                "created_at": row.get::<_, String>(9)?,
            }))
        })?
        .collect::<Result<Vec<_>, _>>()?;

    let mut stmt = conn.prepare(
        "SELECT id, filename, kind, item_count, created_at FROM imports ORDER BY id",
    )?;
    let imports: Vec<Value> = stmt
        .query_map([], |row| {
            Ok(json!({
                "id": row.get::<_, i64>(0)?,
                "filename": row.get::<_, String>(1)?,
                "kind": row.get::<_, String>(2)?,
                "item_count": row.get::<_, i64>(3)?,
                "created_at": row.get::<_, String>(4)?,
            }))
        })?
        .collect::<Result<Vec<_>, _>>()?;

    let filename = format!("stonx-export-{}.json", Local::now().format("%Y-%m-%d"));
    let body = json!({
        "app": "stonx",
        "version": "0.1.0",
        "base_currency": "EUR",
        "exported_at": Utc::now().to_rfc3339(),
        "portfolios": portfolios,
        "holdings": holdings,
        "holding_history": history,
        "watchlist": watchlist,
        "accounts": cash_accounts,
        "items": items,
        "transactions": transactions,
        "imports": imports,
    });
    let headers = [
        (
            header::CONTENT_TYPE,
            "application/json; charset=utf-8".to_string(),
        ),
        (
            header::CONTENT_DISPOSITION,
            format!("attachment; filename=\"{filename}\""),
        ),
    ];
    Ok((headers, body.to_string()).into_response())
}
