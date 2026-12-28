use std::time::Duration;

use chrono::{DateTime, Datelike, NaiveDate, Utc};
use futures::future::join_all;
use futures::stream::StreamExt;
use regex::Regex;
use reqwest::Url;
use serde_json::{json, Value};

use crate::db::Db;
use crate::error::{AppError, AppResult};
use crate::models::{
    BondStats, FinancialRow, FundAnnualReturn, FundComposition, FundHolding, FundSustainability,
    FundWeight, History, HistoryPoint, Instrument, InstrumentDetail, InstrumentFundamentals,
    InflationPoint, InflationSeries, InstrumentOwnership, InstrumentProfile, InstitutionalHolder,
    Quote, ResearchAsset, SearchResult, StockFinancials, StockKeyFigures,
};

const UA: &str = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const ONVISTA_SEARCH: &str = "https://api.onvista.de/api/v1/main/search";
const OPENFIGI_MAPPING: &str = "https://api.openfigi.com/v3/mapping";
const YAHOO_SEARCH: &str = "https://query1.finance.yahoo.com/v1/finance/search";
const YAHOO_QUOTE_SUMMARY: &str = "https://query2.finance.yahoo.com/v10/finance/quoteSummary";
const YAHOO_FUNDAMENTALS_TS: &str = "https://query1.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries";
/// Annual statement line items requested from Yahoo Finance for stocks.
const YAHOO_FINANCIAL_TYPES: &str = "annualOperatingRevenue,annualTotalRevenue,annualCostOfRevenue,annualGrossProfit,annualResearchAndDevelopment,annualSellingGeneralAndAdministration,annualOperatingExpense,annualOperatingIncome,annualEBIT,annualNormalizedEBITDA,annualEBITDA,annualInterestExpense,annualPretaxIncome,annualTaxProvision,annualNetIncomeCommonStockholders,annualNetIncome,annualCurrentAssets,annualCashAndCashEquivalents,annualAccountsReceivable,annualInventory,annualTotalNonCurrentAssets,annualNetPPE,annualGoodwill,annualTotalAssets,annualCurrentLiabilities,annualAccountsPayable,annualTotalDebt,annualLongTermDebt,annualStockholdersEquity,annualCommonStock,annualRetainedEarnings,annualOperatingCashFlow,annualFreeCashFlow,annualCapitalExpenditure,annualCashDividendsPaid,annualRepurchaseOfCapitalStock";
const JUSTETF_PROFILE: &str = "https://www.justetf.com/en/etf-profile.html";
const EXTRAETF_PROFILE: &str = "https://extraetf.com/en/etf-profile";
const EXTRAETF_SEARCH: &str = "https://extraetf.com/api-v3/search/full/";
const FINANZFLUSS_FUNDS_SEARCH: &str = "https://hippoverse.finanzfluss.de/api/v2/funds/search";
const FINANZFLUSS_PAGE_SIZE: usize = 1000;
const FINANZFLUSS_MAX_PAGES: usize = 10;
const FINANZFLUSS_ELTIF_QUERY: &str = "ELTIF";
const EIGHTMARKETCAP: &str = "https://8marketcap.com/";
const EIGHTMARKETCAP_PAGES: u32 = 10;
const FRANKFURTER: &str = "https://api.frankfurter.dev/v1";

const TTL_SEARCH: i64 = 3_600;
const TTL_INSTRUMENT_DAYS: i64 = 45;
const TTL_QUOTE: i64 = 300;
const TTL_HISTORY: i64 = 1_800;
const TTL_BACKTEST_HISTORY: i64 = 21_600;
const TTL_FX: i64 = 43_200;
const TTL_FUNDAMENTALS: i64 = 86_400;
const TTL_RESEARCH_ASSETS: i64 = 86_400;
const TTL_STOCK_ISIN: i64 = 2_592_000;
const TTL_STOCK_ISIN_MISS: i64 = 259_200;
const STOCK_ISIN_CONCURRENCY: usize = 10;

#[derive(Clone)]
pub struct Providers {
    pub client: reqwest::Client,
    /// Client used for the Yahoo cookie handshake (no redirect following).
    guest_client: reqwest::Client,
    pub db: Db,
}

#[derive(Debug, Clone)]
struct FigiListing {
    ticker: String,
    exch_code: String,
}

#[derive(Debug, Clone, Default)]
struct FigiData {
    name: Option<String>,
    figi: Option<String>,
    listings_count: i64,
    market_sector: Option<String>,
    security_type: Option<String>,
    listings: Vec<FigiListing>,
}

#[derive(Debug, Clone, Copy)]
enum AssetSource {
    ExtraEtf,
    Finanzfluss,
    EightMarketCap,
}

// ---------------------------------------------------------------------------
// Commodities (Yahoo Finance futures symbols, no ISIN)
// ---------------------------------------------------------------------------

struct CommodityDef {
    /// Yahoo Finance futures symbol. Also used as the instrument key.
    symbol: &'static str,
    name: &'static str,
    exchange: &'static str,
    aliases: &'static [&'static str],
}

const COMMODITIES: &[CommodityDef] = &[
    CommodityDef {
        symbol: "GC=F",
        name: "Gold",
        exchange: "COMEX",
        aliases: &["gold", "xau", "gold futures", "goldpreis", "feingold"],
    },
    CommodityDef {
        symbol: "SI=F",
        name: "Silver",
        exchange: "COMEX",
        aliases: &["silver", "xag", "silber", "silver futures"],
    },
    CommodityDef {
        symbol: "PL=F",
        name: "Platinum",
        exchange: "NYMEX",
        aliases: &["platinum", "xpt", "platin"],
    },
    CommodityDef {
        symbol: "PA=F",
        name: "Palladium",
        exchange: "NYMEX",
        aliases: &["palladium", "xpd"],
    },
    CommodityDef {
        symbol: "HG=F",
        name: "Copper",
        exchange: "COMEX",
        aliases: &["copper", "kupfer"],
    },
    CommodityDef {
        symbol: "CL=F",
        name: "WTI Crude Oil",
        exchange: "NYMEX",
        aliases: &[
            "oil",
            "crude oil",
            "wti",
            "wti oil",
            "us oil",
            "rohoel",
            "rohöl",
            "erdöl",
            "oel",
            "öl",
        ],
    },
    CommodityDef {
        symbol: "BZ=F",
        name: "Brent Crude Oil",
        exchange: "ICE",
        aliases: &["brent", "brent oil", "brent crude"],
    },
    CommodityDef {
        symbol: "NG=F",
        name: "Natural Gas",
        exchange: "NYMEX",
        aliases: &["natural gas", "gas", "erdgas"],
    },
    CommodityDef {
        symbol: "RB=F",
        name: "RBOB Gasoline",
        exchange: "NYMEX",
        aliases: &["gasoline", "petrol", "benzin"],
    },
    CommodityDef {
        symbol: "HO=F",
        name: "Heating Oil",
        exchange: "NYMEX",
        aliases: &["heating oil", "heizoel", "heizöl", "diesel"],
    },
    CommodityDef {
        symbol: "ZC=F",
        name: "Corn",
        exchange: "CBOT",
        aliases: &["corn", "mais"],
    },
    CommodityDef {
        symbol: "ZW=F",
        name: "Wheat",
        exchange: "CBOT",
        aliases: &["wheat", "weizen"],
    },
    CommodityDef {
        symbol: "ZS=F",
        name: "Soybeans",
        exchange: "CBOT",
        aliases: &["soybeans", "soybean", "soja", "sojabohnen"],
    },
    CommodityDef {
        symbol: "KC=F",
        name: "Coffee",
        exchange: "ICE",
        aliases: &["coffee", "kaffee"],
    },
    CommodityDef {
        symbol: "SB=F",
        name: "Sugar",
        exchange: "ICE",
        aliases: &["sugar", "zucker"],
    },
    CommodityDef {
        symbol: "CC=F",
        name: "Cocoa",
        exchange: "ICE",
        aliases: &["cocoa", "kakao"],
    },
    CommodityDef {
        symbol: "CT=F",
        name: "Cotton",
        exchange: "ICE",
        aliases: &["cotton", "baumwolle"],
    },
    CommodityDef {
        symbol: "LE=F",
        name: "Live Cattle",
        exchange: "CME",
        aliases: &["live cattle", "cattle", "rinder"],
    },
];

/// Exact match on symbol, name, or alias. Used to resolve a commodity key.
fn find_commodity(query: &str) -> Option<&'static CommodityDef> {
    let q = query.trim().to_lowercase();
    if q.is_empty() {
        return None;
    }
    COMMODITIES.iter().find(|d| {
        d.symbol.eq_ignore_ascii_case(&q)
            || d.name.to_lowercase() == q
            || d.aliases.iter().any(|a| *a == q)
    })
}

/// Ranked search over the commodity catalog: exact matches first, then prefixes,
/// then substring matches. Short queries only match from the start.
fn search_commodities(query: &str) -> Vec<&'static CommodityDef> {
    let q = query.trim().to_lowercase();
    if q.len() < 2 {
        return Vec::new();
    }
    let mut scored: Vec<(i32, &'static CommodityDef)> = Vec::new();
    for def in COMMODITIES {
        let name = def.name.to_lowercase();
        let sym = def.symbol.to_lowercase();
        let exact = q == name || q == sym || def.aliases.iter().any(|a| *a == q);
        let prefix = name.starts_with(&q)
            || sym.starts_with(&q)
            || def.aliases.iter().any(|a| a.starts_with(&q));
        let contains = q.len() >= 3
            && (name.contains(&q)
                || def.aliases.iter().any(|a| a.contains(&q))
                || sym.contains(&q));
        let score = if exact {
            0
        } else if prefix {
            1
        } else if contains {
            2
        } else {
            continue;
        };
        scored.push((score, def));
    }
    scored.sort_by(|a, b| a.0.cmp(&b.0).then_with(|| a.1.name.cmp(b.1.name)));
    scored.into_iter().map(|(_, d)| d).collect()
}

fn commodity_instrument(def: &CommodityDef) -> Instrument {
    Instrument {
        isin: def.symbol.to_string(),
        wkn: None,
        name: def.name.to_string(),
        asset_type: "Commodity".to_string(),
        symbol: Some(def.symbol.to_string()),
        exchange: Some(def.exchange.to_string()),
        currency: Some("USD".to_string()),
        figi: None,
        listings_count: None,
        market_sector: Some("Commodities".to_string()),
        security_type: Some("Futures".to_string()),
        providers: vec!["Yahoo Finance".to_string(), "Frankfurter (ECB)".to_string()],
        updated_at: None,
    }
}

fn commodity_search_results(query: &str, limit: usize) -> Vec<SearchResult> {
    search_commodities(query)
        .into_iter()
        .take(limit)
        .map(|def| SearchResult {
            isin: def.symbol.to_string(),
            wkn: None,
            name: def.name.to_string(),
            asset_type: "Commodity".to_string(),
            ticker: Some(def.symbol.to_string()),
            source: "Yahoo Finance".to_string(),
        })
        .collect()
}

// ---------------------------------------------------------------------------
// Crypto (Yahoo Finance symbols in USD, no ISIN)
// ---------------------------------------------------------------------------

struct CryptoDef {
    /// Yahoo Finance symbol. Also used as the instrument key.
    symbol: &'static str,
    name: &'static str,
    aliases: &'static [&'static str],
}

const CRYPTOS: &[CryptoDef] = &[
    CryptoDef {
        symbol: "BTC-USD",
        name: "Bitcoin",
        aliases: &["bitcoin", "btc", "xbt"],
    },
    CryptoDef {
        symbol: "ETH-USD",
        name: "Ethereum",
        aliases: &["ethereum", "eth", "ether"],
    },
    CryptoDef {
        symbol: "BNB-USD",
        name: "BNB",
        aliases: &["bnb", "binance coin"],
    },
    CryptoDef {
        symbol: "SOL-USD",
        name: "Solana",
        aliases: &["solana", "sol"],
    },
    CryptoDef {
        symbol: "XRP-USD",
        name: "XRP",
        aliases: &["xrp", "ripple"],
    },
    CryptoDef {
        symbol: "ADA-USD",
        name: "Cardano",
        aliases: &["cardano", "ada"],
    },
    CryptoDef {
        symbol: "DOGE-USD",
        name: "Dogecoin",
        aliases: &["dogecoin", "doge"],
    },
    CryptoDef {
        symbol: "LTC-USD",
        name: "Litecoin",
        aliases: &["litecoin", "ltc"],
    },
    CryptoDef {
        symbol: "DOT-USD",
        name: "Polkadot",
        aliases: &["polkadot"],
    },
    CryptoDef {
        symbol: "AVAX-USD",
        name: "Avalanche",
        aliases: &["avalanche", "avax"],
    },
    CryptoDef {
        symbol: "LINK-USD",
        name: "Chainlink",
        aliases: &["chainlink"],
    },
    CryptoDef {
        symbol: "POL-USD",
        name: "Polygon",
        aliases: &["polygon", "matic", "pol"],
    },
    CryptoDef {
        symbol: "XLM-USD",
        name: "Stellar",
        aliases: &["stellar", "xlm"],
    },
    CryptoDef {
        symbol: "ATOM-USD",
        name: "Cosmos",
        aliases: &["cosmos"],
    },
    CryptoDef {
        symbol: "USDT-USD",
        name: "Tether",
        aliases: &["tether", "usdt", "tether usd"],
    },
    CryptoDef {
        symbol: "USDC-USD",
        name: "USD Coin",
        aliases: &["usdc", "usd coin"],
    },
    CryptoDef {
        symbol: "STETH-USD",
        name: "Lido Staked Ether",
        aliases: &["steth", "steth (lido)", "lido staked ether", "lido"],
    },
    CryptoDef {
        symbol: "TRX-USD",
        name: "TRON",
        aliases: &["tron", "trx"],
    },
];

/// Exact match on symbol, name, or alias. Used to resolve a crypto key.
fn find_crypto(query: &str) -> Option<&'static CryptoDef> {
    let q = query.trim().to_lowercase();
    if q.is_empty() {
        return None;
    }
    CRYPTOS.iter().find(|d| {
        d.symbol.eq_ignore_ascii_case(&q)
            || d.name.to_lowercase() == q
            || d.aliases.iter().any(|a| *a == q)
    })
}

/// Ranked search over the crypto catalog: exact matches first, then prefixes,
/// then substring matches. Short queries only match from the start.
fn search_cryptos(query: &str) -> Vec<&'static CryptoDef> {
    let q = query.trim().to_lowercase();
    if q.len() < 2 {
        return Vec::new();
    }
    let mut scored: Vec<(i32, &'static CryptoDef)> = Vec::new();
    for def in CRYPTOS {
        let name = def.name.to_lowercase();
        let sym = def.symbol.to_lowercase();
        let exact = q == name || q == sym || def.aliases.iter().any(|a| *a == q);
        let prefix = name.starts_with(&q)
            || sym.starts_with(&q)
            || def.aliases.iter().any(|a| a.starts_with(&q));
        let contains = q.len() >= 3
            && (name.contains(&q)
                || def.aliases.iter().any(|a| a.contains(&q))
                || sym.contains(&q));
        let score = if exact {
            0
        } else if prefix {
            1
        } else if contains {
            2
        } else {
            continue;
        };
        scored.push((score, def));
    }
    scored.sort_by(|a, b| a.0.cmp(&b.0).then_with(|| a.1.name.cmp(b.1.name)));
    scored.into_iter().map(|(_, d)| d).collect()
}

fn crypto_instrument(def: &CryptoDef) -> Instrument {
    Instrument {
        isin: def.symbol.to_string(),
        wkn: None,
        name: def.name.to_string(),
        asset_type: "Crypto".to_string(),
        symbol: Some(def.symbol.to_string()),
        exchange: Some("Crypto".to_string()),
        currency: Some("USD".to_string()),
        figi: None,
        listings_count: None,
        market_sector: Some("Crypto".to_string()),
        security_type: Some("Cryptocurrency".to_string()),
        providers: vec!["Yahoo Finance".to_string(), "Frankfurter (ECB)".to_string()],
        updated_at: None,
    }
}

fn crypto_search_results(query: &str, limit: usize) -> Vec<SearchResult> {
    search_cryptos(query)
        .into_iter()
        .take(limit)
        .map(|def| SearchResult {
            isin: def.symbol.to_string(),
            wkn: None,
            name: def.name.to_string(),
            asset_type: "Crypto".to_string(),
            ticker: Some(def.symbol.to_string()),
            source: "Yahoo Finance".to_string(),
        })
        .collect()
}

// ---------------------------------------------------------------------------
// Market indexes (Yahoo Finance index symbols, no ISIN)
// ---------------------------------------------------------------------------

struct IndexDef {
    /// Yahoo Finance index symbol. Also used as the instrument key.
    symbol: &'static str,
    name: &'static str,
    exchange: &'static str,
    currency: &'static str,
    aliases: &'static [&'static str],
}

const INDICES: &[IndexDef] = &[
    IndexDef {
        symbol: "^GSPC",
        name: "S&P 500",
        exchange: "SNP",
        currency: "USD",
        aliases: &["s&p 500", "s&p500", "sp500", "spx", "s&p", "us500"],
    },
    IndexDef {
        symbol: "^IXIC",
        name: "NASDAQ Composite",
        exchange: "Nasdaq GIDS",
        currency: "USD",
        aliases: &["nasdaq", "nasdaq composite", "ixic", "comp"],
    },
    IndexDef {
        symbol: "^NDX",
        name: "NASDAQ-100",
        exchange: "Nasdaq GIDS",
        currency: "USD",
        aliases: &["nasdaq 100", "nasdaq-100", "ndx"],
    },
    IndexDef {
        symbol: "^DJI",
        name: "Dow Jones Industrial Average",
        exchange: "DJI",
        currency: "USD",
        aliases: &["dow", "dow jones", "djia", "dow jones industrial average"],
    },
    IndexDef {
        symbol: "^RUT",
        name: "Russell 2000",
        exchange: "Chicago Options",
        currency: "USD",
        aliases: &["russell", "russell 2000", "rut"],
    },
    IndexDef {
        symbol: "^VIX",
        name: "CBOE Volatility Index",
        exchange: "Cboe Indices",
        currency: "USD",
        aliases: &["vix", "volatility index", "fear index"],
    },
    IndexDef {
        symbol: "^GDAXI",
        name: "DAX",
        exchange: "XETRA",
        currency: "EUR",
        aliases: &["dax 40", "german index", "deutscher aktienindex"],
    },
    IndexDef {
        symbol: "^MDAXI",
        name: "MDAX",
        exchange: "XETRA",
        currency: "EUR",
        aliases: &["mdax 50"],
    },
    IndexDef {
        symbol: "^SDAXI",
        name: "SDAX",
        exchange: "XETRA",
        currency: "EUR",
        aliases: &[],
    },
    IndexDef {
        symbol: "^TECDAX",
        name: "TecDAX",
        exchange: "XETRA",
        currency: "EUR",
        aliases: &["tec dax"],
    },
    IndexDef {
        symbol: "^STOXX50E",
        name: "EURO STOXX 50",
        exchange: "Zurich",
        currency: "EUR",
        aliases: &["euro stoxx 50", "eurostoxx 50", "euro stoxx", "stoxx 50", "sx5e"],
    },
    IndexDef {
        symbol: "^STOXX",
        name: "STOXX Europe 600",
        exchange: "Zurich",
        currency: "EUR",
        aliases: &["stoxx 600", "stoxx europe 600", "europe 600"],
    },
    IndexDef {
        symbol: "^FTSE",
        name: "FTSE 100",
        exchange: "FTSE Index",
        currency: "GBP",
        aliases: &["ftse", "ftse100", "uk 100"],
    },
    IndexDef {
        symbol: "^FCHI",
        name: "CAC 40",
        exchange: "Paris",
        currency: "EUR",
        aliases: &["cac", "cac40"],
    },
    IndexDef {
        symbol: "^IBEX",
        name: "IBEX 35",
        exchange: "MCE",
        currency: "EUR",
        aliases: &["ibex", "ibex35"],
    },
    IndexDef {
        symbol: "FTSEMIB.MI",
        name: "FTSE MIB",
        exchange: "Milan",
        currency: "EUR",
        aliases: &["ftse mib", "ftmib"],
    },
    IndexDef {
        symbol: "^AEX",
        name: "AEX",
        exchange: "Amsterdam",
        currency: "EUR",
        aliases: &["aex index"],
    },
    IndexDef {
        symbol: "^SSMI",
        name: "SMI",
        exchange: "Swiss",
        currency: "CHF",
        aliases: &["smi", "swiss market index"],
    },
    IndexDef {
        symbol: "^OMX",
        name: "OMX Stockholm 30",
        exchange: "Stockholm",
        currency: "SEK",
        aliases: &["omx", "omx 30", "omx stockholm 30"],
    },
    IndexDef {
        symbol: "^ATX",
        name: "ATX",
        exchange: "Vienna",
        currency: "EUR",
        aliases: &["austrian traded index"],
    },
    IndexDef {
        symbol: "^N225",
        name: "Nikkei 225",
        exchange: "Osaka",
        currency: "JPY",
        aliases: &["nikkei", "nikkei 225", "n225"],
    },
    IndexDef {
        symbol: "^HSI",
        name: "Hang Seng",
        exchange: "HKSE",
        currency: "HKD",
        aliases: &["hang seng", "hang seng index", "hsi"],
    },
    IndexDef {
        symbol: "000001.SS",
        name: "SSE Composite Index",
        exchange: "Shanghai",
        currency: "CNY",
        aliases: &["shanghai", "shanghai composite", "sse composite", "sse"],
    },
    IndexDef {
        symbol: "000300.SS",
        name: "CSI 300",
        exchange: "Shanghai",
        currency: "CNY",
        aliases: &["csi 300", "csi300"],
    },
    IndexDef {
        symbol: "^KS11",
        name: "KOSPI Composite Index",
        exchange: "KSE",
        currency: "KRW",
        aliases: &["kospi", "kospi composite", "ks11"],
    },
    IndexDef {
        symbol: "^AXJO",
        name: "S&P/ASX 200",
        exchange: "ASX",
        currency: "AUD",
        aliases: &["asx 200", "asx", "s&p/asx 200", "xjo"],
    },
    IndexDef {
        symbol: "^STI",
        name: "STI Index",
        exchange: "SES",
        currency: "SGD",
        aliases: &["sti", "straits times", "singapore"],
    },
    IndexDef {
        symbol: "^KLSE",
        name: "FTSE Bursa Malaysia KLCI",
        exchange: "Kuala Lumpur",
        currency: "MYR",
        aliases: &["klci", "klse", "bursa malaysia", "malaysia"],
    },
    IndexDef {
        symbol: "^NZ50",
        name: "S&P/NZX 50",
        exchange: "NZSE",
        currency: "NZD",
        aliases: &["nzx 50", "nz50", "new zealand"],
    },
    IndexDef {
        symbol: "^TA125.TA",
        name: "TA-125",
        exchange: "Tel Aviv",
        currency: "ILS",
        aliases: &["ta125", "ta-125", "tel aviv 125"],
    },
    IndexDef {
        symbol: "^GSPTSE",
        name: "S&P/TSX Composite",
        exchange: "Toronto",
        currency: "CAD",
        aliases: &["tsx", "tsx composite", "s&p/tsx", "canada"],
    },
    IndexDef {
        symbol: "^BSESN",
        name: "S&P BSE SENSEX",
        exchange: "BSE",
        currency: "INR",
        aliases: &["sensex", "bse sensex", "s&p bse sensex"],
    },
    IndexDef {
        symbol: "^NSEI",
        name: "NIFTY 50",
        exchange: "NSE",
        currency: "INR",
        aliases: &["nifty", "nifty 50", "nifty50"],
    },
    IndexDef {
        symbol: "^BVSP",
        name: "IBOVESPA",
        exchange: "São Paulo",
        currency: "BRL",
        aliases: &["bovespa", "ibovespa", "bvsp"],
    },
    IndexDef {
        symbol: "^MXX",
        name: "S&P/BMV IPC",
        exchange: "Mexico",
        currency: "MXN",
        aliases: &["ipc", "bmv ipc", "mexico"],
    },
];

/// Exact match on symbol, name, or alias. Used to resolve an index key.
fn find_index(query: &str) -> Option<&'static IndexDef> {
    let q = query.trim().to_lowercase();
    if q.is_empty() {
        return None;
    }
    INDICES.iter().find(|d| {
        d.symbol.eq_ignore_ascii_case(&q)
            || d.name.to_lowercase() == q
            || d.aliases.iter().any(|a| *a == q)
    })
}

/// Ranked search over the index catalog: exact matches first, then prefixes,
/// then substring matches. Short queries only match from the start.
fn search_indices(query: &str) -> Vec<&'static IndexDef> {
    let q = query.trim().to_lowercase();
    if q.len() < 2 {
        return Vec::new();
    }
    let mut scored: Vec<(i32, &'static IndexDef)> = Vec::new();
    for def in INDICES {
        let name = def.name.to_lowercase();
        let sym = def.symbol.to_lowercase();
        let exact = q == name || q == sym || def.aliases.iter().any(|a| *a == q);
        let prefix = name.starts_with(&q)
            || sym.starts_with(&q)
            || def.aliases.iter().any(|a| a.starts_with(&q));
        let contains = q.len() >= 3
            && (name.contains(&q)
                || def.aliases.iter().any(|a| a.contains(&q))
                || sym.contains(&q));
        let score = if exact {
            0
        } else if prefix {
            1
        } else if contains {
            2
        } else {
            continue;
        };
        scored.push((score, def));
    }
    scored.sort_by(|a, b| a.0.cmp(&b.0).then_with(|| a.1.name.cmp(b.1.name)));
    scored.into_iter().map(|(_, d)| d).collect()
}

fn index_instrument(def: &IndexDef) -> Instrument {
    let mut providers = vec!["Yahoo Finance".to_string()];
    if !def.currency.eq_ignore_ascii_case("EUR") {
        providers.push("Frankfurter (ECB)".to_string());
    }
    Instrument {
        isin: def.symbol.to_string(),
        wkn: None,
        name: def.name.to_string(),
        asset_type: "Index".to_string(),
        symbol: Some(def.symbol.to_string()),
        exchange: Some(def.exchange.to_string()),
        currency: Some(def.currency.to_string()),
        figi: None,
        listings_count: None,
        market_sector: Some("Index".to_string()),
        security_type: Some("Index".to_string()),
        providers,
        updated_at: None,
    }
}

fn index_search_results(query: &str, limit: usize) -> Vec<SearchResult> {
    search_indices(query)
        .into_iter()
        .take(limit)
        .map(|def| SearchResult {
            isin: def.symbol.to_string(),
            wkn: None,
            name: def.name.to_string(),
            asset_type: "Index".to_string(),
            ticker: Some(def.symbol.to_string()),
            source: "Yahoo Finance".to_string(),
        })
        .collect()
}

impl Providers {
    pub fn new(db: Db) -> Self {
        let client = reqwest::Client::builder()
            .user_agent(UA)
            .timeout(Duration::from_secs(18))
            .connect_timeout(Duration::from_secs(6))
            .build()
            .expect("HTTP client");
        let guest_client = reqwest::Client::builder()
            .user_agent(UA)
            .timeout(Duration::from_secs(12))
            .connect_timeout(Duration::from_secs(6))
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .expect("HTTP client");
        Self { client, guest_client, db }
    }

