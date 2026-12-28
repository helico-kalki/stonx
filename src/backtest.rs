use std::collections::HashMap;

use axum::extract::State;
use axum::Json;
use chrono::{Datelike, NaiveDate, Utc};
use futures::future::join_all;

use crate::error::{AppError, AppResult};
use crate::models::{
    AssetContribution, BacktestInputsEcho, BacktestMetrics, BacktestPoint, BacktestRequest,
    BacktestResponse, InflationPoint, InflationSeries, YearlyReturn,
};
use crate::providers::Providers;
use crate::AppState;

// ---------------------------------------------------------------------------
// Pure backtest engine
// ---------------------------------------------------------------------------

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Rebalance {
    None,
    Monthly,
    Quarterly,
    Yearly,
}

impl Rebalance {
    pub fn parse(value: &str) -> Option<Self> {
        match value.trim().to_lowercase().as_str() {
            "none" | "buy_and_hold" | "buy-and-hold" => Some(Self::None),
            "monthly" => Some(Self::Monthly),
            "quarterly" => Some(Self::Quarterly),
            "yearly" | "annually" => Some(Self::Yearly),
            _ => None,
        }
    }

    pub fn as_str(self) -> &'static str {
        match self {
            Self::None => "none",
            Self::Monthly => "monthly",
            Self::Quarterly => "quarterly",
            Self::Yearly => "yearly",
        }
    }
}

#[derive(Debug, Clone)]
pub struct EurSeries {
    pub dates: Vec<NaiveDate>,
    pub values: Vec<f64>,
}

#[derive(Debug, Clone)]
pub struct EngineAsset {
    pub isin: String,
    pub name: String,
    pub asset_type: String,
    pub weight: f64,
    pub series: EurSeries,
}

#[derive(Debug, Clone)]
pub struct EngineInput {
    pub assets: Vec<EngineAsset>,
    pub initial_amount: f64,
    pub monthly_contribution: f64,
    pub rebalance: Rebalance,
    pub benchmark: Option<EurSeries>,
    pub start: NaiveDate,
    pub end: NaiveDate,
}

