use serde::{Deserialize, Serialize};

// ---------------------------------------------------------------------------
// Instruments and market data
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Instrument {
    pub isin: String,
    pub wkn: Option<String>,
    pub name: String,
    pub asset_type: String,
    /// Yahoo Finance symbol used for prices, e.g. SAP.DE.
    pub symbol: Option<String>,
    pub exchange: Option<String>,
    pub currency: Option<String>,
    pub figi: Option<String>,
    pub listings_count: Option<i64>,
    pub market_sector: Option<String>,
    pub security_type: Option<String>,
    pub providers: Vec<String>,
    #[serde(skip_deserializing)]
    pub updated_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SearchResult {
    pub isin: String,
    pub wkn: Option<String>,
    pub name: String,
    pub asset_type: String,
    pub ticker: Option<String>,
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct Quote {
    pub price: f64,
    pub previous_close: Option<f64>,
    pub change: Option<f64>,
    pub change_percent: Option<f64>,
    pub day_high: Option<f64>,
    pub day_low: Option<f64>,
    pub fifty_two_week_high: Option<f64>,
    pub fifty_two_week_low: Option<f64>,
    pub currency: String,
    pub symbol: String,
    pub exchange: Option<String>,
    pub market_time: Option<String>,
    /// Price converted to EUR using the ECB reference rate.
    pub price_eur: Option<f64>,
    pub fx_rate: Option<f64>,
    pub as_of: String,
    #[serde(default)]
    pub stale: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HistoryPoint {
    pub date: String,
    pub close: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct History {
    pub symbol: String,
    pub currency: String,
    pub range: String,
    pub points: Vec<HistoryPoint>,
    pub stale: bool,
}

// ---------------------------------------------------------------------------
// Portfolio and watchlist
// ---------------------------------------------------------------------------

// Account kinds. A Depot holds securities, money kinds hold transactions, and
// items holds collection entries such as CSGO skins.
pub const ACCOUNT_KIND_DEPOT: &str = "depot";
pub const ACCOUNT_KINDS: [&str; 8] = [
    "depot",
    "checking",
    "daily",
    "savings",
    "cash",
    "paypal",
    "credit",
    "items",
];
pub const CASH_ACCOUNT_KINDS: [&str; 6] = [
    "checking",
    "daily",
    "savings",
    "cash",
    "paypal",
    "credit",
];

pub fn is_cash_kind(kind: &str) -> bool {
    CASH_ACCOUNT_KINDS.contains(&kind)
}

pub fn is_depot_kind(kind: &str) -> bool {
    kind == ACCOUNT_KIND_DEPOT
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Portfolio {
    pub id: i64,
    pub name: String,
    /// depot, checking, daily, savings, cash, paypal, credit, or items.
    #[serde(default = "default_portfolio_kind")]
    pub kind: String,
    #[serde(default)]
    pub institution: Option<String>,
    #[serde(default)]
    pub opening_balance: f64,
    #[serde(default)]
    pub color: String,
    pub created_at: String,
    /// Holdings in a Depot, items in a collection, transactions in a money account.
    #[serde(default)]
    pub positions: usize,
}

fn default_portfolio_kind() -> String {
    ACCOUNT_KIND_DEPOT.to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PortfolioInput {
    pub name: String,
    #[serde(default)]
    pub kind: Option<String>,
    #[serde(default)]
    pub institution: Option<String>,
    #[serde(default)]
    pub opening_balance: Option<f64>,
    #[serde(default)]
    pub color: Option<String>,
}

/// One entry in a collection account (for example CSGO skins).
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AccountItem {
    pub id: i64,
    #[serde(default = "default_portfolio_id")]
    pub portfolio_id: i64,
    pub name: String,
    pub quantity: f64,
    /// Current value per item in EUR.
    pub unit_value: f64,
    /// Purchase price per item in EUR.
    #[serde(default)]
    pub buy_price: f64,
    pub note: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct AccountItemInput {
    pub name: String,
    pub quantity: f64,
    pub unit_value: f64,
    #[serde(default)]
    pub buy_price: f64,
    #[serde(default)]
    pub note: Option<String>,
}

/// One row in the side-by-side account comparison.
#[derive(Debug, Clone, Serialize)]
pub struct AccountCompareView {
    pub account: Portfolio,
    pub value: f64,
    pub invested: Option<f64>,
    pub pnl: Option<f64>,
    pub pnl_percent: Option<f64>,
    pub day_change: Option<f64>,
    pub day_change_percent: Option<f64>,
    pub count: usize,
    pub count_label: String,
    pub type_allocation: Vec<AllocationSlice>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Holding {
    pub id: i64,
    #[serde(default = "default_portfolio_id")]
    pub portfolio_id: i64,
    pub isin: String,
    pub wkn: Option<String>,
    pub name: String,
    pub asset_type: String,
    pub symbol: String,
    pub currency: String,
    pub quantity: f64,
    /// Average purchase price per share in EUR.
    pub buy_price: f64,
    /// Purchase fees in EUR. Part of the cost basis, not of the per-share price.
    #[serde(default)]
    pub fees: f64,
    pub buy_date: Option<String>,
    /// Time of the purchase on the buy date (HH:MM), optional.
    #[serde(default)]
    pub buy_time: Option<String>,
    pub created_at: String,
}

fn default_portfolio_id() -> i64 {
    1
}

/// One entry in the holding history log.
#[derive(Debug, Clone, Serialize)]
pub struct HoldingEvent {
    pub id: i64,
    pub holding_id: Option<i64>,
    #[serde(default = "default_portfolio_id")]
    pub portfolio_id: i64,
    pub isin: String,
    pub name: String,
    /// added, merged, updated, removed, or imported
    pub action: String,
    pub quantity: Option<f64>,
    pub buy_price: Option<f64>,
    pub fees: Option<f64>,
    /// quantity * buy_price + fees in EUR
    pub total_cost: Option<f64>,
    pub buy_date: Option<String>,
    pub buy_time: Option<String>,
    pub detail: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct HoldingView {
    #[serde(flatten)]
    pub holding: Holding,
    pub price_native: Option<f64>,
    pub quote_currency: Option<String>,
    pub price_eur: Option<f64>,
    pub market_value: f64,
    pub cost_basis: f64,
    pub pnl: f64,
    pub pnl_percent: f64,
    pub day_change_eur: f64,
    pub day_change_percent: Option<f64>,
    pub weight: f64,
    pub quote: Option<Quote>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WatchItem {
    pub id: i64,
    pub isin: String,
    pub wkn: Option<String>,
    pub name: String,
    pub asset_type: String,
    pub symbol: String,
    pub currency: String,
    pub target_price: Option<f64>,
    pub note: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct WatchItemView {
    #[serde(flatten)]
    pub item: WatchItem,
    pub price_eur: Option<f64>,
    pub price_native: Option<f64>,
    pub quote_currency: Option<String>,
    pub change_percent: Option<f64>,
    pub at_target: bool,
    pub distance_to_target_percent: Option<f64>,
    pub quote: Option<Quote>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct AllocationSlice {
    pub label: String,
    pub value: f64,
    pub weight: f64,
    pub color: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct PortfolioSummary {
    pub total_value: f64,
    pub total_cost: f64,
    pub total_pnl: f64,
    pub total_pnl_percent: f64,
    pub day_change: f64,
    pub day_change_percent: f64,
    pub positions: usize,
    pub top_position_weight: f64,
    pub top_position_name: Option<String>,
    pub asset_class_count: usize,
    pub currency_count: usize,
    pub weighted_volatility: Option<f64>,
    pub weighted_max_drawdown: Option<f64>,
    pub stale_prices: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct PortfolioView {
    pub portfolio_id: i64,
    pub portfolio_name: String,
    pub account: Portfolio,
    pub portfolios: Vec<Portfolio>,
    pub summary: PortfolioSummary,
    pub holdings: Vec<HoldingView>,
    pub allocation: Vec<AllocationSlice>,
    pub type_allocation: Vec<AllocationSlice>,
    pub watchlist: Vec<WatchItemView>,
    pub history: Vec<HoldingEvent>,
}

// ---------------------------------------------------------------------------
// Cash accounts and transactions
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Account {
    pub id: i64,
    pub name: String,
    pub institution: Option<String>,
    pub kind: String,
    pub opening_balance: f64,
    pub color: String,
    pub created_at: String,
    #[serde(default)]
    pub balance: f64,
    #[serde(default)]
    pub income_month: f64,
    #[serde(default)]
    pub expense_month: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Transaction {
    pub id: i64,
    pub account_id: i64,
    pub account_name: String,
    pub date: String,
    pub description: String,
    pub payee: Option<String>,
    pub category: String,
    pub kind: String,
    pub amount: f64,
    pub source: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct MonthlyCashflow {
    pub month: String,
    pub label: String,
    pub income: f64,
    pub expenses: f64,
    pub net: f64,
}

#[derive(Debug, Clone, Serialize)]
pub struct CategorySpend {
    pub category: String,
    pub amount: f64,
    pub share: f64,
    pub count: usize,
}

#[derive(Debug, Clone, Serialize)]
pub struct CashSummary {
    pub total_balance: f64,
    pub income_month: f64,
    pub expenses_month: f64,
    pub net_month: f64,
    pub savings_rate_month: f64,
    pub income_prev_month: f64,
    pub expenses_prev_month: f64,
    pub current_month: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct CashView {
    pub summary: CashSummary,
    pub accounts: Vec<Account>,
    pub transactions: Vec<Transaction>,
    pub monthly: Vec<MonthlyCashflow>,
    pub categories_month: Vec<CategorySpend>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ImportRecord {
    pub id: i64,
    pub filename: String,
    pub kind: String,
    pub item_count: i64,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct SettingsView {
    pub base_currency: String,
    pub storage: String,
    pub demo_loaded: bool,
    pub providers: Vec<ProviderInfo>,
    pub counts: Counts,
    pub imports: Vec<ImportRecord>,
}

#[derive(Debug, Clone, Serialize)]
pub struct ProviderInfo {
    pub name: String,
    pub role: String,
    pub auth: String,
    pub note: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct Counts {
    pub holdings: i64,
    pub watchlist: i64,
    pub accounts: i64,
    pub transactions: i64,
}

// ---------------------------------------------------------------------------
// Request payloads
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Deserialize)]
pub struct HoldingInput {
    /// ISIN or WKN. Optional when editing an existing holding.
    pub key: Option<String>,
    /// Target portfolio. When omitted, the first portfolio is used.
    #[serde(default)]
    pub portfolio_id: Option<i64>,
    pub quantity: f64,
    pub buy_price: f64,
    #[serde(default)]
    pub fees: Option<f64>,
    pub buy_date: Option<String>,
    #[serde(default)]
    pub buy_time: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct WatchInput {
    pub key: String,
    pub target_price: Option<f64>,
    pub note: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct AccountInput {
    pub name: String,
    pub institution: Option<String>,
    pub kind: String,
    pub opening_balance: f64,
    pub color: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct TransactionInput {
    pub account_id: i64,
    pub date: String,
    pub description: String,
    pub payee: Option<String>,
    pub category: String,
    pub kind: String,
    pub amount: f64,
    pub source: Option<String>,
}

// ---------------------------------------------------------------------------
// Backtest
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Deserialize)]
pub struct BacktestRequest {
    pub positions: Vec<BacktestPositionInput>,
    pub start_date: String,
    pub end_date: String,
    pub initial_amount: f64,
    #[serde(default)]
    pub monthly_contribution: f64,
    #[serde(default = "default_rebalance")]
    pub rebalance: String,
    #[serde(default)]
    pub benchmark: Option<String>,
    /// Inflation series for an inflation-adjusted result, e.g. "vpi_de" or "hvpi_de".
    #[serde(default)]
    pub inflation_series: Option<String>,
}

fn default_rebalance() -> String {
    "quarterly".to_string()
}

#[derive(Debug, Clone, Deserialize)]
pub struct BacktestPositionInput {
    /// ISIN or WKN.
    pub key: String,
    pub weight: f64,
}

#[derive(Debug, Clone, Serialize)]
pub struct InstrumentDetail {
    pub instrument: Instrument,
    pub quote: Option<Quote>,
    pub history: Option<History>,
    pub warnings: Vec<String>,
}

// ---------------------------------------------------------------------------
// Fund composition and shareholder data
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FundHolding {
    pub name: String,
    #[serde(default)]
    pub isin: Option<String>,
    #[serde(default)]
    pub symbol: Option<String>,
    pub weight_percent: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FundWeight {
    pub name: String,
    pub weight_percent: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct FundComposition {
    #[serde(default)]
    pub holdings: Vec<FundHolding>,
    #[serde(default)]
    pub countries: Vec<FundWeight>,
    #[serde(default)]
    pub sectors: Vec<FundWeight>,
    #[serde(default)]
    pub holdings_count: Option<u64>,
    #[serde(default)]
    pub top_weight_percent: Option<f64>,
    #[serde(default)]
    pub as_of: Option<String>,
    #[serde(default)]
    pub fund_family: Option<String>,
    #[serde(default)]
    pub legal_type: Option<String>,
    /// Fund attributes from the justETF profile page.
    #[serde(default)]
    pub ter_percent: Option<f64>,
    #[serde(default)]
    pub distribution_policy: Option<String>,
    #[serde(default)]
    pub replication: Option<String>,
    /// Fund volume in millions of `fund_size_currency`.
    #[serde(default)]
    pub fund_size: Option<f64>,
    #[serde(default)]
    pub fund_size_currency: Option<String>,
    #[serde(default)]
    pub launch_date: Option<String>,
    #[serde(default)]
    pub fund_currency: Option<String>,
    #[serde(default)]
    pub index_name: Option<String>,
    /// Average yearly tracking difference in percentage points.
    #[serde(default)]
    pub tracking_difference_percent: Option<f64>,
    /// Trailing 12-month tracking difference in percentage points, when available.
    #[serde(default)]
    pub tracking_difference_1y_percent: Option<f64>,
    #[serde(default)]
    pub tracking_difference_currency: Option<String>,
    /// Calendar-year tracking difference in percentage points, oldest first.
    #[serde(default)]
    pub tracking_difference_yearly: Vec<FundWeight>,
    #[serde(default)]
    pub domicile: Option<String>,
    /// Asset mix of the fund, e.g. Stocks, Bonds, Cash.
    #[serde(default)]
    pub asset_allocation: Vec<FundWeight>,
    /// Annualised returns per period, e.g. 1 year, 3 years p.a.
    #[serde(default)]
    pub annual_returns: Vec<FundAnnualReturn>,
    /// Calendar-year returns in EUR, oldest first.
    #[serde(default)]
    pub yearly_returns: Vec<FundWeight>,
    /// Bond-specific figures for bond funds.
    #[serde(default)]
    pub bond_stats: Option<BondStats>,
    /// Sustainability label, SFDR article, and risk indicator.
    #[serde(default)]
    pub sustainability: Option<FundSustainability>,
    /// Source of asset allocation, bond stats, and returns.
    #[serde(default)]
    pub analytics_source: Option<String>,
    #[serde(default)]
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct FundSustainability {
    /// ESG, SRI, Low Carbon, or ex CW.
    #[serde(default)]
    pub label: Option<String>,
    /// SFDR article, e.g. "8" or "9".
    #[serde(default)]
    pub sfdr_article: Option<String>,
    /// PRIIP summary risk indicator from 1 to 7.
    #[serde(default)]
    pub risk_indicator: Option<i64>,
    #[serde(default)]
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ResearchAsset {
    pub isin: String,
    /// Ticker or symbol for non-ISIN assets from world-market sources.
    #[serde(default)]
    pub symbol: Option<String>,
    pub name: String,
    /// ETF, ETC, Stock Tracker, Stock, Commodity, or Crypto.
    pub asset_type: String,
    /// Equities, Bonds, Commodities, Crypto, Multi-asset, Money market, or Real estate.
    pub asset_class: String,
    pub currency: Option<String>,
    pub provider: Option<String>,
    /// Fund volume in millions of EUR, converted with ECB rates.
    pub market_cap_eur: Option<f64>,
    pub launch_date: Option<String>,
    pub ter_percent: Option<f64>,
    pub return_1y_percent: Option<f64>,
    pub sustainability: Option<String>,
    /// PRIIP summary risk indicator from 1 to 7.
    pub risk_sri: Option<i64>,
    /// Index tracked by a fund.
    #[serde(default)]
    pub index_name: Option<String>,
    /// Average yearly tracking difference in percentage points.
    #[serde(default)]
    pub tracking_difference_percent: Option<f64>,
    /// Fund style: "passive", "active", or "none" when the asset is not a fund.
    #[serde(default)]
    pub fund_style: Option<String>,
    pub distribution: Option<String>,
    pub domicile: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FundAnnualReturn {
    pub label: String,
    #[serde(default)]
    pub fund_percent: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct BondStats {
    #[serde(default)]
    pub bond_type: Option<String>,
    #[serde(default)]
    pub credit_quality: Option<String>,
    #[serde(default)]
    pub maturity_category: Option<String>,
    #[serde(default)]
    pub effective_duration: Option<f64>,
    #[serde(default)]
    pub effective_maturity: Option<f64>,
    #[serde(default)]
    pub yield_to_maturity: Option<f64>,
    #[serde(default)]
    pub current_yield: Option<f64>,
    #[serde(default)]
    pub average_coupon: Option<f64>,
    /// Government, corporate, securitized, and cash exposure of a bond fund.
    #[serde(default)]
    pub bond_exposure: Vec<FundWeight>,
    /// Share per credit rating, e.g. AAA, AA, A, BBB.
    #[serde(default)]
    pub credit_ratings: Vec<FundWeight>,
    /// Share per maturity bucket, e.g. 1-3 years, 3-5 years.
    #[serde(default)]
    pub maturity_buckets: Vec<FundWeight>,
    #[serde(default)]
    pub as_of: Option<String>,
    #[serde(default)]
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstitutionalHolder {
    pub name: String,
    pub percent_held: f64,
    #[serde(default)]
    pub shares: Option<f64>,
    /// Position value in the currency of `InstrumentOwnership.currency`.
    #[serde(default)]
    pub value: Option<f64>,
    #[serde(default)]
    pub change_percent: Option<f64>,
    #[serde(default)]
    pub report_date: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstrumentOwnership {
    #[serde(default)]
    pub insiders_percent: Option<f64>,
    #[serde(default)]
    pub institutions_percent: Option<f64>,
    #[serde(default)]
    pub institutions_float_percent: Option<f64>,
    #[serde(default)]
    pub institutions_count: Option<i64>,
    #[serde(default)]
    pub holders: Vec<InstitutionalHolder>,
    /// Currency of the holder position values, e.g. EUR or USD.
    #[serde(default)]
    pub currency: Option<String>,
    #[serde(default)]
    pub as_of: Option<String>,
    #[serde(default)]
    pub source: String,
}

/// Company profile for stocks: country, sector, and industry.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstrumentProfile {
    #[serde(default)]
    pub country: Option<String>,
    #[serde(default)]
    pub sector: Option<String>,
    #[serde(default)]
    pub industry: Option<String>,
    #[serde(default)]
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstrumentFundamentals {
    pub isin: String,
    pub asset_type: String,
    #[serde(default)]
    pub composition: Option<FundComposition>,
    #[serde(default)]
    pub ownership: Option<InstrumentOwnership>,
    #[serde(default)]
    pub profile: Option<InstrumentProfile>,
    /// Annual profit and loss and balance sheet for companies.
    #[serde(default)]
    pub financials: Option<StockFinancials>,
    /// Valuation, dividend, and cash flow figures for companies.
    #[serde(default)]
    pub key_figures: Option<StockKeyFigures>,
    /// Calendar-year returns in EUR for assets without fund return data.
    #[serde(default)]
    pub yearly_returns: Vec<FundWeight>,
    #[serde(default)]
    pub warnings: Vec<String>,
}

/// One line item of a company financial statement, in the statement currency.
/// Values align with `StockFinancials.years`, oldest fiscal year first.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FinancialRow {
    pub label: String,
    #[serde(default)]
    pub values: Vec<Option<f64>>,
    /// True for headline rows such as revenue, net income, and total assets.
    #[serde(default)]
    pub emphasis: bool,
}

/// Annual company statements from Yahoo Finance, oldest fiscal year first.
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct StockFinancials {
    /// Fiscal year labels, e.g. [2023, 2024, 2025, 2026].
    #[serde(default)]
    pub years: Vec<i32>,
    /// Fiscal year end dates in the same order as `years`.
    #[serde(default)]
    pub period_ends: Vec<String>,
    #[serde(default)]
    pub currency: Option<String>,
    /// Profit and loss (Gewinn und Verlust) line items.
    #[serde(default)]
    pub income: Vec<FinancialRow>,
    /// Balance sheet (Bilanz) line items.
    #[serde(default)]
    pub balance: Vec<FinancialRow>,
    /// Cash flow line items.
    #[serde(default)]
    pub cashflow: Vec<FinancialRow>,
    #[serde(default)]
    pub source: String,
}

/// Current valuation, dividend, and cash flow figures for a company.
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct StockKeyFigures {
    /// Price-earnings ratio, trailing twelve months (KGV).
    #[serde(default)]
    pub pe_ratio: Option<f64>,
    /// Price-earnings-to-growth ratio (PEG).
    #[serde(default)]
    pub peg_ratio: Option<f64>,
    /// Annual dividend per share, in `currency`.
    #[serde(default)]
    pub dividend_rate: Option<f64>,
    /// Dividend yield in percent.
    #[serde(default)]
    pub dividend_yield_percent: Option<f64>,
    /// Share of profit paid out as dividends, in percent.
    #[serde(default)]
    pub payout_ratio_percent: Option<f64>,
    /// Ex-dividend date, YYYY-MM-DD.
    #[serde(default)]
    pub ex_dividend_date: Option<String>,
    /// Operating cash flow, trailing twelve months, in `currency`.
    #[serde(default)]
    pub operating_cashflow: Option<f64>,
    /// Free cash flow, trailing twelve months, in `currency`.
    #[serde(default)]
    pub free_cashflow: Option<f64>,
    /// Price to operating cash flow ratio (KCV).
    #[serde(default)]
    pub price_to_cashflow: Option<f64>,
    /// Reporting currency of the figures, e.g. USD.
    #[serde(default)]
    pub currency: Option<String>,
    #[serde(default)]
    pub source: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct BacktestResponse {
    pub inputs: BacktestInputsEcho,
    pub metrics: BacktestMetrics,
    pub benchmark_metrics: Option<BacktestMetrics>,
    pub series: Vec<BacktestPoint>,
    pub yearly: Vec<YearlyReturn>,
    pub assets: Vec<AssetContribution>,
    pub notes: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct BacktestInputsEcho {
    pub start_date: String,
    pub actual_start_date: String,
    pub end_date: String,
    pub initial_amount: f64,
    pub monthly_contribution: f64,
    pub total_contributions: f64,
    pub rebalance: String,
    pub benchmark_name: Option<String>,
    pub benchmark_isin: Option<String>,
    /// True when all values are shown in end-date purchasing power.
    pub inflation_adjusted: bool,
    pub inflation_series: Option<String>,
    pub inflation_label: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct BacktestMetrics {
    pub final_value: f64,
    pub invested: f64,
    pub profit: f64,
    pub total_return_percent: f64,
    pub annual_return_percent: f64,
    pub volatility_percent: f64,
    pub sharpe: Option<f64>,
    pub max_drawdown_percent: f64,
    pub best_year_percent: Option<f64>,
    pub worst_year_percent: Option<f64>,
}

#[derive(Debug, Clone, Serialize)]
pub struct BacktestPoint {
    pub date: String,
    pub strategy: f64,
    pub benchmark: Option<f64>,
    pub invested: f64,
    pub strategy_index: f64,
    pub benchmark_index: Option<f64>,
    pub strategy_drawdown: f64,
    pub benchmark_drawdown: Option<f64>,
}

#[derive(Debug, Clone, Serialize)]
pub struct YearlyReturn {
    pub year: i32,
    pub strategy: f64,
    pub benchmark: Option<f64>,
}

#[derive(Debug, Clone, Serialize)]
pub struct AssetContribution {
    pub isin: String,
    pub name: String,
    pub asset_type: String,
    pub weight_percent: f64,
    pub period_return_percent: f64,
}

// ---------------------------------------------------------------------------
// PDF import
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ParsedTransaction {
    pub date: String,
    pub description: String,
    pub payee: String,
    pub category: String,
    pub kind: String,
    pub amount: f64,
    pub confidence: String,
    pub include: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ParsedPosition {
    pub key: String,
    pub isin: Option<String>,
    pub wkn: Option<String>,
    pub name: String,
    pub quantity: f64,
    pub buy_price: Option<f64>,
    pub buy_date: Option<String>,
    pub confidence: String,
    pub include: bool,
    pub note: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
pub struct PdfPreview {
    pub kind: String,
    pub filename: String,
    /// pdf or image
    pub source: String,
    pub pages: usize,
    pub char_count: usize,
    pub text_preview: String,
    pub transactions: Vec<ParsedTransaction>,
    pub positions: Vec<ParsedPosition>,
    pub warnings: Vec<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct BankImportCommit {
    pub filename: String,
    pub account_id: i64,
    pub transactions: Vec<ParsedTransaction>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct PortfolioImportCommit {
    pub filename: String,
    #[serde(default)]
    pub portfolio_id: Option<i64>,
    pub positions: Vec<ParsedPosition>,
}

// ---------------------------------------------------------------------------
// Inflation
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InflationOption {
    pub id: String,
    pub label: String,
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InflationPoint {
    /// Month in YYYY-MM format.
    pub month: String,
    pub value: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InflationSeries {
    pub id: String,
    pub label: String,
    pub source: String,
    /// Monthly index values, oldest first.
    pub points: Vec<InflationPoint>,
}