    // -----------------------------------------------------------------------
    // Search and instrument resolution
    // -----------------------------------------------------------------------

    pub async fn search(&self, query: &str, limit: usize) -> AppResult<Vec<SearchResult>> {
        let raw = query.trim();
        if raw.is_empty() {
            return Ok(Vec::new());
        }
        let limit = limit.clamp(1, 20);
        let compact = normalize_code(raw);
        let code_like = is_isin(&compact) || is_wkn(&compact);
        let lookup = if code_like { compact.clone() } else { raw.to_string() };

        // Commodities, crypto, and indexes have no ISIN. They come from the local catalogs.
        let mut hits = if code_like {
            Vec::new()
        } else {
            let mut list = commodity_search_results(raw, limit);
            list.extend(crypto_search_results(raw, limit));
            list.extend(index_search_results(raw, limit));
            list
        };
        let mut onvista_hits = self
            .onvista_search(&lookup, limit)
            .await
            .unwrap_or_else(|e| {
                eprintln!("[stonx] Onvista search failed for {lookup}: {e}");
                Vec::new()
            });
        onvista_hits.retain(|h| !hits.iter().any(|c| c.isin.eq_ignore_ascii_case(&h.isin)));
        hits.extend(onvista_hits);

        if hits.is_empty() && is_wkn(&compact) {
            if let Some(isin) = derive_de_isin(&compact) {
                if let Ok(more) = self.onvista_search(&isin, limit).await {
                    hits = more;
                }
            }
        }

        if hits.is_empty() && is_wkn(&compact) {
            // Onvista may be unavailable. OpenFIGI can at least find the issuer name.
            if let Some(isin) = derive_de_isin(&compact) {
                if let Some(figi) = self.openfigi_map("ID_ISIN", &isin).await {
                    hits.push(SearchResult {
                        isin,
                        wkn: Some(compact.clone()),
                        name: figi.name.clone().unwrap_or_else(|| compact.clone()),
                        asset_type: asset_type_from_figi(&figi, ""),
                        ticker: figi
                            .listings
                            .iter()
                            .find(|l| l.exch_code == "GY")
                            .map(|l| l.ticker.clone()),
                        source: "OpenFIGI".to_string(),
                    });
                }
            }
        } else if hits.is_empty() && is_isin(&compact) {
            if let Some(figi) = self.openfigi_map("ID_ISIN", &compact).await {
                hits.push(SearchResult {
                    isin: compact.clone(),
                    wkn: wkn_from_de_isin(&compact),
                    name: figi.name.clone().unwrap_or_else(|| compact.clone()),
                    asset_type: asset_type_from_figi(&figi, ""),
                    ticker: figi
                        .listings
                        .iter()
                        .find(|l| l.exch_code == "GY")
                        .map(|l| l.ticker.clone()),
                    source: "OpenFIGI".to_string(),
                });
            }
        }

        if code_like && (is_isin(&compact) || is_wkn(&compact)) {
            // Put exact identifier matches first.
            hits.sort_by_key(|h| {
                let exact = h.isin.eq_ignore_ascii_case(&compact)
                    || h.wkn
                        .as_deref()
                        .map(|w| w.eq_ignore_ascii_case(&compact))
                        .unwrap_or(false);
                if exact {
                    0
                } else {
                    1
                }
            });
        }
        hits.truncate(limit);
        Ok(hits)
    }

    async fn onvista_search(&self, query: &str, limit: usize) -> AppResult<Vec<SearchResult>> {
        let cache_key = format!("onvista:{}:{}:{}", query.to_lowercase(), limit, 1);
        let cached = self.kv_get("search_cache", "cache_key", &cache_key);
        if let Some((payload, updated)) = &cached {
            if is_fresh(updated, TTL_SEARCH) {
                if let Ok(parsed) = serde_json::from_str::<Vec<SearchResult>>(payload) {
                    return Ok(parsed);
                }
            }
        }

        let result = async {
            let resp = self
                .client
                .get(ONVISTA_SEARCH)
                .query(&[("searchValue", query), ("limit", &limit.to_string())])
                .header("Accept", "application/json")
                .header("Origin", "https://www.onvista.de")
                .header("Referer", "https://www.onvista.de/")
                .send()
                .await
                .map_err(|e| AppError::provider(format!("Onvista search failed: {e}")))?;
            let status = resp.status();
            if !status.is_success() {
                return Err(AppError::provider(format!(
                    "Onvista search returned HTTP {}",
                    status.as_u16()
                )));
            }
            let body: Value = resp
                .json()
                .await
                .map_err(|e| AppError::provider(format!("Onvista search returned invalid JSON: {e}")))?;
            let list = body
                .pointer("/instrumentList/list")
                .and_then(Value::as_array)
                .or_else(|| body.get("list").and_then(Value::as_array))
                .cloned()
                .unwrap_or_default();

            let mut out = Vec::new();
            for item in list {
                let isin = item
                    .get("isin")
                    .and_then(Value::as_str)
                    .unwrap_or("")
                    .trim()
                    .to_uppercase();
                let name = item
                    .get("name")
                    .and_then(Value::as_str)
                    .unwrap_or("")
                    .trim()
                    .to_string();
                if isin.is_empty() || name.is_empty() {
                    continue;
                }
                let wkn = item
                    .get("wkn")
                    .and_then(Value::as_str)
                    .map(|s| s.trim().to_uppercase())
                    .filter(|s| !s.is_empty());
                let entity_type = item
                    .get("entityType")
                    .and_then(Value::as_str)
                    .unwrap_or("");
                let sub_type = item.get("entitySubType").and_then(Value::as_str);
                let display_type = item.get("displayType").and_then(Value::as_str);
                let ticker = item
                    .get("symbol")
                    .and_then(Value::as_str)
                    .map(|s| s.trim().to_string())
                    .filter(|s| !s.is_empty());
                out.push(SearchResult {
                    isin,
                    wkn,
                    name,
                    asset_type: map_onvista_type(entity_type, sub_type, display_type),
                    ticker,
                    source: "Onvista".to_string(),
                });
            }
            Ok::<Vec<SearchResult>, AppError>(out)
        }
        .await;

        match result {
            Ok(hits) => {
                let _ = self.kv_put(
                    "search_cache",
                    "cache_key",
                    &cache_key,
                    &serde_json::to_string(&hits)?,
                );
                Ok(hits)
            }
            Err(e) => {
                if let Some((payload, _)) = cached {
                    if let Ok(parsed) = serde_json::from_str::<Vec<SearchResult>>(&payload) {
                        return Ok(parsed);
                    }
                }
                Err(e)
            }
        }
    }

    async fn openfigi_map(&self, id_type: &str, id_value: &str) -> Option<FigiData> {
        let body = json!([{ "idType": id_type, "idValue": id_value }]);
        let resp = self
            .client
            .post(OPENFIGI_MAPPING)
            .header("Content-Type", "application/json")
            .json(&body)
            .send()
            .await
            .ok()?;
        if !resp.status().is_success() {
            eprintln!("[stonx] OpenFIGI returned HTTP {}", resp.status().as_u16());
            return None;
        }
        let json: Value = resp.json().await.ok()?;
        let entries = json.get(0)?.get("data")?.as_array()?;
        if entries.is_empty() {
            return None;
        }
        let mut listings = Vec::new();
        for e in entries {
            let ticker = e.get("ticker").and_then(Value::as_str).unwrap_or("").to_string();
            let exch_code = e
                .get("exchCode")
                .and_then(Value::as_str)
                .unwrap_or("")
                .to_string();
            if !ticker.is_empty() && !exch_code.is_empty() {
                listings.push(FigiListing { ticker, exch_code });
            }
        }
        let first = &entries[0];
        Some(FigiData {
            name: first.get("name").and_then(Value::as_str).map(str::to_string),
            figi: first.get("figi").and_then(Value::as_str).map(str::to_string),
            listings_count: entries.len() as i64,
            market_sector: first
                .get("marketSector")
                .and_then(Value::as_str)
                .map(str::to_string),
            security_type: first
                .get("securityType2")
                .and_then(Value::as_str)
                .or_else(|| first.get("securityType").and_then(Value::as_str))
                .map(str::to_string),
            listings,
        })
    }

    pub async fn resolve_instrument(&self, key: &str) -> AppResult<Instrument> {
        let raw = key.trim();
        if raw.is_empty() {
            return Err(AppError::bad_request("Enter an ISIN, WKN, or name."));
        }
        if let Some(def) = find_commodity(raw) {
            return Ok(commodity_instrument(def));
        }
        if let Some(def) = find_crypto(raw) {
            return Ok(crypto_instrument(def));
        }
        if let Some(def) = find_index(raw) {
            return Ok(index_instrument(def));
        }
        let compact = normalize_code(raw);
        let code_like = is_isin(&compact) || is_wkn(&compact);
        let lookup = if code_like { compact.clone() } else { raw.to_string() };

        if code_like {
            if let Some(cached) = self.load_instrument(&compact) {
                let is_fresh_enough = cached
                    .updated_at
                    .as_deref()
                    .map(|u| is_fresh(u, TTL_INSTRUMENT_DAYS * 86_400))
                    .unwrap_or(false);
                if is_fresh_enough && cached.symbol.is_some() {
                    return Ok(cached);
                }
            }
        }

        let mut hits = match self.onvista_search(&lookup, 8).await {
            Ok(hits) => hits,
            Err(e) => {
                eprintln!("[stonx] Onvista search failed for {lookup}: {e}");
                Vec::new()
            }
        };

        if hits.is_empty() && is_wkn(&compact) {
            if let Some(isin) = derive_de_isin(&compact) {
                if let Ok(more) = self.onvista_search(&isin, 5).await {
                    if !more.is_empty() {
                        hits = more;
                    }
                }
            }
        }

        let candidate = if code_like {
            hits.iter()
                .find(|h| {
                    h.isin.eq_ignore_ascii_case(&compact)
                        || h.wkn
                            .as_deref()
                            .map(|w| w.eq_ignore_ascii_case(&compact))
                            .unwrap_or(false)
                })
                .cloned()
        } else {
            hits.into_iter().next()
        };

        let mut providers: Vec<String> = Vec::new();
        let mut figi_data: Option<FigiData> = None;

        let (isin, mut wkn, mut name, mut asset_type, onvista_symbol, client_ticker) =
            if let Some(c) = candidate {
                providers.push("Onvista".to_string());
                (
                    c.isin,
                    c.wkn,
                    c.name,
                    c.asset_type,
                    c.ticker.clone(),
                    c.ticker,
                )
            } else {
                let fallback_isin = if is_isin(&compact) {
                    Some(compact.clone())
                } else if is_wkn(&compact) {
                    derive_de_isin(&compact)
                } else {
                    None
                };
                let Some(isin) = fallback_isin else {
                    return Err(AppError::not_found(format!(
                        "No security found for “{}”. Try a valid ISIN, WKN, or name.",
                        raw
                    )));
                };
                figi_data = self.openfigi_map("ID_ISIN", &isin).await;
                let Some(figi) = figi_data.as_ref() else {
                    return Err(AppError::not_found(format!(
                        "No security found for “{}”. Check the identifier and try again.",
                        raw
                    )));
                };
                let figi_name = figi
                    .name
                    .clone()
                    .unwrap_or_else(|| format!("Security {isin}"));
                let figi_type = asset_type_from_figi(figi, &figi_name);
                let listing_ticker = figi
                    .listings
                    .iter()
                    .find(|l| l.exch_code == "GY")
                    .map(|l| l.ticker.clone());
                (
                    isin.clone(),
                    wkn_from_de_isin(&isin).or_else(|| {
                        if is_wkn(&compact) {
                            Some(compact.clone())
                        } else {
                            None
                        }
                    }),
                    figi_name,
                    figi_type,
                    listing_ticker.clone(),
                    listing_ticker,
                )
            };

        // Keep the ticker variable meaningful for the frontend fallback path.
        let _ = client_ticker;

        if figi_data.is_none() {
            figi_data = self.openfigi_map("ID_ISIN", &isin).await;
        }
        if figi_data.is_some() && !providers.iter().any(|p| p == "OpenFIGI") {
            providers.push("OpenFIGI".to_string());
        }

        if wkn.is_none() {
            wkn = wkn_from_de_isin(&isin);
        }
        if let Some(figi) = figi_data.as_ref() {
            if name.trim().is_empty() || name.eq_ignore_ascii_case(&isin) {
                if let Some(n) = &figi.name {
                    name = n.clone();
                }
            }
            if asset_type == "Other" {
                asset_type = asset_type_from_figi(figi, &name);
            }
        }

        let (yahoo_symbol, meta, source_ticker) = self
            .find_yahoo_symbol(
                &name,
                &isin,
                onvista_symbol.as_deref(),
                &asset_type,
                figi_data.as_ref(),
            )
            .await
            .ok_or_else(|| {
                AppError::provider(format!(
                    "No price source found for {name} ({isin}). It may be delisted or not covered by Yahoo Finance."
                ))
            })?;
        let _ = source_ticker;
        providers.push("Yahoo Finance".to_string());

        let exchange = meta
            .get("fullExchangeName")
            .and_then(Value::as_str)
            .or_else(|| meta.get("exchangeName").and_then(Value::as_str))
            .map(str::to_string);
        let currency = meta
            .get("currency")
            .and_then(Value::as_str)
            .map(str::to_string);
        if let Some(ccy) = &currency {
            if !ccy.eq_ignore_ascii_case("EUR") && !providers.iter().any(|p| p == "Frankfurter (ECB)") {
                providers.push("Frankfurter (ECB)".to_string());
            }
        }

        let instrument = Instrument {
            isin,
            wkn,
            name,
            asset_type,
            symbol: Some(yahoo_symbol),
            exchange,
            currency,
            figi: figi_data.as_ref().and_then(|f| f.figi.clone()),
            listings_count: figi_data.as_ref().map(|f| f.listings_count),
            market_sector: figi_data.as_ref().and_then(|f| f.market_sector.clone()),
            security_type: figi_data.as_ref().and_then(|f| f.security_type.clone()),
            providers,
            updated_at: None,
        };
        self.save_instrument(&instrument)?;
        Ok(instrument)
    }

    async fn find_yahoo_symbol(
        &self,
        name: &str,
        isin: &str,
        onvista_symbol: Option<&str>,
        asset_type: &str,
        figi: Option<&FigiData>,
    ) -> Option<(String, Value, Option<String>)> {
        let mut candidates: Vec<String> = Vec::new();
        let mut add = |s: String| {
            let s = s.trim().to_string();
            if !s.is_empty() && !candidates.iter().any(|c| c.eq_ignore_ascii_case(&s)) {
                candidates.push(s);
            }
        };

        // 1. Onvista's Xetra ticker is the best match for a EUR quote.
        if let Some(sym) = onvista_symbol {
            let s = sym.trim();
            if !s.is_empty() {
                if s.contains('.') || s.starts_with('^') {
                    add(s.to_uppercase());
                } else {
                    add(format!("{}.DE", s.to_uppercase()));
                }
            }
        }

        // 2. Yahoo's own search for the ISIN. Prefer German listings.
        let search_name = name.to_string();
        let search_type = asset_type.to_string();
        let yahoo_hits = self.yahoo_search(isin, 10).await;
        let mut scored: Vec<(i32, String)> = Vec::new();
        for hit in yahoo_hits {
            let sym = hit.symbol.trim().to_string();
            if sym.is_empty() {
                continue;
            }
            let mut score = 0i32;
            if sym.ends_with(".DE") {
                score += 20;
            }
            let upper_sym = sym.to_uppercase();
            if upper_sym.starts_with(&isin.to_uppercase()) {
                score -= 10;
            }
            let qtype = hit.quote_type.to_uppercase();
            if search_type == "ETF" && qtype == "ETF" {
                score += 6;
            }
            if search_type == "Stock" && qtype == "EQUITY" {
                score += 4;
            }
            let hay = format!("{} {}", hit.long_name, hit.short_name).to_lowercase();
            for word in search_name
                .split_whitespace()
                .filter(|w| w.len() >= 4)
                .take(3)
            {
                if hay.contains(&word.to_lowercase()) {
                    score += 3;
                }
            }
            scored.push((score, sym));
        }
        scored.sort_by(|a, b| b.0.cmp(&a.0));
        for (_, sym) in scored {
            add(sym);
        }

        // 3. OpenFIGI listings: Xetra first, then other common venues.
        if let Some(f) = figi {
            let mut figi_candidates: Vec<String> = Vec::new();
            for l in &f.listings {
                if let Some(sym) = figi_to_yahoo(&l.ticker, &l.exch_code) {
                    figi_candidates.push(sym);
                }
            }
            figi_candidates.sort_by_key(|s| {
                if s.ends_with(".DE") {
                    0
                } else if s.ends_with(".F") || s.ends_with(".SG") {
                    1
                } else {
                    2
                }
            });
            for sym in figi_candidates {
                add(sym);
            }
        }

        // 4. Last resort: the bare Onvista symbol (useful for some US tickers).
        if let Some(sym) = onvista_symbol {
            let s = sym.trim();
            if !s.is_empty() && !s.contains('.') {
                add(s.to_uppercase());
            }
        }

        for candidate in candidates.into_iter().take(14) {
            let params = [("range", "5d"), ("interval", "1d")];
            if let Ok(json) = self.yahoo_chart(&candidate, &params).await {
                if let Some(meta) = json
                    .pointer("/chart/result/0/meta")
                    .and_then(Value::as_object)
                {
                    return Some((candidate.clone(), Value::Object(meta.clone()), None));
                }
            }
        }
        None
    }

    async fn yahoo_search(&self, query: &str, count: usize) -> Vec<YahooHit> {
        let mut url = match Url::parse(YAHOO_SEARCH) {
            Ok(u) => u,
            Err(_) => return Vec::new(),
        };
        url.query_pairs_mut()
            .append_pair("q", query)
            .append_pair("quotesCount", &count.to_string())
            .append_pair("newsCount", "0");
        let resp = match self
            .client
            .get(url)
            .header("Accept", "application/json")
            .send()
            .await
        {
            Ok(r) => r,
            Err(_) => return Vec::new(),
        };
        if !resp.status().is_success() {
            return Vec::new();
        }
        let body: Value = match resp.json().await {
            Ok(v) => v,
            Err(_) => return Vec::new(),
        };
        let mut out = Vec::new();
        if let Some(arr) = body.get("quotes").and_then(Value::as_array) {
            for q in arr {
                let symbol = q
                    .get("symbol")
                    .and_then(Value::as_str)
                    .unwrap_or("")
                    .to_string();
                if symbol.is_empty() {
                    continue;
                }
                out.push(YahooHit {
                    symbol,
                    short_name: q
                        .get("shortname")
                        .and_then(Value::as_str)
                        .unwrap_or("")
                        .to_string(),
                    long_name: q
                        .get("longname")
                        .and_then(Value::as_str)
                        .unwrap_or("")
                        .to_string(),
                    quote_type: q
                        .get("quoteType")
                        .and_then(Value::as_str)
                        .unwrap_or("")
                        .to_string(),
                });
            }
        }
        out
    }

    // -----------------------------------------------------------------------
    // Quotes, history and FX
    // -----------------------------------------------------------------------

    pub async fn instrument_detail(&self, key: &str) -> AppResult<InstrumentDetail> {
        let instrument = self.resolve_instrument(key).await?;
        let symbol = instrument.symbol.clone().ok_or_else(|| {
            AppError::provider(format!("No price symbol is available for {}.", instrument.name))
        })?;

        let mut warnings = Vec::new();
        let quote = match self.get_quote(&instrument.isin, &symbol, false).await {
            Ok(q) => Some(q),
            Err(e) => {
                warnings.push(e.message);
                None
            }
        };
        let history = match self.get_history(&symbol, &instrument.currency.clone().unwrap_or_default(), "1y").await {
            Ok(h) => Some(h),
            Err(e) => {
                warnings.push(e.message);
                None
            }
        };
        Ok(InstrumentDetail {
            instrument,
            quote,
            history,
            warnings,
        })
    }

    pub async fn get_quote(&self, isin: &str, symbol: &str, force: bool) -> AppResult<Quote> {
        let cached = self.kv_get("quote_cache", "isin", isin);
        if !force {
            if let Some((payload, updated)) = &cached {
                if is_fresh(updated, TTL_QUOTE) {
                    if let Ok(q) = serde_json::from_str::<Quote>(payload) {
                        return Ok(q);
                    }
                }
            }
        }

        let params = [("range", "5d"), ("interval", "1d")];
        let fetched = async {
            let json = self.yahoo_chart(symbol, &params).await?;
            let mut quote = chart_to_quote(symbol, &json)?;
            if let Ok(rate) = self.fx_latest(&quote.currency).await {
                quote.fx_rate = Some(rate);
                quote.price_eur = Some(quote.price * rate);
            }
            Ok::<Quote, AppError>(quote)
        }
        .await;

        match fetched {
            Ok(quote) => {
                let _ = self.kv_put(
                    "quote_cache",
                    "isin",
                    isin,
                    &serde_json::to_string(&quote)?,
                );
                Ok(quote)
            }
            Err(e) => {
                if let Some((payload, _)) = cached {
                    if let Ok(mut q) = serde_json::from_str::<Quote>(&payload) {
                        q.stale = true;
                        return Ok(q);
                    }
                }
                Err(e)
            }
        }
    }

    pub async fn get_history(&self, symbol: &str, _currency: &str, range: &str) -> AppResult<History> {
        let (yahoo_range, interval) = match range {
            "1mo" => ("1mo", "1d"),
            "3mo" => ("3mo", "1d"),
            "6mo" => ("6mo", "1d"),
            "1y" => ("1y", "1d"),
            "3y" => ("3y", "1d"),
            "5y" => ("5y", "1d"),
            "10y" => ("10y", "1wk"),
            "max" => ("max", "1wk"),
            _ => ("1y", "1d"),
        };
        let label = match range {
            "1mo" | "3mo" | "6mo" | "1y" | "3y" | "5y" | "10y" | "max" => range,
            _ => "1y",
        };
        let cache_key = format!("range:{symbol}:{label}");
        let cached = self.kv_get("history_cache", "cache_key", &cache_key);
        if let Some((payload, updated)) = &cached {
            if is_fresh(updated, TTL_HISTORY) {
                if let Ok(h) = serde_json::from_str::<History>(payload) {
                    return Ok(h);
                }
            }
        }

        let params = [
            ("range", yahoo_range),
            ("interval", interval),
            ("events", "div,split"),
            ("includeAdjustedClose", "true"),
        ];
        let fetched = async {
            let json = self.yahoo_chart(symbol, &params).await?;
            chart_to_history(symbol, &json, label)
        }
        .await;

        match fetched {
            Ok(history) => {
                let _ = self.kv_put(
                    "history_cache",
                    "cache_key",
                    &cache_key,
                    &serde_json::to_string(&history)?,
                );
                Ok(history)
            }
            Err(e) => {
                if let Some((payload, _)) = cached {
                    if let Ok(mut h) = serde_json::from_str::<History>(&payload) {
                        h.stale = true;
                        return Ok(h);
                    }
                }
                Err(e)
            }
        }
    }

    /// Daily adjusted closes for a custom date range. Used by the backtester.
    pub async fn get_history_period(
        &self,
        symbol: &str,
        start: NaiveDate,
        end: NaiveDate,
    ) -> AppResult<History> {
        let p1 = start
            .and_hms_opt(0, 0, 0)
            .unwrap()
            .and_utc()
            .timestamp();
        // period2 is exclusive; add one day so that `end` is included.
        let p2 = (end + chrono::Days::new(1))
            .and_hms_opt(0, 0, 0)
            .unwrap()
            .and_utc()
            .timestamp();
        let cache_key = format!("period:{symbol}:{start}:{end}");
        let cached = self.kv_get("history_cache", "cache_key", &cache_key);
        if let Some((payload, updated)) = &cached {
            if is_fresh(updated, TTL_BACKTEST_HISTORY) {
                if let Ok(h) = serde_json::from_str::<History>(payload) {
                    return Ok(h);
                }
            }
        }
        let p1s = p1.to_string();
        let p2s = p2.to_string();
        let params = [
            ("period1", p1s.as_str()),
            ("period2", p2s.as_str()),
            ("interval", "1d"),
            ("events", "div,split"),
            ("includeAdjustedClose", "true"),
        ];
        let fetched = async {
            let json = self.yahoo_chart(symbol, &params).await?;
            let mut history = chart_to_history(symbol, &json, "custom")?;
            // Keep only points inside the requested window.
            history.points.retain(|p| {
                NaiveDate::parse_from_str(&p.date, "%Y-%m-%d")
                    .map(|d| d >= start && d <= end)
                    .unwrap_or(false)
            });
            if history.points.is_empty() {
                return Err(AppError::provider(format!(
                    "No price history for {symbol} between {start} and {end}."
                )));
            }
            Ok::<History, AppError>(history)
        }
        .await;

        match fetched {
            Ok(history) => {
                let _ = self.kv_put(
                    "history_cache",
                    "cache_key",
                    &cache_key,
                    &serde_json::to_string(&history)?,
                );
                Ok(history)
            }
            Err(e) => {
                if let Some((payload, _)) = cached {
                    if let Ok(mut h) = serde_json::from_str::<History>(&payload) {
                        h.stale = true;
                        return Ok(h);
                    }
                }
                Err(e)
            }
        }
    }

    /// ECB reference rate: 1 unit of `currency` in EUR.
    // -----------------------------------------------------------------------
    // Fund composition and shareholder data
    // -----------------------------------------------------------------------