#[derive(Debug, Clone)]
pub struct SimMetrics {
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

#[derive(Debug, Clone)]
pub struct SimPoint {
    pub date: NaiveDate,
    pub value: f64,
    pub invested: f64,
    pub index: f64,
    pub drawdown: f64,
}

#[derive(Debug, Clone)]
pub struct SimYear {
    pub year: i32,
    pub strategy: f64,
    pub benchmark: Option<f64>,
}

#[derive(Debug, Clone)]
pub struct EngineOutput {
    pub actual_start: NaiveDate,
    pub actual_end: NaiveDate,
    pub total_contributions: f64,
    pub metrics: SimMetrics,
    pub benchmark_metrics: Option<SimMetrics>,
    pub points: Vec<SimPoint>,
    pub benchmark_points: Vec<SimPoint>,
    pub yearly: Vec<SimYear>,
    pub asset_returns: Vec<(usize, f64)>,
}

struct RawSim {
    values: Vec<f64>,
    invested: Vec<f64>,
    contributions: Vec<f64>,
    index: Vec<f64>,
}

pub fn run_engine(input: &EngineInput) -> AppResult<EngineOutput> {
    if input.assets.is_empty() {
        return Err(AppError::bad_request("Add at least one asset to the backtest."));
    }
    if input.end <= input.start {
        return Err(AppError::bad_request("The end date must be after the start date."));
    }
    if !(input.initial_amount > 0.0) {
        return Err(AppError::bad_request("Initial investment must be greater than zero."));
    }
    if input.monthly_contribution < 0.0 {
        return Err(AppError::bad_request("Monthly contribution cannot be negative."));
    }
    let weight_sum: f64 = input.assets.iter().map(|a| a.weight).sum();
    if !(weight_sum > 0.0) || !weight_sum.is_finite() {
        return Err(AppError::bad_request("At least one position needs a positive weight."));
    }
    let weights: Vec<f64> = input.assets.iter().map(|a| a.weight / weight_sum).collect();

    // Build the timeline from every asset (and the benchmark) so holidays and
    // different trading calendars are handled with forward filling.
    let mut timeline: Vec<NaiveDate> = Vec::new();
    for asset in &input.assets {
        timeline.extend(asset.series.dates.iter().copied());
    }
    if let Some(b) = &input.benchmark {
        timeline.extend(b.dates.iter().copied());
    }
    timeline.retain(|d| *d >= input.start && *d <= input.end);
    timeline.sort();
    timeline.dedup();
    if timeline.len() < 2 {
        return Err(AppError::bad_request(
            "Not enough price data in the selected date range.",
        ));
    }

    let mut asset_aligned: Vec<Vec<f64>> = Vec::new();
    let mut first_valid: Vec<usize> = Vec::new();
    for asset in &input.assets {
        let (values, first) = align_forward(&asset.series, &timeline);
        let Some(first) = first else {
            return Err(AppError::bad_request(format!(
                "No price data for {} in the selected range.",
                asset.name
            )));
        };
        asset_aligned.push(values);
        first_valid.push(first);
    }

    let bench_aligned = if let Some(b) = &input.benchmark {
        let (values, first) = align_forward(b, &timeline);
        let Some(first) = first else {
            return Err(AppError::bad_request(
                "The benchmark has no price data in the selected range.",
            ));
        };
        first_valid.push(first);
        Some(values)
    } else {
        None
    };

    let start_idx = *first_valid.iter().max().unwrap_or(&0);
    if start_idx >= timeline.len().saturating_sub(1) {
        return Err(AppError::bad_request(
            "The selected assets do not have two common trading days with prices in this range.",
        ));
    }
    let dates: Vec<NaiveDate> = timeline[start_idx..].to_vec();
    let prices: Vec<Vec<f64>> = asset_aligned
        .into_iter()
        .map(|v| v[start_idx..].to_vec())
        .collect();
    let bench_prices: Option<Vec<f64>> = bench_aligned.map(|v| v[start_idx..].to_vec());

    // Guard against bad values after slicing.
    for (i, series) in prices.iter().enumerate() {
        if series.iter().any(|v| !v.is_finite() || *v <= 0.0) {
            return Err(AppError::bad_request(format!(
                "Invalid price data for {} in the selected range.",
                input.assets[i].name
            )));
        }
    }
    if let Some(b) = &bench_prices {
        if b.iter().any(|v| !v.is_finite() || *v <= 0.0) {
            return Err(AppError::bad_request(
                "Invalid benchmark price data in the selected range.",
            ));
        }
    }

    let strategy_raw = simulate_strategy(
        &prices,
        &weights,
        &dates,
        input.initial_amount,
        input.monthly_contribution,
        input.rebalance,
    );
    let benchmark_raw = bench_prices
        .as_ref()
        .map(|b| simulate_benchmark(b, &dates, input.initial_amount, input.monthly_contribution));

    let strategy_yearly = yearly_returns(&dates, &strategy_raw.index);
    let benchmark_yearly = benchmark_raw
        .as_ref()
        .map(|b| yearly_returns(&dates, &b.index));

    let mut strategy_metrics = metrics_from_raw(
        &dates,
        &strategy_raw,
        input.initial_amount,
        &strategy_yearly,
    );
    let benchmark_metrics = benchmark_raw.as_ref().map(|b| {
        metrics_from_raw(
            &dates,
            b,
            input.initial_amount,
            benchmark_yearly.as_ref().unwrap_or(&Vec::new()),
        )
    });

    // Best and worst calendar year come from the strategy's year table.
    if let (Some(best), Some(worst)) = (
        strategy_yearly.iter().map(|y| y.1).reduce(f64::max),
        strategy_yearly.iter().map(|y| y.1).reduce(f64::min),
    ) {
        strategy_metrics.best_year_percent = Some(best);
        strategy_metrics.worst_year_percent = Some(worst);
    }

    let bench_drawdowns = benchmark_raw.as_ref().map(|b| drawdowns(&b.index));
    let strat_drawdowns = drawdowns(&strategy_raw.index);

    let mut points = Vec::with_capacity(dates.len());
    for i in 0..dates.len() {
        points.push(SimPoint {
            date: dates[i],
            value: strategy_raw.values[i],
            invested: strategy_raw.invested[i],
            index: strategy_raw.index[i],
            drawdown: strat_drawdowns[i],
        });
    }
    let mut benchmark_points = Vec::new();
    if let (Some(b), Some(bd)) = (benchmark_raw.as_ref(), bench_drawdowns.as_ref()) {
        for i in 0..dates.len() {
            benchmark_points.push(SimPoint {
                date: dates[i],
                value: b.values[i],
                invested: b.invested[i],
                index: b.index[i],
                drawdown: bd[i],
            });
        }
    }

    let mut yearly = Vec::new();
    for (i, (year, strat)) in strategy_yearly.iter().enumerate() {
        let bench = benchmark_yearly
            .as_ref()
            .and_then(|by| by.iter().find(|(y, _)| y == year).map(|(_, v)| *v));
        let _ = i;
        yearly.push(SimYear {
            year: *year,
            strategy: *strat,
            benchmark: bench,
        });
    }

    let asset_returns: Vec<(usize, f64)> = prices
        .iter()
        .enumerate()
        .map(|(i, series)| {
            let first = series[0];
            let last = *series.last().unwrap_or(&first);
            (i, if first > 0.0 { (last / first - 1.0) * 100.0 } else { 0.0 })
        })
        .collect();

    let total_contributions = strategy_raw.contributions.iter().sum::<f64>();

    Ok(EngineOutput {
        actual_start: dates[0],
        actual_end: *dates.last().unwrap_or(&dates[0]),
        total_contributions,
        metrics: strategy_metrics,
        benchmark_metrics,
        points,
        benchmark_points,
        yearly,
        asset_returns,
    })
}

fn align_forward(series: &EurSeries, timeline: &[NaiveDate]) -> (Vec<f64>, Option<usize>) {
    // Series are sorted by date. Values before the first observation are
    // temporarily set to the first value and masked by `first`.
    let mut out = vec![0.0; timeline.len()];
    let mut first: Option<usize> = None;
    let mut j = 0usize;
    let mut last: Option<f64> = None;
    for (i, day) in timeline.iter().enumerate() {
        while j < series.dates.len() && series.dates[j] <= *day {
            last = Some(series.values[j]);
            j += 1;
        }
        if let Some(v) = last {
            if first.is_none() {
                first = Some(i);
            }
            out[i] = v;
        }
    }
    (out, first)
}

fn month_changed(prev: NaiveDate, cur: NaiveDate) -> bool {
    prev.year() != cur.year() || prev.month() != cur.month()
}

fn quarter(month: u32) -> u32 {
    (month - 1) / 3
}

fn rebalance_due(prev: NaiveDate, cur: NaiveDate, rebalance: Rebalance) -> bool {
    match rebalance {
        Rebalance::None => false,
        Rebalance::Monthly => month_changed(prev, cur),
        Rebalance::Quarterly => prev.year() != cur.year() || quarter(prev.month()) != quarter(cur.month()),
        Rebalance::Yearly => prev.year() != cur.year(),
    }
}

fn simulate_strategy(
    prices: &[Vec<f64>],
    weights: &[f64],
    dates: &[NaiveDate],
    initial_amount: f64,
    monthly_contribution: f64,
    rebalance: Rebalance,
) -> RawSim {
    let n_days = dates.len();
    let n_assets = prices.len();
    let mut units = vec![0.0; n_assets];
    for i in 0..n_assets {
        units[i] = initial_amount * weights[i] / prices[i][0];
    }

    let mut raw = RawSim {
        values: vec![0.0; n_days],
        invested: vec![0.0; n_days],
        contributions: vec![0.0; n_days],
        index: vec![1.0; n_days],
    };
    let value_at = |units: &[f64], day: usize| -> f64 {
        units
            .iter()
            .enumerate()
            .map(|(i, u)| u * prices[i][day])
            .sum()
    };

    raw.values[0] = value_at(&units, 0);
    raw.invested[0] = initial_amount;
    raw.contributions[0] = 0.0;

    for t in 1..n_days {
        let prev = dates[t - 1];
        let cur = dates[t];
        let value_before = raw.values[t - 1];

        let contribution = if month_changed(prev, cur) {
            monthly_contribution.max(0.0)
        } else {
            0.0
        };

        if rebalance_due(prev, cur, rebalance) {
            // Rebalance the full portfolio, including new money, to target weights.
            let total_now: f64 = units
                .iter()
                .enumerate()
                .map(|(i, u)| u * prices[i][t])
                .sum();
            let total = total_now + contribution;
            for i in 0..n_assets {
                units[i] = total * weights[i] / prices[i][t];
            }
        } else if contribution > 0.0 {
            // New money is invested at target weights; existing positions drift.
            for i in 0..n_assets {
                units[i] += contribution * weights[i] / prices[i][t];
            }
        }

        let value_now = value_at(&units, t);
        raw.values[t] = value_now;
        raw.invested[t] = initial_amount + raw.contributions[..t].iter().sum::<f64>() + contribution;
        raw.contributions[t] = contribution;

        // Time-weighted return: strip external cashflow from today's growth.
        let r = if value_before > 0.0 {
            (value_now - contribution) / value_before - 1.0
        } else {
            0.0
        };
        raw.index[t] = raw.index[t - 1] * (1.0 + r);
    }
    raw
}

fn simulate_benchmark(
    prices: &[f64],
    dates: &[NaiveDate],
    initial_amount: f64,
    monthly_contribution: f64,
) -> RawSim {
    let n_days = dates.len();
    let mut units = initial_amount / prices[0];
    let mut raw = RawSim {
        values: vec![0.0; n_days],
        invested: vec![0.0; n_days],
        contributions: vec![0.0; n_days],
        index: vec![1.0; n_days],
    };
    raw.values[0] = units * prices[0];
    raw.invested[0] = initial_amount;

    for t in 1..n_days {
        let contribution = if month_changed(dates[t - 1], dates[t]) {
            monthly_contribution.max(0.0)
        } else {
            0.0
        };
        units += contribution / prices[t];
        let value_now = units * prices[t];
        let value_before = raw.values[t - 1];
        raw.values[t] = value_now;
        raw.contributions[t] = contribution;
        raw.invested[t] = raw.invested[t - 1] + contribution;
        let r = if value_before > 0.0 {
            (value_now - contribution) / value_before - 1.0
        } else {
            0.0
        };
        raw.index[t] = raw.index[t - 1] * (1.0 + r);
    }
    raw
}

fn drawdowns(index: &[f64]) -> Vec<f64> {
    let mut peak = f64::NEG_INFINITY;
    let mut out = Vec::with_capacity(index.len());
    for v in index {
        if *v > peak {
            peak = *v;
        }
        let dd = if peak > 0.0 { v / peak - 1.0 } else { 0.0 };
        out.push(dd.min(0.0));
    }
    out
}

fn yearly_returns(dates: &[NaiveDate], index: &[f64]) -> Vec<(i32, f64)> {
    let mut out: Vec<(i32, f64)> = Vec::new();
    let mut i = 0usize;
    let mut year_start_index = 1.0f64;
    while i < dates.len() {
        let year = dates[i].year();
        let mut last_idx = i;
        while last_idx + 1 < dates.len() && dates[last_idx + 1].year() == year {
            last_idx += 1;
        }
        let end_value = index[last_idx];
        let ret = if year_start_index > 0.0 {
            (end_value / year_start_index - 1.0) * 100.0
        } else {
            0.0
        };
        out.push((year, ret));
        year_start_index = end_value;
        i = last_idx + 1;
    }
    out
}

fn xnpv(rate: f64, flows: &[(NaiveDate, f64)]) -> f64 {
    let start = flows[0].0;
    flows
        .iter()
        .map(|(d, cf)| {
            let days = (*d - start).num_days() as f64;
            cf / (1.0 + rate).powf(days / 365.0)
        })
        .sum()
}

/// Money-weighted annual return (XIRR), using actual/365 day counting.
pub fn xirr(flows: &[(NaiveDate, f64)]) -> Option<f64> {
    if flows.len() < 2 {
        return None;
    }
    let has_pos = flows.iter().any(|(_, cf)| *cf > 0.0);
    let has_neg = flows.iter().any(|(_, cf)| *cf < 0.0);
    if !has_pos || !has_neg {
        return None;
    }
    let mut lo = -0.9999f64;
    let mut hi = 10.0f64;
    let mut f_lo = xnpv(lo, flows);
    let f_hi = xnpv(hi, flows);
    if f_lo == 0.0 {
        return Some(lo);
    }
    if f_lo * f_hi > 0.0 {
        // Try a small grid in case the function crosses between the brackets.
        let mut found = None;
        let mut prev_x = lo;
        let mut prev_f = f_lo;
        for step in 1..=60 {
            let x = -0.99 + step as f64 * 0.15;
            if x > 100.0 {
                break;
            }
            let f = xnpv(x, flows);
            if prev_f * f <= 0.0 {
                found = Some((prev_x, x, prev_f, f));
                break;
            }
            prev_x = x;
            prev_f = f;
        }
        let (a, b, fa, _) = found?;
        lo = a;
        hi = b;
        f_lo = fa;
    }
    for _ in 0..120 {
        let mid = (lo + hi) / 2.0;
        let f_mid = xnpv(mid, flows);
        if f_mid.abs() < 1e-9 {
            return Some(mid);
        }
        if f_lo * f_mid <= 0.0 {
            hi = mid;
        } else {
            lo = mid;
            f_lo = f_mid;
        }
    }
    Some((lo + hi) / 2.0)
}

fn metrics_from_raw(
    dates: &[NaiveDate],
    raw: &RawSim,
    initial_amount: f64,
    yearly: &[(i32, f64)],
) -> SimMetrics {
    let final_value = *raw.values.last().unwrap_or(&0.0);
    let total_contributions: f64 = raw.contributions.iter().sum();
    let invested = initial_amount + total_contributions;
    let profit = final_value - invested;
    let total_return_percent = if invested > 0.0 {
        profit / invested * 100.0
    } else {
        0.0
    };

    let mut flows: Vec<(NaiveDate, f64)> = Vec::new();
    flows.push((dates[0], -initial_amount));
    for (t, c) in raw.contributions.iter().enumerate().skip(1) {
        if *c > 0.0 {
            flows.push((dates[t], -*c));
        }
    }
    flows.push((*dates.last().unwrap_or(&dates[0]), final_value));
    // Sort by date; if the final value lands on a contribution date, keep both
    // entries (XIRR sums them correctly).
    flows.sort_by_key(|(d, _)| *d);
    let annual_return = xirr(&flows).unwrap_or(0.0) * 100.0;

    // Daily time-weighted returns from the index.
    let mut daily_returns: Vec<f64> = Vec::new();
    for t in 1..raw.index.len() {
        let prev = raw.index[t - 1];
        let cur = raw.index[t];
        if prev > 0.0 && cur.is_finite() {
            daily_returns.push(cur / prev - 1.0);
        }
    }
    let vol_percent = if daily_returns.len() >= 2 {
        let mean = daily_returns.iter().sum::<f64>() / daily_returns.len() as f64;
        let var = daily_returns
            .iter()
            .map(|r| (r - mean).powi(2))
            .sum::<f64>()
            / (daily_returns.len() - 1) as f64;
        var.sqrt() * (252.0f64).sqrt() * 100.0
    } else {
        0.0
    };
    let sharpe = if daily_returns.len() >= 2 && vol_percent > 0.0 {
        let mean = daily_returns.iter().sum::<f64>() / daily_returns.len() as f64;
        let ann_mean = mean * 252.0;
        let ann_vol = vol_percent / 100.0;
        Some((ann_mean - 0.02) / ann_vol)
    } else {
        None
    };

    let dd = drawdowns(&raw.index);
    let max_drawdown_percent = dd.iter().copied().fold(0.0f64, f64::min) * 100.0;

    let (best, worst) = if yearly.is_empty() {
        (None, None)
    } else {
        (
            yearly.iter().map(|(_, v)| *v).reduce(f64::max),
            yearly.iter().map(|(_, v)| *v).reduce(f64::min),
        )
    };

    SimMetrics {
        final_value,
        invested,
        profit,
        total_return_percent,
        annual_return_percent: annual_return,
        volatility_percent: vol_percent,
        sharpe,
        max_drawdown_percent,
        best_year_percent: best,
        worst_year_percent: worst,
    }
}

// ---------------------------------------------------------------------------
// Inflation adjustment
// ---------------------------------------------------------------------------

fn cpi_month_coord(month: &str) -> Option<f64> {
    let (y, m) = month.split_once('-')?;
    let y: i32 = y.trim().parse().ok()?;
    let m: u32 = m.trim().parse().ok()?;
    if !(1..=12).contains(&m) {
        return None;
    }
    Some(y as f64 * 12.0 + (m as f64 - 1.0))
}

fn date_month_coord(date: NaiveDate) -> f64 {
    let first = NaiveDate::from_ymd_opt(date.year(), date.month(), 1).unwrap_or(date);
    let next = if date.month() == 12 {
        NaiveDate::from_ymd_opt(date.year() + 1, 1, 1).unwrap_or(first)
    } else {
        NaiveDate::from_ymd_opt(date.year(), date.month() + 1, 1).unwrap_or(first)
    };
    let days = (next - first).num_days().max(1) as f64;
    date.year() as f64 * 12.0 + (date.month() as f64 - 1.0) + (date.day() as f64 - 1.0) / days
}

/// Interpolated price index level on a date. Values outside the series range
/// are held flat.
pub fn cpi_on(series: &[InflationPoint], date: NaiveDate) -> f64 {
    let mut points: Vec<(f64, f64)> = series
        .iter()
        .filter_map(|p| cpi_month_coord(&p.month).map(|c| (c, p.value)))
        .filter(|(_, v)| v.is_finite() && *v > 0.0)
        .collect();
    if points.is_empty() {
        return 1.0;
    }
    points.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
    let x = date_month_coord(date);
    if x <= points[0].0 {
        return points[0].1;
    }
    let last = *points.last().unwrap();
    if x >= last.0 {
        return last.1;
    }
    let idx = points.partition_point(|(c, _)| *c <= x);
    let (x0, y0) = points[idx - 1];
    let (x1, y1) = points[idx];
    if x1 <= x0 {
        return y0;
    }
    y0 + (y1 - y0) * (x - x0) / (x1 - x0)
}

/// Rebase all values to the purchasing power at the end of the simulation.
/// Earlier contributions count with a higher euro value, so real returns are
/// lower when prices rise.
pub fn deflate_output(out: &mut EngineOutput, series: &[InflationPoint]) {
    let n = out.points.len();
    if n == 0 || series.is_empty() {
        return;
    }
    let cpi_end = cpi_on(series, out.actual_end);
    let factor = |d: NaiveDate| {
        let c = cpi_on(series, d);
        if c > 0.0 && cpi_end > 0.0 {
            cpi_end / c
        } else {
            1.0
        }
    };
    let cpi_start = cpi_on(series, out.points[0].date);
    let index_factor = |d: NaiveDate| {
        let c = cpi_on(series, d);
        if c > 0.0 && cpi_start > 0.0 {
            cpi_start / c
        } else {
            1.0
        }
    };
    let dates: Vec<NaiveDate> = out.points.iter().map(|p| p.date).collect();

    let real_series = |points: &[SimPoint]| -> (RawSim, f64) {
        let mut raw = RawSim {
            values: vec![0.0; n],
            invested: vec![0.0; n],
            contributions: vec![0.0; n],
            index: vec![1.0; n],
        };
        let mut nominal_invested = 0.0;
        let mut real_invested = 0.0;
        let mut initial_real = 0.0;
        for (i, p) in points.iter().enumerate() {
            let f = factor(p.date);
            raw.values[i] = p.value * f;
            raw.index[i] = p.index * index_factor(p.date);
            let delta = p.invested - nominal_invested;
            nominal_invested = p.invested;
            let real_delta = delta * f;
            if i == 0 {
                initial_real = real_delta;
            } else {
                raw.contributions[i] = real_delta;
            }
            real_invested += real_delta;
            raw.invested[i] = real_invested;
        }
        (raw, initial_real)
    };

    let (strat_raw, strat_initial) = real_series(&out.points);
    let strat_yearly = yearly_returns(&dates, &strat_raw.index);
    let mut strat_metrics = metrics_from_raw(&dates, &strat_raw, strat_initial, &strat_yearly);
    if let (Some(best), Some(worst)) = (
        strat_yearly.iter().map(|y| y.1).reduce(f64::max),
        strat_yearly.iter().map(|y| y.1).reduce(f64::min),
    ) {
        strat_metrics.best_year_percent = Some(best);
        strat_metrics.worst_year_percent = Some(worst);
    }
    let strategy_drawdowns = drawdowns(&strat_raw.index);
    out.metrics = strat_metrics;
    for (i, p) in out.points.iter_mut().enumerate() {
        p.value = strat_raw.values[i];
        p.invested = strat_raw.invested[i];
        p.index = strat_raw.index[i];
        p.drawdown = strategy_drawdowns[i];
    }

    let mut bench_yearly: Option<Vec<(i32, f64)>> = None;
    if out.benchmark_points.len() == n {
        let (bench_raw, bench_initial) = real_series(&out.benchmark_points);
        let by = yearly_returns(&dates, &bench_raw.index);
        let mut bm = metrics_from_raw(&dates, &bench_raw, bench_initial, &by);
        if let (Some(best), Some(worst)) = (
            by.iter().map(|y| y.1).reduce(f64::max),
            by.iter().map(|y| y.1).reduce(f64::min),
        ) {
            bm.best_year_percent = Some(best);
            bm.worst_year_percent = Some(worst);
        }
        let bdd = drawdowns(&bench_raw.index);
        out.benchmark_metrics = Some(bm);
        for (i, p) in out.benchmark_points.iter_mut().enumerate() {
            p.value = bench_raw.values[i];
            p.invested = bench_raw.invested[i];
            p.index = bench_raw.index[i];
            p.drawdown = bdd[i];
        }
        bench_yearly = Some(by);
    }

    for year in out.yearly.iter_mut() {
        if let Some((_, v)) = strat_yearly.iter().find(|(y, _)| *y == year.year) {
            year.strategy = *v;
        }
        if let Some(by) = &bench_yearly {
            year.benchmark = by.iter().find(|(y, _)| *y == year.year).map(|(_, v)| *v);
        }
    }
}

// ---------------------------------------------------------------------------
// API handler and data preparation
// ---------------------------------------------------------------------------

#[derive(Debug, Clone)]
struct ResolvedAsset {
    isin: String,
    name: String,
    asset_type: String,
    symbol: String,
    weight: f64,
}

pub async fn run_backtest_handler(
    State(state): State<AppState>,
    Json(req): Json<BacktestRequest>,
) -> AppResult<Json<BacktestResponse>> {
    let start = NaiveDate::parse_from_str(req.start_date.trim(), "%Y-%m-%d")
        .map_err(|_| AppError::bad_request("Start date must use YYYY-MM-DD."))?;
    let end = NaiveDate::parse_from_str(req.end_date.trim(), "%Y-%m-%d")
        .map_err(|_| AppError::bad_request("End date must use YYYY-MM-DD."))?;
    let today = Utc::now().date_naive();
    if end > today {
        return Err(AppError::bad_request(format!(
            "End date cannot be in the future (today is {today})."
        )));
    }
    if start >= end {
        return Err(AppError::bad_request("The end date must be after the start date."));
    }
    if start < NaiveDate::from_ymd_opt(2000, 1, 1).unwrap() {
        return Err(AppError::bad_request("Start date must be on or after 2000-01-01."));
    }
    if !req.initial_amount.is_finite() || req.initial_amount <= 0.0 || req.initial_amount > 1e12 {
        return Err(AppError::bad_request(
            "Initial investment must be between 0 and 1 trillion EUR.",
        ));
    }
    if !req.monthly_contribution.is_finite()
        || req.monthly_contribution < 0.0
        || req.monthly_contribution > 1e9
    {
        return Err(AppError::bad_request(
            "Monthly contribution must be zero or a positive amount.",
        ));
    }
    let rebalance = Rebalance::parse(&req.rebalance)
        .ok_or_else(|| AppError::bad_request("Unknown rebalancing mode."))?;
    if req.positions.is_empty() {
        return Err(AppError::bad_request("Add at least one position to backtest."));
    }
    if req.positions.len() > 12 {
        return Err(AppError::bad_request("Backtests support up to 12 positions."));
    }
    for p in &req.positions {
        if p.key.trim().is_empty() {
            return Err(AppError::bad_request("Each position needs an ISIN or WKN."));
        }
        if !p.weight.is_finite() || p.weight < 0.0 {
            return Err(AppError::bad_request("Position weights cannot be negative."));
        }
    }
    if req.positions.iter().map(|p| p.weight).sum::<f64>() <= 0.0 {
        return Err(AppError::bad_request("At least one position needs a positive weight."));
    }

    // Resolve all positions first (concurrently), then merge duplicates by ISIN.
    let providers = state.providers.clone();
    let resolves = join_all(req.positions.iter().map(|p| {
        let providers = providers.clone();
        let key = p.key.trim().to_string();
        async move { providers.resolve_instrument(&key).await }
    }))
    .await;

    let mut assets: Vec<ResolvedAsset> = Vec::new();
    for (pos, resolved) in req.positions.iter().zip(resolves.into_iter()) {
        let inst = resolved.map_err(|e| {
            AppError::bad_request(format!("Could not resolve “{}”: {}", pos.key, e.message))
        })?;
        let symbol = inst.symbol.clone().ok_or_else(|| {
            AppError::bad_request(format!("No price symbol is available for {}.", inst.name))
        })?;
        if let Some(existing) = assets.iter_mut().find(|a| a.isin == inst.isin) {
            existing.weight += pos.weight;
        } else {
            assets.push(ResolvedAsset {
                isin: inst.isin,
                name: inst.name,
                asset_type: inst.asset_type,
                symbol,
                weight: pos.weight,
            });
        }
    }
    assets.retain(|a| a.weight > 0.0);
    if assets.is_empty() {
        return Err(AppError::bad_request("At least one position needs a positive weight."));
    }
    let weight_sum: f64 = assets.iter().map(|a| a.weight).sum();
    for a in assets.iter_mut() {
        a.weight /= weight_sum;
    }

    // Fetch daily price history for every asset concurrently.
    let history_results = join_all(assets.iter().map(|a| {
        let providers = providers.clone();
        let symbol = a.symbol.clone();
        async move { providers.get_history_period(&symbol, start, end).await }
    }))
    .await;

    let mut fx_by_currency: HashMap<String, Vec<(NaiveDate, f64)>> = HashMap::new();
    let mut eur_assets: Vec<EngineAsset> = Vec::new();
    let mut notes: Vec<String> = Vec::new();

    for (asset, hist_res) in assets.iter().zip(history_results.into_iter()) {
        let hist = hist_res.map_err(|e| {
            AppError::provider(format!(
                "Could not load price history for {} ({}): {}",
                asset.name, asset.isin, e.message
            ))
        })?;
        let currency = hist.currency.clone();
        let series = to_eur_series(&state.providers, &hist.points, &currency, start, end, &mut fx_by_currency)
            .await
            .map_err(|e| {
                AppError::provider(format!(
                    "Could not convert {} prices from {} to EUR: {}",
                    asset.name, currency, e.message
                ))
            })?;
        eur_assets.push(EngineAsset {
            isin: asset.isin.clone(),
            name: asset.name.clone(),
            asset_type: asset.asset_type.clone(),
            weight: asset.weight,
            series,
        });
    }

    // Benchmark is optional.
    let benchmark_key = req
        .benchmark
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && !s.eq_ignore_ascii_case("none"));
    let mut benchmark_name: Option<String> = None;
    let mut benchmark_isin: Option<String> = None;
    let benchmark_series = if let Some(key) = benchmark_key {
        let inst = providers.resolve_instrument(key).await.map_err(|e| {
            AppError::bad_request(format!("Could not resolve benchmark “{key}”: {}", e.message))
        })?;
        let symbol = inst.symbol.clone().ok_or_else(|| {
            AppError::bad_request(format!("No price symbol is available for benchmark {}.", inst.name))
        })?;
        let hist = providers.get_history_period(&symbol, start, end).await.map_err(|e| {
            AppError::provider(format!(
                "Could not load benchmark history for {}: {}",
                inst.name, e.message
            ))
        })?;
        let currency = hist.currency.clone();
        let series = to_eur_series(&providers, &hist.points, &currency, start, end, &mut fx_by_currency)
            .await
            .map_err(|e| {
                AppError::provider(format!(
                    "Could not convert benchmark prices from {} to EUR: {}",
                    currency, e.message
                ))
            })?;
        benchmark_name = Some(inst.name);
        benchmark_isin = Some(inst.isin);
        Some(series)
    } else {
        None
    };

