# Stonx

**Invest. Understand.** A private, local-first research and personal-finance cockpit for stocks, ETFs, your portfolio, your cash flow, and portfolio backtests — built in Rust with a dark, colorful Geist interface.

Stonx puts **ISIN and WKN first**. You search by identifier (or name), and Stonx resolves listings, quotes, currencies, and master data across several public APIs. Tickers are treated as an implementation detail for pricing, not something you have to type.

Everything runs on your own machine or Raspberry Pi. There is no account, no cloud sync, and no telemetry. The base currency is **EUR**.

---

## Features

### Research — ISIN & WKN first
- Search by **ISIN**, **WKN**, or security name in the top bar. Inputs like `716460`, `DE0007164600`, `A2PKXG`, or `Vanguard All-World` work.
- The research landing page has a collapsed **Recently viewed** section and an **All assets** list of passive funds (ETFs), active funds, ELTIFs, ETCs, stock trackers, single stocks, commodities (such as gold and silver), and cryptocurrencies, sorted by market cap in EUR. The asset list sits directly on the page without a header or outer card frame. A filter sidebar covers text search, a **Fund style** toggle (All, Passive fund, Active fund, No fund), asset class, product type, provider, currency, distribution, sustainability label, risk indicator, domicile, minimum market cap, maximum TER, minimum 1-year return, and inception year. All filter dropdowns expand inline in the sidebar instead of opening a native popup menu, and each dropdown lets you select more than one option; market cap, TER, 1-year return, and founded use sliders. Each row has a checkbox to add the asset to the comparison list (up to 4). The sort control is in the list toolbar above the table. The list shows 25 assets per page with numbered pagination. Rows show name, ISIN or symbol, provider, type, asset class, market cap, inception date, TER, 1-year return, currency, sustainability label, and, when available, the tracked index and average yearly tracking difference. A compact strip at the bottom lists the public data sources.
- **Combines multiple APIs** for one clean view:
  - **Onvista** public search: identifiers, names, security type, WKN resolution.
  - **OpenFIGI**: FIGI, security type, market sector, exchange listings, and ticker discovery.
  - **Yahoo Finance**: latest/delayed quote, daily adjusted close history, shareholder data (institutional holders, insider/institution split), and company profile (country, sector, industry) for stocks.
  - **justETF**: top holdings, country weights, and sector weights for ETFs, with Yahoo Finance as fallback.
  - **extraETF**: the ETF/ETC asset list, fund asset mix (stocks, bonds, cash, and more), bond stats (government/corporate bond split, credit ratings, effective duration and maturity, yield to maturity, current yield, average coupon), sustainability (ESG/SRI/Low Carbon label, SFDR article, risk indicator), annualised plus calendar-year returns, tracked index name, and tracking difference (average yearly, 1-year when available, and per calendar year in percentage points). Shown on fund asset pages, with the index and average tracking difference also shown in the research list.
  - **finanzfluss**: active mutual funds sold in Germany (up to 10,000 by fund volume) plus all ELTIFs from the ELTIF search for the research list, with ISIN, name, fund volume, TER, 1-year return, inception date, distribution, currency, domicile, and provider when available. ELTIFs get the product type **ELTIF** and the asset class **Alternatives**.
  - **8MarketCap**: the top 1,000 world assets by market cap, including single stocks, gold, silver, platinum, palladium, and major cryptocurrencies. Market caps are in USD and are converted to EUR with ECB rates. US-listed ETFs from this source are skipped because the extraETF list already covers funds.
  - **Frankfurter (ECB)**: EUR conversion for non-EUR quotes and history.