    /// Returns cached fund composition (holdings, countries, sectors) and/or
    /// ownership data. Never fails: missing data is represented as `None`.
    pub async fn get_fundamentals(&self, instrument: &Instrument) -> InstrumentFundamentals {
        // Versioned key so older cached payloads without financials are refreshed.
        let cache_key = format!("fundamentals:v8:{}", instrument.isin);
        let cached = self
            .kv_get("fundamentals_cache", "cache_key", &cache_key)
            .and_then(|(payload, updated_at)| {
                serde_json::from_str::<InstrumentFundamentals>(&payload)
                    .ok()
                    .map(|data| (data, updated_at))
            });
        if let Some((data, updated_at)) = &cached {
            if is_fresh(updated_at, TTL_FUNDAMENTALS) {
                return data.clone();
            }
        }

        let fund_like = is_fund_instrument(instrument);
        let mut composition: Option<FundComposition> = None;
        let mut ownership: Option<InstrumentOwnership> = None;
        let mut profile: Option<InstrumentProfile> = None;
        let mut financials: Option<StockFinancials> = None;
        let mut key_figures: Option<StockKeyFigures> = None;
        let mut yearly_returns: Vec<FundWeight> = Vec::new();
        let mut warnings: Vec<String> = Vec::new();

        if fund_like {
            let is_etf = instrument.asset_type.eq_ignore_ascii_case("ETF");
            let symbol = instrument.symbol.clone();
            let justetf_fut = async {
                if is_etf {
                    self.justetf_composition(&instrument.isin).await
                } else {
                    None
                }
            };
            let yahoo_fut = async {
                match symbol.as_deref().filter(|s| !s.is_empty()) {
                    Some(sym) => {
                        self.yahoo_quote_summary(sym, "topHoldings,fundProfile")
                            .await
                    }
                    None => None,
                }
            };
            let extraetf_fut = self.extraetf_composition(&instrument.isin);
            let (justetf, yahoo, extraetf) = tokio::join!(justetf_fut, yahoo_fut, extraetf_fut);
            let yahoo_composition = yahoo
                .as_ref()
                .and_then(parse_yahoo_fund_composition);
            composition = merge_fund_composition(justetf, yahoo_composition, extraetf);
            if composition.is_none() && is_etf {
                warnings.push(
                    "Fund composition is not available from justETF, Yahoo Finance, or extraETF."
                        .into(),
                );
            }
        } else if let Some(symbol) = instrument.symbol.as_deref().filter(|s| !s.is_empty()) {
            let summary_fut = self.yahoo_quote_summary(
                symbol,
                "institutionOwnership,majorHoldersBreakdown,price,assetProfile,defaultKeyStatistics,summaryDetail,financialData",
            );
            let financials_fut = self.yahoo_financials(symbol);
            let yearly_fut = self.yearly_returns_for(symbol);
            let (summary, fin, yearly) = tokio::join!(summary_fut, financials_fut, yearly_fut);
            if let Some(json) = summary {
                profile = parse_yahoo_profile(&json);
                key_figures = parse_yahoo_key_figures(&json);
                if let Some(mut data) = parse_yahoo_ownership(&json) {
                    if data.currency.is_none() {
                        data.currency = instrument
                            .currency
                            .as_deref()
                            .map(str::trim)
                            .filter(|currency| !currency.is_empty())
                            .map(|currency| currency.to_ascii_uppercase());
                    }
                    ownership = Some(data);
                }
            }
            financials = fin;
            yearly_returns = yearly;
        }

        let result = InstrumentFundamentals {
            isin: instrument.isin.clone(),
            asset_type: instrument.asset_type.clone(),
            composition,
            ownership,
            profile,
            financials,
            key_figures,
            yearly_returns,
            warnings,
        };
        let has_data = result.composition.is_some()
            || result.ownership.is_some()
            || result.profile.is_some()
            || result.financials.is_some()
            || result.key_figures.is_some()
            || !result.yearly_returns.is_empty();
        if has_data || cached.is_none() {
            if let Ok(payload) = serde_json::to_string(&result) {
                let _ = self.kv_put("fundamentals_cache", "cache_key", &cache_key, &payload);
            }
        }
        if !has_data {
            if let Some((stale, _)) = cached {
                return stale;
            }
        }
        result
    }

    /// Lightweight sector and industry profile for look-through views.
    /// Cached separately from full fundamentals since it is requested per fund holding.
    pub async fn get_profile(&self, instrument: &Instrument) -> Option<InstrumentProfile> {
        if is_fund_instrument(instrument) {
            return None;
        }
        let symbol = instrument
            .symbol
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())?;
        let cache_key = format!("profile:v1:{}", instrument.isin);
        if let Some((payload, updated_at)) =
            self.kv_get("fundamentals_cache", "cache_key", &cache_key)
        {
            if is_fresh(&updated_at, TTL_FUNDAMENTALS) {
                if let Ok(profile) = serde_json::from_str::<InstrumentProfile>(&payload) {
                    return Some(profile);
                }
            }
        }
        let summary = self.yahoo_quote_summary(symbol, "assetProfile").await?;
        let profile = parse_yahoo_profile(&summary)?;
        if let Ok(payload) = serde_json::to_string(&profile) {
            let _ = self.kv_put("fundamentals_cache", "cache_key", &cache_key, &payload);
        }
        Some(profile)
    }

    async fn justetf_composition(&self, isin: &str) -> Option<FundComposition> {
        let profile_url = format!("{}?isin={}", JUSTETF_PROFILE, isin);
        let resp = self
            .client
            .get(&profile_url)
            .header(
                reqwest::header::ACCEPT,
                "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            )
            .header(reqwest::header::ACCEPT_LANGUAGE, "en-US,en;q=0.9")
            .header(reqwest::header::REFERER, "https://www.justetf.com/en/") 
            .send()
            .await
            .ok()?;
        if !resp.status().is_success() {
            return None;
        }
        let cookies = collect_cookies(&resp);
        let html = resp.text().await.ok()?;
        let mut composition = parse_justetf_html(&html)?;

        let base_url = format!("en/etf-profile.html?isin={}", isin);
        if html.contains("countries-loadMoreCountries") {
            if let Some(xml) = self
                .justetf_ajax(
                    "0-1.0-holdingsSection-countries-loadMoreCountries",
                    isin,
                    &base_url,
                    &cookies,
                )
                .await
            {
                let rows = parse_justetf_table(
                    &xml,
                    "etf-holdings_countries_row",
                    "tl_etf-holdings_countries_value_name",
                    "tl_etf-holdings_countries_value_percentage",
                );
                if !rows.is_empty() {
                    composition.countries = rows;
                }
            }
        }
        if html.contains("sectors-loadMoreSectors") {
            if let Some(xml) = self
                .justetf_ajax(
                    "0-1.0-holdingsSection-sectors-loadMoreSectors",
                    isin,
                    &base_url,
                    &cookies,
                )
                .await
            {
                let rows = parse_justetf_table(
                    &xml,
                    "etf-holdings_sectors_row",
                    "tl_etf-holdings_sectors_value_name",
                    "tl_etf-holdings_sectors_value_percentage",
                );
                if !rows.is_empty() {
                    composition.sectors = rows;
                }
            }
        }
        Some(composition)
    }

    /// Fund list from extraETF (ETFs, ETCs, stock trackers) plus active funds from
    /// finanzfluss plus world stocks, commodities, and crypto from 8MarketCap,
    /// sorted by market cap in EUR. Each source has its own cache, so a failure
    /// in one source does not hide the other lists.
    pub async fn research_assets(&self) -> AppResult<Vec<ResearchAsset>> {
        let (funds_res, active_res, world_res) = tokio::join!(
            self.cached_extraetf_assets(),
            self.cached_finanzfluss_assets(),
            self.cached_eightmarketcap_assets()
        );
        let mut assets = Vec::new();
        let mut errors = Vec::new();
        match funds_res {
            Ok(mut funds) => assets.append(&mut funds),
            Err(e) => errors.push(e.to_string()),
        }
        match active_res {
            Ok(active) => {
                let known: std::collections::HashSet<String> = assets
                    .iter()
                    .map(|asset| asset.isin.to_ascii_uppercase())
                    .collect();
                for asset in active {
                    if !known.contains(&asset.isin.to_ascii_uppercase()) {
                        assets.push(asset);
                    }
                }
            }
            Err(e) => errors.push(e.to_string()),
        }
        match world_res {
            Ok(mut world) => assets.append(&mut world),
            Err(e) => errors.push(e.to_string()),
        }
        if assets.is_empty() {
            return Err(AppError::provider(errors.join(" ")));
        }
        assets.sort_by(|a, b| match (a.market_cap_eur, b.market_cap_eur) {
            (Some(x), Some(y)) => y.partial_cmp(&x).unwrap_or(std::cmp::Ordering::Equal),
            (Some(_), None) => std::cmp::Ordering::Less,
            (None, Some(_)) => std::cmp::Ordering::Greater,
            (None, None) => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
        });
        Ok(assets)
    }

    async fn cached_extraetf_assets(&self) -> AppResult<Vec<ResearchAsset>> {
        // v2 includes index name and tracking difference fields.
        self.cached_asset_source(
            "extraetf-assets:v2",
            Some("extraetf-assets:v1"),
            AssetSource::ExtraEtf,
        )
        .await
    }

    async fn cached_finanzfluss_assets(&self) -> AppResult<Vec<ResearchAsset>> {
        self.cached_asset_source("finanzfluss-funds:v2", None, AssetSource::Finanzfluss)
            .await
    }

    async fn cached_eightmarketcap_assets(&self) -> AppResult<Vec<ResearchAsset>> {
        // v2 adds resolved ISINs for stocks.
        self.cached_asset_source(
            "eightmarketcap-assets:v2",
            Some("eightmarketcap-assets:v1"),
            AssetSource::EightMarketCap,
        )
        .await
    }

    async fn cached_asset_source(
        &self,
        cache_key: &str,
        legacy_key: Option<&str>,
        source: AssetSource,
    ) -> AppResult<Vec<ResearchAsset>> {
        let cached = self.kv_get("search_cache", "cache_key", cache_key);
        if let Some((payload, updated)) = &cached {
            if is_fresh(updated, TTL_RESEARCH_ASSETS) {
                if let Ok(assets) = serde_json::from_str::<Vec<ResearchAsset>>(payload) {
                    return Ok(assets);
                }
            }
        }
        let fetched = match source {
            AssetSource::ExtraEtf => self.fetch_extraetf_universe().await,
            AssetSource::Finanzfluss => self.fetch_finanzfluss_universe().await,
            AssetSource::EightMarketCap => self.fetch_eightmarketcap_universe().await,
        };
        match fetched {
            Ok(assets) => {
                let payload = serde_json::to_string(&assets)?;
                let _ = self.kv_put("search_cache", "cache_key", cache_key, &payload);
                Ok(assets)
            }
            Err(e) => {
                if let Some((payload, _)) = cached {
                    if let Ok(assets) = serde_json::from_str::<Vec<ResearchAsset>>(&payload) {
                        return Ok(assets);
                    }
                }
                if let Some(legacy_key) = legacy_key {
                    if let Some((payload, _)) =
                        self.kv_get("search_cache", "cache_key", legacy_key)
                    {
                        if let Ok(assets) = serde_json::from_str::<Vec<ResearchAsset>>(&payload) {
                            // Keep the old payload as a fallback, but retry the refresh soon.
                            if let Ok(payload) = serde_json::to_string(&assets) {
                                let retry_at = Utc::now()
                                    - chrono::Duration::seconds(TTL_RESEARCH_ASSETS - 900);
                                let _ = self.kv_put_with_updated(
                                    "search_cache",
                                    "cache_key",
                                    cache_key,
                                    &payload,
                                    &retry_at.to_rfc3339(),
                                );
                            }
                            return Ok(assets);
                        }
                    }
                }
                Err(e)
            }
        }
    }

    /// Active mutual funds from the finanzfluss fund search, sorted by fund
    /// volume. The API caps the result at 10,000 funds. ELTIFs are fetched
    /// separately because most are below that volume cutoff.
    async fn fetch_finanzfluss_universe(&self) -> AppResult<Vec<ResearchAsset>> {
        let first = finanzfluss_search(&self.client, 1, None).await;
        let Some(first) = first else {
            return Err(AppError::provider(
                "Could not load active funds from finanzfluss.",
            ));
        };
        let pages = finanzfluss_page_count(&first);
        let mut docs: Vec<Value> = first
            .get("results")
            .and_then(Value::as_array)
            .cloned()
            .unwrap_or_default();
        if pages > 1 {
            let client = self.client.clone();
            let futs: Vec<_> = (2..=pages)
                .map(|page| {
                    let client = client.clone();
                    async move { finanzfluss_search(&client, page, None).await }
                })
                .collect();
            for page in join_all(futs).await.into_iter().flatten() {
                if let Some(results) = page.get("results").and_then(Value::as_array) {
                    docs.extend(results.iter().cloned());
                }
            }
        }
        let mut assets: Vec<ResearchAsset> = docs
            .iter()
            .filter_map(|doc| research_asset_from_finanzfluss_fund(doc, false))
            .collect();
        if assets.is_empty() {
            return Err(AppError::provider(
                "Could not load active funds from finanzfluss.",
            ));
        }
        // ELTIFs: fetch by name search so funds below the top-10,000 volume
        // cutoff are included, and re-label ELTIFs already in the fund list.
        let mut eltif_docs: Vec<Value> = Vec::new();
        if let Some(eltif_first) =
            finanzfluss_search(&self.client, 1, Some(FINANZFLUSS_ELTIF_QUERY)).await
        {
            eltif_docs.extend(
                eltif_first
                    .get("results")
                    .and_then(Value::as_array)
                    .cloned()
                    .unwrap_or_default(),
            );
            let eltif_pages = finanzfluss_page_count(&eltif_first);
            if eltif_pages > 1 {
                let client = self.client.clone();
                let futs: Vec<_> = (2..=eltif_pages)
                    .map(|page| {
                        let client = client.clone();
                        async move {
                            finanzfluss_search(&client, page, Some(FINANZFLUSS_ELTIF_QUERY)).await
                        }
                    })
                    .collect();
                for page in join_all(futs).await.into_iter().flatten() {
                    if let Some(results) = page.get("results").and_then(Value::as_array) {
                        eltif_docs.extend(results.iter().cloned());
                    }
                }
            }
        }
        let mut index_by_isin: std::collections::HashMap<String, usize> = assets
            .iter()
            .enumerate()
            .map(|(index, asset)| (asset.isin.to_ascii_uppercase(), index))
            .collect();
        for doc in &eltif_docs {
            let Some(asset) = research_asset_from_finanzfluss_fund(doc, true) else {
                continue;
            };
            let key = asset.isin.to_ascii_uppercase();
            if let Some(&index) = index_by_isin.get(&key) {
                assets[index] = asset;
            } else {
                index_by_isin.insert(key, assets.len());
                assets.push(asset);
            }
        }
        // Convert fund volume to EUR so market caps from different currencies are comparable.
        let mut currencies: Vec<String> = assets
            .iter()
            .filter_map(|asset| asset.currency.clone())
            .collect();
        currencies.sort();
        currencies.dedup();
        let fx_futs = currencies.iter().map(|currency| async move {
            let rate = self.fx_latest(currency).await.ok();
            (currency.clone(), rate)
        });
        let fx_rates: std::collections::HashMap<String, f64> = join_all(fx_futs)
            .await
            .into_iter()
            .filter_map(|(currency, rate)| rate.map(|rate| (currency, rate)))
            .collect();
        for asset in assets.iter_mut() {
            let native = asset.market_cap_eur.take();
            let currency = asset.currency.as_deref().unwrap_or("EUR");
            let rate = if currency.eq_ignore_ascii_case("EUR") {
                Some(1.0)
            } else {
                fx_rates.get(currency).copied()
            };
            asset.market_cap_eur = native
                .zip(rate)
                .map(|(value, rate)| round2(value / 1_000_000.0 * rate));
        }
        Ok(assets)
    }

    async fn fetch_eightmarketcap_universe(&self) -> AppResult<Vec<ResearchAsset>> {
        let page_futs = (1..=EIGHTMARKETCAP_PAGES).map(|page| {
            let client = self.client.clone();
            async move {
                let resp = client
                    .get(EIGHTMARKETCAP)
                    .query(&[("page", page.to_string())])
                    .header("Accept", "text/html")
                    .send()
                    .await
                    .ok()?;
                if !resp.status().is_success() {
                    return None;
                }
                let html = resp.text().await.ok()?;
                Some(parse_eightmarketcap_page(&html))
            }
        });
        let page_results = join_all(page_futs).await;
        let mut by_symbol: std::collections::HashMap<String, ResearchAsset> =
            std::collections::HashMap::new();
        for rows in page_results.into_iter().flatten() {
            for asset in rows {
                by_symbol.entry(asset.isin.clone()).or_insert(asset);
            }
        }
        if by_symbol.is_empty() {
            return Err(AppError::provider(
                "Could not load world assets from 8MarketCap.",
            ));
        }
        let usd_rate = self.fx_latest("USD").await?;
        let mut assets: Vec<ResearchAsset> = by_symbol.into_values().collect();
        for asset in assets.iter_mut() {
            let native_usd_millions = asset.market_cap_eur.take().unwrap_or(0.0);
            asset.market_cap_eur = Some(round2(native_usd_millions * usd_rate));
        }
        self.enrich_stock_isins(&mut assets).await;
        Ok(assets)
    }

    /// 8MarketCap gives only tickers for stocks. Find a matching ISIN through
    /// Onvista, verify it through Yahoo, and cache each result per ticker, so
    /// a universe refresh only looks up tickers that are not cached yet.
    async fn enrich_stock_isins(&self, assets: &mut [ResearchAsset]) {
        let mut jobs: Vec<(usize, String, String)> = Vec::new();
        for (index, asset) in assets.iter_mut().enumerate() {
            if asset.asset_type != "Stock" {
                continue;
            }
            let symbol = asset
                .symbol
                .clone()
                .unwrap_or_else(|| asset.isin.clone());
            let key = stock_isin_cache_key(&symbol);
            if let Some((payload, updated)) = self.kv_get("search_cache", "cache_key", &key) {
                if let Ok(value) = serde_json::from_str::<Option<String>>(&payload) {
                    match value {
                        Some(isin) if is_fresh(&updated, TTL_STOCK_ISIN) => {
                            asset.isin = isin;
                            continue;
                        }
                        None if is_fresh(&updated, TTL_STOCK_ISIN_MISS) => continue,
                        _ => {}
                    }
                }
            }
            jobs.push((index, symbol, asset.name.clone()));
        }
        if jobs.is_empty() {
            return;
        }
        let lookups = jobs.into_iter().map(|(index, symbol, name)| {
            let providers = self.clone();
            async move {
                match providers.find_stock_isin(&symbol, &name).await {
                    StockIsinLookup::Found(isin) => {
                        let payload = serde_json::to_string(&isin).unwrap_or_default();
                        let _ = providers.kv_put(
                            "search_cache",
                            "cache_key",
                            &stock_isin_cache_key(&symbol),
                            &payload,
                        );
                        (index, Some(isin))
                    }
                    StockIsinLookup::Missing => {
                        let _ = providers.kv_put(
                            "search_cache",
                            "cache_key",
                            &stock_isin_cache_key(&symbol),
                            "null",
                        );
                        (index, None)
                    }
                    StockIsinLookup::Failed => (index, None),
                }
            }
        });
        let results = futures::stream::iter(lookups)
            .buffer_unordered(STOCK_ISIN_CONCURRENCY)
            .collect::<Vec<_>>()
            .await;
        for (index, isin) in results {
            if let Some(isin) = isin {
                assets[index].isin = isin;
            }
        }
    }

    async fn find_stock_isin(&self, symbol: &str, name: &str) -> StockIsinLookup {
        let mut candidates: Vec<(f64, String)> = Vec::new();
        for query in stock_isin_queries(name) {
            match self.onvista_search(&query, 10).await {
                Ok(hits) => {
                    candidates = stock_isin_candidates(name, &hits);
                    if !candidates.is_empty() {
                        break;
                    }
                }
                Err(_) => return StockIsinLookup::Failed,
            }
        }
        for (_, isin) in candidates.into_iter().take(3) {
            if self.isin_matches_stock(symbol, name, &isin).await {
                return StockIsinLookup::Found(isin);
            }
        }
        StockIsinLookup::Missing
    }

    async fn isin_matches_stock(&self, symbol: &str, name: &str, isin: &str) -> bool {
        let target = symbol.trim().to_ascii_uppercase();
        let target_base = target.split('.').next().unwrap_or("").to_string();
        let target_tokens = stock_name_tokens(name);
        for hit in self.yahoo_search(isin, 5).await {
            if !hit.quote_type.eq_ignore_ascii_case("EQUITY") {
                continue;
            }
            let hit_symbol = hit.symbol.trim().to_ascii_uppercase();
            if hit_symbol.is_empty() {
                continue;
            }
            if hit_symbol == target {
                return true;
            }
            // Same ticker on another listing, for example NTR.TO for NTR.
            if let Some(base) = hit_symbol.split('.').next() {
                if !base.is_empty()
                    && base == target_base
                    && hit_symbol.contains('.') != target.contains('.')
                {
                    return true;
                }
            }
            // Cross-listed stocks return only the primary listing for an ISIN.
            if target_tokens.len() >= 2 {
                let hit_tokens =
                    stock_name_tokens(&format!("{} {}", hit.short_name, hit.long_name));
                if hit_tokens.len() >= 2 && token_jaccard(&target_tokens, &hit_tokens) >= 0.5 {
                    return true;
                }
            }
        }
        false
    }

    async fn fetch_extraetf_universe(&self) -> AppResult<Vec<ResearchAsset>> {
        let classes = [
            ("2", "Equities"),
            ("3", "Bonds"),
            ("4", "Commodities"),
            ("1240", "Crypto"),
            ("9", "Multi-asset"),
            ("5", "Money market"),
            ("1160", "Real estate"),
        ];
        let mut class_futs = Vec::new();
        for (id, label) in classes {
            let client = self.client.clone();
            class_futs.push(async move {
                let docs = extraetf_search(&client, &[("asset_class", id)]).await?;
                Some(
                    docs.iter()
                        .filter_map(|doc| research_asset_from_doc(doc, label))
                        .collect::<Vec<_>>(),
                )
            });
        }
        let product_types = [("etc", "ETC"), ("stock_tracker", "Stock Tracker")];
        let mut type_futs = Vec::new();
        for (product, label) in product_types {
            let client = self.client.clone();
            type_futs.push(async move {
                let docs = extraetf_search(&client, &[("product_type", product)]).await?;
                let isins: Vec<String> = docs
                    .iter()
                    .filter_map(|doc| doc.get("isin").and_then(Value::as_str))
                    .map(|isin| isin.trim().to_ascii_uppercase())
                    .filter(|isin| !isin.is_empty())
                    .collect();
                Some((label.to_string(), isins))
            });
        }
        let (class_results, type_results) = tokio::join!(join_all(class_futs), join_all(type_futs));
        let mut assets_by_isin: std::collections::HashMap<String, ResearchAsset> =
            std::collections::HashMap::new();
        for set in class_results.into_iter().flatten() {
            for asset in set {
                assets_by_isin.entry(asset.isin.clone()).or_insert(asset);
            }
        }
        if assets_by_isin.is_empty() {
            return Err(AppError::provider(
                "Could not load the asset list from extraETF.",
            ));
        }
        for (label, isins) in type_results.into_iter().flatten() {
            for isin in isins {
                if let Some(asset) = assets_by_isin.get_mut(&isin) {
                    asset.asset_type = label.clone();
                    asset.fund_style = Some("none".to_string());
                }
            }
        }
        let mut assets: Vec<ResearchAsset> = assets_by_isin.into_values().collect();

        // Convert fund volume to EUR so market caps from different currencies are comparable.
        let mut currencies: Vec<String> = assets
            .iter()
            .filter_map(|asset| asset.currency.clone())
            .collect();
        currencies.sort();
        currencies.dedup();
        let fx_futs = currencies.iter().map(|currency| async move {
            let rate = self.fx_latest(currency).await.ok();
            (currency.clone(), rate)
        });
        let fx_rates: std::collections::HashMap<String, f64> = join_all(fx_futs)
            .await
            .into_iter()
            .filter_map(|(currency, rate)| rate.map(|rate| (currency, rate)))
            .collect();
        for asset in assets.iter_mut() {
            let native = asset.market_cap_eur.take();
            let currency = asset.currency.as_deref().unwrap_or("EUR");
            let rate = if currency.eq_ignore_ascii_case("EUR") {
                Some(1.0)
            } else {
                fx_rates.get(currency).copied()
            };
            asset.market_cap_eur = native
                .zip(rate)
                .map(|(value, rate)| round2(value * rate));
        }
        assets.sort_by(|a, b| match (a.market_cap_eur, b.market_cap_eur) {
            (Some(x), Some(y)) => y.partial_cmp(&x).unwrap_or(std::cmp::Ordering::Equal),
            (Some(_), None) => std::cmp::Ordering::Less,
            (None, Some(_)) => std::cmp::Ordering::Greater,
            (None, None) => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
        });
        Ok(assets)
    }

    async fn extraetf_composition(&self, isin: &str) -> Option<FundComposition> {
        let url = format!("{}/{}", EXTRAETF_PROFILE, isin);
        let resp = self
            .client
            .get(&url)
            .header(
                reqwest::header::ACCEPT,
                "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            )
            .header(reqwest::header::ACCEPT_LANGUAGE, "en-US,en;q=0.9")
            .send()
            .await
            .ok()?;
        if !resp.status().is_success() {
            return None;
        }
        let html = resp.text().await.ok()?;
        parse_extraetf_html(&html, isin)
    }

    async fn justetf_ajax(
        &self,
        component: &str,
        isin: &str,
        base_url: &str,
        cookies: &str,
    ) -> Option<String> {
        let url = format!(
            "{}?{}&isin={}&_wicket=1",
            JUSTETF_PROFILE, component, isin
        );
        let mut req = self
            .client
            .get(&url)
            .header(reqwest::header::ACCEPT, "application/xml, text/xml, */*")
            .header("Wicket-Ajax", "true")
            .header("Wicket-Ajax-BaseURL", base_url)
            .header("X-Requested-With", "XMLHttpRequest")
            .header(
                reqwest::header::REFERER,
                format!("{}?isin={}", JUSTETF_PROFILE, isin),
            );
        if !cookies.is_empty() {
            req = req.header(reqwest::header::COOKIE, cookies);
        }
        let resp = req.send().await.ok()?;
        if !resp.status().is_success() {
            return None;
        }
        resp.text().await.ok()
    }

    /// Yahoo quoteSummary requires both a guest cookie and a matching crumb.
    async fn yahoo_quote_summary(&self, symbol: &str, modules: &str) -> Option<Value> {
        for attempt in 0..2 {
            let (cookie, crumb) = self.yahoo_crumb().await?;
            let mut url = Url::parse(YAHOO_QUOTE_SUMMARY).ok()?;
            url.path_segments_mut().ok()?.push(symbol);
            url.query_pairs_mut()
                .append_pair("modules", modules)
                .append_pair("crumb", &crumb);
            let resp = self
                .client
                .get(url)
                .header(reqwest::header::ACCEPT, "application/json, text/plain, */*")
                .header(reqwest::header::COOKIE, cookie)
                .header(reqwest::header::REFERER, "https://finance.yahoo.com/")
                .send()
                .await
                .ok()?;
            let status = resp.status();
            if (status.as_u16() == 401 || status.as_u16() == 403) && attempt == 0 {
                continue;
            }
            if !status.is_success() {
                return None;
            }
            let json: Value = resp.json().await.ok()?;
            let first = json
                .get("quoteSummary")
                .and_then(|summary| summary.get("result"))
                .and_then(Value::as_array)
                .and_then(|items| items.first())?;
            return Some(first.clone());
        }
        None
    }

    /// Annual income statement and balance sheet line items for a stock.
    async fn yahoo_financials(&self, symbol: &str) -> Option<StockFinancials> {
        let end = Utc::now().date_naive();
        let start = NaiveDate::from_ymd_opt(2000, 1, 1)?;
        let period1 = start.and_hms_opt(0, 0, 0)?.and_utc().timestamp().to_string();
        let period2 = (end + chrono::Days::new(1))
            .and_hms_opt(0, 0, 0)?
            .and_utc()
            .timestamp()
            .to_string();
        let mut url = Url::parse(YAHOO_FUNDAMENTALS_TS).ok()?;
        url.path_segments_mut().ok()?.push(symbol);
        url.query_pairs_mut()
            .append_pair("symbol", symbol)
            .append_pair("type", YAHOO_FINANCIAL_TYPES)
            .append_pair("period1", &period1)
            .append_pair("period2", &period2)
            .append_pair("merge", "false");
        let resp = self
            .client
            .get(url)
            .header(reqwest::header::ACCEPT, "application/json, text/plain, */*")
            .header(reqwest::header::REFERER, "https://finance.yahoo.com/")
            .send()
            .await
            .ok()?;
        if !resp.status().is_success() {
            return None;
        }
        let json: Value = resp.json().await.ok()?;
        parse_yahoo_financials(&json)
    }

    /// Calendar-year returns in EUR from adjusted closes, for stocks and other
    /// assets without fund return data. Returns the last 12 years, oldest first.
    async fn yearly_returns_for(&self, symbol: &str) -> Vec<FundWeight> {
        let end = Utc::now().date_naive();
        let start = end
            .checked_sub_months(chrono::Months::new(12 * 12))
            .unwrap_or_else(|| NaiveDate::from_ymd_opt(2000, 1, 1).unwrap_or(end));
        let history = match self.get_history_period(symbol, start, end).await {
            Ok(history) => history,
            Err(_) => return Vec::new(),
        };
        let currency = history.currency.trim().to_ascii_uppercase();
        let rates: Vec<(NaiveDate, f64)> = if currency.is_empty() || currency == "EUR" {
            Vec::new()
        } else {
            match self.fx_history(&currency, start, end).await {
                Ok(rates) => rates,
                Err(_) => return Vec::new(),
            }
        };
        let mut by_year: std::collections::BTreeMap<i32, (f64, f64)> =
            std::collections::BTreeMap::new();
        for point in &history.points {
            let Ok(date) = NaiveDate::parse_from_str(&point.date, "%Y-%m-%d") else {
                continue;
            };
            if !point.close.is_finite() || point.close <= 0.0 {
                continue;
            }
            let rate = if rates.is_empty() {
                1.0
            } else {
                let idx = rates.partition_point(|(fd, _)| *fd <= date);
                if idx == 0 {
                    rates.first().map(|(_, r)| *r).unwrap_or(1.0)
                } else {
                    rates[idx - 1].1
                }
            };
            let value = point.close * rate;
            if !value.is_finite() || value <= 0.0 {
                continue;
            }
            by_year
                .entry(date.year())
                .and_modify(|entry| entry.1 = value)
                .or_insert((value, value));
        }
        let mut out = Vec::new();
        let mut prev_close: Option<f64> = None;
        for (year, (_first, last)) in by_year {
            if let Some(prev) = prev_close {
                if prev > 0.0 {
                    let pct = (last / prev - 1.0) * 100.0;
                    if pct.is_finite() {
                        out.push(FundWeight {
                            name: year.to_string(),
                            weight_percent: round2(pct),
                        });
                    }
                }
            }
            prev_close = Some(last);
        }
        out
    }

    async fn yahoo_crumb(&self) -> Option<(String, String)> {
        let resp = self
            .guest_client
            .get("https://fc.yahoo.com/")
            .header(reqwest::header::ACCEPT, "text/html,application/xhtml+xml,*/*;q=0.8")
            .send()
            .await
            .ok()?;
        let cookie = collect_cookies(&resp);
        if cookie.is_empty() {
            return None;
        }
        let resp = self
            .client
            .get("https://query1.finance.yahoo.com/v1/test/getcrumb")
            .header(reqwest::header::ACCEPT, "*/*")
            .header(reqwest::header::COOKIE, cookie.clone())
            .send()
            .await
            .ok()?;
        if !resp.status().is_success() {
            return None;
        }
        let crumb = resp.text().await.ok()?.trim().to_string();
        if crumb.is_empty() || crumb.contains('<') || crumb.contains(' ') {
            return None;
        }
        Some((cookie, crumb))
    }

    pub async fn fx_latest(&self, currency: &str) -> AppResult<f64> {
        let raw = currency.trim();
        if raw.eq_ignore_ascii_case("EUR") || raw.is_empty() {
            return Ok(1.0);
        }
        let (base, divisor) = fx_base(raw);
        let cache_key = format!("latest:{raw}");
        let cached = self.kv_get("fx_cache", "cache_key", &cache_key);
        if let Some((payload, updated)) = &cached {
            if is_fresh(updated, TTL_FX) {
                if let Ok(v) = serde_json::from_str::<Value>(payload) {
                    if let Some(rate) = v.get("rate").and_then(Value::as_f64) {
                        return Ok(rate);
                    }
                }
            }
        }

        let fetched = async {
            let url = format!("{FRANKFURTER}/latest");
            let resp = self
                .client
                .get(url)
                .query(&[("base", base.as_str()), ("symbols", "EUR")])
                .header("Accept", "application/json")
                .send()
                .await
                .map_err(|e| AppError::provider(format!("ECB FX request failed: {e}")))?;
            if !resp.status().is_success() {
                return Err(AppError::provider(format!(
                    "ECB FX provider does not support {raw} (HTTP {}).",
                    resp.status().as_u16()
                )));
            }
            let body: Value = resp
                .json()
                .await
                .map_err(|e| AppError::provider(format!("ECB FX response was invalid: {e}")))?;
            body.pointer("/rates/EUR")
                .and_then(Value::as_f64)
                .map(|r| r / divisor)
                .ok_or_else(|| AppError::provider(format!("No EUR rate found for {raw}.")))
        }
        .await;

        match fetched {
            Ok(rate) => {
                let _ = self.kv_put(
                    "fx_cache",
                    "cache_key",
                    &cache_key,
                    &json!({ "rate": rate }).to_string(),
                );
                Ok(rate)
            }
            Err(e) => {
                if let Some((payload, _)) = cached {
                    if let Some(rate) = serde_json::from_str::<Value>(&payload)
                        .ok()
                        .and_then(|v| v.get("rate").and_then(Value::as_f64))
                    {
                        return Ok(rate);
                    }
                }
                Err(e)
            }
        }
    }

    /// Daily ECB reference rates for 1 unit of `currency` in EUR.
    /// Returns an empty vector for EUR.
    pub async fn fx_history(
        &self,
        currency: &str,
        start: NaiveDate,
        end: NaiveDate,
    ) -> AppResult<Vec<(NaiveDate, f64)>> {
        let raw = currency.trim();
        if raw.eq_ignore_ascii_case("EUR") || raw.is_empty() {
            return Ok(Vec::new());
        }
        let (base, divisor) = fx_base(raw);
        let cache_key = format!("hist:{raw}:{start}:{end}");
        let cached = self.kv_get("fx_cache", "cache_key", &cache_key);
        if let Some((payload, updated)) = &cached {
            if is_fresh(updated, TTL_FX) {
                if let Ok(points) = serde_json::from_str::<Vec<(String, f64)>>(payload) {
                    return Ok(points
                        .into_iter()
                        .filter_map(|(d, r)| {
                            NaiveDate::parse_from_str(&d, "%Y-%m-%d").ok().map(|d| (d, r))
                        })
                        .collect());
                }
            }
        }

        let fetched = async {
            let url = format!("{FRANKFURTER}/{start}..{end}");
            let resp = self
                .client
                .get(url)
                .query(&[("base", base.as_str()), ("symbols", "EUR")])
                .header("Accept", "application/json")
                .send()
                .await
                .map_err(|e| AppError::provider(format!("ECB FX history request failed: {e}")))?;
            if !resp.status().is_success() {
                return Err(AppError::provider(format!(
                    "ECB FX history is not available for {raw} (HTTP {}).",
                    resp.status().as_u16()
                )));
            }
            let body: Value = resp
                .json()
                .await
                .map_err(|e| AppError::provider(format!("ECB FX history response was invalid: {e}")))?;
            let rates = body
                .get("rates")
                .and_then(Value::as_object)
                .ok_or_else(|| AppError::provider("ECB FX history response has no rates."))?;
            let mut out: Vec<(NaiveDate, f64)> = Vec::new();
            for (date, obj) in rates {
                if let (Ok(d), Some(rate)) = (
                    NaiveDate::parse_from_str(date, "%Y-%m-%d"),
                    obj.get("EUR").and_then(Value::as_f64),
                ) {
                    out.push((d, rate / divisor));
                }
            }
            out.sort_by_key(|(d, _)| *d);
            if out.is_empty() {
                return Err(AppError::provider(format!(
                    "No ECB FX history found for {raw} between {start} and {end}."
                )));
            }
            Ok::<Vec<(NaiveDate, f64)>, AppError>(out)
        }
        .await;

        match fetched {
            Ok(points) => {
                let payload: Vec<(String, f64)> = points
                    .iter()
                    .map(|(d, r)| (d.format("%Y-%m-%d").to_string(), *r))
                    .collect();
                let _ = self.kv_put(
                    "fx_cache",
                    "cache_key",
                    &cache_key,
                    &serde_json::to_string(&payload)?,
                );
                Ok(points)
            }
            Err(e) => {
                if let Some((payload, _)) = cached {
                    if let Ok(points) = serde_json::from_str::<Vec<(String, f64)>>(&payload) {
                        return Ok(points
                            .into_iter()
                            .filter_map(|(d, r)| {
                                NaiveDate::parse_from_str(&d, "%Y-%m-%d").ok().map(|d| (d, r))
                            })
                            .collect());
                    }
                }
                Err(e)
            }
        }
    }

    // -----------------------------------------------------------------------
    // HTTP helpers and cache
    // -----------------------------------------------------------------------

    async fn yahoo_chart(&self, symbol: &str, params: &[(&str, &str)]) -> AppResult<Value> {
        let mut last_err = String::from("no response");
        for host in ["query1.finance.yahoo.com", "query2.finance.yahoo.com"] {
            let mut url = Url::parse(&format!("https://{host}/v8/finance/chart"))
                .map_err(|e| AppError::internal(format!("URL error: {e}")))?;
            {
                let mut segs = url
                    .path_segments_mut()
                    .map_err(|_| AppError::internal("URL path error"))?;
                segs.push(symbol);
            }
            url.query_pairs_mut().extend_pairs(params);
            let url_display = url.to_string();
            match self
                .client
                .get(url)
                .header("Accept", "application/json")
                .send()
                .await
            {
                Ok(resp) => {
                    let status = resp.status();
                    if status.is_success() {
                        match resp.json::<Value>().await {
                            Ok(json) => {
                                if let Some(err) = json.pointer("/chart/error") {
                                    if !err.is_null() {
                                        last_err = format!(
                                            "Yahoo error: {}",
                                            err.get("description")
                                                .and_then(Value::as_str)
                                                .unwrap_or("unknown error")
                                        );
                                        continue;
                                    }
                                }
                                if json.pointer("/chart/result/0").is_some() {
                                    return Ok(json);
                                }
                                last_err = "empty chart result".to_string();
                            }
                            Err(e) => last_err = format!("invalid JSON: {e}"),
                        }
                    } else {
                        let body = resp.text().await.unwrap_or_default();
                        let snippet: String = body.chars().take(160).collect();
                        last_err = format!(
                            "HTTP {} at {} ({})",
                            status.as_u16(),
                            url_display,
                            snippet.trim().replace('\n', " ")
                        );
                        if status.as_u16() != 429 && !status.is_server_error() {
                            break;
                        }
                    }
                }
                Err(e) => last_err = e.to_string(),
            }
        }
        Err(AppError::provider(format!(
            "Yahoo Finance request failed for {symbol} ({last_err})."
        )))
    }

    fn load_instrument(&self, key: &str) -> Option<Instrument> {
        let conn = self.db.lock().ok()?;
        let mut stmt = conn
            .prepare(
                "SELECT isin, wkn, name, asset_type, yahoo_symbol, exchange, currency, figi,
                        listings_count, market_sector, security_type, providers, updated_at
                 FROM instruments
                 WHERE isin = ?1 OR UPPER(wkn) = ?1
                 LIMIT 1",
            )
            .ok()?;
        let row = stmt
            .query_row([key], |row| {
                let providers_json: String = row.get(11)?;
                let providers: Vec<String> =
                    serde_json::from_str(&providers_json).unwrap_or_default();
                Ok(Instrument {
                    isin: row.get(0)?,
                    wkn: row.get(1)?,
                    name: row.get(2)?,
                    asset_type: row.get(3)?,
                    symbol: row.get(4)?,
                    exchange: row.get(5)?,
                    currency: row.get(6)?,
                    figi: row.get(7)?,
                    listings_count: row.get(8)?,
                    market_sector: row.get(9)?,
                    security_type: row.get(10)?,
                    providers,
                    updated_at: Some(row.get(12)?),
                })
            })
            .ok()?;
        Some(row)
    }

    fn save_instrument(&self, instrument: &Instrument) -> AppResult<()> {
        let conn = self.db.lock().map_err(|_| AppError::internal("Database lock failed"))?;
        let providers_json = serde_json::to_string(&instrument.providers)?;
        conn.execute(
            "INSERT INTO instruments(isin, wkn, name, asset_type, onvista_symbol, yahoo_symbol,
                                     exchange, currency, figi, listings_count, market_sector,
                                     security_type, providers, updated_at)
             VALUES(?1, ?2, ?3, ?4, NULL, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)
             ON CONFLICT(isin) DO UPDATE SET
                wkn = excluded.wkn,
                name = excluded.name,
                asset_type = excluded.asset_type,
                yahoo_symbol = excluded.yahoo_symbol,
                exchange = excluded.exchange,
                currency = excluded.currency,
                figi = excluded.figi,
                listings_count = excluded.listings_count,
                market_sector = excluded.market_sector,
                security_type = excluded.security_type,
                providers = excluded.providers,
                updated_at = excluded.updated_at",
            rusqlite::params![
                instrument.isin,
                instrument.wkn,
                instrument.name,
                instrument.asset_type,
                instrument.symbol,
                instrument.exchange,
                instrument.currency,
                instrument.figi,
                instrument.listings_count,
                instrument.market_sector,
                instrument.security_type,
                providers_json,
                Utc::now().to_rfc3339(),
            ],
        )?;
        Ok(())
    }

    fn kv_get(&self, table: &str, key_col: &str, key: &str) -> Option<(String, String)> {
        let conn = self.db.lock().ok()?;
        let sql = format!(
            "SELECT payload, updated_at FROM {table} WHERE {key_col} = ?1 LIMIT 1"
        );
        conn.query_row(&sql, [key], |row| Ok((row.get(0)?, row.get(1)?)))
            .ok()
    }

    fn kv_put(&self, table: &str, key_col: &str, key: &str, payload: &str) -> AppResult<()> {
        self.kv_put_with_updated(table, key_col, key, payload, &Utc::now().to_rfc3339())
    }

    fn kv_put_with_updated(
        &self,
        table: &str,
        key_col: &str,
        key: &str,
        payload: &str,
        updated_at: &str,
    ) -> AppResult<()> {
        let conn = self.db.lock().map_err(|_| AppError::internal("Database lock failed"))?;
        let sql = format!(
            "INSERT INTO {table}({key_col}, payload, updated_at) VALUES(?1, ?2, ?3)
             ON CONFLICT({key_col}) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at"
        );
        conn.execute(&sql, rusqlite::params![key, payload, updated_at])?;
        Ok(())
    }

    // -----------------------------------------------------------------------
    // Inflation series (VPI, HVPI)
    // -----------------------------------------------------------------------

    pub async fn get_inflation(&self, id: &str) -> AppResult<InflationSeries> {
        let def = inflation_definition(id).ok_or_else(|| {
            AppError::bad_request(format!("Unknown inflation series “{id}”."))
        })?;
        let cache_key = format!("inflation:{id}");
        let cached = self.kv_get("fx_cache", "cache_key", &cache_key);
        if let Some((payload, updated)) = &cached {
            if is_fresh(updated, TTL_INFLATION) {
                if let Ok(points) = serde_json::from_str::<Vec<InflationPoint>>(payload) {
                    return Ok(InflationSeries {
                        id: def.id.to_string(),
                        label: def.label.to_string(),
                        source: def.source.to_string(),
                        points,
                    });
                }
            }
        }

        let fetched = match def.source {
            "Destatis" => self.fetch_vpi_destatis().await,
            _ => self.fetch_hvpi_eurostat(def.id).await,
        };

        match fetched {
            Ok(points) => {
                let _ = self.kv_put(
                    "fx_cache",
                    "cache_key",
                    &cache_key,
                    &serde_json::to_string(&points)?,
                );
                Ok(InflationSeries {
                    id: def.id.to_string(),
                    label: def.label.to_string(),
                    source: def.source.to_string(),
                    points,
                })
            }
            Err(e) => {
                if let Some((payload, _)) = cached {
                    if let Ok(points) = serde_json::from_str::<Vec<InflationPoint>>(&payload) {
                        return Ok(InflationSeries {
                            id: def.id.to_string(),
                            label: def.label.to_string(),
                            source: def.source.to_string(),
                            points,
                        });
                    }
                }
                Err(e)
            }
        }
    }

    async fn fetch_hvpi_eurostat(&self, id: &str) -> AppResult<Vec<InflationPoint>> {
        let geo = eurostat_geo(id)
            .ok_or_else(|| AppError::bad_request(format!("Unknown inflation series “{id}”.")))?;
        let resp = self
            .client
            .get("https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_hicp_midx")
            .query(&[
                ("geo", geo),
                ("coicop", "CP00"),
                ("unit", "I15"),
                ("format", "JSON"),
                ("lang", "EN"),
            ])
            .header("Accept", "application/json")
            .send()
            .await
            .map_err(|e| AppError::provider(format!("Eurostat request failed: {e}")))?;
        if !resp.status().is_success() {
            return Err(AppError::provider(format!(
                "Eurostat HICP is not available (HTTP {}).",
                resp.status().as_u16()
            )));
        }
        let body: Value = resp
            .json()
            .await
            .map_err(|e| AppError::provider(format!("Eurostat response was invalid: {e}")))?;
        let times = body
            .pointer("/dimension/time/category/index")
            .and_then(Value::as_object)
            .ok_or_else(|| AppError::provider("Eurostat response has no time dimension."))?;
        let values = body.get("value").and_then(Value::as_object);
        // Values can be an object keyed by the flat index or a plain list.
        let value_at = |idx: usize| -> Option<f64> {
            match &body.get("value") {
                Some(Value::Array(arr)) => arr.get(idx).and_then(Value::as_f64),
                _ => values
                    .and_then(|m| m.get(&idx.to_string()))
                    .and_then(Value::as_f64),
            }
        };
        let mut points: Vec<InflationPoint> = Vec::new();
        for (month, idx) in times {
            let Some(i) = idx.as_u64().map(|v| v as usize) else { continue };
            if let Some(v) = value_at(i) {
                if v > 0.0 {
                    points.push(InflationPoint {
                        month: month.clone(),
                        value: v,
                    });
                }
            }
        }
        points.sort_by(|a, b| a.month.cmp(&b.month));
        if points.is_empty() {
            return Err(AppError::provider(
                "Eurostat returned no HICP data for this series.",
            ));
        }
        Ok(points)
    }

    async fn fetch_vpi_destatis(&self) -> AppResult<Vec<InflationPoint>> {
        let resp = self
            .client
            .get("https://genesis.destatis.de/genesis/api/rest/tables/61111-0002/data")
            .query(&[("format", "json"), ("language", "de")])
            .header("Accept", "application/json")
            .send()
            .await
            .map_err(|e| AppError::provider(format!("Destatis request failed: {e}")))?;
        if !resp.status().is_success() {
            return Err(AppError::provider(format!(
                "Destatis VPI is not available (HTTP {}).",
                resp.status().as_u16()
            )));
        }
        let body: Value = resp
            .json()
            .await
            .map_err(|e| AppError::provider(format!("Destatis response was invalid: {e}")))?;
        let ds = body
            .pointer("/data/0")
            .ok_or_else(|| AppError::provider("Destatis response has no data set."))?;
        let ids: Vec<String> = ds
            .get("id")
            .and_then(Value::as_array)
            .map(|a| {
                a.iter()
                    .filter_map(Value::as_str)
                    .map(|s| s.to_string())
                    .collect()
            })
            .unwrap_or_default();
        let sizes: Vec<usize> = ds
            .get("size")
            .and_then(Value::as_array)
            .map(|a| {
                a.iter()
                    .filter_map(|v| v.as_u64())
                    .map(|v| v as usize)
                    .collect()
            })
            .unwrap_or_default();
        let values: Vec<f64> = ds
            .get("value")
            .and_then(Value::as_array)
            .map(|a| {
                a.iter()
                    .map(|v| v.as_f64().unwrap_or(0.0))
                    .collect()
            })
            .unwrap_or_default();
        if ids.is_empty() || sizes.len() != ids.len() || values.is_empty() {
            return Err(AppError::provider("Destatis response is incomplete."));
        }
        let dim_index = |name: &str| ids.iter().position(|i| i == name);
        let (Some(content_pos), Some(monat_pos), Some(jahr_pos)) =
            (dim_index("content"), dim_index("MONAT"), dim_index("JAHR"))
        else {
            return Err(AppError::provider(
                "Destatis response has an unexpected layout.",
            ));
        };
        // Strides for row-major flattening (last dimension is the fastest).
        let stride = |pos: usize| -> usize { sizes[pos + 1..].iter().product() };
        let content_dim = ds
            .pointer(&format!("/dimension/{}/category/index", ids[content_pos]))
            .and_then(Value::as_object);
        let monat_dim = ds
            .pointer(&format!("/dimension/{}/category/index", ids[monat_pos]))
            .and_then(Value::as_object);
        let jahr_dim = ds
            .pointer(&format!("/dimension/{}/category/index", ids[jahr_pos]))
            .and_then(Value::as_object);
        let (Some(content_dim), Some(monat_dim), Some(jahr_dim)) =
            (content_dim, monat_dim, jahr_dim)
        else {
            return Err(AppError::provider(
                "Destatis response has no category data.",
            ));
        };
        let value_at = |c: usize, m: usize, y: usize| -> Option<f64> {
            let idx = c * stride(content_pos) + m * stride(monat_pos) + y * stride(jahr_pos);
            values.get(idx).copied().filter(|v| *v > 0.0)
        };
        // The index level block is the one with values well above 20 (percent
        // changes stay much smaller). Find it by sampling.
        let mut index_block: Option<usize> = None;
        for c in 0..sizes[content_pos] {
            let sample_max = (0..sizes[monat_pos])
                .flat_map(|m| (0..sizes[jahr_pos]).filter_map(move |y| value_at(c, m, y)))
                .fold(0.0f64, f64::max);
            if sample_max > 50.0 && sample_max < 1000.0 {
                index_block = Some(c);
                break;
            }
        }
        let Some(c) = index_block else {
            return Err(AppError::provider(
                "Destatis response has no index level data.",
            ));
        };
        // Keep the dimension maps in sync with the block found above.
        let _ = content_dim;
        let mut points: Vec<InflationPoint> = Vec::new();
        for (monat_key, m_idx) in monat_dim {
            let Some(m) = m_idx.as_u64().map(|v| v as usize) else { continue };
            let digits: String = monat_key.chars().filter(|c| c.is_ascii_digit()).collect();
            let Ok(month) = digits.parse::<u32>() else { continue };
            if !(1..=12).contains(&month) {
                continue;
            }
            for (jahr_key, y_idx) in jahr_dim {
                let Some(y) = y_idx.as_u64().map(|v| v as usize) else { continue };
                let Ok(year) = jahr_key.parse::<i32>() else { continue };
                if let Some(v) = value_at(c, m, y) {
                    points.push(InflationPoint {
                        month: format!("{year:04}-{month:02}"),
                        value: v,
                    });
                }
            }
        }
        points.sort_by(|a, b| a.month.cmp(&b.month));
        points.dedup_by(|a, b| a.month == b.month);
        if points.is_empty() {
            return Err(AppError::provider("Destatis returned no VPI data."));
        }
        Ok(points)
    }
}