    let input = EngineInput {
        assets: eur_assets,
        initial_amount: req.initial_amount,
        monthly_contribution: req.monthly_contribution,
        rebalance,
        benchmark: benchmark_series,
        start,
        end,
    };

    let mut output = run_engine(&input)?;

    // Optional inflation adjustment in end-date purchasing power.
    let inflation_series_id = req
        .inflation_series
        .as_deref()
        .map(str::trim)
        .filter(|s| !s.is_empty() && !s.eq_ignore_ascii_case("none"))
        .map(|s| s.to_string());
    let mut inflation_label: Option<String> = None;
    if let Some(series_id) = &inflation_series_id {
        let series: InflationSeries = state.providers.get_inflation(series_id).await?;
        if series.points.is_empty() {
            return Err(AppError::provider("The inflation series has no data."));
        }
        deflate_output(&mut output, &series.points);
        inflation_label = Some(format!("{} ({})", series.label, series.source));
        notes.push(format!(
            "Values are adjusted for inflation with {} and shown in euros at the purchasing power of {}.",
            series.label, output.actual_end
        ));
    }

    if output.actual_start != start {
        notes.push(format!(
            "The simulation starts on {} — the first common trading day with prices for all selected assets{}.",
            output.actual_start,
            if benchmark_name.is_some() { " and the benchmark" } else { "" }
        ));
    }
    notes.push(
        "Prices use Yahoo Finance adjusted closes. Non-EUR prices are converted with ECB reference rates; FX changes are included."
            .to_string(),
    );
    if rebalance == Rebalance::None && req.monthly_contribution > 0.0 {
        notes.push(
            "With buy-and-hold, monthly contributions are invested at the target weights, but existing positions are never rebalanced."
                .to_string(),
        );
    }

