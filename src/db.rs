use std::fs;
use std::path::Path;
use std::sync::{Arc, Mutex};

use chrono::{Datelike, Local, Months, NaiveDate};
use rusqlite::{params, Connection, OptionalExtension};

pub type Db = Arc<Mutex<Connection>>;

pub fn init(path: &str) -> Result<Db, Box<dyn std::error::Error>> {
    if let Some(parent) = Path::new(path).parent() {
        if !parent.as_os_str().is_empty() {
            fs::create_dir_all(parent)?;
        }
    }
    let conn = Connection::open(path)?;
    conn.pragma_update(None, "journal_mode", "WAL")?;
    conn.pragma_update(None, "foreign_keys", "ON")?;
    conn.pragma_update(None, "busy_timeout", 5000)?;
    create_schema(&conn)?;
    migrate_schema(&conn)?;
    seed_if_needed(&conn)?;
    backfill_holding_history(&conn)?;
    Ok(Arc::new(Mutex::new(conn)))
}

fn create_schema(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch(
        r#"
        CREATE TABLE IF NOT EXISTS meta (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS instruments (
            isin TEXT PRIMARY KEY,
            wkn TEXT,
            name TEXT NOT NULL,
            asset_type TEXT NOT NULL,
            onvista_symbol TEXT,
            yahoo_symbol TEXT,
            exchange TEXT,
            currency TEXT,
            figi TEXT,
            listings_count INTEGER,
            market_sector TEXT,
            security_type TEXT,
            providers TEXT NOT NULL DEFAULT '[]',
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS search_cache (
            cache_key TEXT PRIMARY KEY,
            payload TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS quote_cache (
            isin TEXT PRIMARY KEY,
            payload TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS history_cache (
            cache_key TEXT PRIMARY KEY,
            payload TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS fx_cache (
            cache_key TEXT PRIMARY KEY,
            payload TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS fundamentals_cache (
            cache_key TEXT PRIMARY KEY,
            payload TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS portfolios (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            kind TEXT NOT NULL DEFAULT 'depot',
            institution TEXT,
            opening_balance REAL NOT NULL DEFAULT 0,
            color TEXT NOT NULL DEFAULT '#8b5cf6',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS portfolio_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            quantity REAL NOT NULL CHECK(quantity > 0),
            unit_value REAL NOT NULL DEFAULT 0 CHECK(unit_value >= 0),
            buy_price REAL NOT NULL DEFAULT 0 CHECK(buy_price >= 0),
            note TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS holdings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            portfolio_id INTEGER NOT NULL DEFAULT 1 REFERENCES portfolios(id) ON DELETE CASCADE,
            isin TEXT NOT NULL,
            wkn TEXT,
            name TEXT NOT NULL,
            asset_type TEXT NOT NULL,
            yahoo_symbol TEXT NOT NULL,
            currency TEXT NOT NULL DEFAULT 'EUR',
            quantity REAL NOT NULL CHECK(quantity > 0),
            buy_price REAL NOT NULL CHECK(buy_price >= 0),
            fees REAL NOT NULL DEFAULT 0,
            buy_date TEXT,
            buy_time TEXT,
            created_at TEXT NOT NULL,
            UNIQUE(portfolio_id, isin)
        );

        CREATE TABLE IF NOT EXISTS watchlist (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            isin TEXT NOT NULL UNIQUE,
            wkn TEXT,
            name TEXT NOT NULL,
            asset_type TEXT NOT NULL,
            yahoo_symbol TEXT NOT NULL,
            currency TEXT NOT NULL DEFAULT 'EUR',
            target_price REAL,
            note TEXT,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            account_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
            date TEXT NOT NULL,
            description TEXT NOT NULL,
            payee TEXT,
            category TEXT NOT NULL DEFAULT 'Other',
            kind TEXT NOT NULL CHECK(kind IN ('income','expense')),
            amount REAL NOT NULL CHECK(amount > 0),
            source TEXT NOT NULL DEFAULT 'manual',
            created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
        CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
        CREATE INDEX IF NOT EXISTS idx_portfolio_items_portfolio ON portfolio_items(portfolio_id);

        CREATE TABLE IF NOT EXISTS imports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT NOT NULL,
            kind TEXT NOT NULL,
            item_count INTEGER NOT NULL,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS holding_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            holding_id INTEGER,
            portfolio_id INTEGER NOT NULL DEFAULT 1,
            isin TEXT NOT NULL,
            name TEXT NOT NULL,
            action TEXT NOT NULL,
            quantity REAL,
            buy_price REAL,
            fees REAL,
            total_cost REAL,
            buy_date TEXT,
            buy_time TEXT,
            detail TEXT,
            created_at TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_holding_history_created ON holding_history(created_at);
        "#,
    )
}

/// Add columns and tables that older databases do not have yet.
fn migrate_schema(conn: &Connection) -> rusqlite::Result<()> {
    // Make sure a default portfolio exists before holdings point at one.
    let portfolio_count: i64 =
        conn.query_row("SELECT COUNT(*) FROM portfolios", [], |r| r.get(0))?;
    if portfolio_count == 0 {
        conn.execute(
            "INSERT INTO portfolios(id, name, kind, created_at) VALUES(1, 'Main portfolio', 'depot', ?1)",
            params![chrono::Utc::now().to_rfc3339()],
        )?;
    }

    // Older databases store cash accounts in a separate table. Move them into
    // portfolios so every account (Depot, Girokonto, Sparbuch, ...) lives in one place.
    let mut stmt = conn.prepare("PRAGMA table_info(portfolios)")?;
    let portfolio_columns: Vec<String> = stmt
        .query_map([], |row| row.get::<_, String>(1))?
        .collect::<Result<Vec<_>, _>>()?;
    drop(stmt);
    if !portfolio_columns.iter().any(|c| c == "kind") {
        conn.execute_batch("ALTER TABLE portfolios ADD COLUMN kind TEXT NOT NULL DEFAULT 'depot';")?;
    }
    if !portfolio_columns.iter().any(|c| c == "institution") {
        conn.execute_batch("ALTER TABLE portfolios ADD COLUMN institution TEXT;")?;
    }
    if !portfolio_columns.iter().any(|c| c == "opening_balance") {
        conn.execute_batch("ALTER TABLE portfolios ADD COLUMN opening_balance REAL NOT NULL DEFAULT 0;")?;
    }
    if !portfolio_columns.iter().any(|c| c == "color") {
        conn.execute_batch("ALTER TABLE portfolios ADD COLUMN color TEXT NOT NULL DEFAULT '#8b5cf6';")?;
    }

    let has_legacy_accounts: bool = conn.query_row(
        "SELECT EXISTS(SELECT 1 FROM sqlite_master WHERE type='table' AND name='accounts')",
        [],
        |r| r.get(0),
    )?;
    if has_legacy_accounts {
        migrate_legacy_accounts(conn)?;
    }

    let mut stmt = conn.prepare("PRAGMA table_info(holdings)")?;
    let columns: Vec<String> = stmt
        .query_map([], |row| row.get::<_, String>(1))?
        .collect::<Result<Vec<_>, _>>()?;
    if !columns.iter().any(|c| c == "fees") {
        conn.execute_batch("ALTER TABLE holdings ADD COLUMN fees REAL NOT NULL DEFAULT 0;")?;
    }
    if !columns.iter().any(|c| c == "buy_time") {
        conn.execute_batch("ALTER TABLE holdings ADD COLUMN buy_time TEXT;")?;
    }
    if !columns.iter().any(|c| c == "portfolio_id") {
        // Rebuild the table so the ISIN is unique per portfolio, not globally.
        conn.execute_batch(
            "PRAGMA foreign_keys = OFF;
             BEGIN;
             ALTER TABLE holdings RENAME TO holdings_old;
             CREATE TABLE holdings (
                 id INTEGER PRIMARY KEY AUTOINCREMENT,
                 portfolio_id INTEGER NOT NULL DEFAULT 1 REFERENCES portfolios(id) ON DELETE CASCADE,
                 isin TEXT NOT NULL,
                 wkn TEXT,
                 name TEXT NOT NULL,
                 asset_type TEXT NOT NULL,
                 yahoo_symbol TEXT NOT NULL,
                 currency TEXT NOT NULL DEFAULT 'EUR',
                 quantity REAL NOT NULL CHECK(quantity > 0),
                 buy_price REAL NOT NULL CHECK(buy_price >= 0),
                 fees REAL NOT NULL DEFAULT 0,
                 buy_date TEXT,
                 buy_time TEXT,
                 created_at TEXT NOT NULL,
                 UNIQUE(portfolio_id, isin)
             );
             INSERT INTO holdings(id, portfolio_id, isin, wkn, name, asset_type, yahoo_symbol,
                     currency, quantity, buy_price, fees, buy_date, buy_time, created_at)
                 SELECT id, 1, isin, wkn, name, asset_type, yahoo_symbol,
                     currency, quantity, buy_price, fees, buy_date, buy_time, created_at
                 FROM holdings_old;
             DROP TABLE holdings_old;
             COMMIT;
             PRAGMA foreign_keys = ON;",
        )?;
    }

    let mut stmt = conn.prepare("PRAGMA table_info(holding_history)")?;
    let history_columns: Vec<String> = stmt
        .query_map([], |row| row.get::<_, String>(1))?
        .collect::<Result<Vec<_>, _>>()?;
    if !history_columns.iter().any(|c| c == "portfolio_id") {
        conn.execute_batch(
            "ALTER TABLE holding_history ADD COLUMN portfolio_id INTEGER NOT NULL DEFAULT 1;",
        )?;
    }
    Ok(())
}

/// Move rows of the old `accounts` table into `portfolios` and point
/// transactions at the new portfolio ids.
fn migrate_legacy_accounts(conn: &Connection) -> rusqlite::Result<()> {
    let legacy: Vec<(i64, String, Option<String>, String, f64, String, String)> = {
        let mut stmt = conn.prepare(
            "SELECT id, name, institution, kind, opening_balance, color, created_at
             FROM accounts ORDER BY id",
        )?;
        let rows = stmt.query_map([], |row| {
            Ok((
                row.get(0)?,
                row.get(1)?,
                row.get(2)?,
                row.get(3)?,
                row.get(4)?,
                row.get(5)?,
                row.get(6)?,
            ))
        })?;
        rows.collect::<Result<Vec<_>, _>>()?
    };

    let mut id_map: Vec<(i64, i64)> = Vec::new();
    for (old_id, name, institution, kind, opening, color, created_at) in &legacy {
        let kind = match kind.as_str() {
            "checking" | "daily" | "savings" | "cash" | "paypal" | "credit" | "items"
            | "depot" => kind.as_str(),
            _ => "checking",
        };
        conn.execute(
            "INSERT INTO portfolios(name, kind, institution, opening_balance, color, created_at)
             VALUES(?1, ?2, ?3, ?4, ?5, ?6)",
            params![name, kind, institution, opening, color, created_at],
        )?;
        id_map.push((*old_id, conn.last_insert_rowid()));
    }

    let legacy_tx: Vec<(
        i64,
        i64,
        String,
        String,
        Option<String>,
        String,
        String,
        f64,
        String,
        String,
    )> = {
        let mut stmt = conn.prepare(
            "SELECT id, account_id, date, description, payee, category, kind, amount, source, created_at
             FROM transactions ORDER BY id",
        )?;
        let rows = stmt.query_map([], |row| {
            Ok((
                row.get(0)?,
                row.get(1)?,
                row.get(2)?,
                row.get(3)?,
                row.get(4)?,
                row.get(5)?,
                row.get(6)?,
                row.get(7)?,
                row.get(8)?,
                row.get(9)?,
            ))
        })?;
        rows.collect::<Result<Vec<_>, _>>()?
    };
    let remap = |old: i64| -> i64 {
        id_map
            .iter()
            .find(|(legacy_id, _)| *legacy_id == old)
            .map(|(_, new_id)| *new_id)
            .unwrap_or(old)
    };

    conn.execute_batch("PRAGMA foreign_keys = OFF;")?;
    let tx = conn.unchecked_transaction()?;
    tx.execute_batch(
        "CREATE TABLE transactions_new (
             id INTEGER PRIMARY KEY AUTOINCREMENT,
             account_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
             date TEXT NOT NULL,
             description TEXT NOT NULL,
             payee TEXT,
             category TEXT NOT NULL DEFAULT 'Other',
             kind TEXT NOT NULL CHECK(kind IN ('income','expense')),
             amount REAL NOT NULL CHECK(amount > 0),
             source TEXT NOT NULL DEFAULT 'manual',
             created_at TEXT NOT NULL
         );",
    )?;
    for (id, account_id, date, description, payee, category, kind, amount, source, created_at) in legacy_tx {
        tx.execute(
            "INSERT INTO transactions_new(id, account_id, date, description, payee, category, kind, amount, source, created_at)
             VALUES(?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![
                id,
                remap(account_id),
                date,
                description,
                payee,
                category,
                kind,
                amount,
                source,
                created_at
            ],
        )?;
    }
    tx.execute_batch(
        "DROP TABLE transactions;
         ALTER TABLE transactions_new RENAME TO transactions;
         CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
         CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);
         DROP TABLE accounts;",
    )?;
    tx.commit()?;
    conn.execute_batch("PRAGMA foreign_keys = ON;")?;
    Ok(())
}

/// Give holdings that existed before the history log one "Opening position" entry.
fn backfill_holding_history(conn: &Connection) -> rusqlite::Result<()> {
    let rows: Vec<(i64, i64, String, String, f64, f64, f64, Option<String>, Option<String>, String)> = {
        let mut stmt = conn.prepare(
            "SELECT id, portfolio_id, isin, name, quantity, buy_price, fees, buy_date, buy_time, created_at
             FROM holdings h
             WHERE NOT EXISTS (SELECT 1 FROM holding_history e WHERE e.holding_id = h.id)",
        )?;
        let mapped = stmt.query_map([], |row| {
            Ok((
                row.get(0)?,
                row.get(1)?,
                row.get(2)?,
                row.get(3)?,
                row.get(4)?,
                row.get(5)?,
                row.get(6)?,
                row.get(7)?,
                row.get(8)?,
                row.get(9)?,
            ))
        })?;
        mapped.collect::<Result<Vec<_>, _>>()?
    };
    for (id, portfolio_id, isin, name, quantity, buy_price, fees, buy_date, buy_time, created_at) in rows {
        let stamp = match &buy_date {
            Some(d) => format!("{d}T12:00:00+00:00"),
            None => created_at,
        };
        record_holding_event(
            conn,
            Some(id),
            portfolio_id,
            &isin,
            &name,
            "added",
            Some(quantity),
            Some(buy_price),
            Some(fees),
            buy_date.as_deref(),
            buy_time.as_deref(),
            Some("Existing position from before history tracking."),
            &stamp,
        )?;
    }
    Ok(())
}

/// Append one event to the holding history log. `total_cost` is quantity * buy price + fees.
#[allow(clippy::too_many_arguments)]
pub fn record_holding_event(
    conn: &Connection,
    holding_id: Option<i64>,
    portfolio_id: i64,
    isin: &str,
    name: &str,
    action: &str,
    quantity: Option<f64>,
    buy_price: Option<f64>,
    fees: Option<f64>,
    buy_date: Option<&str>,
    buy_time: Option<&str>,
    detail: Option<&str>,
    created_at: &str,
) -> rusqlite::Result<()> {
    let total_cost = match (quantity, buy_price) {
        (Some(q), Some(p)) => Some(q * p + fees.unwrap_or(0.0)),
        _ => None,
    };
    conn.execute(
        "INSERT INTO holding_history(holding_id, portfolio_id, isin, name, action, quantity, buy_price, fees, total_cost,
                buy_date, buy_time, detail, created_at)
         VALUES(?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)",
        params![
            holding_id,
            portfolio_id,
            isin,
            name,
            action,
            quantity,
            buy_price,
            fees,
            total_cost,
            buy_date,
            buy_time,
            detail,
            created_at
        ],
    )?;
    Ok(())
}

pub fn meta_get(conn: &Connection, key: &str) -> rusqlite::Result<Option<String>> {
    conn.query_row(
        "SELECT value FROM meta WHERE key = ?1",
        params![key],
        |row| row.get(0),
    )
    .optional()
}

pub fn meta_set(conn: &Connection, key: &str, value: &str) -> rusqlite::Result<()> {
    conn.execute(
        "INSERT INTO meta(key, value) VALUES(?1, ?2)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value",
        params![key, value],
    )?;
    Ok(())
}

fn seed_if_needed(conn: &Connection) -> rusqlite::Result<()> {
    if meta_get(conn, "seeded")?.is_none() {
        seed_demo(conn)?;
    }
    Ok(())
}

pub fn clear_workspace(conn: &Connection) -> rusqlite::Result<()> {
    conn.execute_batch(
        "DELETE FROM transactions;
         DELETE FROM portfolio_items;
         DELETE FROM holding_history;
         DELETE FROM holdings;
         DELETE FROM watchlist;
         DELETE FROM imports;
         DELETE FROM portfolios;
         INSERT INTO portfolios(id, name, kind, created_at) VALUES(1, 'Main portfolio', 'depot', datetime('now'));
         INSERT INTO meta(key, value) VALUES('seeded', '1')
            ON CONFLICT(key) DO UPDATE SET value = '1';
         INSERT INTO meta(key, value) VALUES('demo_mode', '0')
            ON CONFLICT(key) DO UPDATE SET value = '0';",
    )
}

/// Replace the user workspace with a readable demo portfolio, watchlist,
/// accounts, and four months of cashflow history.
pub fn seed_demo(conn: &Connection) -> rusqlite::Result<()> {
    let tx = conn.unchecked_transaction()?;
    tx.execute_batch(
        "DELETE FROM transactions;
         DELETE FROM portfolio_items;
         DELETE FROM holding_history;
         DELETE FROM holdings;
         DELETE FROM watchlist;
         DELETE FROM imports;
         DELETE FROM portfolios;",
    )?;

    let now = Local::now();
    let today = now.date_naive();
    let created = now.to_rfc3339();

    tx.execute(
        "INSERT INTO portfolios(id, name, kind, color, created_at) VALUES(1, 'Main portfolio', 'depot', '#8b5cf6', ?1)",
        params![created],
    )?;
    tx.execute(
        "INSERT INTO portfolios(id, name, kind, color, created_at) VALUES(2, 'ETF savings plan', 'depot', '#60a5fa', ?1)",
        params![created],
    )?;

    let holdings: [(&str, &str, &str, &str, &str, &str, f64, f64, &str); 6] = [
        (
            "DE0007164600",
            "716460",
            "SAP SE",
            "Stock",
            "SAP.DE",
            "EUR",
            22.0,
            146.80,
            "2023-05-10",
        ),
        (
            "US0378331005",
            "865985",
            "Apple Inc.",
            "Stock",
            "APC.DE",
            "EUR",
            14.0,
            172.40,
            "2023-11-02",
        ),
        (
            "IE00BK5BQT80",
            "A2PKXG",
            "Vanguard FTSE All-World UCITS ETF USD Acc.",
            "ETF",
            "VWCE.DE",
            "EUR",
            70.0,
            118.20,
            "2024-01-15",
        ),
        (
            "IE00B4L5Y983",
            "A0RPWH",
            "iShares Core MSCI World UCITS ETF USD Acc.",
            "ETF",
            "EUNL.DE",
            "EUR",
            48.0,
            101.60,
            "2023-08-21",
        ),
        (
            "US5949181045",
            "870747",
            "Microsoft Corp.",
            "Stock",
            "MSF.DE",
            "EUR",
            8.0,
            328.50,
            "2024-06-12",
        ),
        (
            "DE0005933931",
            "593393",
            "iShares Core DAX UCITS ETF (DE)",
            "ETF",
            "EXS1.DE",
            "EUR",
            15.0,
            158.40,
            "2024-09-05",
        ),
    ];
    for (isin, wkn, name, asset_type, symbol, currency, qty, price, date) in holdings {
        let fees = 9.90;
        let bought_at = format!("{date}T10:30:00+01:00");
        tx.execute(
            "INSERT INTO holdings(portfolio_id, isin, wkn, name, asset_type, yahoo_symbol, currency, quantity, buy_price, fees, buy_date, buy_time, created_at)
             VALUES(1, ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
            params![
                isin,
                wkn,
                name,
                asset_type,
                symbol,
                currency,
                qty,
                price,
                fees,
                date,
                "10:30",
                created
            ],
        )?;
        let holding_id = tx.last_insert_rowid();
        record_holding_event(
            &tx,
            Some(holding_id),
            1,
            isin,
            name,
            "added",
            Some(qty),
            Some(price),
            Some(fees),
            Some(date),
            Some("10:30"),
            Some("Initial purchase"),
            &bought_at,
        )?;
    }

    // A second demo portfolio so portfolio comparison has something to show.
    let etf_plan: [(&str, &str, &str, &str, &str, &str, f64, f64, &str); 2] = [
        (
            "IE00BK5BQT80",
            "A2PKXG",
            "Vanguard FTSE All-World UCITS ETF USD Acc.",
            "ETF",
            "VWCE.DE",
            "EUR",
            120.0,
            105.40,
            "2024-03-04",
        ),
        (
            "IE00B4L5Y983",
            "A0RPWH",
            "iShares Core MSCI World UCITS ETF USD Acc.",
            "ETF",
            "EUNL.DE",
            "EUR",
            90.0,
            88.20,
            "2024-05-16",
        ),
    ];
    for (isin, wkn, name, asset_type, symbol, currency, qty, price, date) in etf_plan {
        let fees = 3.90;
        let bought_at = format!("{date}T09:15:00+01:00");
        tx.execute(
            "INSERT INTO holdings(portfolio_id, isin, wkn, name, asset_type, yahoo_symbol, currency, quantity, buy_price, fees, buy_date, buy_time, created_at)
             VALUES(2, ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
            params![
                isin,
                wkn,
                name,
                asset_type,
                symbol,
                currency,
                qty,
                price,
                fees,
                date,
                "09:15",
                created
            ],
        )?;
        let holding_id = tx.last_insert_rowid();
        record_holding_event(
            &tx,
            Some(holding_id),
            2,
            isin,
            name,
            "added",
            Some(qty),
            Some(price),
            Some(fees),
            Some(date),
            Some("09:15"),
            Some("Initial purchase"),
            &bought_at,
        )?;
    }

    let watch: [(&str, &str, &str, &str, &str, f64, &str); 3] = [
        (
            "US67066G1040",
            "918422",
            "NVIDIA Corp.",
            "Stock",
            "NVD.DE",
            170.00,
            "Check after the next earnings call",
        ),
        (
            "DE0005557508",
            "555750",
            "Deutsche Telekom AG",
            "Stock",
            "DTE.DE",
            27.50,
            "Defensive dividend candidate",
        ),
        (
            "DE0008404005",
            "840400",
            "Allianz SE",
            "Stock",
            "ALV.DE",
            500.00,
            "Insurance and asset management exposure",
        ),
    ];
    for (isin, wkn, name, asset_type, symbol, target, note) in watch {
        tx.execute(
            "INSERT INTO watchlist(isin, wkn, name, asset_type, yahoo_symbol, currency, target_price, note, created_at)
             VALUES(?1, ?2, ?3, ?4, ?5, 'EUR', ?6, ?7, ?8)",
            params![isin, wkn, name, asset_type, symbol, target, note, created],
        )?;
    }

    let accounts: [(&str, &str, &str, f64, &str); 4] = [
        ("Everyday Checking", "Nordbank", "checking", 2450.00, "#8b5cf6"),
        ("Rainy Day Savings", "Nordbank", "savings", 8500.00, "#2dd4bf"),
        ("Cash Wallet", "Cash", "cash", 300.00, "#fbbf24"),
        ("PayPal Balance", "PayPal", "paypal", 120.00, "#60a5fa"),
    ];
    let mut account_ids = Vec::new();
    for (name, institution, kind, opening, color) in accounts {
        tx.execute(
            "INSERT INTO portfolios(name, kind, institution, opening_balance, color, created_at)
             VALUES(?1, ?2, ?3, ?4, ?5, ?6)",
            params![name, kind, institution, opening, color, created],
        )?;
        account_ids.push(tx.last_insert_rowid());
    }
    let checking = account_ids[0];
    let savings = account_ids[1];
    let cash = account_ids[2];

    // A collection account so the item-style account type has demo data.
    tx.execute(
        "INSERT INTO portfolios(name, kind, institution, color, created_at)
         VALUES('CSGO Skins', 'items', 'Steam', '#fb7185', ?1)",
        params![created],
    )?;
    let skins = tx.last_insert_rowid();
    let demo_items: [(&str, f64, f64, f64, &str); 3] = [
        ("AK-47 | Redline (Field-Tested)", 1.0, 28.50, 21.00, "Wear 0.18"),
        ("AWP | Asiimov (Battle-Scarred)", 1.0, 74.00, 68.50, "Wear 0.47"),
        ("Sport Gloves | Pandora's Box (Well-Worn)", 1.0, 640.00, 590.00, "Wear 0.41"),
    ];
    for (name, qty, unit_value, buy_price, note) in demo_items {
        tx.execute(
            "INSERT INTO portfolio_items(portfolio_id, name, quantity, unit_value, buy_price, note, created_at)
             VALUES(?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![skins, name, qty, unit_value, buy_price, note, created],
        )?;
    }

    let first_this_month = NaiveDate::from_ymd_opt(today.year(), today.month(), 1).unwrap();
    let add_month = |offset: u32, day: u32| -> Option<NaiveDate> {
        let month = first_this_month.checked_sub_months(Months::new(offset))?;
        let last_day = (month + Months::new(1))
            .checked_sub_days(chrono::Days::new(1))?
            .day();
        let d = month.with_day(day.min(last_day))?;
        if d <= today {
            Some(d)
        } else {
            None
        }
    };

    let add_tx = |account_id: i64,
                      date: NaiveDate,
                      description: &str,
                      payee: &str,
                      category: &str,
                      kind: &str,
                      amount: f64| {
        tx.execute(
            "INSERT INTO transactions(account_id, date, description, payee, category, kind, amount, source, created_at)
             VALUES(?1, ?2, ?3, ?4, ?5, ?6, ?7, 'demo', ?8)",
            params![
                account_id,
                date.format("%Y-%m-%d").to_string(),
                description,
                payee,
                category,
                kind,
                amount,
                created
            ],
        )
        .ok();
    };

    for offset in 0..4u32 {
        if let Some(d) = add_month(offset, 1) {
            add_tx(
                checking,
                d,
                "Monthly salary",
                "Northwind Studios GmbH",
                "Salary",
                "income",
                3450.00,
            );
        }
        if let Some(d) = add_month(offset, 2) {
            add_tx(
                checking,
                d,
                "Deutschlandticket",
                "Rhein-Main Verkehrsverbund",
                "Transport",
                "expense",
                58.00,
            );
        }
        if let Some(d) = add_month(offset, 3) {
            add_tx(
                checking,
                d,
                "Apartment rent",
                "Hausverwaltung Elbblick",
                "Rent",
                "expense",
                1180.00,
            );
        }
        if let Some(d) = add_month(offset, 7) {
            add_tx(
                checking,
                d,
                "Streaming subscription",
                "StreamFlix",
                "Subscriptions",
                "expense",
                17.99,
            );
        }
        if let Some(d) = add_month(offset, 10) {
            add_tx(
                checking,
                d,
                "Electricity bill",
                "Stadtwerke",
                "Bills",
                "expense",
                74.00,
            );
        }
        if let Some(d) = add_month(offset, 11) {
            add_tx(
                checking,
                d,
                "Cloud storage",
                "Kumo Drive",
                "Subscriptions",
                "expense",
                9.99,
            );
        }
        if let Some(d) = add_month(offset, 5) {
            let amount = 64.20 + (offset as f64 * 3.15);
            add_tx(
                checking,
                d,
                "Weekly groceries",
                "Frischemarkt",
                "Groceries",
                "expense",
                amount,
            );
        }
        if let Some(d) = add_month(offset, 14) {
            let amount = 78.45 - (offset as f64 * 2.10);
            add_tx(
                checking,
                d,
                "Groceries and household",
                "Frischemarkt",
                "Groceries",
                "expense",
                amount,
            );
        }
        if let Some(d) = add_month(offset, 9) {
            add_tx(
                checking,
                d,
                "Team dinner",
                "Ristorante Luna",
                "Dining",
                "expense",
                46.50,
            );
        }
        if let Some(d) = add_month(offset, 16) {
            add_tx(
                checking,
                d,
                "Coffee and cake",
                "Cafe Nord",
                "Dining",
                "expense",
                13.80,
            );
        }
        if offset == 0 || offset == 1 {
            if let Some(d) = add_month(offset, 12) {
                add_tx(
                    checking,
                    d,
                    "Freelance design invoice",
                    "Studio Kite",
                    "Freelance",
                    "income",
                    520.00,
                );
            }
            if let Some(d) = add_month(offset, 15) {
                add_tx(
                    checking,
                    d,
                    "Winter jacket",
                    "Urban Outfitters",
                    "Shopping",
                    "expense",
                    119.90,
                );
            }
            if let Some(d) = add_month(offset, 18) {
                add_tx(
                    checking,
                    d,
                    "Pharmacy",
                    "Stadt Apotheke",
                    "Health",
                    "expense",
                    22.40,
                );
            }
        }
        if let Some(d) = add_month(offset, 20) {
            add_tx(
                checking,
                d,
                "Cinema night",
                "Lichtspiel Kino",
                "Leisure",
                "expense",
                27.00,
            );
        }
        if offset % 3 == 0 {
            if let Some(d) = add_month(offset, 1) {
                add_tx(
                    savings,
                    d,
                    "Interest credit",
                    "Nordbank",
                    "Investments",
                    "income",
                    11.85,
                );
            }
        }
        if let Some(d) = add_month(offset, 8) {
            add_tx(
                cash,
                d,
                "Farmers market",
                "Marktstand Kessler",
                "Groceries",
                "expense",
                24.30,
            );
        }
        if let Some(d) = add_month(offset, 17) {
            add_tx(
                cash,
                d,
                "Bakery",
                "Brotzeit",
                "Dining",
                "expense",
                6.80,
            );
        }
    }

    tx.commit()?;
    meta_set(conn, "seeded", "1")?;
    meta_set(conn, "demo_mode", "1")?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn seeds_then_clears_workspace() {
        let conn = Connection::open_in_memory().unwrap();
        create_schema(&conn).unwrap();
        seed_demo(&conn).unwrap();
        let holdings: i64 = conn
            .query_row("SELECT COUNT(*) FROM holdings", [], |r| r.get(0))
            .unwrap();
        let portfolios: i64 = conn
            .query_row("SELECT COUNT(*) FROM portfolios", [], |r| r.get(0))
            .unwrap();
        let transactions: i64 = conn
            .query_row("SELECT COUNT(*) FROM transactions", [], |r| r.get(0))
            .unwrap();
        let items: i64 = conn
            .query_row("SELECT COUNT(*) FROM portfolio_items", [], |r| r.get(0))
            .unwrap();
        assert_eq!(holdings, 8);
        assert_eq!(portfolios, 7);
        assert_eq!(items, 3);
        assert!(transactions > 20);
        clear_workspace(&conn).unwrap();
        let remaining: i64 = conn
            .query_row("SELECT COUNT(*) FROM holdings", [], |r| r.get(0))
            .unwrap();
        assert_eq!(remaining, 0);
    }
}