const TTL_INFLATION: i64 = 86_400;

struct InflationDef {
    id: &'static str,
    label: &'static str,
    source: &'static str,
}

const INFLATION_DEFS: &[InflationDef] = &[
    InflationDef { id: "vpi_de", label: "VPI Deutschland", source: "Destatis" },
    InflationDef { id: "hvpi_de", label: "HVPI Deutschland", source: "Eurostat" },
    InflationDef { id: "hvpi_ea", label: "HVPI Euroraum", source: "Eurostat" },
    InflationDef { id: "hvpi_eu", label: "HVPI EU", source: "Eurostat" },
    InflationDef { id: "hvpi_fr", label: "HVPI Frankreich", source: "Eurostat" },
    InflationDef { id: "hvpi_it", label: "HVPI Italien", source: "Eurostat" },
    InflationDef { id: "hvpi_es", label: "HVPI Spanien", source: "Eurostat" },
    InflationDef { id: "hvpi_at", label: "HVPI Österreich", source: "Eurostat" },
    InflationDef { id: "hvpi_nl", label: "HVPI Niederlande", source: "Eurostat" },
    InflationDef { id: "hvpi_ch", label: "HVPI Schweiz", source: "Eurostat" },
];

fn inflation_definition(id: &str) -> Option<&'static InflationDef> {
    let id = id.trim().to_lowercase();
    INFLATION_DEFS.iter().find(|d| d.id == id)
}

fn eurostat_geo(id: &str) -> Option<&'static str> {
    match id {
        "hvpi_de" => Some("DE"),
        "hvpi_ea" => Some("EA20"),
        "hvpi_eu" => Some("EU27_2020"),
        "hvpi_fr" => Some("FR"),
        "hvpi_it" => Some("IT"),
        "hvpi_es" => Some("ES"),
        "hvpi_at" => Some("AT"),
        "hvpi_nl" => Some("NL"),
        "hvpi_ch" => Some("CH"),
        _ => None,
    }
}

pub fn inflation_options() -> Vec<crate::models::InflationOption> {
    INFLATION_DEFS
        .iter()
        .map(|d| crate::models::InflationOption {
            id: d.id.to_string(),
            label: d.label.to_string(),
            source: d.source.to_string(),
        })
        .collect()
}

#[derive(Debug, Clone)]
struct YahooHit {
    symbol: String,
    short_name: String,
    long_name: String,
    quote_type: String,
}

// ---------------------------------------------------------------------------
// Parsing helpers
// ---------------------------------------------------------------------------

fn collect_cookies(resp: &reqwest::Response) -> String {
    resp.headers()
        .get_all(reqwest::header::SET_COOKIE)
        .iter()
        .filter_map(|value| value.to_str().ok())
        .filter_map(|cookie| cookie.split(';').next())
        .map(str::trim)
        .filter(|cookie| !cookie.is_empty())
        .collect::<Vec<_>>()
        .join("; ")
}

fn has_fund_data(composition: &FundComposition) -> bool {
    !composition.holdings.is_empty()
        || !composition.countries.is_empty()
        || !composition.sectors.is_empty()
        || !composition.asset_allocation.is_empty()
        || !composition.annual_returns.is_empty()
        || !composition.yearly_returns.is_empty()
        || composition.bond_stats.is_some()
}

fn is_fund_instrument(instrument: &Instrument) -> bool {
    let asset = instrument.asset_type.to_ascii_lowercase();
    let security = instrument
        .security_type
        .as_deref()
        .unwrap_or("")
        .to_ascii_lowercase();
    asset.contains("etf")
        || asset.contains("fund")
        || security.contains("etf")
        || security.contains("mutual fund")
}