    let to_metrics = |m: &SimMetrics| BacktestMetrics {
        final_value: round2(m.final_value),
        invested: round2(m.invested),
        profit: round2(m.profit),
        total_return_percent: round2(m.total_return_percent),
        annual_return_percent: round2(m.annual_return_percent),
        volatility_percent: round2(m.volatility_percent),
        sharpe: m.sharpe.map(round2),
        max_drawdown_percent: round2(m.max_drawdown_percent),
        best_year_percent: m.best_year_percent.map(round2),
        worst_year_percent: m.worst_year_percent.map(round2),
    };

    let mut points: Vec<BacktestPoint> = Vec::with_capacity(output.points.len());
    for (i, p) in output.points.iter().enumerate() {
        let b = output.benchmark_points.get(i);
        points.push(BacktestPoint {
            date: p.date.format("%Y-%m-%d").to_string(),
            strategy: round2(p.value),
            benchmark: b.map(|bp| round2(bp.value)),
            invested: round2(p.invested),
            strategy_index: round4(p.index),
            benchmark_index: b.map(|bp| round4(bp.index)),
            strategy_drawdown: round4(p.drawdown * 100.0),
            benchmark_drawdown: b.map(|bp| round4(bp.drawdown * 100.0)),
        });
    }

    let yearly: Vec<YearlyReturn> = output
        .yearly
        .iter()
        .map(|y| YearlyReturn {
            year: y.year,
            strategy: round2(y.strategy),
            benchmark: y.benchmark.map(round2),
        })
        .collect();