- Security page with quote, day range, 52-week range, interactive price chart (1M–5Y), key facts, identifiers, and data-source chips.
- **Fund portfolio** section for ETFs and funds: largest positions (linked to Stonx asset pages), country weights with an offline world map, sector weights, total holdings count, and top-holdings weight.
- **Fund analytics** section for ETFs and funds: asset mix (stocks, bonds, cash, other), bond stats (bond types, credit quality tags, credit rating breakdown, maturity buckets, effective duration and maturity, yield to maturity, current yield, average coupon), sustainability (sustainability label, SFDR article, risk indicator), and returns (1 year, 3 and 5 years p.a., since inception, and calendar-year returns in EUR).
- **Shareholders** section for stocks: insiders vs. institutions vs. other holders donut, institutional float, and top institutional holders with share count and position value in the listing currency.
- One-click **copy buttons** next to ISIN, WKN, and ticker values on asset pages, search results, holdings, and watchlist entries.
- Locally cached search, quotes (5 min), history (30 min), FX (6 h), and fund/shareholder data (24 h) so the free sources are not hammered.

### Portfolio & watchlist
- **Multiple portfolios**: create, rename, and delete portfolios, switch between them with tabs on the Portfolio page, and move a holding to another portfolio from its edit dialog. The chosen portfolio is remembered in the browser.
- **Compare portfolios**: one click shows all portfolios side by side with positions, value, invested capital, return, today’s move, top position, and asset-class mix.
- Add holdings by ISIN/WKN with quantity, buy price in EUR, and optional buy date. Re-adding an existing holding merges the lots with a weighted average buy price.
- Live EUR values, cost basis, unrealized P/L, daily move, position weights, and allocation donuts (by position and by asset class).
- **Performance & risk analysis** of your current allocation: simulated growth, period/annual return, volatility, Sharpe ratio, and max drawdown.
- Portfolio health card: top position weight, position count, asset classes, and currencies.
- **Look-through analysis**: country exposure (world map and weights), sector exposure, and an asset **breakdown** that splits funds and ETFs into their individual holdings (e.g. Apple at 4.74% inside a 100% FTSE All-World portfolio). Direct holdings are merged with fund holdings; unexplored remainders appear as “Other positions”.
- Watchlist with optional **buy targets**, notes, and “At target” badges. Edit and delete entries inline.

### Backtest lab
- Mix up to **12 securities** by ISIN/WKN, with target weights or one-click “Equal weight” / “Use my portfolio”.
- Configure initial amount, monthly contribution, date range (quick 1Y/3Y/5Y ranges), rebalancing (buy & hold, monthly, quarterly, yearly), and an optional benchmark.
- Results:
  - Final value, invested capital, profit, total return, money-weighted annual return (XIRR), volatility, Sharpe ratio, max drawdown.
  - Benchmark metrics side by side.
  - Interactive portfolio-value and drawdown charts, with an invested-capital line.
  - Calendar-year returns and per-position period contribution.
  - Look-through analysis of the target allocation: country exposure map, sector exposure, and the underlying asset breakdown across funds, ETFs, and direct holdings.
- **Inflationsbereinigt toggle**: show backtest values in end-date purchasing power. Pick the inflation series: VPI Deutschland (Destatis, table 61111-0002), or HVPI from Eurostat for Germany, the euro area, the EU, France, Italy, Spain, Austria, the Netherlands, and Switzerland. The same toggle is available on the portfolio performance chart and the security price chart.
- Method: daily adjusted closes in EUR with ECB FX rates; contributions and rebalancing happen on the first trading day of each month.

### Cash flow — income, expenses, bank accounts
- Track checking, savings, cash, and credit-card accounts with colored cards, computed balances, and monthly in/out flows.
- Add, edit, and delete transactions with date, amount, description, payee, category, and type (income/expense).
- Monthly summary: total cash, income, spending, net cash flow, savings rate, and previous-month comparison.
- Six-month income vs. spending bar chart and current-month spending breakdown by category.
- Filter and search transactions by account, month, type, and text.