fn merge_fund_composition(
    justetf: Option<FundComposition>,
    yahoo: Option<FundComposition>,
    extraetf: Option<FundComposition>,
) -> Option<FundComposition> {
    let mut sources = [justetf, yahoo, extraetf]
        .into_iter()
        .flatten()
        .filter(has_fund_data);
    let mut base = sources.next()?;
    for other in sources {
        fill_missing_fund_fields(&mut base, other);
    }
    base.holdings
        .retain(|holding| holding.weight_percent > 0.0 && !holding.name.trim().is_empty());
    base.countries
        .retain(|country| country.weight_percent > 0.0 && !country.name.trim().is_empty());
    base.sectors
        .retain(|sector| sector.weight_percent > 0.0 && !sector.name.trim().is_empty());
    base.countries.sort_by(|a, b| {
        // "Other" is a catch-all bucket, so it always stays at the bottom.
        is_other_country(&a.name)
            .cmp(&is_other_country(&b.name))
            .then_with(|| {
                b.weight_percent
                    .partial_cmp(&a.weight_percent)
                    .unwrap_or(std::cmp::Ordering::Equal)
            })
    });
    base.sectors.sort_by(|a, b| {
        b.weight_percent
            .partial_cmp(&a.weight_percent)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    if !has_fund_data(&base) {
        return None;
    }
    Some(base)
}

fn fill_missing_fund_fields(base: &mut FundComposition, other: FundComposition) {
    if base.fund_family.is_none() {
        base.fund_family = other.fund_family;
    }
    if base.legal_type.is_none() {
        base.legal_type = other.legal_type;
    }
    if base.sectors.is_empty() {
        base.sectors = other.sectors;
    }
    if base.holdings.is_empty() {
        base.holdings = other.holdings;
        if base.top_weight_percent.is_none() {
            base.top_weight_percent = other.top_weight_percent;
        }
    }
    if base.countries.is_empty() {
        base.countries = other.countries;
    }
    if base.holdings_count.is_none() {
        base.holdings_count = other.holdings_count;
    }
    if base.top_weight_percent.is_none() {
        base.top_weight_percent = other.top_weight_percent;
    }
    if base.as_of.is_none() {
        base.as_of = other.as_of;
    }
    if base.ter_percent.is_none() {
        base.ter_percent = other.ter_percent;
    }
    if base.distribution_policy.is_none() {
        base.distribution_policy = other.distribution_policy;
    }
    if base.replication.is_none() {
        base.replication = other.replication;
    }
    if base.fund_size.is_none() {
        base.fund_size = other.fund_size;
        if base.fund_size_currency.is_none() {
            base.fund_size_currency = other.fund_size_currency;
        }
    }
    if base.launch_date.is_none() {
        base.launch_date = other.launch_date;
    }
    if base.fund_currency.is_none() {
        base.fund_currency = other.fund_currency;
    }
    if base.index_name.is_none() {
        base.index_name = other.index_name;
    }
    if base.tracking_difference_percent.is_none() {
        base.tracking_difference_percent = other.tracking_difference_percent;
    }
    if base.tracking_difference_1y_percent.is_none() {
        base.tracking_difference_1y_percent = other.tracking_difference_1y_percent;
    }
    if base.tracking_difference_currency.is_none() {
        base.tracking_difference_currency = other.tracking_difference_currency;
    }
    if base.tracking_difference_yearly.is_empty() {
        base.tracking_difference_yearly = other.tracking_difference_yearly;
    }
    if base.domicile.is_none() {
        base.domicile = other.domicile;
    }
    if base.asset_allocation.is_empty() {
        base.asset_allocation = other.asset_allocation;
    }
    if base.annual_returns.is_empty() {
        base.annual_returns = other.annual_returns;
    }
    if base.yearly_returns.is_empty() {
        base.yearly_returns = other.yearly_returns;
    }
    if base.bond_stats.is_none() {
        base.bond_stats = other.bond_stats;
    }
    if base.sustainability.is_none() {
        base.sustainability = other.sustainability;
    }
    if base.analytics_source.is_none() {
        base.analytics_source = other.analytics_source;
    }
}

#[derive(Default)]
struct EtfBasics {
    ter_percent: Option<f64>,
    distribution_policy: Option<String>,
    replication: Option<String>,
    fund_size: Option<f64>,
    fund_size_currency: Option<String>,
    launch_date: Option<String>,
    fund_currency: Option<String>,
    index_name: Option<String>,
    domicile: Option<String>,
}

fn is_other_country(name: &str) -> bool {
    matches!(
        name.trim().to_ascii_lowercase().as_str(),
        "other" | "others" | "other countries" | "not classified" | "unclassified"
    )
}

fn justetf_basics(html: &str) -> EtfBasics {
    let ter_percent = testid_text(html, "tl_etf-basics_value_ter").and_then(|text| {
        let head = text.split('%').next().unwrap_or(&text).trim();
        parse_num_str(head)
    });
    let distribution_policy = testid_text(html, "tl_etf-basics_value_distribution-policy")
        .filter(|text| !text.is_empty());
    let replication = testid_text(html, "tl_etf-basics_value_replication")
        .filter(|text| !text.is_empty())
        .map(|kind| {
            let method = testid_text(html, "tl_etf-basics_value_replication-method")
                .unwrap_or_default();
            if method.is_empty() || method.eq_ignore_ascii_case(&kind) {
                kind
            } else {
                format!("{} ({})", kind, method)
            }
        });
    let (fund_size, fund_size_currency) = justetf_fund_size(html);
    let launch_date = testid_text(html, "tl_etf-basics_value_launch-date")
        .and_then(|text| justetf_date(&text));
    let fund_currency = testid_text(html, "tl_etf-basics_value_fund-currency")
        .filter(|text| !text.is_empty())
        .map(|text| text.to_ascii_uppercase());
    let index_name = testid_text(html, "tl_etf-basics_value_index-name")
        .filter(|text| !text.is_empty());
    let domicile = testid_text(html, "tl_etf-basics_value_domicile-country")
        .filter(|text| !text.is_empty());
    EtfBasics {
        ter_percent,
        distribution_policy,
        replication,
        fund_size,
        fund_size_currency,
        launch_date,
        fund_currency,
        index_name,
        domicile,
    }
}

/// Reads the "Fund size" row of the justETF basics table, e.g. "EUR 61,883 m".
/// Returns the volume in millions and the currency code.
fn justetf_fund_size(html: &str) -> (Option<f64>, Option<String>) {
    let Ok(row_re) = Regex::new(
        r#"(?s)data-testid="etf-basics_row_fund-size"[^>]*>(.*?)</tr>"#,
    ) else {
        return (None, None);
    };
    let Some(row) = row_re.captures(html) else {
        return (None, None);
    };
    let Ok(td_re) = Regex::new(r#"(?s)<td[^>]*>(.*?)</td>"#) else {
        return (None, None);
    };
    let Some(value_cell) = td_re.captures_iter(&row[1]).nth(1) else {
        return (None, None);
    };
    let text = html_clean(&value_cell[1]);
    let Ok(parts_re) = Regex::new(
        r"(?i)^([A-Z]{3})\s+([0-9][0-9.,]*)\s*(m|mn|million|bn|b|billion)?$",
    ) else {
        return (None, None);
    };
    let Some(parts) = parts_re.captures(&text) else {
        return (None, None);
    };
    let number = parse_size_number(&parts[2]);
    let unit = parts
        .get(3)
        .map(|m| m.as_str().to_ascii_lowercase())
        .unwrap_or_else(|| "m".to_string());
    let size = number.map(|value| match unit.as_str() {
        "bn" | "b" | "billion" => value * 1000.0,
        _ => value,
    });
    (size, Some(parts[1].to_ascii_uppercase()))
}

/// Parses a number that may use comma thousands ("61,883") or a comma decimal ("61,9").
fn parse_size_number(raw: &str) -> Option<f64> {
    let text = raw.trim();
    if text.contains(',') && text.contains('.') {
        return if text.rfind(',') > text.rfind('.') {
            text.replace('.', "").replace(',', ".").parse::<f64>().ok()
        } else {
            text.replace(',', "").parse::<f64>().ok()
        };
    }
    if let Some((int_part, frac)) = text.split_once(',') {
        if int_part.len() <= 3
            && frac.len() == 3
            && text.matches(',').count() == 1
            && int_part.chars().all(|c| c.is_ascii_digit())
            && frac.chars().all(|c| c.is_ascii_digit())
        {
            return text.replace(',', "").parse::<f64>().ok();
        }
        return text.replace(',', ".").parse::<f64>().ok();
    }
    text.parse::<f64>().ok()
}

fn parse_justetf_html(html: &str) -> Option<FundComposition> {
    let holdings = parse_justetf_holdings(html);
    let countries = parse_justetf_table(
        html,
        "etf-holdings_countries_row",
        "tl_etf-holdings_countries_value_name",
        "tl_etf-holdings_countries_value_percentage",
    );
    let sectors = parse_justetf_table(
        html,
        "etf-holdings_sectors_row",
        "tl_etf-holdings_sectors_value_name",
        "tl_etf-holdings_sectors_value_percentage",
    );
    if holdings.is_empty() && countries.is_empty() && sectors.is_empty() {
        return None;
    }
    let holdings_count = if holdings.is_empty() {
        None
    } else {
        testid_text(html, "tl_etf-holdings_top-holdings_count").and_then(|text| {
            let re = Regex::new(r"([0-9][0-9,.]*)").ok()?;
            let cap = re.captures(&text)?;
            let digits: String = cap[1].chars().filter(|c| c.is_ascii_digit()).collect();
            digits.parse::<u64>().ok()
        })
    };
    let top_weight_percent = if holdings.is_empty() {
        None
    } else {
        testid_text(html, "tl_etf-holdings_top-holdings_weight")
            .and_then(|text| parse_num_str(&text))
    };
    let as_of = testid_text(html, "tl_etf-holdings_reference-date")
        .and_then(|text| justetf_date(&text));
    let basics = justetf_basics(html);
    Some(FundComposition {
        holdings,
        countries,
        sectors,
        holdings_count,
        top_weight_percent,
        as_of,
        fund_family: None,
        legal_type: None,
        ter_percent: basics.ter_percent,
        distribution_policy: basics.distribution_policy,
        replication: basics.replication,
        fund_size: basics.fund_size,
        fund_size_currency: basics.fund_size_currency,
        launch_date: basics.launch_date,
        fund_currency: basics.fund_currency,
        index_name: basics.index_name,
        domicile: basics.domicile,
        source: "justETF".into(),
        ..FundComposition::default()
    })
}

fn parse_justetf_holdings(html: &str) -> Vec<FundHolding> {
    let row_re = Regex::new(
        r#"(?s)<tr[^>]*data-testid="etf-holdings_top-holdings_row"[^>]*>(.*?)</tr>"#,
    )
    .unwrap();
    let link_re = Regex::new(
        r#"(?s)<a([^>]*data-testid="tl_etf-holdings_top-holdings_link_name"[^>]*)>(.*?)</a>"#,
    )
    .unwrap();
    let href_re = Regex::new(r#"(?s)\bhref="([^"]*)""#).unwrap();
    let title_re = Regex::new(r#"(?s)\btitle="([^"]*)""#).unwrap();
    let td_re = Regex::new(r#"(?s)<td[^>]*>(.*?)</td>"#).unwrap();
    let pct_re = Regex::new(
        r#"(?s)data-testid="tl_etf-holdings_top-holdings_value_percentage"[^>]*>\s*([0-9][0-9.,]*)\s*%"#,
    )
    .unwrap();
    let mut holdings = Vec::new();
    for row in row_re.captures_iter(html) {
        let body = &row[1];
        let Some(weight_percent) = pct_re
            .captures(body)
            .and_then(|cap| parse_num_str(&cap[1]))
        else {
            continue;
        };
        let mut name = String::new();
        let mut isin: Option<String> = None;
        if let Some(link) = link_re.captures(body) {
            let attrs = &link[1];
            let inner = &link[2];
            if let Some(cap) = title_re.captures(attrs) {
                name = html_clean(&cap[1]);
            }
            if name.is_empty() {
                name = html_clean(inner);
            }
            if let Some(cap) = href_re.captures(attrs) {
                if let Some(candidate) = cap[1].trim_end_matches('/').rsplit('/').next() {
                    let code = candidate.to_ascii_uppercase();
                    if is_isin(&code) {
                        isin = Some(code);
                    }
                }
            }
        }
        if name.is_empty() {
            if let Some(cap) = td_re.captures(body) {
                name = html_clean(&cap[1]);
            }
        }
        if name.is_empty() {
            continue;
        }
        holdings.push(FundHolding {
            name,
            isin,
            symbol: None,
            weight_percent,
        });
    }
    holdings
}

fn parse_justetf_table(
    html: &str,
    row_testid: &str,
    name_testid: &str,
    pct_testid: &str,
) -> Vec<FundWeight> {
    let row_re = Regex::new(&format!(
        r#"(?s)<tr[^>]*data-testid="{}"[^>]*>(.*?)</tr>"#,
        regex::escape(row_testid)
    ))
    .unwrap();
    let name_re = Regex::new(&format!(
        r#"(?s)data-testid="{}"[^>]*>(.*?)</t[dh]>"#,
        regex::escape(name_testid)
    ))
    .unwrap();
    let pct_re = Regex::new(&format!(
        r#"(?s)data-testid="{}"[^>]*>\s*([0-9][0-9.,]*)\s*%"#,
        regex::escape(pct_testid)
    ))
    .unwrap();
    let mut rows = Vec::new();
    for row in row_re.captures_iter(html) {
        let body = &row[1];
        let name = name_re
            .captures(body)
            .map(|cap| html_clean(&cap[1]))
            .unwrap_or_default();
        let Some(weight_percent) = pct_re
            .captures(body)
            .and_then(|cap| parse_num_str(&cap[1]))
        else {
            continue;
        };
        if name.is_empty() {
            continue;
        }
        rows.push(FundWeight {
            name,
            weight_percent,
        });
    }
    rows
}

fn testid_text(html: &str, testid: &str) -> Option<String> {
    let re = Regex::new(&format!(
        r#"(?s)data-testid="{}"[^>]*>(.*?)</"#,
        regex::escape(testid)
    ))
    .ok()?;
    let cap = re.captures(html)?;
    Some(html_clean(&cap[1]))
}

fn html_clean(raw: &str) -> String {
    let re = Regex::new(r"(?s)<[^>]+>").unwrap();
    let text = re.replace_all(raw, " ");
    let decoded = decode_html_entities(&text);
    decoded.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn decode_html_entities(raw: &str) -> String {
    let named = raw
        .replace("&amp;", "&")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace("&apos;", "'")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&nbsp;", " ");
    let re = Regex::new(r"&#(x?)([0-9a-fA-F]+);").unwrap();
    re.replace_all(&named, |cap: &regex::Captures| {
        let radix = if &cap[1] == "x" { 16 } else { 10 };
        u32::from_str_radix(&cap[2], radix)
            .ok()
            .and_then(char::from_u32)
            .map(|c| c.to_string())
            .unwrap_or_else(|| cap[0].to_string())
    })
    .into_owned()
}

fn parse_num_str(raw: &str) -> Option<f64> {
    let trimmed = raw.trim().trim_end_matches('%').replace(' ', "");
    if trimmed.is_empty() {
        return None;
    }
    let normalized = if trimmed.contains(',') && trimmed.contains('.') {
        trimmed.replace(',', "")
    } else if trimmed.contains(',') {
        trimmed.replace(',', ".")
    } else {
        trimmed
    };
    normalized.parse::<f64>().ok()
}

fn justetf_date(raw: &str) -> Option<String> {
    let trimmed = raw.trim();
    let date_part = trimmed
        .strip_prefix("As of")
        .map(str::trim)
        .unwrap_or(trimmed);
    ["%d/%m/%Y", "%Y-%m-%d", "%d %B %Y", "%d %b %Y", "%B %d, %Y"]
        .iter()
        .find_map(|format| NaiveDate::parse_from_str(date_part, format).ok())
        .map(|date| date.format("%Y-%m-%d").to_string())
}

async fn finanzfluss_search(
    client: &reqwest::Client,
    page: usize,
    query: Option<&str>,
) -> Option<Value> {
    let mut params = vec![
        ("page", page.to_string()),
        ("per", FINANZFLUSS_PAGE_SIZE.to_string()),
        ("filter", r#"{"type":["Fund"]}"#.to_string()),
        ("sort", r#"{"share_class_volume":"desc"}"#.to_string()),
    ];
    if let Some(query) = query {
        params.push(("q", query.to_string()));
    }
    let resp = client
        .get(FINANZFLUSS_FUNDS_SEARCH)
        .query(&params)
        .header("Accept", "application/json")
        .send()
        .await
        .ok()?;
    if !resp.status().is_success() {
        return None;
    }
    resp.json::<Value>().await.ok()
}

fn finanzfluss_page_count(payload: &Value) -> usize {
    payload
        .get("pages")
        .and_then(Value::as_u64)
        .map(|pages| pages as usize)
        .unwrap_or(1)
        .clamp(1, FINANZFLUSS_MAX_PAGES)
}

async fn extraetf_search(
    client: &reqwest::Client,
    params: &[(&str, &str)],
) -> Option<Vec<Value>> {
    let mut query: Vec<(&str, &str)> = vec![("limit", "6000")];
    query.extend_from_slice(params);
    let resp = client
        .get(EXTRAETF_SEARCH)
        .query(&query)
        .header("Accept", "application/json")
        .send()
        .await
        .ok()?;
    if !resp.status().is_success() {
        return None;
    }
    let body: Value = resp.json().await.ok()?;
    body.get("docs").and_then(Value::as_array).cloned()
}

fn research_asset_from_doc(doc: &Value, asset_class: &str) -> Option<ResearchAsset> {
    let isin = doc
        .get("isin")
        .and_then(Value::as_str)?
        .trim()
        .to_ascii_uppercase();
    if isin.is_empty() {
        return None;
    }
    let name = doc
        .get("fondname")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|name| !name.is_empty())
        .or_else(|| {
            doc.get("name")
                .and_then(Value::as_str)
                .map(str::trim)
                .filter(|name| !name.is_empty())
        })?
        .to_string();
    let text = |key: &str| {
        doc.get(key)
            .and_then(Value::as_str)
            .map(str::trim)
            .filter(|value| !value.is_empty())
            .map(str::to_string)
    };
    let number = |key: &str| {
        doc.get(key)
            .and_then(Value::as_f64)
            .filter(|value| value.is_finite())
    };
    let market_cap_native = number("assets_under_management");
    let risk_sri = doc
        .get("sri")
        .and_then(|value| value.get("value"))
        .and_then(Value::as_i64);
    let distribution = doc
        .get("distribution_policy_bool")
        .and_then(Value::as_bool)
        .map(|dist| if dist { "Distributing" } else { "Accumulating" }.to_string());
    let index_name = text("index_name").or_else(|| text("underlying_index_name"));
    let tracking_difference_percent = extraetf_tracking_difference_mean(doc);
    let fund_style = extraetf_fund_style(doc);
    Some(ResearchAsset {
        isin,
        symbol: None,
        name,
        asset_type: "ETF".to_string(),
        asset_class: asset_class.to_string(),
        currency: text("currency").map(|value| value.to_ascii_uppercase()),
        provider: text("provider_name"),
        // Temporary native value; converted to EUR after FX rates are loaded.
        market_cap_eur: market_cap_native,
        launch_date: text("launch_date").and_then(|raw| justetf_date(&raw)),
        ter_percent: number("ter").map(round2),
        return_1y_percent: number("return_1_year_real").map(round2),
        sustainability: text("sustainability_name"),
        risk_sri,
        index_name,
        tracking_difference_percent,
        fund_style,
        distribution,
        domicile: text("fund_domicile_code"),
    })
}

/// Classify an extraETF product as "passive", "active", or "none" (not a fund).
fn extraetf_fund_style(doc: &Value) -> Option<String> {
    let text = |key: &str| {
        doc.get(key)
            .and_then(Value::as_str)
            .map(|value| value.trim().to_ascii_lowercase())
    };
    let flag = |key: &str| matches!(doc.get(key), Some(Value::Bool(true)));
    let product = text("product_type");
    if flag("is_etc")
        || flag("is_stock_tracker")
        || matches!(product.as_deref(), Some("etc") | Some("stock_tracker") | Some("etn"))
    {
        return Some("none".to_string());
    }
    let active_category = doc
        .get("active_etf_main_category")
        .map(|value| !value.is_null())
        .unwrap_or(false);
    if flag("is_active_etf")
        || flag("active_etf")
        || active_category
        || matches!(product.as_deref(), Some("active_etf"))
    {
        return Some("active".to_string());
    }
    if flag("is_etf") || matches!(product.as_deref(), Some("etf")) {
        return Some("passive".to_string());
    }
    None
}

fn finanzfluss_number(value: Option<&Value>) -> Option<f64> {
    match value? {
        Value::Number(number) => number.as_f64().filter(|value| value.is_finite()),
        Value::String(text) => text
            .trim()
            .parse::<f64>()
            .ok()
            .filter(|value| value.is_finite()),
        _ => None,
    }
}

/// Fund from the finanzfluss fund search. ELTIFs get their own product type
/// and the "Alternatives" asset class because finanzfluss has no class tag for them.
fn research_asset_from_finanzfluss_fund(doc: &Value, is_eltif: bool) -> Option<ResearchAsset> {
    let isin = doc
        .get("isin")
        .and_then(Value::as_str)?
        .trim()
        .to_ascii_uppercase();
    if isin.is_empty() {
        return None;
    }
    if matches!(doc.get("countryOfSalesGermany"), Some(Value::Bool(false))) {
        return None;
    }
    let name = doc
        .get("name")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|name| !name.is_empty())?
        .to_string();
    let tag = doc
        .get("assetClassTag")
        .and_then(Value::as_str)
        .map(|value| value.trim().to_ascii_lowercase());
    let asset_class = if is_eltif {
        "Alternatives"
    } else {
        match tag.as_deref() {
            Some("equity") => "Equities",
            Some("bond") => "Bonds",
            Some("commodities") => "Commodities",
            Some("money_market") => "Money market",
            Some("allocation") => "Multi-asset",
            Some("property") => "Real estate",
            Some("alternative") => "Alternatives",
            _ => "Other",
        }
    };
    let volume = finanzfluss_number(doc.get("fundVolume"))
        .or_else(|| finanzfluss_number(doc.get("shareClassVolume")));
    let currency = doc
        .get("currency")
        .and_then(Value::as_str)
        .map(|value| value.trim().to_ascii_uppercase())
        .filter(|value| !value.is_empty());
    let provider = doc
        .get("issuerName")
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_string);
    let distribution = doc
        .get("isDistributing")
        .and_then(Value::as_bool)
        .map(|dist| if dist { "Distributing" } else { "Accumulating" }.to_string());
    let domicile = doc
        .get("domicile")
        .and_then(Value::as_str)
        .map(|value| value.trim().to_ascii_uppercase())
        .filter(|value| !value.is_empty());
    Some(ResearchAsset {
        isin,
        symbol: None,
        name,
        asset_type: if is_eltif { "ELTIF" } else { "Active Fund" }.to_string(),
        asset_class: asset_class.to_string(),
        currency,
        provider,
        // Temporary volume in native currency units; converted to EUR after FX rates load.
        market_cap_eur: volume,
        launch_date: doc
            .get("releaseDate")
            .and_then(Value::as_str)
            .and_then(justetf_date),
        ter_percent: finanzfluss_number(doc.get("totalExpenseRatio")).map(round2),
        return_1y_percent: finanzfluss_number(doc.get("performance1Year")).map(round2),
        sustainability: None,
        risk_sri: None,
        index_name: None,
        tracking_difference_percent: None,
        fund_style: Some("active".to_string()),
        distribution,
        domicile,
    })
}

fn parse_eightmarketcap_page(html: &str) -> Vec<ResearchAsset> {
    let row_re = Regex::new(r#"(?s)<tr[^>]*>(.*?)</tr>"#).unwrap();
    let name_re = Regex::new(r#"(?s)class="company-name">(.*?)</div>"#).unwrap();
    let badge_re = Regex::new(r#"(?s)class="badge (badge-[a-z]+)">(.*?)</span>"#).unwrap();
    let cap_re = Regex::new(r#"(?s)</span>\s*</td>\s*<td[^>]*data-sort="(\d+)""#).unwrap();
    let mut assets = Vec::new();
    for row in row_re.captures_iter(html) {
        let body = &row[1];
        let Some(name_cap) = name_re.captures(body) else {
            continue;
        };
        let name = html_clean(&name_cap[1]);
        let Some(badge_cap) = badge_re.captures(body) else {
            continue;
        };
        let (asset_type, asset_class) = match &badge_cap[1] {
            "badge-company" => ("Stock", "Equities"),
            "badge-metal" => ("Commodity", "Commodities"),
            "badge-crypto" => ("Crypto", "Crypto"),
            // ETFs stay covered by the extraETF list.
            _ => continue,
        };
        let symbol = html_clean(&badge_cap[2]).to_ascii_uppercase();
        if name.is_empty() || symbol.is_empty() {
            continue;
        }
        let Some(cap_cap) = cap_re.captures(body) else {
            continue;
        };
        let Ok(usd_market_cap) = cap_cap[1].parse::<f64>() else {
            continue;
        };
        if !usd_market_cap.is_finite() || usd_market_cap <= 0.0 {
            continue;
        }
        assets.push(ResearchAsset {
            isin: symbol.clone(),
            symbol: Some(symbol),
            name,
            asset_type: asset_type.to_string(),
            asset_class: asset_class.to_string(),
            currency: Some("USD".to_string()),
            provider: Some("8MarketCap".to_string()),
            // Temporary value in millions of USD; converted to EUR after FX rates load.
            market_cap_eur: Some(round2(usd_market_cap / 1_000_000.0)),
            launch_date: None,
            ter_percent: None,
            return_1y_percent: None,
            sustainability: None,
            risk_sri: None,
            index_name: None,
            tracking_difference_percent: None,
            fund_style: Some("none".to_string()),
            distribution: None,
            domicile: None,
        });
    }
    assets
}

enum StockIsinLookup {
    Found(String),
    Missing,
    Failed,
}

fn stock_isin_cache_key(symbol: &str) -> String {
    format!("stock-isin:v1:{}", symbol.trim().to_ascii_uppercase())
}

fn strip_parenthetical(raw: &str) -> String {
    let mut out = String::with_capacity(raw.len());
    let mut depth = 0i32;
    for ch in raw.chars() {
        match ch {
            '(' => depth += 1,
            ')' => {
                if depth > 0 {
                    depth -= 1;
                }
                out.push(' ');
            }
            _ if depth == 0 => out.push(ch),
            _ => {}
        }
    }
    out.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn stock_isin_queries(name: &str) -> Vec<String> {
    const LEGAL_SUFFIXES: &[&str] = &[
        "corporation",
        "company",
        "group",
        "holdings",
        "holding",
        "inc",
        "incorporated",
        "plc",
        "ltd",
        "limited",
        "corp",
        "co",
        "sa",
        "nv",
        "ag",
        "se",
    ];
    let base = strip_parenthetical(name);
    let mut queries = Vec::new();
    if base.is_empty() {
        return queries;
    }
    queries.push(base.clone());
    let mut words: Vec<&str> = base.split_whitespace().collect();
    while words.len() > 1 {
        let last = words
            .last()
            .map(|word| {
                word.trim_matches(|c: char| !c.is_ascii_alphanumeric())
                    .to_lowercase()
            })
            .unwrap_or_default();
        if !LEGAL_SUFFIXES.contains(&last.as_str()) {
            break;
        }
        words.pop();
    }
    let trimmed = words.join(" ");
    if !trimmed.is_empty() && !queries.contains(&trimmed) {
        queries.push(trimmed);
    }
    if words.len() > 2 {
        let shorter = words[..words.len() - 1].join(" ");
        if !queries.contains(&shorter) {
            queries.push(shorter);
        }
    }
    queries
}

fn stock_name_tokens(raw: &str) -> Vec<String> {
    const STOPWORDS: &[&str] = &[
        "inc",
        "corp",
        "corporation",
        "company",
        "co",
        "ltd",
        "limited",
        "plc",
        "holdings",
        "holding",
        "group",
        "sa",
        "nv",
        "ag",
        "se",
        "the",
        "class",
        "ordinary",
        "shares",
        "share",
        "registered",
        "sponsored",
        "adr",
        "cdr",
        "pfd",
        "preferred",
        "dep",
        "new",
        "common",
        "stock",
        "a",
        "b",
        "c",
    ];
    let base = strip_parenthetical(raw).to_lowercase().replace('&', " and ");
    let mut tokens: Vec<String> = Vec::new();
    for part in base.split(|c: char| !c.is_ascii_alphanumeric()) {
        if part.is_empty() || STOPWORDS.contains(&part) {
            continue;
        }
        if !tokens.iter().any(|token| token == part) {
            tokens.push(part.to_string());
        }
    }
    tokens
}

fn token_jaccard(a: &[String], b: &[String]) -> f64 {
    if a.is_empty() || b.is_empty() {
        return 0.0;
    }
    let shared = a.iter().filter(|token| b.contains(token)).count();
    let total = a.len() + b.len() - shared;
    if total == 0 {
        0.0
    } else {
        shared as f64 / total as f64
    }
}

fn stock_isin_candidates(name: &str, hits: &[SearchResult]) -> Vec<(f64, String)> {
    let target = stock_name_tokens(name);
    if target.is_empty() {
        return Vec::new();
    }
    let mut scored: Vec<(f64, String)> = Vec::new();
    for hit in hits {
        if hit.asset_type != "Stock" || !is_isin(&hit.isin) {
            continue;
        }
        let score = token_jaccard(&target, &stock_name_tokens(&hit.name));
        if score < 0.3 {
            continue;
        }
        let isin = hit.isin.trim().to_ascii_uppercase();
        if scored.iter().any(|(_, seen)| *seen == isin) {
            continue;
        }
        scored.push((score, isin));
    }
    scored.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap_or(std::cmp::Ordering::Equal));
    scored
}

fn parse_extraetf_html(html: &str, isin: &str) -> Option<FundComposition> {
    let marker = r#"<script id="frontend-state" type="application/json">"#;
    let start = html.find(marker)? + marker.len();
    let rest = &html[start..];
    let end = rest.find("</script>")?;
    let state: Value = serde_json::from_str(&rest[..end]).ok()?;
    let detail = find_extraetf_detail(&state, isin)?;
    let composition = parse_extraetf_detail(detail);
    if has_fund_data(&composition) {
        Some(composition)
    } else {
        None
    }
}

fn find_extraetf_detail<'a>(state: &'a Value, isin: &str) -> Option<&'a Value> {
    for entry in state.as_object()?.values() {
        let Some(results) = entry.pointer("/b/results").and_then(Value::as_array) else {
            continue;
        };
        for row in results {
            let is_match = row
                .get("isin")
                .and_then(Value::as_str)
                .map(|value| value.eq_ignore_ascii_case(isin))
                .unwrap_or(false);
            if is_match && row.get("portfolio_breakdown").is_some() && row.get("fondname").is_some()
            {
                return Some(row);
            }
        }
    }
    None
}

fn extraetf_num(map: Option<&Value>, key: &str) -> Option<f64> {
    map.and_then(|value| value.get(key))
        .and_then(Value::as_f64)
        .filter(|value| value.is_finite())
}

fn extraetf_text(value: &Value, key: &str) -> Option<String> {
    value
        .get(key)
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|text| !text.is_empty())
        .map(str::to_string)
}

fn extraetf_weight_list<F>(list: Option<&Value>, label: F) -> Vec<FundWeight>
where
    F: Fn(&str) -> Option<String>,
{
    let mut rows: Vec<FundWeight> = list
        .and_then(Value::as_array)
        .map(|items| {
            items
                .iter()
                .filter_map(|item| {
                    let raw_name = item.get("name").and_then(Value::as_str)?.trim();
                    let name = label(raw_name)?;
                    let value = item.get("value").and_then(Value::as_f64)?;
                    if !value.is_finite() || value <= 0.0 {
                        return None;
                    }
                    Some(FundWeight {
                        name,
                        weight_percent: round2(value),
                    })
                })
                .collect()
        })
        .unwrap_or_default();
    rows.sort_by(|a, b| {
        b.weight_percent
            .partial_cmp(&a.weight_percent)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    rows
}

fn extraetf_bucket_list(pairs: &[(&str, &str)], source: Option<&Value>) -> Vec<FundWeight> {
    pairs
        .iter()
        .filter_map(|(key, label)| {
            let value = extraetf_num(source, key)?;
            if value <= 0.0 {
                return None;
            }
            Some(FundWeight {
                name: (*label).to_string(),
                weight_percent: round2(value),
            })
        })
        .collect()
}

fn parse_extraetf_returns(detail: &Value) -> Vec<FundAnnualReturn> {
    let mut out = Vec::new();
    let mut push = |label: &str, value: Option<f64>| {
        if let Some(value) = value.filter(|value| value.is_finite()) {
            out.push(FundAnnualReturn {
                label: label.to_string(),
                fund_percent: Some(round2(value)),
            });
        }
    };
    push("1 year", extraetf_num(Some(detail), "return_1_year_real"));
    push(
        "3 years p.a.",
        extraetf_num(Some(detail), "yield_pa_3_years_real"),
    );
    push(
        "5 years p.a.",
        extraetf_num(Some(detail), "yield_pa_5_years_real"),
    );
    let since_launch = extraetf_num(Some(detail), "yield_pa_launch_date_real")
        .or_else(|| annualised_since_launch(detail));
    push("Since inception p.a.", since_launch);
    out
}

fn annualised_since_launch(detail: &Value) -> Option<f64> {
    let total_percent = extraetf_num(Some(detail), "return_since_launch_real")?;
    let launch = extraetf_text(detail, "launch_date")
        .and_then(|raw| NaiveDate::parse_from_str(raw.trim(), "%Y-%m-%d").ok())?;
    let days = (Utc::now().date_naive() - launch).num_days() as f64;
    if days < 365.0 {
        return None;
    }
    let years = days / 365.25;
    let growth = 1.0 + total_percent / 100.0;
    if growth <= 0.0 {
        return None;
    }
    Some(((growth.powf(1.0 / years) - 1.0) * 100.0 * 100.0).round() / 100.0)
}

fn parse_extraetf_yearly_returns(detail: &Value) -> Vec<FundWeight> {
    let Some(map) = detail
        .pointer("/performance_yearly/EUR")
        .and_then(Value::as_object)
    else {
        return Vec::new();
    };
    let mut out: Vec<FundWeight> = map
        .iter()
        .filter_map(|(year, value)| {
            let value = value.as_f64()?;
            if !value.is_finite() {
                return None;
            }
            Some(FundWeight {
                name: year.clone(),
                weight_percent: round2(value),
            })
        })
        .collect();
    out.sort_by(|a, b| a.name.cmp(&b.name));
    if out.len() > 12 {
        out = out.split_off(out.len() - 12);
    }
    out
}

fn extraetf_tracking_currency(detail: &Value) -> Option<String> {
    extraetf_text(detail, "tracking_difference_mean_currency")
        .or_else(|| extraetf_text(detail, "tracking_difference_trailing_currency"))
        .map(|currency| currency.to_ascii_uppercase())
        .or_else(|| extraetf_text(detail, "currency").map(|currency| currency.to_ascii_uppercase()))
}

fn extraetf_tracking_difference_mean(detail: &Value) -> Option<f64> {
    if let Some(value) = raw_f64(detail.get("tracking_difference_mean_yearly_sort")) {
        if value.is_finite() {
            return Some(round2(value));
        }
    }
    if let Some(map) = detail
        .get("tracking_difference_mean_yearly")
        .and_then(Value::as_object)
    {
        let preferred = extraetf_tracking_currency(detail);
        let picked = preferred
            .as_deref()
            .and_then(|currency| map.get(currency))
            .and_then(Value::as_f64)
            .or_else(|| map.get("EUR").and_then(Value::as_f64))
            .or_else(|| map.values().find_map(Value::as_f64));
        if let Some(value) = picked {
            if value.is_finite() {
                return Some(round2(value));
            }
        }
    }
    for key in [
        "tracking_difference_mean_yearly",
        "tracking_difference_1y_percent",
        "tracking_difference_percent",
        "tracking_difference",
    ] {
        if let Some(value) = raw_f64(detail.get(key)) {
            if value.is_finite() {
                return Some(round2(value));
            }
        }
    }
    None
}

fn parse_extraetf_tracking_yearly(detail: &Value) -> Vec<FundWeight> {
    let Some(map) = detail
        .get("tracking_difference_yearly")
        .and_then(Value::as_object)
    else {
        return Vec::new();
    };
    let preferred = extraetf_tracking_currency(detail).unwrap_or_else(|| "EUR".to_string());
    let chosen = map
        .get(&preferred)
        .or_else(|| map.get("EUR"))
        .or_else(|| map.values().next());
    let Some(years) = chosen.and_then(Value::as_object) else {
        return Vec::new();
    };
    let mut out: Vec<FundWeight> = years
        .iter()
        .filter_map(|(year, value)| {
            let value = value.as_f64()?;
            if !value.is_finite() {
                return None;
            }
            Some(FundWeight {
                name: year.clone(),
                weight_percent: round2(value),
            })
        })
        .collect();
    out.sort_by(|a, b| a.name.cmp(&b.name));
    if out.len() > 12 {
        out = out.split_off(out.len() - 12);
    }
    out
}

fn parse_extraetf_detail(detail: &Value) -> FundComposition {
    let breakdown = detail.get("portfolio_breakdown");
    let as_of = extraetf_text(detail, "index_date_last_update")
        .or_else(|| extraetf_text(detail, "price_date"))
        .and_then(|raw| justetf_date(&raw));
    let asset_allocation = extraetf_weight_list(
        breakdown.and_then(|value| value.get("asset_allocation_exposure_list")),
        |name| match name {
            "Stock" => Some("Stocks".to_string()),
            "Bond" => Some("Bonds".to_string()),
            "Preferred" => Some("Preferred".to_string()),
            "Convertible" => Some("Convertible".to_string()),
            "Cash" => Some("Cash".to_string()),
            "Other" => Some("Other".to_string()),
            other => Some(other.to_string()),
        },
    );
    let bond_exposure = extraetf_weight_list(
        breakdown.and_then(|value| value.get("global_bond_exposure_list")),
        |name| match name {
            "Government" => Some("Government bonds".to_string()),
            "Corporate" => Some("Corporate bonds".to_string()),
            "Securitized" => Some("Securitized".to_string()),
            "Municipal" => Some("Municipal bonds".to_string()),
            "Cash" => Some("Cash".to_string()),
            "Other" => Some("Other".to_string()),
            other => Some(other.to_string()),
        },
    );
    let bond_weight = asset_allocation
        .iter()
        .find(|row| row.name == "Bonds")
        .map(|row| row.weight_percent)
        .unwrap_or(0.0);
    let has_bond_exposure = bond_weight > 0.0
        || extraetf_num(breakdown, "bond_eff_duration").is_some()
        || extraetf_num(breakdown, "yield_to_maturity").is_some();
    let bond_stats = if has_bond_exposure {
        let credit_ratings = extraetf_bucket_list(
            &[
                ("bond_credit_rating_AAA", "AAA"),
                ("bond_credit_rating_AA", "AA"),
                ("bond_credit_rating_A", "A"),
                ("bond_credit_rating_BBB", "BBB"),
                ("bond_credit_rating_BB", "BB"),
                ("bond_credit_rating_B", "B"),
                ("bond_credit_rating_below_B", "Below B"),
                ("bond_credit_rating_not_rated", "Not rated"),
            ],
            breakdown,
        );
        let maturity_buckets = extraetf_bucket_list(
            &[
                ("bond_maturity_1_to_3_years", "1-3 years"),
                ("bond_maturity_3_to_5_years", "3-5 years"),
                ("bond_maturity_5_to_7_years", "5-7 years"),
                ("bond_maturity_7_to_10_years", "7-10 years"),
                ("bond_maturity_10_to_15_years", "10-15 years"),
                ("bond_maturity_15_to_20_years", "15-20 years"),
                ("bond_maturity_20_to_30_years", "20-30 years"),
                ("bond_maturity_over_30_years", "Over 30 years"),
            ],
            breakdown,
        );
        Some(BondStats {
            bond_type: extraetf_text(detail, "bond_type_name"),
            credit_quality: extraetf_text(detail, "bond_rating_name"),
            maturity_category: extraetf_text(detail, "bond_maturity_name"),
            effective_duration: extraetf_num(breakdown, "bond_eff_duration"),
            effective_maturity: extraetf_num(breakdown, "bond_eff_maturity"),
            yield_to_maturity: extraetf_num(breakdown, "yield_to_maturity"),
            current_yield: extraetf_num(breakdown, "bond_curr_yield"),
            average_coupon: extraetf_num(breakdown, "bond_avg_coupon"),
            bond_exposure,
            credit_ratings,
            maturity_buckets,
            as_of: as_of.clone(),
            source: "extraETF".into(),
        })
    } else {
        None
    };
    let annual_returns = parse_extraetf_returns(detail);
    let yearly_returns = parse_extraetf_yearly_returns(detail);
    let sustainability = {
        let label = extraetf_text(detail, "sustainability_name");
        let sfdr_article = extraetf_text(detail, "sfdr");
        let risk_indicator = detail
            .get("sri")
            .and_then(|value| value.get("value"))
            .and_then(Value::as_i64);
        if label.is_some() || sfdr_article.is_some() || risk_indicator.is_some() {
            Some(FundSustainability {
                label,
                sfdr_article,
                risk_indicator,
                source: "extraETF".into(),
            })
        } else {
            None
        }
    };
    let tracking_difference_percent = extraetf_tracking_difference_mean(detail);
    let tracking_difference_1y_percent = raw_f64(detail.get("tracking_difference_trailing_m12")).map(round2);
    let tracking_difference_currency = extraetf_tracking_currency(detail);
    let tracking_difference_yearly = parse_extraetf_tracking_yearly(detail);
    let analytics_source = if !asset_allocation.is_empty()
        || bond_stats.is_some()
        || !annual_returns.is_empty()
        || !yearly_returns.is_empty()
        || tracking_difference_percent.is_some()
        || tracking_difference_1y_percent.is_some()
        || !tracking_difference_yearly.is_empty()
    {
        Some("extraETF".to_string())
    } else {
        None
    };
    let distribution_policy = extraetf_text(detail, "distribution_policy").map(|raw| {
        let lower = raw.to_ascii_lowercase();
        if lower.contains("acc") || lower.contains("thesaur") {
            "Accumulating".to_string()
        } else if lower.contains("dist") || lower.contains("dividend") || lower.contains("aussch") {
            "Distributing".to_string()
        } else {
            raw
        }
    });
    let replication = {
        let first = extraetf_text(detail, "replication_methodology_first_level");
        let second = extraetf_text(detail, "replication_methodology_second_level");
        match (first, second) {
            (Some(first), Some(second)) if !second.eq_ignore_ascii_case(&first) => {
                Some(format!("{} ({})", first, second))
            }
            (Some(first), _) => Some(first),
            (None, Some(second)) => Some(second),
            _ => None,
        }
    };
    let holdings_count = extraetf_num(Some(detail), "number_of_holding").map(|value| value as u64);
    FundComposition {
        holdings: Vec::new(),
        countries: Vec::new(),
        sectors: Vec::new(),
        holdings_count,
        top_weight_percent: None,
        as_of,
        fund_family: extraetf_text(detail, "provider_name"),
        legal_type: extraetf_text(detail, "legal_structure"),
        ter_percent: extraetf_num(Some(detail), "ter"),
        distribution_policy,
        replication,
        fund_size: extraetf_num(Some(detail), "assets_under_management"),
        fund_size_currency: extraetf_text(detail, "net_assets_currency")
            .or_else(|| extraetf_text(detail, "currency")),
        launch_date: extraetf_text(detail, "launch_date").and_then(|raw| justetf_date(&raw)),
        fund_currency: extraetf_text(detail, "currency").map(|raw| raw.to_ascii_uppercase()),
        index_name: extraetf_text(detail, "index_name"),
        tracking_difference_percent,
        tracking_difference_1y_percent,
        tracking_difference_currency,
        tracking_difference_yearly,
        domicile: extraetf_text(detail, "fund_domicile"),
        asset_allocation,
        annual_returns,
        yearly_returns,
        bond_stats,
        sustainability,
        analytics_source,
        source: "extraETF".into(),
    }
}

fn raw_f64(value: Option<&Value>) -> Option<f64> {
    let value = value?;
    value
        .as_f64()
        .or_else(|| value.get("raw").and_then(Value::as_f64))
}

fn raw_i64(value: Option<&Value>) -> Option<i64> {
    let value = value?;
    value.as_i64().or_else(|| value.get("raw").and_then(Value::as_i64))
}

fn round2(value: f64) -> f64 {
    (value * 100.0).round() / 100.0
}

fn sector_display_name(key: &str) -> String {
    match key.to_ascii_lowercase().replace('_', "").as_str() {
        "realestate" => "Real estate".into(),
        "consumercyclical" => "Consumer cyclical".into(),
        "basicmaterials" => "Basic materials".into(),
        "consumerdefensive" => "Consumer defensive".into(),
        "technology" => "Technology".into(),
        "communicationservices" => "Communication services".into(),
        "financialservices" => "Financial services".into(),
        "utilities" => "Utilities".into(),
        "industrials" => "Industrials".into(),
        "energy" => "Energy".into(),
        "healthcare" => "Healthcare".into(),
        other => {
            let cleaned = other.replace('_', " ");
            let mut chars = cleaned.chars();
            match chars.next() {
                Some(first) => first.to_uppercase().collect::<String>() + chars.as_str(),
                None => cleaned,
            }
        }
    }
}

fn parse_yahoo_fund_composition(root: &Value) -> Option<FundComposition> {
    let top = root.get("topHoldings")?;
    let holdings: Vec<FundHolding> = top
        .get("holdings")
        .and_then(Value::as_array)
        .map(|items| {
            items
                .iter()
                .filter_map(|item| {
                    let name = item
                        .get("holdingName")
                        .and_then(Value::as_str)
                        .or_else(|| item.get("symbol").and_then(Value::as_str))?
                        .trim()
                        .to_string();
                    if name.is_empty() {
                        return None;
                    }
                    let weight_percent = raw_f64(item.get("holdingPercent"))? * 100.0;
                    Some(FundHolding {
                        name,
                        isin: None,
                        symbol: item
                            .get("symbol")
                            .and_then(Value::as_str)
                            .map(str::to_string)
                            .filter(|symbol| !symbol.is_empty()),
                        weight_percent: round2(weight_percent),
                    })
                })
                .collect()
        })
        .unwrap_or_default();
    let mut sectors: Vec<FundWeight> = top
        .get("sectorWeightings")
        .and_then(Value::as_array)
        .map(|items| {
            items
                .iter()
                .flat_map(|entry| {
                    entry
                        .as_object()
                        .into_iter()
                        .flat_map(|object| object.iter())
                })
                .filter_map(|(key, value)| {
                    let weight_percent = raw_f64(Some(value))? * 100.0;
                    if weight_percent <= 0.0 {
                        return None;
                    }
                    Some(FundWeight {
                        name: sector_display_name(key),
                        weight_percent: round2(weight_percent),
                    })
                })
                .collect()
        })
        .unwrap_or_default();
    if holdings.is_empty() && sectors.is_empty() {
        return None;
    }
    sectors.sort_by(|a, b| {
        b.weight_percent
            .partial_cmp(&a.weight_percent)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    let profile = root.get("fundProfile");
    let fund_family = profile
        .and_then(|p| p.get("family"))
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_string);
    let legal_type = profile
        .and_then(|p| p.get("legalType"))
        .and_then(Value::as_str)
        .map(str::trim)
        .filter(|value| !value.is_empty())
        .map(str::to_string);
    let top_weight_percent = if holdings.is_empty() {
        None
    } else {
        Some(round2(
            holdings.iter().map(|holding| holding.weight_percent).sum(),
        ))
    };
    Some(FundComposition {
        holdings,
        countries: Vec::new(),
        sectors,
        holdings_count: None,
        top_weight_percent,
        as_of: None,
        fund_family,
        legal_type,
        ter_percent: None,
        distribution_policy: None,
        replication: None,
        fund_size: None,
        fund_size_currency: None,
        launch_date: None,
        fund_currency: None,
        index_name: None,
        domicile: None,
        source: "Yahoo Finance".into(),
        ..FundComposition::default()
    })
}

fn parse_yahoo_ownership(root: &Value) -> Option<InstrumentOwnership> {
    let currency = root
        .get("price")
        .and_then(|price| {
            price
                .get("currency")
                .and_then(Value::as_str)
                .or_else(|| price.get("financialCurrency").and_then(Value::as_str))
        })
        .map(str::trim)
        .filter(|currency| !currency.is_empty())
        .map(|currency| currency.to_ascii_uppercase());
    let major = root.get("majorHoldersBreakdown");
    let insiders_percent = raw_f64(major.and_then(|m| m.get("insidersPercentHeld")))
        .map(|value| round2(value * 100.0));
    let institutions_percent = raw_f64(major.and_then(|m| m.get("institutionsPercentHeld")))
        .map(|value| round2(value * 100.0));
    let institutions_float_percent =
        raw_f64(major.and_then(|m| m.get("institutionsFloatPercentHeld")))
            .map(|value| round2(value * 100.0));
    let institutions_count = raw_i64(major.and_then(|m| m.get("institutionsCount")));

    let mut holders: Vec<InstitutionalHolder> = Vec::new();
    if let Some(items) = root
        .get("institutionOwnership")
        .and_then(|ownership| ownership.get("ownershipList"))
        .and_then(Value::as_array)
    {
        for item in items {
            let name = item
                .get("organization")
                .and_then(Value::as_str)
                .map(str::trim)
                .unwrap_or("");
            if name.is_empty() {
                continue;
            }
            let Some(percent_held) =
                raw_f64(item.get("pctHeld")).map(|value| round2(value * 100.0))
            else {
                continue;
            };
            // Some non-US listings return a list of negligible filers; skip those.
            if percent_held < 0.05 {
                continue;
            }
            let report_date = item.get("reportDate").and_then(|date| {
                raw_i64(Some(date))
                    .and_then(|ts| DateTime::<Utc>::from_timestamp(ts, 0))
                    .map(|dt| dt.format("%Y-%m-%d").to_string())
                    .or_else(|| {
                        date.get("fmt")
                            .and_then(Value::as_str)
                            .map(str::to_string)
                    })
            });
            holders.push(InstitutionalHolder {
                name: name.split_whitespace().collect::<Vec<_>>().join(" "),
                percent_held,
                shares: raw_f64(item.get("position")).map(|value| value.round()),
                value: raw_f64(item.get("value")),
                change_percent: raw_f64(item.get("pctChange"))
                    .map(|value| round2(value * 100.0)),
                report_date,
            });
        }
    }
    holders.sort_by(|a, b| {
        b.percent_held
            .partial_cmp(&a.percent_held)
            .unwrap_or(std::cmp::Ordering::Equal)
    });
    if insiders_percent.is_none() && institutions_percent.is_none() && holders.is_empty() {
        return None;
    }
    let as_of = holders
        .iter()
        .filter_map(|holder| holder.report_date.clone())
        .max();
    Some(InstrumentOwnership {
        insiders_percent,
        institutions_percent,
        institutions_float_percent,
        institutions_count,
        holders,
        currency,
        as_of,
        source: "Yahoo Finance".into(),
    })
}

fn parse_yahoo_financials(root: &Value) -> Option<StockFinancials> {
    let results = root.pointer("/timeseries/result")?.as_array()?;
    let mut series: Vec<(String, Vec<(String, f64)>)> = Vec::new();
    let mut dates: Vec<String> = Vec::new();
    let mut currency: Option<String> = None;
    for item in results {
        let key = item
            .pointer("/meta/type/0")
            .and_then(Value::as_str)
            .unwrap_or("")
            .to_string();
        if key.is_empty() {
            continue;
        }
        let mut points: Vec<(String, f64)> = Vec::new();
        if let Some(rows) = item.get(&key).and_then(Value::as_array) {
            for row in rows {
                let date = row.get("asOfDate").and_then(Value::as_str).unwrap_or("");
                if date.is_empty() {
                    continue;
                }
                if currency.is_none() {
                    currency = row
                        .get("currencyCode")
                        .and_then(Value::as_str)
                        .filter(|c| !c.trim().is_empty())
                        .map(|c| c.trim().to_ascii_uppercase());
                }
                if let Some(value) = row
                    .get("reportedValue")
                    .and_then(|rv| rv.get("raw"))
                    .and_then(Value::as_f64)
                {
                    points.push((date.to_string(), value));
                    if !dates.iter().any(|d| d == date) {
                        dates.push(date.to_string());
                    }
                }
            }
        }
        if !points.is_empty() {
            series.push((key, points));
        }
    }
    if dates.is_empty() {
        return None;
    }
    dates.sort();
    // Show the six most recent fiscal years.
    if dates.len() > 6 {
        dates = dates.split_off(dates.len() - 6);
    }
    let years: Vec<i32> = dates
        .iter()
        .filter_map(|d| d.get(0..4).and_then(|y| y.parse::<i32>().ok()))
        .collect();
    if years.len() != dates.len() {
        return None;
    }

    let value_for = |key: &str, date: &str| -> Option<f64> {
        series
            .iter()
            .find(|(k, _)| k == key)
            .and_then(|(_, pts)| pts.iter().find(|(d, _)| d == date).map(|(_, v)| *v))
    };
    let build_row = |label: &str, keys: &[&str], emphasis: bool| -> Option<FinancialRow> {
        let mut values: Vec<Option<f64>> = Vec::with_capacity(dates.len());
        let mut any = false;
        for date in &dates {
            let mut value = None;
            for key in keys {
                if let Some(v) = value_for(key, date) {
                    value = Some(v);
                    break;
                }
            }
            if value.is_some() {
                any = true;
            }
            values.push(value);
        }
        if !any {
            return None;
        }
        Some(FinancialRow {
            label: label.to_string(),
            values,
            emphasis,
        })
    };

    let income_specs: [(&str, &[&str], bool); 13] = [
        ("Revenue", &["annualOperatingRevenue", "annualTotalRevenue"], true),
        ("Cost of revenue", &["annualCostOfRevenue"], false),
        ("Gross profit", &["annualGrossProfit"], false),
        ("Research & development", &["annualResearchAndDevelopment"], false),
        (
            "Selling, general & admin",
            &["annualSellingGeneralAndAdministration"],
            false,
        ),
        ("Operating expenses", &["annualOperatingExpense"], false),
        ("Operating income", &["annualOperatingIncome"], true),
        ("EBITDA", &["annualNormalizedEBITDA", "annualEBITDA"], false),
        ("EBIT", &["annualEBIT"], false),
        ("Interest expense", &["annualInterestExpense"], false),
        ("Pre-tax income", &["annualPretaxIncome"], false),
        ("Income tax", &["annualTaxProvision"], false),
        (
            "Net income",
            &["annualNetIncomeCommonStockholders", "annualNetIncome"],
            true,
        ),
    ];
    let income: Vec<FinancialRow> = income_specs
        .iter()
        .filter_map(|(label, keys, emphasis)| build_row(label, keys, *emphasis))
        .collect();

    let balance_specs: [(&str, &[&str], bool); 15] = [
        ("Current assets", &["annualCurrentAssets"], false),
        ("Cash & equivalents", &["annualCashAndCashEquivalents"], false),
        ("Accounts receivable", &["annualAccountsReceivable"], false),
        ("Inventory", &["annualInventory"], false),
        ("Non-current assets", &["annualTotalNonCurrentAssets"], false),
        ("Property, plant & equipment", &["annualNetPPE"], false),
        ("Goodwill", &["annualGoodwill"], false),
        ("Total assets", &["annualTotalAssets"], true),
        ("Current liabilities", &["annualCurrentLiabilities"], false),
        ("Accounts payable", &["annualAccountsPayable"], false),
        ("Total debt", &["annualTotalDebt"], false),
        ("Long-term debt", &["annualLongTermDebt"], false),
        ("Shareholders' equity", &["annualStockholdersEquity"], true),
        ("Common stock", &["annualCommonStock"], false),
        ("Retained earnings", &["annualRetainedEarnings"], false),
    ];
    let mut balance: Vec<FinancialRow> = balance_specs
        .iter()
        .filter_map(|(label, keys, emphasis)| build_row(label, keys, *emphasis))
        .collect();
    // Yahoo has no total liabilities field, so derive it from total assets
    // minus shareholders' equity.
    let mut liability_values: Vec<Option<f64>> = Vec::with_capacity(dates.len());
    let mut any_liabilities = false;
    for date in &dates {
        let value = match (
            value_for("annualTotalAssets", date),
            value_for("annualStockholdersEquity", date),
        ) {
            (Some(assets), Some(equity)) => Some(assets - equity),
            _ => None,
        };
        if value.is_some() {
            any_liabilities = true;
        }
        liability_values.push(value);
    }
    if any_liabilities {
        let insert_at = balance
            .iter()
            .position(|row| row.label == "Long-term debt")
            .map(|i| i + 1)
            .unwrap_or(balance.len());
        balance.insert(
            insert_at,
            FinancialRow {
                label: "Total liabilities".to_string(),
                values: liability_values,
                emphasis: false,
            },
        );
    }

    let cashflow_specs: [(&str, &[&str], bool); 5] = [
        ("Operating cash flow", &["annualOperatingCashFlow"], true),
        ("Capital expenditure", &["annualCapitalExpenditure"], false),
        ("Free cash flow", &["annualFreeCashFlow"], true),
        ("Dividends paid", &["annualCashDividendsPaid"], false),
        ("Share buybacks", &["annualRepurchaseOfCapitalStock"], false),
    ];
    let cashflow: Vec<FinancialRow> = cashflow_specs
        .iter()
        .filter_map(|(label, keys, emphasis)| build_row(label, keys, *emphasis))
        .collect();

    if income.is_empty() && balance.is_empty() && cashflow.is_empty() {
        return None;
    }
    Some(StockFinancials {
        years,
        period_ends: dates,
        currency,
        income,
        balance,
        cashflow,
        source: "Yahoo Finance".to_string(),
    })
}

/// Current valuation, dividend, and cash flow figures from Yahoo quoteSummary.
fn parse_yahoo_key_figures(root: &Value) -> Option<StockKeyFigures> {
    let summary = root.get("summaryDetail");
    let stats = root.get("defaultKeyStatistics");
    let financial = root.get("financialData");
    let sum = |key: &str| raw_f64(summary.and_then(|v| v.get(key)));
    let stat = |key: &str| raw_f64(stats.and_then(|v| v.get(key)));
    let fin = |key: &str| raw_f64(financial.and_then(|v| v.get(key)));

    let pe_ratio = sum("trailingPE")
        .or_else(|| stat("trailingPE"))
        .filter(|v| *v > 0.0);
    let peg_ratio = stat("pegRatio")
        .or_else(|| stat("trailingPegRatio"))
        .filter(|v| *v > 0.0);
    let dividend_rate = sum("dividendRate")
        .or_else(|| sum("trailingAnnualDividendRate"))
        .filter(|v| *v > 0.0);
    // Yahoo reports yields and payout ratios as fractions. Convert to percent.
    let to_percent = |v: f64| round2(if v.abs() <= 1.0 { v * 100.0 } else { v });
    let dividend_yield_percent = sum("dividendYield")
        .or_else(|| sum("trailingAnnualDividendYield"))
        .filter(|v| *v >= 0.0)
        .map(to_percent);
    let payout_ratio_percent = sum("payoutRatio")
        .filter(|v| *v >= 0.0)
        .map(to_percent);
    let ex_dividend_date = yahoo_date_string(summary.and_then(|v| v.get("exDividendDate")))
        .or_else(|| yahoo_date_string(stats.and_then(|v| v.get("lastDividendDate"))));
    let operating_cashflow = fin("operatingCashflow");
    let free_cashflow = fin("freeCashflow");
    let market_cap = sum("marketCap").or_else(|| {
        raw_f64(root.pointer("/price/marketCap"))
    });
    // KCV (price to cash flow): market cap divided by operating cash flow.
    let price_to_cashflow = match (market_cap, operating_cashflow) {
        (Some(cap), Some(cash)) if cap > 0.0 && cash > 0.0 => Some(round2(cap / cash)),
        _ => None,
    };
    let currency = financial
        .and_then(|v| v.get("financialCurrency"))
        .and_then(Value::as_str)
        .or_else(|| summary.and_then(|v| v.get("currency")).and_then(Value::as_str))
        .or_else(|| root.pointer("/price/currency").and_then(Value::as_str))
        .map(|c| c.trim().to_ascii_uppercase())
        .filter(|c| !c.is_empty());

    if pe_ratio.is_none()
        && peg_ratio.is_none()
        && dividend_rate.is_none()
        && dividend_yield_percent.is_none()
        && operating_cashflow.is_none()
        && free_cashflow.is_none()
        && price_to_cashflow.is_none()
    {
        return None;
    }
    Some(StockKeyFigures {
        pe_ratio,
        peg_ratio,
        dividend_rate,
        dividend_yield_percent,
        payout_ratio_percent,
        ex_dividend_date,
        operating_cashflow,
        free_cashflow,
        price_to_cashflow,
        currency,
        source: "Yahoo Finance".to_string(),
    })
}

/// Format a Yahoo date object (either `fmt: YYYY-MM-DD` or a raw epoch) as YYYY-MM-DD.
fn yahoo_date_string(value: Option<&Value>) -> Option<String> {
    let value = value?;
    if let Some(fmt) = value.get("fmt").and_then(Value::as_str) {
        let b = fmt.as_bytes();
        if b.len() == 10 && b[4] == b'-' && b[7] == b'-' {
            return Some(fmt.to_string());
        }
    }
    let ts = value
        .get("raw")
        .and_then(Value::as_i64)
        .or_else(|| value.as_i64());
    ts.and_then(|t| DateTime::from_timestamp(t, 0))
        .map(|dt| dt.date_naive().format("%Y-%m-%d").to_string())
}

fn parse_yahoo_profile(root: &Value) -> Option<InstrumentProfile> {
    let profile = root.get("assetProfile")?;
    let clean = |key: &str| {
        profile
            .get(key)
            .and_then(Value::as_str)
            .map(str::trim)
            .filter(|value| !value.is_empty() && !value.eq_ignore_ascii_case("n/a"))
            .map(str::to_string)
    };
    let country = clean("country");
    let sector = clean("sector");
    let industry = clean("industry");
    if country.is_none() && sector.is_none() && industry.is_none() {
        return None;
    }
    Some(InstrumentProfile {
        country,
        sector,
        industry,
        source: "Yahoo Finance".into(),
    })
}

fn chart_to_quote(symbol: &str, json: &Value) -> AppResult<Quote> {
    let result = json
        .pointer("/chart/result/0")
        .ok_or_else(|| AppError::provider(format!("Yahoo Finance returned no quote for {symbol}.")))?;
    let meta = result.get("meta").cloned().unwrap_or(Value::Null);

    let closes: Vec<f64> = result
        .pointer("/indicators/quote/0/close")
        .and_then(Value::as_array)
        .map(|arr| {
            arr.iter()
                .filter_map(Value::as_f64)
                .filter(|v| v.is_finite() && *v > 0.0)
                .collect()
        })
        .unwrap_or_default();

    let price = meta
        .get("regularMarketPrice")
        .and_then(Value::as_f64)
        .filter(|v| v.is_finite() && *v > 0.0)
        .or_else(|| closes.last().copied())
        .ok_or_else(|| AppError::provider(format!("No current price available for {symbol}.")))?;

    let meta_pct = meta
        .get("regularMarketChangePercent")
        .and_then(Value::as_f64)
        .filter(|v| v.is_finite());
    let (previous_close, change, change_percent) = if let Some(pct) = meta_pct {
        let denom = 1.0 + pct / 100.0;
        let prev = if denom > 0.01 { price / denom } else { price };
        (Some(prev), Some(price - prev), Some(pct))
    } else if closes.len() >= 2 {
        let prev = closes[closes.len() - 2];
        let chg = price - prev;
        let pct = if prev != 0.0 { chg / prev * 100.0 } else { 0.0 };
        (Some(prev), Some(chg), Some(pct))
    } else {
        let prev = meta.get("chartPreviousClose").and_then(Value::as_f64);
        match prev {
            Some(p) => {
                let chg = price - p;
                let pct = if p != 0.0 { chg / p * 100.0 } else { 0.0 };
                (Some(p), Some(chg), Some(pct))
            }
            None => (None, None, None),
        }
    };

    let market_time = meta
        .get("regularMarketTime")
        .and_then(Value::as_i64)
        .and_then(|ts| DateTime::from_timestamp(ts, 0))
        .map(|dt| dt.to_rfc3339());

    Ok(Quote {
        price,
        previous_close,
        change,
        change_percent,
        day_high: meta.get("regularMarketDayHigh").and_then(Value::as_f64),
        day_low: meta.get("regularMarketDayLow").and_then(Value::as_f64),
        fifty_two_week_high: meta.get("fiftyTwoWeekHigh").and_then(Value::as_f64),
        fifty_two_week_low: meta.get("fiftyTwoWeekLow").and_then(Value::as_f64),
        currency: meta
            .get("currency")
            .and_then(Value::as_str)
            .unwrap_or("EUR")
            .to_string(),
        symbol: meta
            .get("symbol")
            .and_then(Value::as_str)
            .unwrap_or(symbol)
            .to_string(),
        exchange: meta
            .get("fullExchangeName")
            .and_then(Value::as_str)
            .or_else(|| meta.get("exchangeName").and_then(Value::as_str))
            .map(str::to_string),
        market_time,
        price_eur: None,
        fx_rate: None,
        as_of: Utc::now().to_rfc3339(),
        stale: false,
    })
}

fn chart_to_history(symbol: &str, json: &Value, label: &str) -> AppResult<History> {
    let result = json
        .pointer("/chart/result/0")
        .ok_or_else(|| AppError::provider(format!("Yahoo Finance returned no history for {symbol}.")))?;
    let timestamps = result
        .get("timestamp")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    let quote_closes = result
        .pointer("/indicators/quote/0/close")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    let adj_closes = result
        .pointer("/indicators/adjclose/0/adjclose")
        .and_then(Value::as_array)
        .cloned();

    let source: &Vec<Value> = match adj_closes.as_ref() {
        Some(adj) if adj.len() == timestamps.len() => adj,
        _ => &quote_closes,
    };

    let mut points = Vec::new();
    for (i, ts) in timestamps.iter().enumerate() {
        let Some(ts) = ts.as_i64() else { continue };
        let Some(close) = source.get(i).and_then(Value::as_f64) else {
            continue;
        };
        if !close.is_finite() || close <= 0.0 {
            continue;
        }
        let Some(dt) = DateTime::from_timestamp(ts, 0) else {
            continue;
        };
        points.push(HistoryPoint {
            date: dt.format("%Y-%m-%d").to_string(),
            close,
        });
    }
    if points.is_empty() {
        return Err(AppError::provider(format!(
            "No usable price history was returned for {symbol}."
        )));
    }
    let currency = result
        .pointer("/meta/currency")
        .and_then(Value::as_str)
        .unwrap_or("EUR")
        .to_string();
    Ok(History {
        symbol: symbol.to_string(),
        currency,
        range: label.to_string(),
        points,
        stale: false,
    })
}

fn normalize_code(raw: &str) -> String {
    raw.chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .map(|c| c.to_ascii_uppercase())
        .collect()
}

/// A 12-character ISIN with a valid check digit.
pub fn is_isin(raw: &str) -> bool {
    let s = normalize_code(raw);
    if s.len() != 12 || !s.chars().take(2).all(|c| c.is_ascii_alphabetic()) {
        return false;
    }
    if !s.chars().all(|c| c.is_ascii_alphanumeric()) {
        return false;
    }
    let expanded: String = s[..11]
        .chars()
        .map(|c| {
            if c.is_ascii_digit() {
                c.to_string()
            } else {
                (c as u8 - b'A' + 10).to_string()
            }
        })
        .collect();
    let mut sum = 0u32;
    let digits: Vec<u32> = expanded.chars().filter_map(|c| c.to_digit(10)).collect();
    let start_double = digits.len() % 2 == 1;
    for (i, d) in digits.iter().enumerate() {
        let mut v = *d;
        if (i % 2 == 0) == start_double {
            v *= 2;
            if v > 9 {
                v -= 9;
            }
        }
        sum += v;
    }
    let check = (10 - (sum % 10)) % 10;
    s.chars()
        .last()
        .and_then(|c| c.to_digit(10))
        .map(|d| d == check)
        .unwrap_or(false)
}

fn isin_check_digit(payload: &str) -> Option<char> {
    if payload.len() != 11 || !payload.chars().all(|c| c.is_ascii_alphanumeric()) {
        return None;
    }
    let expanded: String = payload
        .to_uppercase()
        .chars()
        .map(|c| {
            if c.is_ascii_digit() {
                c.to_string()
            } else {
                (c as u8 - b'A' + 10).to_string()
            }
        })
        .collect();
    let digits: Vec<u32> = expanded.chars().filter_map(|c| c.to_digit(10)).collect();
    // The check digit is not doubled, so the rightmost payload digit is doubled.
    let mut sum = 0u32;
    for (i, d) in digits.iter().rev().enumerate() {
        let mut v = *d;
        if i % 2 == 0 {
            v *= 2;
            if v > 9 {
                v -= 9;
            }
        }
        sum += v;
    }
    let check = (10 - (sum % 10)) % 10;
    char::from_digit(check, 10)
}

/// A 6-character WKN (letters and digits, no check digit).
pub fn is_wkn(raw: &str) -> bool {
    let s = normalize_code(raw);
    s.len() == 6 && s.chars().all(|c| c.is_ascii_alphanumeric())
}

pub fn wkn_from_de_isin(isin: &str) -> Option<String> {
    let s = normalize_code(isin);
    if !is_isin(&s) || !s.starts_with("DE") {
        return None;
    }
    let nsin = &s[2..11];
    let wkn = if let Some(rest) = nsin.strip_prefix("000") {
        rest
    } else {
        nsin.trim_start_matches('0')
    };
    if wkn.is_empty() {
        None
    } else {
        Some(wkn.to_string())
    }
}

/// German numeric WKNs map mechanically to a DE ISIN. Alphanumeric WKNs do not.
pub fn derive_de_isin(wkn: &str) -> Option<String> {
    let s = normalize_code(wkn);
    if s.len() != 6 || !s.chars().all(|c| c.is_ascii_digit()) {
        return None;
    }
    let payload = format!("DE000{s}");
    let check = isin_check_digit(&payload)?;
    Some(format!("{payload}{check}"))
}

fn map_onvista_type(entity_type: &str, sub_type: Option<&str>, display: Option<&str>) -> String {
    let e = entity_type.to_uppercase();
    let s = sub_type.unwrap_or("").to_uppercase();
    let d = display.unwrap_or("").to_uppercase();
    if s.contains("ETF") || d == "ETF" || d.contains("ETC") {
        return "ETF".to_string();
    }
    match e.as_str() {
        "STOCK" => "Stock".to_string(),
        "FUND" => "Fund".to_string(),
        "INDEX" => "Index".to_string(),
        "BOND" => "Bond".to_string(),
        "CURRENCY" | "CRYPTO" | "CRYPTOCURRENCY" => "Crypto".to_string(),
        "COMMODITY" => "Commodity".to_string(),
        "DERIVATIVE" => "Certificate".to_string(),
        _ => {
            if d.contains("AKTIE") {
                "Stock".to_string()
            } else if d.contains("FONDS") {
                "Fund".to_string()
            } else {
                "Other".to_string()
            }
        }
    }
}

fn asset_type_from_figi(figi: &FigiData, name: &str) -> String {
    let st = figi
        .security_type
        .clone()
        .unwrap_or_default()
        .to_uppercase();
    let sector = figi
        .market_sector
        .clone()
        .unwrap_or_default()
        .to_uppercase();
    let lower_name = name.to_lowercase();
    if st.contains("MUTUAL FUND") || st.contains("ETP") || st.contains("ETF") {
        if lower_name.contains("etf") || lower_name.contains("ucits") {
            "ETF".to_string()
        } else {
            "Fund".to_string()
        }
    } else if st.contains("COMMON STOCK") || st.contains("EQUITY") {
        "Stock".to_string()
    } else if sector == "INDEX" || st.contains("INDEX") {
        "Index".to_string()
    } else if sector == "CORP" || sector == "GOVT" || st.contains("BOND") || st.contains("NOTE") {
        "Bond".to_string()
    } else {
        "Other".to_string()
    }
}

fn figi_to_yahoo(ticker: &str, exch_code: &str) -> Option<String> {
    let t = ticker.trim().to_uppercase();
    if t.is_empty() {
        return None;
    }
    let suffix = match exch_code.to_uppercase().as_str() {
        "GY" => ".DE",
        "GF" => ".F",
        "GS" => ".SG",
        "NA" => ".AS",
        "LN" => ".L",
        "FP" => ".PA",
        "SW" => ".SW",
        "SM" => ".MC",
        "IM" => ".MI",
        "BB" => ".BR",
        "SS" => ".ST",
        "JP" | "JT" => ".T",
        "HK" => ".HK",
        "CN" => ".TO",
        "AU" => ".AX",
        "IN" => ".NS",
        "KS" => ".KS",
        "TW" => ".TW",
        "SI" => ".SI",
        "MK" => ".KL",
        "TB" => ".BK",
        "SA" => ".SA",
        "SJ" => ".JO",
        "TI" => ".IS",
        "MX" => ".MX",
        "AV" => ".VI",
        "WX" => ".WA",
        "PW" => ".PR",
        "PS" => ".PS",
        "IR" => ".IR",
        "IC" => ".IC",
        "NZ" => ".NZ",
        "AT" => ".AT",
        "US" | "UN" | "UW" | "UA" | "UC" | "UP" | "UB" | "UM" | "UX" | "UD" | "UF" | "VY" => "",
        _ => return None,
    };
    Some(format!("{t}{suffix}"))
}

fn fx_base(currency: &str) -> (String, f64) {
    match currency {
        "GBp" | "GBX" => ("GBP".to_string(), 100.0),
        "ZAc" | "ZAC" => ("ZAR".to_string(), 100.0),
        "ILA" => ("ILS".to_string(), 100.0),
        other => (other.to_uppercase(), 1.0),
    }
}

fn is_fresh(updated_at: &str, ttl_secs: i64) -> bool {
    DateTime::parse_from_rfc3339(updated_at)
        .map(|dt| {
            let age = Utc::now().signed_duration_since(dt.with_timezone(&Utc));
            age.num_seconds() >= -60 && age.num_seconds() < ttl_secs
        })
        .unwrap_or(false)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_isins_and_derives_german_wkn() {
        assert!(is_isin("DE0007164600"));
        assert!(is_isin("US0378331005"));
        assert!(is_isin("IE00BK5BQT80"));
        assert!(!is_isin("DE0007164601"));
        assert!(!is_isin("hello"));
        assert_eq!(wkn_from_de_isin("DE0007164600").as_deref(), Some("716460"));
        assert_eq!(wkn_from_de_isin("DE0005933931").as_deref(), Some("593393"));
        assert_eq!(wkn_from_de_isin("IE00BK5BQT80"), None);
    }

    #[test]
    fn derives_de_isin_from_numeric_wkn() {
        assert_eq!(derive_de_isin("716460").as_deref(), Some("DE0007164600"));
        assert_eq!(derive_de_isin("593393").as_deref(), Some("DE0005933931"));
        assert_eq!(derive_de_isin("A2PKXG"), None);
        assert!(is_isin(&derive_de_isin("514000").unwrap()));
    }

    #[test]
    fn detects_wkns() {
        assert!(is_wkn("716460"));
        assert!(is_wkn("A2PKXG"));
        assert!(!is_wkn("71646"));
        assert!(!is_wkn("7164600"));
    }

    #[test]
    fn maps_pence_currency() {
        assert_eq!(fx_base("GBp"), ("GBP".to_string(), 100.0));
        assert_eq!(fx_base("USD"), ("USD".to_string(), 1.0));
        assert_eq!(fx_base("EUR"), ("EUR".to_string(), 1.0));
    }

    #[test]
    fn parses_chart_quote_and_history() {
        let json: Value = serde_json::from_str(
            r#"{"chart":{"result":[{"meta":{"currency":"EUR","symbol":"TEST.DE","fullExchangeName":"XETRA","regularMarketPrice":100.0,"regularMarketChangePercent":2.0,"regularMarketTime":1798026495,"fiftyTwoWeekHigh":120.0,"fiftyTwoWeekLow":70.0},"timestamp":[1797840000,1797926400,1798012800],"indicators":{"quote":[{"close":[97.0,98.0,100.0]}],"adjclose":[{"adjclose":[96.0,97.0,99.0]}]}}]}}"#,
        )
        .unwrap();
        let quote = chart_to_quote("TEST.DE", &json).unwrap();
        assert!((quote.price - 100.0).abs() < 1e-9);
        assert!((quote.change_percent.unwrap() - 2.0).abs() < 1e-9);
        assert!((quote.previous_close.unwrap() - 98.0392).abs() < 0.01);
        let hist = chart_to_history("TEST.DE", &json, "1y").unwrap();
        assert_eq!(hist.points.len(), 3);
        assert_eq!(hist.points[2].close, 99.0);
        assert_eq!(hist.points[0].date, "2026-12-21");
    }

    #[test]
    fn parses_justetf_composition() {
        let html = r#"
        <div><strong data-testid="tl_etf-holdings_top-holdings_label">Weight of top 10 holdings</strong>
        <div data-testid="tl_etf-holdings_top-holdings_count">out of 3,559</div></div>
        <span data-testid="tl_etf-holdings_top-holdings_weight">23.53%</span>
        <table><tbody>
        <tr data-testid="etf-holdings_top-holdings_row">
          <td><a data-testid="tl_etf-holdings_top-holdings_link_name" href="/en/stock-profiles/US0378331005" title="Apple"><span>Apple</span></a></td>
          <td><span data-testid="tl_etf-holdings_top-holdings_value_percentage">4.74%</span></td>
        </tr>
        <tr data-testid="etf-holdings_top-holdings_row">
          <td><a data-testid="tl_etf-holdings_top-holdings_link_name" href="/en/stock-profiles/US67066G1040" title="NVIDIA Corp."><span>NVIDIA Corp.</span></a></td>
          <td><span data-testid="tl_etf-holdings_top-holdings_value_percentage">4.55%</span></td>
        </tr>
        </tbody></table>
        <tr data-testid="etf-holdings_countries_row"><td data-testid="tl_etf-holdings_countries_value_name">United States</td><td><span data-testid="tl_etf-holdings_countries_value_percentage">60.35%</span></td></tr>
        <tr data-testid="etf-holdings_countries_row"><td data-testid="tl_etf-holdings_countries_value_name">Japan</td><td><span data-testid="tl_etf-holdings_countries_value_percentage">5.87%</span></td></tr>
        <tr data-testid="etf-holdings_sectors_row"><td data-testid="tl_etf-holdings_sectors_value_name">Technology</td><td><span data-testid="tl_etf-holdings_sectors_value_percentage">35.26%</span></td></tr>
        <div data-testid="tl_etf-holdings_reference-date">As of 31/10/2026</div>
        <table>
        <tr data-testid="etf-basics_row_ter"><td>Total expense ratio</td><td><div class="val" data-testid="tl_etf-basics_value_ter"><span data-testid="tl_etf-basics_value_ter">0.14% p.a.</span></div></td></tr>
        <tr data-testid="etf-basics_row_replication"><td>Replication</td><td><span class="val" data-testid="tl_etf-basics_value_replication">Physical</span> (<span class="val2" data-testid="tl_etf-basics_value_replication-method">Optimized sampling</span>)</td></tr>
        <tr data-testid="etf-basics_row_fund-currency"><td>Fund currency</td><td class="val" data-testid="tl_etf-basics_value_fund-currency">USD</td></tr>
        <tr data-testid="etf-basics_row_index-name"><td>Index</td><td><div class="val" data-testid="tl_etf-basics_value_index-name">FTSE All-World</div></td></tr>
        <tr data-testid="etf-basics_row_fund-size"><td>Fund size</td><td><div> EUR 61,883 m <span class="indicator-3" data-testid="tl_etf-basics_value_fund-size_indicator"></span></div></td></tr>
        <tr data-testid="etf-basics_row_launch-date"><td>Inception/ Listing Date</td><td class="val2" data-testid="tl_etf-basics_value_launch-date">23 July 2019</td></tr>
        <tr data-testid="etf-basics_row_distribution-policy"><td>Distribution policy</td><td class="val" data-testid="tl_etf-basics_value_distribution-policy">Accumulating</td></tr>
        <tr data-testid="etf-basics_row-domicile-country"><td>Fund domicile</td><td class="val" data-testid="tl_etf-basics_value_domicile-country">Ireland</td></tr>
        </table>
        "#;
        let composition = parse_justetf_html(html).unwrap();
        assert_eq!(composition.holdings.len(), 2);
        assert_eq!(composition.holdings[0].name, "Apple");
        assert_eq!(composition.holdings[0].isin.as_deref(), Some("US0378331005"));
        assert_eq!(composition.holdings[1].name, "NVIDIA Corp.");
        assert!((composition.holdings[1].weight_percent - 4.55).abs() < 1e-9);
        assert_eq!(composition.countries.len(), 2);
        assert_eq!(composition.countries[0].name, "United States");
        assert_eq!(composition.sectors.len(), 1);
        assert_eq!(composition.sectors[0].name, "Technology");
        assert_eq!(composition.holdings_count, Some(3559));
        assert_eq!(composition.top_weight_percent, Some(23.53));
        assert_eq!(composition.as_of.as_deref(), Some("2026-10-31"));
        assert_eq!(composition.source, "justETF");
        assert_eq!(composition.ter_percent, Some(0.14));
        assert_eq!(composition.distribution_policy.as_deref(), Some("Accumulating"));
        assert_eq!(
            composition.replication.as_deref(),
            Some("Physical (Optimized sampling)")
        );
        assert_eq!(composition.fund_size, Some(61883.0));
        assert_eq!(composition.fund_size_currency.as_deref(), Some("EUR"));
        assert_eq!(composition.launch_date.as_deref(), Some("2019-07-23"));
        assert_eq!(composition.fund_currency.as_deref(), Some("USD"));
        assert_eq!(composition.index_name.as_deref(), Some("FTSE All-World"));
        assert_eq!(composition.domicile.as_deref(), Some("Ireland"));
    }

    #[test]
    fn parses_justetf_ajax_country_rows() {
        let xml = r#"<ajax-response><component id="countriesTable"><![CDATA[
        <table><tbody>
        <tr data-testid="etf-holdings_countries_row"><td data-testid="tl_etf-holdings_countries_value_name">United States</td><td><span data-testid="tl_etf-holdings_countries_value_percentage">60.35%</span></td></tr>
        <tr data-testid="etf-holdings_countries_row"><td data-testid="tl_etf-holdings_countries_value_name">Cayman Islands</td><td><span data-testid="tl_etf-holdings_countries_value_percentage">1.20%</span></td></tr>
        </tbody></table>]]></component></ajax-response>"#;
        let rows = parse_justetf_table(
            xml,
            "etf-holdings_countries_row",
            "tl_etf-holdings_countries_value_name",
            "tl_etf-holdings_countries_value_percentage",
        );
        assert_eq!(rows.len(), 2);
        assert_eq!(rows[1].name, "Cayman Islands");
        assert!((rows[1].weight_percent - 1.2).abs() < 1e-9);
    }

    #[test]
    fn parses_yahoo_fund_composition_and_ownership() {
        let fund: Value = serde_json::from_str(
            r#"{
          "topHoldings": {
            "holdings": [
              {"symbol": "AAPL", "holdingName": "Apple Inc", "holdingPercent": {"raw": 0.0508899, "fmt": "5.09%"}},
              {"symbol": "MSFT", "holdingName": "Microsoft Corp", "holdingPercent": {"raw": 0.04, "fmt": "4.00%"}}
            ],
            "sectorWeightings": [
              {"realestate": {"raw": 0.0183}},
              {"technology": {"raw": 0.3526}},
              {"consumer_cyclical": {"raw": 0.1}}
            ]
          },
          "fundProfile": {"family": "Vanguard Group (Ireland) Limited", "legalType": "ETF"}
        }"#,
        )
        .unwrap();
        let composition = parse_yahoo_fund_composition(&fund).unwrap();
        assert_eq!(composition.holdings.len(), 2);
        assert_eq!(composition.holdings[0].symbol.as_deref(), Some("AAPL"));
        assert!((composition.holdings[0].weight_percent - 5.09).abs() < 1e-9);
        assert_eq!(composition.sectors[0].name, "Technology");
        assert_eq!(composition.sectors[1].name, "Consumer cyclical");
        assert_eq!(composition.sectors[2].name, "Real estate");
        assert_eq!(
            composition.fund_family.as_deref(),
            Some("Vanguard Group (Ireland) Limited")
        );
        assert_eq!(composition.top_weight_percent, Some(9.09));
        assert!(composition.countries.is_empty());

        let stock: Value = serde_json::from_str(
            r#"{
          "institutionOwnership": {"ownershipList": [
            {"reportDate": {"raw": 1790726400, "fmt": "2026-09-30"}, "organization": "Blackrock Inc.", "pctHeld": {"raw": 0.0809}, "position": {"raw": 1940885915}, "value": {"raw": 262660094430, "fmt": "262.66B"}, "pctChange": {"raw": -0.0005}},
            {"reportDate": {"raw": 1790726400, "fmt": "2026-09-30"}, "organization": "Tiny Filer", "pctHeld": {"raw": 0.0001}},
            {"reportDate": {"raw": 1790726400, "fmt": "2026-09-30"}, "organization": "Vanguard Capital Management LLC", "pctHeld": {"raw": 0.0642}}
          ]},
          "majorHoldersBreakdown": {
            "insidersPercentHeld": {"raw": 0.0405},
            "institutionsPercentHeld": {"raw": 0.7195},
            "institutionsFloatPercentHeld": {"raw": 0.7499},
            "institutionsCount": {"raw": 7842}
          },
          "price": {"currency": "USD", "exchangeName": "NasdaqGS"},
          "assetProfile": {"country": "United States", "sector": "Technology", "industry": "Semiconductors"}
        }"#,
        )
        .unwrap();
        let profile = parse_yahoo_profile(&stock).unwrap();
        assert_eq!(profile.country.as_deref(), Some("United States"));
        assert_eq!(profile.sector.as_deref(), Some("Technology"));
        assert_eq!(profile.industry.as_deref(), Some("Semiconductors"));
        assert_eq!(profile.source, "Yahoo Finance");
        assert!(parse_yahoo_profile(&serde_json::json!({})).is_none());
        let ownership = parse_yahoo_ownership(&stock).unwrap();
        assert_eq!(ownership.holders.len(), 2);
        assert_eq!(ownership.holders[0].name, "Blackrock Inc.");
        assert!((ownership.holders[0].percent_held - 8.09).abs() < 1e-9);
        assert_eq!(ownership.holders[0].shares, Some(1940885915.0));
        assert_eq!(ownership.holders[0].value, Some(262660094430.0));
        assert_eq!(ownership.currency.as_deref(), Some("USD"));
        assert_eq!(ownership.holders[0].report_date.as_deref(), Some("2026-09-30"));
        assert!((ownership.insiders_percent.unwrap() - 4.05).abs() < 1e-9);
        assert!((ownership.institutions_percent.unwrap() - 71.95).abs() < 1e-9);
        assert_eq!(ownership.institutions_count, Some(7842));
        assert_eq!(ownership.as_of.as_deref(), Some("2026-09-30"));
    }

    #[test]
    fn merges_fund_composition_sources() {
        let justetf = FundComposition {
            holdings: vec![FundHolding {
                name: "Apple".into(),
                isin: Some("US0378331005".into()),
                symbol: None,
                weight_percent: 4.74,
            }],
            countries: vec![
                FundWeight {
                    name: "United States".into(),
                    weight_percent: 60.35,
                },
                FundWeight {
                    name: "Other".into(),
                    weight_percent: 9.63,
                },
                FundWeight {
                    name: "Japan".into(),
                    weight_percent: 5.87,
                },
            ],
            sectors: Vec::new(),
            holdings_count: Some(3559),
            top_weight_percent: Some(23.53),
            as_of: Some("2026-10-31".into()),
            fund_family: None,
            legal_type: None,
            source: "justETF".into(),
            ..FundComposition::default()
        };
        let yahoo = FundComposition {
            sectors: vec![FundWeight {
                name: "Technology".into(),
                weight_percent: 35.26,
            }],
            fund_family: Some("Vanguard Group (Ireland) Limited".into()),
            legal_type: Some("ETF".into()),
            source: "Yahoo Finance".into(),
            ..FundComposition::default()
        };
        let merged = merge_fund_composition(Some(justetf), Some(yahoo), None).unwrap();
        assert_eq!(merged.source, "justETF");
        assert_eq!(merged.holdings.len(), 1);
        assert_eq!(merged.countries.len(), 3);
        assert_eq!(merged.countries[0].name, "United States");
        assert_eq!(merged.countries[1].name, "Japan");
        assert_eq!(merged.countries[2].name, "Other");
        assert_eq!(merged.sectors[0].name, "Technology");
        assert_eq!(
            merged.fund_family.as_deref(),
            Some("Vanguard Group (Ireland) Limited")
        );
        assert_eq!(merged.holdings_count, Some(3559));
        assert!(merge_fund_composition(None, Some(FundComposition::default()), None).is_none());
    }

    #[test]
    fn parses_extraetf_fund_analytics() {
        let detail = json!({
            "isin": "IE00B3F81R35",
            "fondname": "iShares Core € Corp Bond UCITS ETF (Dist)",
            "ter": 0.09,
            "distribution_policy": "Dividend",
            "replication_methodology_first_level": "Physical",
            "replication_methodology_second_level": "Optimized",
            "assets_under_management": 10140.0,
            "net_assets_currency": "EUR",
            "launch_date": "2009-03-06",
            "number_of_holding": 4289,
            "index_date_last_update": "2026-12-15",
            "bond_type_name": "Corporate bonds",
            "bond_rating_name": "Investment grade",
            "bond_maturity_name": "All durations",
            "return_1_year_real": -3.52,
            "yield_pa_3_years_real": 1.39,
            "yield_pa_5_years_real": -0.12,
            "return_since_launch_real": 65.03,
            "sustainability_name": "ESG",
            "sfdr": "8",
            "sri": { "value": 2 },
            "index_name": "Bloomberg Euro Corporate Bond",
            "tracking_difference_mean_currency": "EUR",
            "tracking_difference_mean_yearly_sort": -0.14,
            "tracking_difference_trailing_m12": -0.09,
            "tracking_difference_yearly": {
                "EUR": { "2024": -0.2, "2025": -0.11 }
            },
            "performance_yearly": {
                "EUR": { "2024": 4.61, "2025": 3.05, "2026": 0.12 }
            },
            "portfolio_breakdown": {
                "asset_allocation_exposure_list": [
                    { "name": "Stock", "value": 0 },
                    { "name": "Bond", "value": 99.83 },
                    { "name": "Cash", "value": 0.19 }
                ],
                "global_bond_exposure_list": [
                    { "name": "Corporate", "value": 60.37 },
                    { "name": "Government", "value": 0.27 },
                    { "name": "Cash", "value": 0.19 }
                ],
                "bond_eff_duration": 4.43,
                "bond_eff_maturity": 8.24,
                "yield_to_maturity": 4.1,
                "bond_curr_yield": 3.01,
                "bond_avg_coupon": 3.17,
                "bond_credit_rating_A": 43.26,
                "bond_credit_rating_BBB": 43.52,
                "bond_credit_rating_not_rated": 5.36,
                "bond_maturity_1_to_3_years": 23.78,
                "bond_maturity_3_to_5_years": 26.74
            }
        });
        let composition = parse_extraetf_detail(&detail);
        assert!(has_fund_data(&composition));
        assert_eq!(composition.asset_allocation.len(), 2);
        assert_eq!(composition.asset_allocation[0].name, "Bonds");
        let bond = composition.bond_stats.unwrap();
        assert_eq!(bond.bond_type.as_deref(), Some("Corporate bonds"));
        assert_eq!(bond.credit_quality.as_deref(), Some("Investment grade"));
        assert_eq!(bond.effective_duration, Some(4.43));
        assert_eq!(bond.yield_to_maturity, Some(4.1));
        assert_eq!(bond.bond_exposure.len(), 3);
        assert_eq!(bond.credit_ratings.len(), 3);
        assert_eq!(bond.maturity_buckets.len(), 2);
        assert_eq!(composition.annual_returns.len(), 4);
        assert_eq!(composition.yearly_returns.len(), 3);
        assert_eq!(composition.distribution_policy.as_deref(), Some("Distributing"));
        assert_eq!(composition.analytics_source.as_deref(), Some("extraETF"));
        let sustainability = composition.sustainability.unwrap();
        assert_eq!(sustainability.label.as_deref(), Some("ESG"));
        assert_eq!(sustainability.sfdr_article.as_deref(), Some("8"));
        assert_eq!(sustainability.risk_indicator, Some(2));
        assert_eq!(composition.index_name.as_deref(), Some("Bloomberg Euro Corporate Bond"));
        assert_eq!(composition.tracking_difference_percent, Some(-0.14));
        assert_eq!(composition.tracking_difference_1y_percent, Some(-0.09));
        assert_eq!(composition.tracking_difference_currency.as_deref(), Some("EUR"));
        assert_eq!(composition.tracking_difference_yearly.len(), 2);
        assert_eq!(composition.tracking_difference_yearly[1].name, "2025");
        assert_eq!(composition.tracking_difference_yearly[1].weight_percent, -0.11);
    }

    #[test]
    fn parses_eightmarketcap_page_rows() {
        let html = r#"
        <table><tbody>
        <tr>
          <td class="td-right" data-sort="1">1</td>
          <td class="name-td"><div class="company-name">Gold</div><div class="company-code">GOLD</div></td>
          <td class="td-right"><span class="badge badge-metal">GOLD</span></td>
          <td class="td-right" data-sort="25355212452325">$25.355 T</td>
          <td class="td-right" data-sort="3646.7">$3,646</td>
        </tr>
        <tr>
          <td class="td-right" data-sort="2">2</td>
          <td class="name-td"><div class="company-name">Apple</div><div class="company-code">AAPL</div></td>
          <td class="td-right"><span class="badge badge-company">AAPL</span></td>
          <td class="td-right" data-sort="5023339642880">$5.023 T</td>
          <td class="td-right" data-sort="345.67">$345.67</td>
        </tr>
        <tr>
          <td class="td-right" data-sort="3">3</td>
          <td class="name-td"><div class="company-name">Bitcoin</div><div class="company-code">BTC</div></td>
          <td class="td-right"><span class="badge badge-crypto">BTC</span></td>
          <td class="td-right" data-sort="990588112165">$990.58 B</td>
          <td class="td-right" data-sort="49229">$49,229</td>
        </tr>
        <tr>
          <td class="td-right" data-sort="4">4</td>
          <td class="name-td"><div class="company-name">Vanguard S&amp;P 500 ETF</div><div class="company-code">VOO</div></td>
          <td class="td-right"><span class="badge badge-etf">VOO</span></td>
          <td class="td-right" data-sort="1071035056128">$1.071 T</td>
          <td class="td-right" data-sort="680.68">$680.68</td>
        </tr>
        </tbody></table>"#;
        let assets = parse_eightmarketcap_page(html);
        assert_eq!(assets.len(), 3);
        let gold = assets.iter().find(|a| a.symbol.as_deref() == Some("GOLD")).unwrap();
        assert_eq!(gold.name, "Gold");
        assert_eq!(gold.asset_type, "Commodity");
        assert_eq!(gold.asset_class, "Commodities");
        assert_eq!(gold.currency.as_deref(), Some("USD"));
        assert_eq!(gold.market_cap_eur, Some(25_355_212.45));
        let apple = assets.iter().find(|a| a.isin == "AAPL").unwrap();
        assert_eq!(apple.name, "Apple");
        assert_eq!(apple.asset_type, "Stock");
        assert_eq!(apple.asset_class, "Equities");
        let btc = assets.iter().find(|a| a.isin == "BTC").unwrap();
        assert_eq!(btc.asset_type, "Crypto");
        assert_eq!(btc.asset_class, "Crypto");
        assert!(assets.iter().all(|a| a.isin != "VOO"));
    }

    #[test]
    fn parses_research_asset_doc() {
        let doc = json!({
            "isin": "ie00b4l5y983",
            "fondname": "iShares Core MSCI World UCITS ETF (Acc)",
            "assets_under_management": 133739.17,
            "launch_date": "2009-09-25",
            "ter": 0.2,
            "currency": "USD",
            "provider_name": "BlackRock",
            "return_1_year_real": 13.56319,
            "sustainability_name": "SRI",
            "sri": { "value": 4 },
            "index_name": "MSCI World",
            "tracking_difference_mean_yearly_sort": 0.024,
            "product_type": "etf",
            "distribution_policy_bool": true,
            "fund_domicile_code": "IE"
        });
        let asset = research_asset_from_doc(&doc, "Equities").unwrap();
        assert_eq!(asset.isin, "IE00B4L5Y983");
        assert_eq!(asset.asset_class, "Equities");
        assert_eq!(asset.asset_type, "ETF");
        assert_eq!(asset.fund_style.as_deref(), Some("passive"));
        assert_eq!(asset.market_cap_eur, Some(133739.17));
        assert_eq!(asset.ter_percent, Some(0.2));
        assert_eq!(asset.return_1y_percent, Some(13.56));
        assert_eq!(asset.sustainability.as_deref(), Some("SRI"));
        assert_eq!(asset.risk_sri, Some(4));
        assert_eq!(asset.distribution.as_deref(), Some("Distributing"));
        assert_eq!(asset.launch_date.as_deref(), Some("2009-09-25"));
        assert_eq!(asset.index_name.as_deref(), Some("MSCI World"));
        assert_eq!(asset.tracking_difference_percent, Some(0.02));
    }

    #[test]
    fn classifies_extraetf_active_and_non_fund_products() {
        let active = json!({
            "isin": "IE00BF4G7076",
            "fondname": "JPMorgan US Research Enhanced Index Equity Active UCITS ETF",
            "product_type": "etf",
            "is_active_etf": true
        });
        let asset = research_asset_from_doc(&active, "Equities").unwrap();
        assert_eq!(asset.fund_style.as_deref(), Some("active"));

        let etc = json!({
            "isin": "DE000A0S9GB0",
            "fondname": "Xetra-Gold",
            "product_type": "etc"
        });
        let asset = research_asset_from_doc(&etc, "Commodities").unwrap();
        assert_eq!(asset.fund_style.as_deref(), Some("none"));
    }

    #[test]
    fn parses_finanzfluss_active_fund() {
        let doc = json!({
            "isin": "de0008491051",
            "name": "UniGlobal",
            "legalStructure": "FUND",
            "fundVolume": 24967168308.64,
            "shareClassVolume": 100.0,
            "totalExpenseRatio": 1.35,
            "releaseDate": "2001-11-30",
            "isDistributing": true,
            "currency": "EUR",
            "domicile": "de",
            "issuerName": "Union Investment",
            "assetClassTag": "equity",
            "performance1Year": "6.4123",
            "countryOfSalesGermany": true
        });
        let asset = research_asset_from_finanzfluss_fund(&doc, false).unwrap();
        assert_eq!(asset.isin, "DE0008491051");
        assert_eq!(asset.name, "UniGlobal");
        assert_eq!(asset.asset_type, "Active Fund");
        assert_eq!(asset.asset_class, "Equities");
        assert_eq!(asset.fund_style.as_deref(), Some("active"));
        assert_eq!(asset.currency.as_deref(), Some("EUR"));
        assert_eq!(asset.provider.as_deref(), Some("Union Investment"));
        assert_eq!(asset.domicile.as_deref(), Some("DE"));
        assert_eq!(asset.launch_date.as_deref(), Some("2001-11-30"));
        assert_eq!(asset.ter_percent, Some(1.35));
        assert_eq!(asset.return_1y_percent, Some(6.41));
        assert_eq!(asset.distribution.as_deref(), Some("Distributing"));
        assert_eq!(asset.market_cap_eur, Some(24_967_168_308.64));
    }

    #[test]
    fn parses_finanzfluss_eltif() {
        let doc = json!({
            "isin": "LU2741342591",
            "name": "Goldman Sachs Alternatives SICAV - Private Markets ELTIF II",
            "legalStructure": "FUND",
            "fundVolume": 281643343.69,
            "shareClassVolume": 281643343.69,
            "totalExpenseRatio": 2.0,
            "releaseDate": "2024-06-30",
            "isDistributing": true,
            "currency": "USD",
            "domicile": "lu",
            "issuerName": "Goldman Sachs",
            "assetClassTag": null,
            "performance1Year": 6.813084112149537,
            "countryOfSalesGermany": true
        });
        let asset = research_asset_from_finanzfluss_fund(&doc, true).unwrap();
        assert_eq!(asset.isin, "LU2741342591");
        assert_eq!(asset.asset_type, "ELTIF");
        assert_eq!(asset.asset_class, "Alternatives");
        assert_eq!(asset.fund_style.as_deref(), Some("active"));
        assert_eq!(asset.currency.as_deref(), Some("USD"));
        assert_eq!(asset.provider.as_deref(), Some("Goldman Sachs"));
        assert_eq!(asset.ter_percent, Some(2.0));
        assert_eq!(asset.return_1y_percent, Some(6.81));
        assert_eq!(asset.market_cap_eur, Some(281_643_343.69));

        // The same fund in the volume list keeps its ELTIF type.
        let as_plain_fund = research_asset_from_finanzfluss_fund(&doc, false).unwrap();
        assert_eq!(as_plain_fund.asset_type, "Active Fund");
    }

    #[test]
    fn merges_extraetf_analytics_into_justetf_data() {
        let justetf = FundComposition {
            holdings: vec![FundHolding {
                name: "Apple".into(),
                isin: None,
                symbol: None,
                weight_percent: 4.74,
            }],
            source: "justETF".into(),
            ..FundComposition::default()
        };
        let extraetf = FundComposition {
            asset_allocation: vec![FundWeight {
                name: "Stocks".into(),
                weight_percent: 99.65,
            }],
            annual_returns: vec![FundAnnualReturn {
                label: "1 year".into(),
                fund_percent: Some(13.56),
            }],
            analytics_source: Some("extraETF".into()),
            source: "extraETF".into(),
            ..FundComposition::default()
        };
        let merged = merge_fund_composition(Some(justetf), None, Some(extraetf)).unwrap();
        assert_eq!(merged.source, "justETF");
        assert_eq!(merged.holdings.len(), 1);
        assert_eq!(merged.asset_allocation.len(), 1);
        assert_eq!(merged.annual_returns[0].fund_percent, Some(13.56));
        assert_eq!(merged.analytics_source.as_deref(), Some("extraETF"));
    }

    #[test]
    fn skips_bond_stats_without_bond_weight() {
        let detail = json!({
            "fondname": "Stock ETF",
            "portfolio_breakdown": {
                "asset_allocation_exposure_list": [
                    { "name": "Stock", "value": 99.95 },
                    { "name": "Bond", "value": 0 }
                ],
                "global_bond_exposure_list": [
                    { "name": "Corporate", "value": 0.02 }
                ],
                "bond_credit_rating_not_rated": 100
            }
        });
        let composition = parse_extraetf_detail(&detail);
        assert!(composition.bond_stats.is_none());
        assert_eq!(composition.asset_allocation[0].name, "Stocks");
    }

    #[test]
    fn parses_numbers_dates_and_sectors() {
        assert_eq!(parse_num_str("4.74%"), Some(4.74));
        assert_eq!(parse_num_str("1,234.5"), Some(1234.5));
        assert_eq!(parse_num_str("4,74"), Some(4.74));
        assert_eq!(justetf_date("As of 31/10/2026").as_deref(), Some("2026-10-31"));
        assert_eq!(justetf_date("23 July 2019").as_deref(), Some("2019-07-23"));
        assert_eq!(parse_size_number("61,883"), Some(61883.0));
        assert_eq!(parse_size_number("61,9"), Some(61.9));
        assert_eq!(parse_size_number("1.234,5"), Some(1234.5));
        assert_eq!(sector_display_name("consumer_cyclical"), "Consumer cyclical");
        assert_eq!(sector_display_name("healthcare"), "Healthcare");
    }

    #[test]
    fn finds_commodities_by_symbol_name_and_alias() {
        assert_eq!(find_commodity("GC=F").unwrap().name, "Gold");
        assert_eq!(find_commodity("gold").unwrap().symbol, "GC=F");
        assert_eq!(find_commodity("Silber").unwrap().symbol, "SI=F");
        assert_eq!(find_commodity("wti").unwrap().symbol, "CL=F");
        assert!(find_commodity("SAP").is_none());

        let hits = search_commodities("oil");
        assert!(hits.iter().any(|d| d.symbol == "CL=F"));
        assert!(hits.iter().any(|d| d.symbol == "BZ=F"));
        assert!(search_commodities("g").is_empty());
    }

    #[test]
    fn builds_commodity_instrument_from_catalog() {
        let inst = commodity_instrument(find_commodity("gold").unwrap());
        assert_eq!(inst.isin, "GC=F");
        assert_eq!(inst.symbol.as_deref(), Some("GC=F"));
        assert_eq!(inst.asset_type, "Commodity");
        assert_eq!(inst.currency.as_deref(), Some("USD"));
        assert_eq!(inst.exchange.as_deref(), Some("COMEX"));
    }

    #[test]
    fn finds_crypto_by_symbol_name_and_alias() {
        assert_eq!(find_crypto("BTC-USD").unwrap().name, "Bitcoin");
        assert_eq!(find_crypto("bitcoin").unwrap().symbol, "BTC-USD");
        assert_eq!(find_crypto("ETH").unwrap().symbol, "ETH-USD");
        assert_eq!(find_crypto("Solana").unwrap().symbol, "SOL-USD");
        assert!(find_crypto("SAP").is_none());

        let hits = search_cryptos("coin");
        assert!(hits.iter().any(|d| d.symbol == "BTC-USD"));
        assert!(hits.iter().any(|d| d.symbol == "DOGE-USD"));
        assert!(search_cryptos("b").is_empty());
    }

    #[test]
    fn builds_crypto_instrument_from_catalog() {
        let inst = crypto_instrument(find_crypto("bitcoin").unwrap());
        assert_eq!(inst.isin, "BTC-USD");
        assert_eq!(inst.symbol.as_deref(), Some("BTC-USD"));
        assert_eq!(inst.asset_type, "Crypto");
        assert_eq!(inst.currency.as_deref(), Some("USD"));
    }

    #[test]
    fn finds_indices_by_symbol_name_and_alias() {
        assert_eq!(find_index("^GSPC").unwrap().name, "S&P 500");
        assert_eq!(find_index("s&p 500").unwrap().symbol, "^GSPC");
        assert_eq!(find_index("DAX").unwrap().symbol, "^GDAXI");
        assert_eq!(find_index("dow jones").unwrap().symbol, "^DJI");
        assert_eq!(find_index("nikkei 225").unwrap().symbol, "^N225");
        assert!(find_index("SAP").is_none());

        let hits = search_indices("dax");
        assert!(hits.iter().any(|d| d.symbol == "^GDAXI"));
        assert!(hits.iter().any(|d| d.symbol == "^MDAXI"));
        assert!(search_indices("d").is_empty());
    }

    #[test]
    fn builds_index_instrument_from_catalog() {
        let spx = index_instrument(find_index("s&p 500").unwrap());
        assert_eq!(spx.isin, "^GSPC");
        assert_eq!(spx.symbol.as_deref(), Some("^GSPC"));
        assert_eq!(spx.asset_type, "Index");
        assert_eq!(spx.currency.as_deref(), Some("USD"));
        assert!(spx.providers.iter().any(|p| p == "Frankfurter (ECB)"));

        let dax = index_instrument(find_index("dax").unwrap());
        assert_eq!(dax.isin, "^GDAXI");
        assert_eq!(dax.currency.as_deref(), Some("EUR"));
        assert!(!dax.providers.iter().any(|p| p == "Frankfurter (ECB)"));
    }
}