    let contribution_rows: Vec<AssetContribution> = output
        .asset_returns
        .iter()
        .filter_map(|(idx, ret)| input.assets.get(*idx).map(|a| (a, *ret)))
        .map(|(a, ret)| AssetContribution {
            isin: a.isin.clone(),
            name: a.name.clone(),
            asset_type: a.asset_type.clone(),
            weight_percent: round2(a.weight * 100.0),
            period_return_percent: round2(ret),
        })
        .collect();

    let response = BacktestResponse {
        inputs: BacktestInputsEcho {
            start_date: start.format("%Y-%m-%d").to_string(),
            actual_start_date: output.actual_start.format("%Y-%m-%d").to_string(),
            end_date: end.format("%Y-%m-%d").to_string(),
            initial_amount: req.initial_amount,
            monthly_contribution: req.monthly_contribution,
            total_contributions: round2(output.total_contributions),
            rebalance: rebalance.as_str().to_string(),
            benchmark_name,
            benchmark_isin,
            inflation_adjusted: inflation_series_id.is_some(),
            inflation_series: inflation_series_id,
            inflation_label,
        },
        metrics: to_metrics(&output.metrics),
        benchmark_metrics: output.benchmark_metrics.as_ref().map(&to_metrics),
        series: points,
        yearly,
        assets: contribution_rows,
        notes,
    };
    Ok(Json(response))
}