### PDF & screenshot import
- Import **bank statements** into transactions and **portfolio statements** into holdings, from PDFs or screenshots (PNG, JPG, WebP, BMP). Paste a screenshot with `Ctrl+V` or drop it on the upload card.
- Flow: upload → local text extraction or OCR → editable review table → explicit save. **Nothing is written to your workspace until you confirm.**
- Three modes: bank statement, portfolio statement, or **detect automatically** from the content.
- Review lets you fix dates, descriptions, amounts, categories, type, quantities, ISINs/WKNs, buy prices, and buy dates; include/uninclude rows; add or remove rows; discard the preview. Portfolio imports go to the portfolio you choose.
- Download fictional sample PDFs to try both flows:
  - `/samples/bank-statement.pdf`
  - `/samples/portfolio-statement.pdf`
- Text-based PDFs work directly. Scanned image PDFs are not converted; upload a screenshot of the page instead. Password-protected PDFs must be unlocked first. Max 12 MB.
- Screenshots are read with the built-in OCR engine (`ocrs`). The two model files (about 12 MB together) are downloaded once on first use and cached in `data/ocr` (or `STONX_OCR_DIR`).

### Hosting guide
- Built-in tutorial on the **Raspberry Pi guide** page (`#/guide`), opened from **Settings → Raspberry Pi guide**: Raspberry Pi OS 64-bit, Docker Engine + Compose, Tailscale, and port 2119.
- A Markdown copy lives in [`docs/RASPBERRY_PI.md`](docs/RASPBERRY_PI.md).

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Backend | Rust, Axum 0.8, Tokio |
| Database | SQLite via `rusqlite` (bundled, WAL mode), single local file |
| HTTP client | `reqwest` with rustls |
| PDF parsing | `pdf-extract` (text-based PDFs) |
| Screenshot OCR | `ocrs` + `rten` (pure Rust, models loaded once) |
| Frontend | Vanilla JavaScript, hash router, no build step |
| Styling | Hand-written CSS, dark theme, custom SVG charts |
| Fonts | Geist and Geist Mono, self-hosted variable WOFF2 |
| Deployment | Multi-stage Dockerfile + Docker Compose, non-root runtime |

No API keys are needed. No external CDN or font requests are made by the browser.

---

## Quick start

### Option A — run locally with Rust

Requirements: a recent stable Rust toolchain (edition 2021). On first start Stonx creates `data/stonx.db` and loads a demo workspace.

```bash
cargo run --release
```

Open **http://localhost:2119**.

The server reads two environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `STONX_ADDR` | `0.0.0.0:2119` | Address and port the Stonx server listens on inside the host/container. |
| `STONX_DB_PATH` | `data/stonx.db` | SQLite database file. Parent folders are created automatically. |

Example: `STONX_ADDR=127.0.0.1:2119 STONX_DB_PATH=data/stonx.db cargo run --release`

### Option B — run with Docker Compose

Requirements: Docker Engine with the Compose plugin (`docker compose`).

```bash
cp .env.example .env
nano .env     # set STONX_BIND_IP, STONX_PORT, TZ
docker compose up -d --build
```

Then open `http://<STONX_BIND_IP>:<STONX_PORT>` (default port `2119`).

Compose environment variables (read from `.env` on the host):

| Variable | Default in Compose | Purpose |
| --- | --- | --- |
| `STONX_BIND_IP` | `0.0.0.0` | Host interface where Docker publishes port 2119. Set it to the Raspberry Pi’s **Tailscale IP** to keep Stonx private to your tailnet. `.env.example` uses a placeholder `100.64.0.10`. |
| `STONX_PORT` | `2119` | Host port mapped to container port `2119`. |
| `TZ` | `Europe/Berlin` | Timezone for “this month” summaries and demo dates. |

The container listens on `0.0.0.0:2119` internally (`STONX_ADDR`) and stores SQLite at `/data/stonx.db` (`STONX_DB_PATH`) in the named Docker volume **`stonx-data`**.

### Option C — Raspberry Pi 4/5 with Docker + Tailscale on port 2119

Follow the step-by-step tutorial in [`docs/RASPBERRY_PI.md`](docs/RASPBERRY_PI.md), or open the same guide inside the app under **Settings → Raspberry Pi guide**. In short:

1. Install Raspberry Pi OS Lite (64-bit), update it, install Docker and Tailscale.
2. Copy this project to `~/stonx` on the Pi.
3. `cp .env.example .env` and set `STONX_BIND_IP` to `tailscale ip -4` (`STONX_PORT=2119`).
4. Run `docker compose up -d --build` and open `http://<tailscale-ip>:2119` from a device connected to your tailnet.

---

## Configuration reference

### Server (container or local binary)

| Variable | Default | Notes |
| --- | --- | --- |
| `STONX_ADDR` | `0.0.0.0:2119` | Compose sets `0.0.0.0:2119` inside the container. |
| `STONX_DB_PATH` | `data/stonx.db` | Compose sets `/data/stonx.db` inside the container. |

### Compose (host)

| Variable | Default | Notes |
| --- | --- | --- |
| `STONX_BIND_IP` | `0.0.0.0` | Use the Pi’s Tailscale IP (`100.x.y.z`) for private access. |
| `STONX_PORT` | `2119` | Container port stays `2119`; change only if the host port is taken. |
| `TZ` | `Europe/Berlin` | Any IANA timezone available in the container. |

---

## How the data pipeline works

```
ISIN / WKN / name
      │
      ▼
 Onvista search ──► identifiers, name, type, WKN / ticker hints
      │
      ▼
 OpenFIGI ─────────► FIGI, security type, market sector, listings
      │
      ▼
 Yahoo Finance ────► quote (delayed) + daily adjusted closes + shareholder data
      │
      ▼
 Frankfurter (ECB) ► EUR conversion when quote currency ≠ EUR

Asset page extras (loaded separately, cached 24 h):
 justETF ──────────► ETF top holdings, country weights, sector weights
 extraETF ─────────► ETF/ETC asset list, asset mix, bond stats, sustainability, returns
 finanzfluss ──────► active mutual funds (up to 10,000 by fund volume)
 8MarketCap ───────► top world stocks, commodities, and cryptocurrencies by market cap
                      (Yahoo topHoldings/fundProfile as fallback)
 Yahoo Finance ────► institutional holders and insider/institution split for stocks
```

- German Xetra listings (`.DE`) are preferred when available, which gives EUR pricing for many securities.
- Quotes are cached for 5 minutes; history for 30 minutes; search for 1 hour; FX for 6 hours; fund composition and shareholder data for 24 hours (displayed prices may be delayed).
- If a free provider is temporarily unreachable or rate-limited, Stonx falls back to cached data where possible and shows warnings/badges instead of silently inventing values.
- If a holding cannot be priced, it is excluded from cost-basis/P&L totals so a missing quote is not shown as a total loss.

---

## Import details

- **Bank statements:** recognizes dates (`2026-12-01`, `01.12.2026`, `01/12/2026`), amounts in English or German notation (`-42,50 EUR`, `1.180,00 €`, `+3,450.00`), and descriptions/payees. Signs and keywords such as salary, refund, or invoice determine income vs. expense; categories are suggested.
- **Portfolio statements and screenshots:** recognizes each position by **ISIN** (preferred) or labelled **WKN**, with quantity, buy price, and buy date either labelled (`buy price 146.80 EUR`, `Kaufkurs 146,80`, `22 Stk.`, `Kaufdatum 2023-05-10`) or as bare columns. Unlabeled amounts are matched as price × quantity ≈ total. Common OCR confusions in an ISIN (O/0, I/1, S/5, B/8) are corrected with the ISIN check digit. Security names are refreshed from the master database when you save.
- **Screenshots:** PNG, JPG, WebP, and BMP are read with OCR. Text is preprocessed, small screenshots are upscaled, and rows are checked with the same parser. OCR is best-effort; check rows carefully.
- The preview reports parser confidence; check rows flagged “Check this row” before saving.
- Imports are saved with source `pdf`; bank rows go to the chosen account, and portfolio rows merge into holdings of the chosen portfolio by ISIN.
- Limits: 12 MB per file, up to 500 bank rows / 100 positions per import preview.