async fn to_eur_series(
    providers: &Providers,
    points: &[crate::models::HistoryPoint],
    currency: &str,
    start: NaiveDate,
    end: NaiveDate,
    fx_cache: &mut HashMap<String, Vec<(NaiveDate, f64)>>,
) -> AppResult<EurSeries> {
    let mut dated: Vec<(NaiveDate, f64)> = Vec::new();
    for p in points {
        if let Ok(d) = NaiveDate::parse_from_str(&p.date, "%Y-%m-%d") {
            dated.push((d, p.close));
        }
    }
    dated.sort_by_key(|(d, _)| *d);
    if dated.is_empty() {
        return Err(AppError::provider("No usable price points."));
    }
    let is_eur = currency.eq_ignore_ascii_case("EUR") || currency.is_empty();
    let fx = if is_eur {
        Vec::new()
    } else {
        let ccy = currency.to_string();
        if let Some(cached) = fx_cache.get(&ccy) {
            cached.clone()
        } else {
            let fetched = providers.fx_history(&ccy, start, end).await?;
            fx_cache.insert(ccy, fetched.clone());
            fetched
        }
    };

    let mut dates = Vec::with_capacity(dated.len());
    let mut values = Vec::with_capacity(dated.len());
    for (d, close) in dated {
        let rate = if is_eur {
            1.0
        } else {
            rate_on_or_before(&fx, d)
        };
        dates.push(d);
        values.push(close * rate);
    }
    Ok(EurSeries { dates, values })
}

fn rate_on_or_before(fx: &[(NaiveDate, f64)], day: NaiveDate) -> f64 {
    // FX series is sorted ascending. Use the latest rate at or before `day`;
    // for dates before the first available rate, use the first rate.
    let idx = fx.partition_point(|(d, _)| *d <= day);
    if idx == 0 {
        fx.first().map(|(_, r)| *r).unwrap_or(1.0)
    } else {
        fx[idx - 1].1
    }
}

fn round2(v: f64) -> f64 {
    (v * 100.0).round() / 100.0
}

fn round4(v: f64) -> f64 {
    (v * 10_000.0).round() / 10_000.0
}

#[cfg(test)]
mod tests {
    use super::*;

    fn d(y: i32, m: u32, day: u32) -> NaiveDate {
        NaiveDate::from_ymd_opt(y, m, day).unwrap()
    }

    fn series(dates: &[NaiveDate], values: &[f64]) -> EurSeries {
        EurSeries {
            dates: dates.to_vec(),
            values: values.to_vec(),
        }
    }

    #[test]
    fn buy_and_hold_simple_return() {
        let dates = vec![d(2024, 1, 2), d(2024, 1, 3), d(2024, 1, 4)];
        let input = EngineInput {
            assets: vec![EngineAsset {
                isin: "TEST".into(),
                name: "Test".into(),
                asset_type: "Stock".into(),
                weight: 1.0,
                series: series(&dates, &[100.0, 110.0, 120.0]),
            }],
            initial_amount: 1000.0,
            monthly_contribution: 0.0,
            rebalance: Rebalance::None,
            benchmark: None,
            start: d(2024, 1, 1),
            end: d(2024, 1, 10),
        };
        let out = run_engine(&input).unwrap();
        assert_eq!(out.actual_start, d(2024, 1, 2));
        assert!((out.metrics.final_value - 1200.0).abs() < 1e-9);
        assert!((out.metrics.total_return_percent - 20.0).abs() < 1e-9);
        assert!((out.metrics.max_drawdown_percent - 0.0).abs() < 1e-9);
        assert!((out.metrics.best_year_percent.unwrap() - 20.0).abs() < 1e-9);
        assert_eq!(out.yearly.len(), 1);
        assert_eq!(out.yearly[0].year, 2024);
    }

    #[test]
    fn quarterly_rebalance_beats_drifting_weights_in_this_scenario() {
        let dates = vec![d(2024, 1, 2), d(2024, 1, 3), d(2024, 2, 2), d(2024, 2, 3)];
        let prices_a = vec![100.0, 200.0, 200.0, 200.0];
        let prices_b = vec![100.0, 100.0, 100.0, 110.0];
        let base = |rebalance| EngineInput {
            assets: vec![
                EngineAsset {
                    isin: "A".into(),
                    name: "A".into(),
                    asset_type: "Stock".into(),
                    weight: 0.5,
                    series: series(&dates, &prices_a),
                },
                EngineAsset {
                    isin: "B".into(),
                    name: "B".into(),
                    asset_type: "Stock".into(),
                    weight: 0.5,
                    series: series(&dates, &prices_b),
                },
            ],
            initial_amount: 100.0,
            monthly_contribution: 0.0,
            rebalance,
            benchmark: None,
            start: d(2024, 1, 1),
            end: d(2024, 2, 10),
        };
        let monthly = run_engine(&base(Rebalance::Monthly)).unwrap();
        let none = run_engine(&base(Rebalance::None)).unwrap();
        assert!((monthly.metrics.final_value - 157.5).abs() < 1e-9);
        assert!((none.metrics.final_value - 155.0).abs() < 1e-9);
        // Rebalancing on 2 Feb sells A after its rise to buy B before B rises.
        assert!((monthly.metrics.total_return_percent - 57.5).abs() < 1e-9);
        assert!((none.metrics.total_return_percent - 55.0).abs() < 1e-9);
    }