---

## Project structure

```
.
├── Cargo.toml / Cargo.lock
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env.example
├── LICENSE
├── README.md
├── THIRD_PARTY_NOTICES.md
├── docs/
│   └── RASPBERRY_PI.md
├── samples/
│   ├── bank-statement.pdf
│   └── portfolio-statement.pdf
├── src/
│   ├── main.rs        # router, env config, graceful shutdown
│   ├── handlers.rs    # API handlers, static assets, portfolio/cash/settings
│   ├── providers.rs   # Onvista, OpenFIGI, Yahoo, justETF, extraETF, 8MarketCap, ECB FX, caches
│   ├── backtest.rs    # backtest engine + handler + tests
│   ├── import.rs      # PDF extraction, parsers, commit handlers + tests
│   ├── db.rs          # schema, demo seed, workspace reset
│   ├── models.rs      # shared data types
│   └── error.rs       # JSON API errors
└── static/
    ├── index.html
    ├── app.js         # vanilla JS SPA (hash router + SVG charts)
    ├── styles.css     # dark, colorful responsive theme
    └── fonts/
        ├── Geist-Variable.woff2
        ├── GeistMono-Variable.woff2
        └── OFL.txt
```

### API overview

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check and provider list |
| `GET` | `/api/search?q=...` | Search by ISIN, WKN, or name |
| `GET` | `/api/research/assets` | Asset list (funds, ETCs, stock trackers, stocks, commodities, crypto) sorted by market cap, cached 24 h per source |
| `GET` | `/api/instruments/{key}` | Detail, quote, 1Y history, warnings |
| `GET` | `/api/instruments/{key}/history?range=1y` | Historical closes (`1mo`…`10y`, `max`) |
| `GET` | `/api/instruments/{key}/fundamentals` | Fund holdings, countries, sectors, stock profile, and shareholder data (cached 24 h) |
| `GET` | `/api/portfolio?portfolio_id=...` | Holdings, summary, allocation, watchlist of one portfolio (default: first) |
| `GET` | `/api/portfolio/performance?range=1y&portfolio_id=...` | Simulated performance and risk metrics of current mix |
| `GET` / `POST` | `/api/portfolios` | List or create portfolios (`name`) |
| `PUT` / `DELETE` | `/api/portfolios/{id}` | Rename or delete a portfolio (at least one stays) |
| `GET` | `/api/portfolios/compare` | Live summary of all portfolios side by side |
| `POST` | `/api/holdings` | Add or merge a holding (`key`, `portfolio_id`, `quantity`, `buy_price`, `buy_date`) |
| `PUT` / `DELETE` | `/api/holdings/{id}` | Update, move to another portfolio, or remove a holding |
| `GET` / `POST` | `/api/watchlist` | List or add/merge watchlist items |
| `PATCH` / `DELETE` | `/api/watchlist/{id}` | Update target/note (null clears) or remove |
| `GET` | `/api/cash` | Cash summary, accounts, transactions, monthly bars, categories |
| `POST` | `/api/accounts` | Add an account |
| `PUT` / `DELETE` | `/api/accounts/{id}` | Update or delete an account (cascades transactions) |
| `POST` | `/api/transactions` | Add a transaction |
| `PUT` / `DELETE` | `/api/transactions/{id}` | Update or delete a transaction |
| `POST` | `/api/backtest` | Run a portfolio backtest (`inflation_series` optional) |
| `GET` | `/api/inflation?series=vpi_de` | Inflation series options and monthly index values (VPI, HVPI) |
| `POST` | `/api/import/pdf` | Multipart preview for a PDF or screenshot (`kind=bank|portfolio|auto`, `file`) |
| `POST` | `/api/import/bank/commit` | Save reviewed bank transactions |
| `POST` | `/api/import/portfolio/commit` | Save reviewed portfolio positions (`portfolio_id` optional) |
| `GET` | `/api/settings` | Counts, providers, import history, demo flag |
| `DELETE` | `/api/data` | Clear workspace data |
| `POST` | `/api/demo/seed` | Replace workspace with demo data |