    #[test]
    fn monthly_contributions_are_invested_and_time_weighted() {
        let dates = vec![d(2024, 1, 2), d(2024, 2, 2), d(2024, 3, 2)];
        let input = EngineInput {
            assets: vec![EngineAsset {
                isin: "A".into(),
                name: "A".into(),
                asset_type: "Stock".into(),
                weight: 1.0,
                series: series(&dates, &[100.0, 100.0, 110.0]),
            }],
            initial_amount: 100.0,
            monthly_contribution: 100.0,
            rebalance: Rebalance::None,
            benchmark: Some(series(&dates, &[100.0, 100.0, 110.0])),
            start: d(2024, 1, 1),
            end: d(2024, 4, 1),
        };
        let out = run_engine(&input).unwrap();
        // 100 EUR initial + 100 EUR in February + 100 EUR in March = 300 EUR
        // invested in total. The March contribution buys at 110, so the final
        // value is 100*1.10 + 100*1.10 + 100 = 320 EUR and the profit is 20 EUR.
        assert!((out.metrics.final_value - 320.0).abs() < 1e-9);
        assert!((out.metrics.invested - 300.0).abs() < 1e-9);
        assert!((out.metrics.profit - 20.0).abs() < 1e-9);
        assert!((out.metrics.total_return_percent - 6.666666).abs() < 1e-4);
        assert!(out.metrics.volatility_percent.is_finite());
        assert!(out.metrics.annual_return_percent > 0.0);
        // TWR ignores the contributions, so the index is 1.1 at the end.
        assert!((out.points.last().unwrap().index - 1.1).abs() < 1e-9);
        assert!(out.benchmark_metrics.is_some());
        assert_eq!(out.total_contributions, 200.0);
    }

    #[test]
    fn max_drawdown_and_xirr() {
        let dd = drawdowns(&[1.0, 1.2, 0.9, 1.0]);
        let worst = dd.iter().copied().fold(0.0, f64::min);
        assert!((worst - (-0.25)).abs() < 1e-9);

        let flows = vec![(d(2023, 1, 1), -100.0), (d(2024, 1, 1), 110.0)];
        let r = xirr(&flows).unwrap();
        assert!((r - 0.10).abs() < 1e-4, "xirr was {r}");
    }

    #[test]
    fn xirr_with_contributions() {
        let flows = vec![
            (d(2024, 1, 2), -100.0),
            (d(2024, 2, 2), -100.0),
            (d(2024, 3, 2), 220.0),
        ];
        let r = xirr(&flows).unwrap();
        assert!(r.is_finite());
        // Investing 200 and ending at 220 over two months is a positive return.
        assert!(r > 0.0);
    }

    #[test]
    fn actual_start_shifts_to_first_common_date() {
        let dates_a = vec![d(2024, 1, 2), d(2024, 1, 3), d(2024, 1, 4)];
        let dates_b = vec![d(2024, 1, 3), d(2024, 1, 4)];
        let input = EngineInput {
            assets: vec![
                EngineAsset {
                    isin: "A".into(),
                    name: "A".into(),
                    asset_type: "Stock".into(),
                    weight: 0.5,
                    series: series(&dates_a, &[100.0, 100.0, 110.0]),
                },
                EngineAsset {
                    isin: "B".into(),
                    name: "B".into(),
                    asset_type: "Stock".into(),
                    weight: 0.5,
                    series: series(&dates_b, &[50.0, 55.0]),
                },
            ],
            initial_amount: 100.0,
            monthly_contribution: 0.0,
            rebalance: Rebalance::Quarterly,
            benchmark: None,
            start: d(2024, 1, 1),
            end: d(2024, 1, 10),
        };
        let out = run_engine(&input).unwrap();
        assert_eq!(out.actual_start, d(2024, 1, 3));
        // A: 100 -> 110 (+10%), B: 50 -> 55 (+10%); portfolio +10%.
        assert!((out.metrics.total_return_percent - 10.0).abs() < 1e-9);
    }

    #[test]
    fn inflation_deflates_final_value_and_contributions() {
        let out_dates = vec![d(2024, 1, 1), d(2025, 1, 1)];
        let input = EngineInput {
            assets: vec![EngineAsset {
                isin: "A".into(),
                name: "A".into(),
                asset_type: "Stock".into(),
                weight: 1.0,
                series: series(&out_dates, &[100.0, 110.0]),
            }],
            initial_amount: 1000.0,
            monthly_contribution: 0.0,
            rebalance: Rebalance::None,
            benchmark: None,
            start: d(2024, 1, 1),
            end: d(2025, 1, 10),
        };
        let mut out = run_engine(&input).unwrap();
        let cpi = vec![
            InflationPoint { month: "2024-01".into(), value: 100.0 },
            InflationPoint { month: "2025-01".into(), value: 110.0 },
        ];
        deflate_output(&mut out, &cpi);
        // Nominal end value is 1100. With 10% deflation over the period the
        // real end value is still 1100 (end-date euros), but the initial 1000
        // euros are worth 1100 in end-date euros, so the real return is 0%.
        assert!((out.metrics.final_value - 1100.0).abs() < 1e-6);
        assert!((out.metrics.invested - 1100.0).abs() < 1e-6);
        assert!((out.metrics.total_return_percent).abs() < 1e-6);
        assert!((out.points[0].value - 1100.0).abs() < 1e-6);
        assert!((out.points.last().unwrap().value - 1100.0).abs() < 1e-6);
        // The nominal index rose 10%, but prices also rose 10%: real return is 0.
        assert!((out.points.last().unwrap().index - 1.0).abs() < 1e-6);
    }

    #[test]
    fn fx_rate_lookup_uses_latest_prior_business_day() {
        let fx = vec![(d(2024, 1, 2), 1.10), (d(2024, 1, 5), 1.12)];
        assert_eq!(rate_on_or_before(&fx, d(2024, 1, 1)), 1.10);
        assert_eq!(rate_on_or_before(&fx, d(2024, 1, 3)), 1.10);
        assert_eq!(rate_on_or_before(&fx, d(2024, 1, 6)), 1.12);
    }
}