---

## Backups (Docker volume)

```bash
# Backup stonx-data into ./stonx-backup.tar.gz
docker run --rm -v stonx-data:/data -v "$PWD":/backup alpine sh -c 'tar czf /backup/stonx-backup.tar.gz -C /data .'

# Restore
docker compose down
docker run --rm -v stonx-data:/data -v "$PWD":/backup alpine sh -c 'rm -rf /data/* && tar xzf /backup/stonx-backup.tar.gz -C /data'
docker compose up -d
```

Without Docker, simply copy the SQLite file (`data/stonx.db`) while the app is stopped.

---

## Security & limitations

- **No login by design.** Stonx is a single-user local app. On a Raspberry Pi, keep port 2119 private inside your Tailscale tailnet and never forward it on your router. Binding `STONX_BIND_IP` to the Tailscale IP prevents LAN/WAN exposure.
- **Not financial advice.** Quotes come from free public sources and may be delayed, incomplete, or briefly unavailable. Always verify prices with your broker before trading.
- **Fund, profile, and shareholder data is best-effort.** ETF composition comes from justETF’s public profile pages, and asset mix, bond stats, and returns come from extraETF’s public fund profile pages (unofficial web sources that can change without notice), with Yahoo Finance as a fallback; the active fund list comes from finanzfluss’s public fund search (top 10,000 funds by volume, unofficial API) and its volume values are converted to EUR with ECB rates; the world asset ranking and market caps come from 8MarketCap’s public pages and cover only the top 1,000 assets; stock country/sector/industry profiles come from Yahoo Finance. Actively managed funds and some ETFs may have no composition or analytics data, and look-through uses top holdings plus an “Other positions” remainder. Missing data is marked as unavailable or “Not classified”, never estimated. Shareholder data from Yahoo Finance is strongest for US listings; some exchanges show only the insider/institution split or no holder list.
- **Backtests are hypothetical.** They use adjusted closes and ECB FX rates, assume fractional shares where needed, and exclude taxes, trading fees, bid/ask spreads, and fund costs. Past performance does not predict future returns.
- **Cash accounts** track income and expenses; transfers between accounts are not modeled as a separate type (record an expense and an income if needed).
- **Import** reads selectable text from PDFs and uses OCR for screenshots. Scanned image PDFs are not converted, and password-protected files must be unlocked first. OCR results are best-effort; review every row. Inflation data comes from Destatis and Eurostat (public APIs, cached 24 h) and is interpolated between monthly values; outside the available range it is held flat.
- **Backtest inflation adjustment** shows values in end-date purchasing power. Nominal returns are converted with the selected index; past real returns can differ from nominal ones.
- Demo data is fictional and seeded on first start for demonstration. Clear it from **Settings → Clear all data** before using the workspace for your own finances.

---

## Further documentation

- [Raspberry Pi + Docker + Tailscale setup guide](docs/RASPBERRY_PI.md)
- In-app guide: **Settings → Raspberry Pi guide** (or open `#/guide`).
- Sample PDFs for import: `samples/bank-statement.pdf` and `samples/portfolio-statement.pdf`.

---

## License

Stonx is dedicated to the public domain under [CC0 1.0 Universal](LICENSE), to the extent permitted by law.

Exceptions (not covered by CC0):

- The bundled Geist and Geist Mono fonts are under the [SIL Open Font License 1.1](static/fonts/OFL.txt).
- Icons in `static/app.js` are based on Lucide (ISC License; some icons derived from Feather under MIT).
- Rust dependencies in `Cargo.lock` keep their own licenses.
- Market data and other content fetched at runtime belongs to the respective providers and is subject to their terms.
- Trademark and patent rights are not granted (CC0 section 4(a)).

See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for details.
