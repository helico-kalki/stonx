/* ==========================================================================
   Stonx frontend — core utilities, icons, API client, and SVG charts
   ========================================================================== */

'use strict';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// ---------------------------------------------------------------------------
// Icons (inline, stroke-based)
// ---------------------------------------------------------------------------

const ICONS = {
  overview: '<rect x="3" y="3" width="7" height="9" rx="1.8"/><rect x="14" y="3" width="7" height="5" rx="1.8"/><rect x="14" y="12" width="7" height="9" rx="1.8"/><rect x="3" y="16" width="7" height="5" rx="1.8"/>',
  research: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M8 13.5 10 11l2 1.8L14.5 9"/>',
  portfolio: '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
  cash: '<path d="M3 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1H5a2 2 0 0 0-2 2z"/><path d="M3 11a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14" r="1.2"/>',
  backtest: '<path d="M3 17l5.5-5.5 4 3L21 6"/><path d="M15 6h6v6"/>',
  compare: '<rect x="3" y="4" width="7.5" height="16" rx="2"/><rect x="13.5" y="4" width="7.5" height="16" rx="2"/>',
  import: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  guide: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5z"/><path d="M8 7.5h8M8 11h5"/>',
  settings: '<path d="M4 7h9"/><circle cx="16" cy="7" r="2.6"/><path d="M20 17h-9"/><circle cx="8" cy="17" r="2.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4l.8-12"/><path d="M10 11v5.5M14 11v5.5"/>',
  edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="m13.5 6.5 3 3"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.2 1 5.9L12 17l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 4 1.5 5 2 6H4c.5-1 2-2 2-6z"/><path d="M10 19a2 2 0 0 0 4 0"/>',
  refresh: '<path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M6.1 8.2A7 7 0 0 1 19.5 10M17.9 15.8A7 7 0 0 1 4.5 14"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
  upRight: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
  downRight: '<path d="M7 7l10 10"/><path d="M17 8v9H8"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  chevronLeft: '<path d="m15 6-6 6 6 6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".8" fill="currentColor" stroke="none"/>',
  alert: '<path d="M12 3.5 21.5 20h-19z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".8" fill="currentColor" stroke="none"/>',
  file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/><path d="M9 12h6M9 16h6"/>',
  download: '<path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  sparkles: '<path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z"/><path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8z"/><path d="m5 14 .6 1.6L7 16l-1.4.4L5 18l-.6-1.6L3 16l1.4-.4z"/>',
  shield: '<path d="M12 3 5 6v5.5c0 4.2 2.8 7.7 7 9.5 4.2-1.8 7-5.3 7-9.5V6z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/><path d="M11 7.5h6M11 16.5h6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  bank: '<path d="M3 10 12 4l9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8"/><path d="M3 20h18"/>',
  wallet: '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3"/><rect x="4" y="8" width="16" height="11" rx="2.5"/><path d="M16 13.5h4"/>',
  pie: '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10.5" rx="2.5"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/><circle cx="12" cy="15.5" r="1"/>',
  trendDown: '<path d="M3 7l5.5 5.5 4-3L21 18"/><path d="M15 18h6v-6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="4" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1" fill="currentColor" stroke="none"/>',
  tag: '<path d="M3.5 12.5V5A1.5 1.5 0 0 1 5 3.5h7.5L21 12l-9 9z"/><circle cx="8" cy="8" r="1.4"/>',
  shieldCheck: '<path d="M12 3 5 6v5.5c0 4.2 2.8 7.7 7 9.5 4.2-1.8 7-5.3 7-9.5V6z"/><path d="m9 12 2.2 2.2L15.2 10"/>',
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0"/><path d="M6 12.5a9 9 0 0 1 12 0"/><path d="M9.2 16a4.2 4.2 0 0 1 5.6 0"/><circle cx="12" cy="19" r="1" fill="currentColor" stroke="none"/>',
  container: '<path d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16z"/><path d="M3.5 8 12 12.5 20.5 8M12 12.5v8"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.7 3.8 5.8 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.8-3.8-9S9.5 5.7 12 3z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
};

function icon(name, size = 18, cls = '') {
  const inner = ICONS[name] || ICONS.info;
  return `<svg class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

const _formatters = new Map();
function _nf(locale, opts) {
  const key = locale + JSON.stringify(opts);
  if (!_formatters.has(key)) _formatters.set(key, new Intl.NumberFormat(locale, opts));
  return _formatters.get(key);
}

const _dateFormatters = new Map();
function _dtf(locale, opts) {
  const key = locale + JSON.stringify(opts);
  if (!_dateFormatters.has(key)) _dateFormatters.set(key, new Intl.DateTimeFormat(locale, opts));
  return _dateFormatters.get(key);
}

function fmtMoney(value, digits = 2) {
  const v = Number(value);
  if (!Number.isFinite(v)) return '—';
  return _nf('en-IE', { style: 'currency', currency: 'EUR', minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
}

function fmtSignedMoney(value, digits = 2) {
  const v = Number(value);
  if (!Number.isFinite(v)) return '—';
  return (v > 0.0001 ? '+' : '') + fmtMoney(v, digits);
}

function fmtNum(value, digits = 2) {
  const v = Number(value);
  if (!Number.isFinite(v)) return '—';
  return _nf('en-IE', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
}

function fmtQty(value) {
  const v = Number(value);
  if (!Number.isFinite(v)) return '—';
  return _nf('en-IE', { maximumFractionDigits: 6 }).format(v);
}

function fmtPct(value, digits = 2, signed = true) {
  const v = Number(value);
  if (!Number.isFinite(v)) return '—';
  const sign = signed && v > 0.00001 ? '+' : '';
  return `${sign}${v.toFixed(digits)}%`;
}

function fmtCompactMoney(value, digits = 1) {
  const v = Number(value);
  if (!Number.isFinite(v)) return '—';
  const abs = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (abs >= 1e9) return `${sign}€${(abs / 1e9).toFixed(digits)}B`;
  if (abs >= 1e6) return `${sign}€${(abs / 1e6).toFixed(digits)}M`;
  if (abs >= 1e5) return `${sign}€${(abs / 1e3).toFixed(0)}k`;
  if (abs >= 1e4) return `${sign}€${(abs / 1e3).toFixed(digits)}k`;
  return fmtMoney(v, abs >= 1000 ? 0 : 2);
}

function fmtCompactNumber(value, digits = 2) {
  const v = Number(value);
  if (!Number.isFinite(v)) return '—';
  const abs = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  if (abs >= 1e12) return `${sign}${(abs / 1e12).toFixed(digits)}T`;
  if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(digits)}B`;
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(digits)}M`;
  if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(1)}K`;
  return `${sign}${_nf('en-IE', { maximumFractionDigits: 0 }).format(abs)}`;
}

function fmtCompactCurrency(value, currency, digits = 2) {
  const v = Number(value);
  if (!Number.isFinite(v)) return '—';
  const code = String(currency || '').trim().toUpperCase();
  if (code) {
    try {
      return new Intl.NumberFormat('en-IE', {
        style: 'currency',
        currency: code,
        currencyDisplay: 'narrowSymbol',
        notation: 'compact',
        maximumFractionDigits: digits,
      }).format(v);
    } catch (e) { /* fall through */ }
  }
  return fmtCompactNumber(v, digits);
}

function tone(value) {
  const v = Number(value);
  if (!Number.isFinite(v) || Math.abs(v) < 0.00005) return 'flat';
  return v > 0 ? 'pos' : 'neg';
}

function deltaChip(value, options = {}) {
  const pct = options.percent ?? false;
  const label = options.label ?? (pct ? fmtPct(value) : fmtSignedMoney(value));
  const arrow = value > 0.00005 ? icon('upRight', 14) : value < -0.00005 ? icon('downRight', 14) : '';
  return `<span class="delta ${tone(value)} ${options.className || ''}">${arrow}<span>${esc(label)}</span></span>`;
}

function changeText(value, percent = true, digits = 2) {
  return percent ? fmtPct(value, digits) : fmtSignedMoney(value, digits);
}

function targetDistanceText(pct) {
  if (pct == null) return '';
  const v = Number(pct);
  if (!Number.isFinite(v)) return '';
  if (Math.abs(v) < 0.00005) return 'at target';
  return `${fmtPct(Math.abs(v), 1, false)} ${v > 0 ? 'above' : 'below'} target`;
}

function parseISODate(iso) {
  if (!iso) return null;
  const d = new Date(`${String(iso).slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysISO(iso, days) {
  const d = parseISODate(iso) || new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addYearsISO(iso, years) {
  const d = parseISODate(iso) || new Date();
  d.setFullYear(d.getFullYear() + years);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function fmtDate(iso, style = 'medium') {
  const d = parseISODate(iso);
  if (!d) return '—';
  if (style === 'short') return _dtf('en-GB', { day: '2-digit', month: 'short' }).format(d);
  if (style === 'monthYear') return _dtf('en-GB', { month: 'short', year: 'numeric' }).format(d);
  return _dtf('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(d);
}

function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return _dtf('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d);
}

function monthLabel(key) {
  const [y, m] = String(key).split('-').map(Number);
  if (!y || !m) return key;
  return _dtf('en-GB', { month: 'short', year: 'numeric' }).format(new Date(y, m - 1, 1));
}

function timeAgo(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diff = Math.max(0, Date.now() - d.getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} d ago`;
  return fmtDate(iso.slice(0, 10));
}

function hexToRgba(hex, alpha) {
  const h = String(hex || '#8b5cf6').replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function assetBadgeClass(type) {
  const t = String(type || '').toLowerCase();
  if (t.includes('eltif')) return 'badge-eltif';
  if (t.includes('etf') || t.includes('etc')) return 'badge-etf';
  if (t.includes('stock')) return 'badge-stock';
  if (t.includes('fund')) return 'badge-fund';
  if (t.includes('index')) return 'badge-index';
  if (t.includes('bond')) return 'badge-bond';
  if (t.includes('portfolio')) return 'badge-portfolio';
  if (t.includes('crypto')) return 'badge-crypto';
  if (t.includes('commodity')) return 'badge-commodity';
  return 'badge-other';
}

function typeBadge(type) {
  return `<span class="badge ${assetBadgeClass(type)}">${esc(type || 'Other')}</span>`;
}

// Commodities, crypto, and indexes use the Yahoo Finance symbol as their key instead of an ISIN.
function isSymbolKey(inst) {
  const type = String((inst && inst.asset_type) || '').toLowerCase();
  return Boolean(inst) && (type === 'commodity' || type === 'crypto' || type === 'index') && inst.isin === inst.symbol;
}

function copyBtnHtml(value, label) {
  if (!value) return '';
  return `<button type="button" class="id-copy" data-copy="${esc(value)}" aria-label="Copy ${esc(label)} ${esc(value)}" title="Copy ${esc(label)}">${icon('copy', 12)}</button>`;
}

function idChipHtml(key, value, muted = false) {
  if (!value) return '';
  return `<span class="id-chip${muted ? ' id-chip-muted' : ''}"><span class="id-key">${esc(key)}</span><code>${esc(value)}</code>${copyBtnHtml(value, key)}</span>`;
}

function idChips(inst, opts = {}) {
  const parts = [];
  if (inst.isin) parts.push(idChipHtml(isSymbolKey(inst) ? 'Symbol' : 'ISIN', inst.isin));
  if (inst.wkn) parts.push(idChipHtml('WKN', inst.wkn));
  if (inst.symbol && opts.ticker) parts.push(idChipHtml('Ticker', inst.symbol, true));
  return parts.join('');
}

const EXPENSE_CATEGORIES = ['Rent', 'Groceries', 'Transport', 'Dining', 'Shopping', 'Bills', 'Health', 'Leisure', 'Insurance', 'Education', 'Subscriptions', 'Travel', 'Family', 'Investments', 'Other Expense'];
const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Other Income'];
const ALL_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Rent', 'Groceries', 'Transport', 'Dining', 'Shopping', 'Bills', 'Health', 'Leisure', 'Insurance', 'Education', 'Subscriptions', 'Travel', 'Family', 'Other Income', 'Other Expense'];

const ACCOUNT_KINDS = {
  depot: 'Depot',
  checking: 'Girokonto',
  daily: 'Tageskonto',
  savings: 'Sparbuch',
  cash: 'Bar',
  paypal: 'PayPal-Konto',
  credit: 'Kreditkarte',
  items: 'CSGO-Skins',
};
const CASH_ACCOUNT_KINDS = ['checking', 'daily', 'savings', 'cash', 'paypal', 'credit'];
const isCashKind = (kind) => CASH_ACCOUNT_KINDS.includes(kind || 'checking');
const isDepotKind = (kind) => !kind || kind === 'depot';
const isItemsKind = (kind) => kind === 'items';
const accountKindLabel = (kind) => ACCOUNT_KINDS[kind] || ACCOUNT_KINDS.checking;

const PROVIDER_NOTES = {
  onvista: 'Onvista',
  openfigi: 'OpenFIGI',
  yahoo: 'Yahoo Finance',
  ecb: 'Frankfurter (ECB)',
};

function categoryOptions(selected, includeAll = false) {
  const list = includeAll ? ALL_CATEGORIES : [...new Set([...(selected && INCOME_CATEGORIES.includes(selected) ? INCOME_CATEGORIES : EXPENSE_CATEGORIES), ...(selected ? [selected] : [])])];
  return list.map((c) => `<option value="${esc(c)}" ${c === selected ? 'selected' : ''}>${esc(c)}</option>`).join('');
}

// ---------------------------------------------------------------------------
// API client
// ---------------------------------------------------------------------------

const API = {
  async request(path, { method = 'GET', body, formData } = {}) {
    const opts = { method, headers: { Accept: 'application/json' } };
    if (formData) {
      opts.body = formData;
    } else if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    let res;
    try {
      res = await fetch(path, opts);
    } catch (e) {
      throw new Error('Cannot reach the Stonx server. Check that it is running and try again.');
    }
    const ct = res.headers.get('content-type') || '';
    let data = null;
    try {
      if (ct.includes('application/json')) data = await res.json();
      else data = await res.text();
    } catch (e) {
      data = null;
    }
    if (!res.ok) {
      const message = data && typeof data === 'object' && data.error
        ? data.error
        : (typeof data === 'string' && data.trim() ? data.trim().slice(0, 240) : `Request failed (HTTP ${res.status}).`);
      const err = new Error(message);
      err.status = res.status;
      throw err;
    }
    return data;
  },
  get(path) { return this.request(path); },
  post(path, body) { return this.request(path, { method: 'POST', body }); },
  put(path, body) { return this.request(path, { method: 'PUT', body }); },
  patch(path, body) { return this.request(path, { method: 'PATCH', body }); },
  delete(path) { return this.request(path, { method: 'DELETE' }); },
  upload(path, formData) { return this.request(path, { method: 'POST', formData }); },
};

// ---------------------------------------------------------------------------
// Inflation adjustment helpers (shared by backtest and charts)
// ---------------------------------------------------------------------------

const INFLATION_SERIES_FALLBACK = [
  { id: 'vpi_de', label: 'VPI Deutschland', source: 'Destatis' },
  { id: 'hvpi_de', label: 'HVPI Deutschland', source: 'Eurostat' },
  { id: 'hvpi_ea', label: 'HVPI Euroraum', source: 'Eurostat' },
  { id: 'hvpi_eu', label: 'HVPI EU', source: 'Eurostat' },
  { id: 'hvpi_fr', label: 'HVPI Frankreich', source: 'Eurostat' },
  { id: 'hvpi_it', label: 'HVPI Italien', source: 'Eurostat' },
  { id: 'hvpi_es', label: 'HVPI Spanien', source: 'Eurostat' },
  { id: 'hvpi_at', label: 'HVPI Österreich', source: 'Eurostat' },
  { id: 'hvpi_nl', label: 'HVPI Niederlande', source: 'Eurostat' },
  { id: 'hvpi_ch', label: 'HVPI Schweiz', source: 'Eurostat' },
];

const inflationState = {
  options: null,
  toggle: false,
  series: 'vpi_de',
  cache: new Map(),
};

function inflationOptions() {
  return inflationState.options && inflationState.options.length ? inflationState.options : INFLATION_SERIES_FALLBACK;
}

function inflationLabel(id = inflationState.series) {
  const opt = inflationOptions().find((o) => o.id === id);
  return opt ? `${opt.label} (${opt.source})` : id;
}

async function loadInflationOptions() {
  if (inflationState.options) return inflationState.options;
  try {
    const data = await API.get('/api/inflation');
    if (data?.options?.length) inflationState.options = data.options;
  } catch (e) { /* keep fallback list */ }
  return inflationOptions();
}

async function loadInflationSeries(id) {
  if (!id) return null;
  if (inflationState.cache.has(id)) return inflationState.cache.get(id);
  const data = await API.get(`/api/inflation?series=${encodeURIComponent(id)}`);
  if (data?.series?.points?.length) {
    inflationState.cache.set(id, data.series);
    return data.series;
  }
  return null;
}

function inflationControlHtml(prefix) {
  const opts = inflationOptions();
  return `<div class="inflation-control" id="${prefix}-inflation">
    <label class="inflation-toggle" title="Show values in euros of today's purchasing power">
      <input type="checkbox" id="${prefix}-infl-toggle" ${inflationState.toggle ? 'checked' : ''}>
      <span>Inflationsbereinigt</span>
    </label>
    <select id="${prefix}-infl-series" aria-label="Inflation series" ${inflationState.toggle ? '' : 'disabled'}>
      ${opts.map((o) => `<option value="${esc(o.id)}" ${o.id === inflationState.series ? 'selected' : ''}>${esc(o.label)} (${esc(o.source)})</option>`).join('')}
    </select>
  </div>`;
}

function bindInflationControl(root, onChange) {
  const wrap = root?.classList?.contains('inflation-control') ? root : root?.querySelector?.('.inflation-control');
  if (!wrap) return;
  const toggle = wrap.querySelector('input[type="checkbox"]');
  const select = wrap.querySelector('select');
  toggle?.addEventListener('change', () => {
    inflationState.toggle = toggle.checked;
    if (select) select.disabled = !inflationState.toggle;
    onChange?.();
  });
  select?.addEventListener('change', () => {
    inflationState.series = select.value;
    onChange?.();
  });
  // Refresh the option list once from the server.
  if (!inflationState.options) {
    loadInflationOptions().then((opts) => {
      if (!select || !opts?.length) return;
      const current = select.value;
      select.innerHTML = opts.map((o) => `<option value="${esc(o.id)}" ${o.id === current ? 'selected' : ''}>${esc(o.label)} (${esc(o.source)})</option>`).join('');
    });
  }
}

function inflationMonthCoord(month) {
  const parts = String(month || '').split('-');
  if (parts.length < 2) return null;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) return null;
  return y * 12 + (m - 1);
}

function inflationDateCoord(dateStr) {
  const parts = String(dateStr || '').split('-').map(Number);
  if (parts.length < 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const [y, m, d] = parts;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate() || 30;
  return y * 12 + (m - 1) + (d - 1) / daysInMonth;
}

/// Interpolated index level for a date; flat outside the data range.
function inflationCpiOn(points, dateStr) {
  const pts = (points || [])
    .map((p) => [inflationMonthCoord(p.month), Number(p.value)])
    .filter(([c, v]) => c != null && Number.isFinite(v) && v > 0)
    .sort((a, b) => a[0] - b[0]);
  if (!pts.length) return 1;
  const x = inflationDateCoord(dateStr);
  if (x == null) return pts[pts.length - 1][1];
  if (x <= pts[0][0]) return pts[0][1];
  if (x >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  for (let i = 1; i < pts.length; i += 1) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      if (x1 <= x0) return y0;
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
  }
  return pts[pts.length - 1][1];
}

/// Convert values to end-date purchasing power.
function deflatePoints(points, series, endDate = null) {
  if (!series?.points?.length || !points?.length) return points;
  const end = endDate || points[points.length - 1].date;
  const cpiEnd = inflationCpiOn(series.points, end);
  if (!(cpiEnd > 0)) return points;
  return points.map((p) => ({ ...p, value: p.value * (cpiEnd / inflationCpiOn(series.points, p.date)) }));
}

// ---------------------------------------------------------------------------
// SVG charts
// ---------------------------------------------------------------------------

let _chartUid = 0;

function niceTicks(min, max, target = 5) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { ticks: [0, 1], min: 0, max: 1 };
  if (min === max) {
    const pad = Math.abs(min) > 0 ? Math.abs(min) * 0.05 : 1;
    min -= pad;
    max += pad;
  }
  const span = max - min;
  const rough = span / Math.max(2, target - 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const residual = rough / magnitude;
  let step;
  if (residual <= 1) step = 1;
  else if (residual <= 2) step = 2;
  else if (residual <= 2.5) step = 2.5;
  else if (residual <= 5) step = 5;
  else step = 10;
  step *= magnitude;
  const niceMin = Math.floor(min / step) * step;
  const niceMax = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = niceMin; v <= niceMax + step * 0.25; v += step) {
    ticks.push(Number(v.toFixed(10)));
    if (ticks.length > 12) break;
  }
  return { ticks, min: niceMin, max: niceMax };
}

function axisDateLabel(ts, spanDays) {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  if (spanDays > 420) {
    return `${_dtf('en-GB', { month: 'short' }).format(d)} '${String(d.getFullYear()).slice(2)}`;
  }
  return _dtf('en-GB', { day: '2-digit', month: 'short' }).format(d);
}

function monthYearLabel(ts) {
  const d = new Date(ts);
  return `${_dtf('en-GB', { month: 'short' }).format(d)} '${String(d.getFullYear()).slice(2)}`;
}

/**
 * Mount a responsive, interactive line chart.
 * series: [{ name, color, points: [{date, value}], dashed?, area?, lineWidth? }]
 * options: { height, formatValue, formatTooltipValue, includeZero, yTicks, emptyText, ariaLabel }
 */
function mountLineChart(container, series, options = {}) {
  if (!container) return;
  const cleaned = (series || [])
    .map((s) => ({
      ...s,
      pts: (s.points || [])
        .map((p) => {
          const ts = new Date(`${String(p.date).slice(0, 10)}T00:00:00Z`).getTime();
          const value = Number(p.value);
          return Number.isFinite(ts) && Number.isFinite(value) ? { ts, value, date: String(p.date).slice(0, 10) } : null;
        })
        .filter(Boolean)
        .sort((a, b) => a.ts - b.ts),
    }))
    .filter((s) => s.pts.length > 0);

  if (cleaned.length === 0) {
    container.innerHTML = `<div class="chart-empty">${esc(options.emptyText || 'Not enough data to draw a chart yet.')}</div>`;
    return;
  }

  const W = 920;
  const H = options.height || 300;
  const m = { top: 16, right: 18, bottom: 34, left: 68 };
  const plotW = W - m.left - m.right;
  const plotH = H - m.top - m.bottom;

  let xMin = Infinity;
  let xMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const s of cleaned) {
    for (const p of s.pts) {
      if (p.ts < xMin) xMin = p.ts;
      if (p.ts > xMax) xMax = p.ts;
      if (p.value < yMin) yMin = p.value;
      if (p.value > yMax) yMax = p.value;
    }
  }
  if (options.includeZero) {
    yMin = Math.min(0, yMin);
    yMax = Math.max(0, yMax);
  }
  if (xMin === xMax) {
    xMin -= 86400000;
    xMax += 86400000;
  }
  const spanDays = (xMax - xMin) / 86400000;
  const { ticks, min: niceMin, max: niceMax } = niceTicks(yMin, yMax, options.yTicks || 5);
  const xScale = (ts) => m.left + ((ts - xMin) / (xMax - xMin)) * plotW;
  const yScale = (v) => m.top + (1 - (v - niceMin) / (niceMax - niceMin || 1)) * plotH;
  const fmtVal = options.formatValue || ((v) => fmtCompactMoney(v));
  const fmtTip = options.formatTooltipValue || ((v) => fmtMoney(v));

  const uid = `chart${++_chartUid}`;
  let defs = '';
  let grid = '';
  let body = '';

  ticks.forEach((t) => {
    const y = yScale(t);
    const isZero = Math.abs(t) < 1e-9;
    grid += `<line x1="${m.left}" x2="${W - m.right}" y1="${y.toFixed(2)}" y2="${y.toFixed(2)}" class="chart-grid ${isZero ? 'chart-zero' : ''}"/>`;
    grid += `<text x="${m.left - 12}" y="${(y + 4).toFixed(2)}" text-anchor="end" class="chart-axis-label">${esc(fmtVal(t))}</text>`;
  });

  // X axis ticks — evenly spaced in time.
  const xTickCount = W < 620 ? 4 : 6;
  for (let i = 0; i < xTickCount; i++) {
    const ts = xMin + ((xMax - xMin) * i) / (xTickCount - 1);
    const x = xScale(ts);
    const anchor = i === 0 ? 'start' : i === xTickCount - 1 ? 'end' : 'middle';
    grid += `<text x="${x.toFixed(2)}" y="${H - 8}" text-anchor="${anchor}" class="chart-axis-label">${esc(axisDateLabel(ts, spanDays))}</text>`;
  }

  cleaned.forEach((s, idx) => {
    const pts = s.pts;
    const color = s.color || '#8b5cf6';
    const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xScale(p.ts).toFixed(2)},${yScale(p.value).toFixed(2)}`).join(' ');
    const baseY = m.top + plotH;
    const firstX = xScale(pts[0].ts);
    const lastX = xScale(pts[pts.length - 1].ts);
    const wantArea = s.area !== undefined ? s.area : !s.dashed && idx === 0;
    if (wantArea) {
      const gradId = `${uid}-grad-${idx}`;
      defs += `<linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity="0.32"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient>`;
      const areaPath = `${linePath} L${lastX.toFixed(2)},${baseY.toFixed(2)} L${firstX.toFixed(2)},${baseY.toFixed(2)} Z`;
      body += `<path d="${areaPath}" fill="url(#${gradId})" stroke="none"/>`;
    }
    body += `<path d="${linePath}" fill="none" stroke="${color}" stroke-width="${s.lineWidth || 2.4}" stroke-linejoin="round" stroke-linecap="round" ${s.dashed ? 'stroke-dasharray="6 6"' : ''} class="chart-line"/>`;
    body += `<circle class="chart-dot" data-series="${idx}" r="4.2" fill="${color}" stroke="#0b0e17" stroke-width="2" opacity="0"/>`;
  });

  const svg = `<svg class="chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(options.ariaLabel || 'Line chart')}" preserveAspectRatio="xMidYMid meet">
    <defs>${defs}</defs>
    ${grid}
    ${body}
    <line class="chart-crosshair" x1="0" x2="0" y1="${m.top}" y2="${m.top + plotH}" opacity="0"/>
  </svg>`;

  container.innerHTML = `<div class="chart-wrap"><div class="chart-canvas">${svg}</div><div class="chart-tooltip" hidden></div></div>`;
  const wrap = $('.chart-wrap', container);
  const svgEl = $('svg', container);
  const crosshair = $('.chart-crosshair', container);
  const dots = $$('.chart-dot', container);
  const tip = $('.chart-tooltip', container);

  const move = (evt) => {
    const rect = svgEl.getBoundingClientRect();
    if (!rect.width) return;
    const px = ((evt.clientX - rect.left) / rect.width) * W;
    const py = ((evt.clientY - rect.top) / rect.height) * H;
    if (px < m.left - 14 || px > W - m.right + 14) {
      hide();
      return;
    }
    const ratio = Math.min(1, Math.max(0, (px - m.left) / plotW));
    const targetTs = xMin + ratio * (xMax - xMin);
    let tipDate = '';
    const rows = [];
    cleaned.forEach((s, idx) => {
      // Nearest point by timestamp.
      let lo = 0;
      let hi = s.pts.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (s.pts[mid].ts < targetTs) lo = mid;
        else hi = mid;
      }
      const best = Math.abs(s.pts[lo].ts - targetTs) <= Math.abs(s.pts[hi].ts - targetTs) ? s.pts[lo] : s.pts[hi];
      if (!tipDate) tipDate = best.date;
      const cx = xScale(best.ts);
      const cy = yScale(best.value);
      if (dots[idx]) {
        dots[idx].setAttribute('cx', cx.toFixed(2));
        dots[idx].setAttribute('cy', cy.toFixed(2));
        dots[idx].setAttribute('opacity', '1');
      }
      rows.push(`<div class="tt-row"><span class="tt-name"><span class="tt-dot" style="background:${s.color || '#8b5cf6'}"></span>${esc(s.name || 'Value')}</span><span class="tt-val">${esc(fmtTip(best.value, s))}</span></div>`);
    });
    const crossX = px.toFixed(2);
    crosshair.setAttribute('x1', crossX);
    crosshair.setAttribute('x2', crossX);
    crosshair.setAttribute('opacity', '1');
    tip.innerHTML = `<div class="tt-date">${esc(fmtDate(tipDate))}</div>${rows.join('')}`;
    tip.hidden = false;
    const contRect = wrap.getBoundingClientRect();
    const svgRect = svgEl.getBoundingClientRect();
    const tipW = tip.offsetWidth || 190;
    const localX = evt.clientX - contRect.left;
    const localY = evt.clientY - contRect.top;
    const chartTop = svgRect.top - contRect.top;
    let left = localX + 16;
    if (left + tipW > contRect.width - 6) left = localX - tipW - 16;
    left = Math.max(6, left);
    let top = Math.max(6, localY - 24);
    if (top + tip.offsetHeight > contRect.height - 4) top = Math.max(4, contRect.height - tip.offsetHeight - 4);
    tip.style.left = `${left}px`;
    tip.style.top = `${Math.max(chartTop, top)}px`;
    void py;
  };
  const hide = () => {
    tip.hidden = true;
    crosshair.setAttribute('opacity', '0');
    dots.forEach((d) => d.setAttribute('opacity', '0'));
  };
  wrap.addEventListener('pointermove', move);
  wrap.addEventListener('pointerleave', hide);
}

function donutChart(slices, options = {}) {
  const items = (slices || []).filter((s) => Number(s.value) > 0);
  const total = items.reduce((sum, s) => sum + Number(s.value), 0);
  const size = options.size || 156;
  const stroke = options.stroke || 17;
  const r = (size - stroke) / 2 - 2;
  const c = 2 * Math.PI * r;
  const cx = size / 2;
  const cy = size / 2;
  let offset = 0;
  let circles = '';
  if (total > 0) {
    const gap = items.length > 1 ? 2.2 : 0;
    items.forEach((s, idx) => {
      const frac = Number(s.value) / total;
      const len = Math.max(frac * c - gap, 0.4);
      const interactive = options.interactive
        ? ` class="donut-slice" data-slice-index="${idx}" tabindex="0" role="button" aria-label="${esc(s.label)}: show details"`
        : '';
      circles += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="${stroke}" stroke-linecap="butt" stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"${interactive}><title>${esc(s.label)}: ${fmtPct(frac * 100, 1, false)}</title></circle>`;
      offset += frac * c;
    });
  } else {
    circles = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(148,163,184,.16)" stroke-width="${stroke}"/>`;
  }
  const big = size >= 240;
  const center = options.centerLabel
    ? `<text x="${cx}" y="${cy - 2}" text-anchor="middle" class="donut-center-value">${esc(options.centerValue || '')}</text><text x="${cx}" y="${cy + (big ? 26 : 16)}" text-anchor="middle" class="donut-center-label">${esc(options.centerLabel)}</text>`
    : '';
  return `<svg class="donut-svg${big ? ' donut-svg-lg' : ''}" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(options.ariaLabel || 'Allocation chart')}">${circles}${center}</svg>`;
}

function allocationLegend(slices, options = {}) {
  const items = (slices || []).filter((s) => Number(s.value) > 0);
  if (!items.length) return '<div class="empty-inline">No allocation data yet.</div>';
  const max = options.max || 6;
  const shown = items.slice(0, max);
  const rest = items.slice(max);
  let html = shown.map((s) => `
    <div class="legend-row">
      <span class="legend-dot" style="background:${s.color}"></span>
      <span class="legend-label" title="${esc(s.label)}">${esc(options.shortLabel ? options.shortLabel(s.label) : s.label)}</span>
      <span class="legend-pct">${fmtPct(s.weight, 1, false)}</span>
      ${options.showValue === false ? '' : `<span class="legend-val">${fmtMoney(s.value, 0)}</span>`}
    </div>`).join('');
  if (rest.length) {
    const weight = rest.reduce((sum, s) => sum + Number(s.weight || 0), 0);
    const value = rest.reduce((sum, s) => sum + Number(s.value || 0), 0);
    html += `<div class="legend-row legend-rest"><span class="legend-dot" style="background:#475569"></span><span class="legend-label">${rest.length} more</span><span class="legend-pct">${fmtPct(weight, 1, false)}</span>${options.showValue === false ? '' : `<span class="legend-val">${fmtMoney(value, 0)}</span>`}</div>`;
  }
  return `<div class="legend-list">${html}</div>`;
}

function miniSparkline(values, color = '#2dd4bf', width = 132, height = 40) {
  const nums = (values || []).map(Number).filter(Number.isFinite);
  if (nums.length < 2) return '';
  let min = Math.min(...nums);
  let max = Math.max(...nums);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const pad = 4;
  const pts = nums.map((v, i) => {
    const x = pad + (i / (nums.length - 1)) * (width - pad * 2);
    const y = pad + (1 - (v - min) / (max - min)) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `<svg class="sparkline" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

// ---------------------------------------------------------------------------
// Small HTML builders
// ---------------------------------------------------------------------------

function skeletonBlock(height = '120px', radius = '16px', extraClass = '') {
  return `<div class="skeleton ${extraClass}" style="height:${height};border-radius:${radius}"></div>`;
}

function skeletonCards(count = 4, height = '112px') {
  return `<div class="kpi-grid">${Array.from({ length: count }).map(() => skeletonBlock(height, '18px')).join('')}</div>`;
}

function errorState(message, options = {}) {
  const retry = options.retryId ? `<button class="btn btn-secondary" id="${options.retryId}">${icon('refresh', 16)} Try again</button>` : '';
  return `<div class="state-card error-state">
    <div class="state-icon">${icon('alert', 24)}</div>
    <h3>${esc(options.title || 'Something went wrong')}</h3>
    <p>${esc(message || 'Please try again.')}</p>
    ${retry}
  </div>`;
}

function emptyState(title, text, actionHtml = '', iconName = 'sparkles') {
  return `<div class="state-card">
    <div class="state-icon">${icon(iconName, 24)}</div>
    <h3>${esc(title)}</h3>
    <p>${esc(text)}</p>
    ${actionHtml}
  </div>`;
}

function pageHead({ eyebrow, title, titleAccent, subtitle, actions = '', meta = '' }) {
  return `<header class="page-head">
    <div>
      ${eyebrow ? `<div class="eyebrow">${esc(eyebrow)}</div>` : ''}
      <h1>${esc(title)}${titleAccent ? ` <span class="grad-text">${esc(titleAccent)}</span>` : ''}</h1>
      ${subtitle ? `<p class="page-sub">${subtitle}</p>` : ''}
      ${meta}
    </div>
    ${actions ? `<div class="page-actions">${actions}</div>` : ''}
  </header>`;
}

function badge(text, cls = '') {
  return `<span class="badge ${cls}">${esc(text)}</span>`;
}
/* Offline world map paths for country weights. Source: Natural Earth 1:110m Admin 0 Countries (public domain), simplified and projected to a 1000x400 equirectangular grid. */
const WORLD_MAP = {
  width: 1000,
  height: 400,
  names: {"FJ":"Fiji","TZ":"Tanzania","EH":"W. Sahara","CA":"Canada","US":"United States of America","KZ":"Kazakhstan","UZ":"Uzbekistan","PG":"Papua New Guinea","ID":"Indonesia","AR":"Argentina","CL":"Chile","CD":"Dem. Rep. Congo","SO":"Somalia","KE":"Kenya","SD":"Sudan","TD":"Chad","HT":"Haiti","DO":"Dominican Rep.","RU":"Russia","BS":"Bahamas","FK":"Falkland Is.","NO":"Norway","GL":"Greenland","TF":"Fr. S. Antarctic Lands","TL":"Timor-Leste","ZA":"South Africa","LS":"Lesotho","MX":"Mexico","UY":"Uruguay","BR":"Brazil","BO":"Bolivia","PE":"Peru","CO":"Colombia","PA":"Panama","CR":"Costa Rica","NI":"Nicaragua","HN":"Honduras","SV":"El Salvador","GT":"Guatemala","BZ":"Belize","VE":"Venezuela","GY":"Guyana","SR":"Suriname","FR":"France","EC":"Ecuador","PR":"Puerto Rico","JM":"Jamaica","CU":"Cuba","ZW":"Zimbabwe","BW":"Botswana","NA":"Namibia","SN":"Senegal","ML":"Mali","MR":"Mauritania","BJ":"Benin","NE":"Niger","NG":"Nigeria","CM":"Cameroon","TG":"Togo","GH":"Ghana","CI":"Côte d'Ivoire","GN":"Guinea","GW":"Guinea-Bissau","LR":"Liberia","SL":"Sierra Leone","BF":"Burkina Faso","CF":"Central African Rep.","CG":"Congo","GA":"Gabon","GQ":"Eq. Guinea","ZM":"Zambia","MW":"Malawi","MZ":"Mozambique","SZ":"eSwatini","AO":"Angola","BI":"Burundi","IL":"Israel","LB":"Lebanon","MG":"Madagascar","PS":"Palestine","GM":"Gambia","TN":"Tunisia","DZ":"Algeria","JO":"Jordan","AE":"United Arab Emirates","QA":"Qatar","KW":"Kuwait","IQ":"Iraq","OM":"Oman","VU":"Vanuatu","KH":"Cambodia","TH":"Thailand","LA":"Laos","MM":"Myanmar","VN":"Vietnam","KP":"North Korea","KR":"South Korea","MN":"Mongolia","IN":"India","BD":"Bangladesh","BT":"Bhutan","NP":"Nepal","PK":"Pakistan","AF":"Afghanistan","TJ":"Tajikistan","KG":"Kyrgyzstan","TM":"Turkmenistan","IR":"Iran","SY":"Syria","AM":"Armenia","SE":"Sweden","BY":"Belarus","UA":"Ukraine","PL":"Poland","AT":"Austria","HU":"Hungary","MD":"Moldova","RO":"Romania","LT":"Lithuania","LV":"Latvia","EE":"Estonia","DE":"Germany","BG":"Bulgaria","GR":"Greece","TR":"Turkey","AL":"Albania","HR":"Croatia","CH":"Switzerland","LU":"Luxembourg","BE":"Belgium","NL":"Netherlands","PT":"Portugal","ES":"Spain","IE":"Ireland","NC":"New Caledonia","SB":"Solomon Is.","NZ":"New Zealand","AU":"Australia","LK":"Sri Lanka","CN":"China","TW":"Taiwan","IT":"Italy","DK":"Denmark","GB":"United Kingdom","IS":"Iceland","AZ":"Azerbaijan","GE":"Georgia","PH":"Philippines","MY":"Malaysia","BN":"Brunei","SI":"Slovenia","FI":"Finland","SK":"Slovakia","CZ":"Czechia","ER":"Eritrea","JP":"Japan","PY":"Paraguay","YE":"Yemen","SA":"Saudi Arabia","CY":"Cyprus","MA":"Morocco","EG":"Egypt","LY":"Libya","ET":"Ethiopia","DJ":"Djibouti","UG":"Uganda","RW":"Rwanda","BA":"Bosnia and Herz.","MK":"North Macedonia","RS":"Serbia","ME":"Montenegro","XK":"Kosovo","TT":"Trinidad and Tobago","SS":"S. Sudan"},
  index: {"fiji":"FJ","republicoffiji":"FJ","tanzania":"TZ","unitedrepublicoftanzania":"TZ","wsahara":"EH","westernsahara":"EH","sahrawiarabdemocraticrepublic":"EH","canada":"CA","unitedstatesofamerica":"US","kazakhstan":"KZ","republicofkazakhstan":"KZ","uzbekistan":"UZ","republicofuzbekistan":"UZ","papuanewguinea":"PG","independentstateofpapuanewguinea":"PG","indonesia":"ID","republicofindonesia":"ID","argentina":"AR","argentinerepublic":"AR","chile":"CL","republicofchile":"CL","demrepcongo":"CD","democraticrepublicofthecongo":"CD","somalia":"SO","federalrepublicofsomalia":"SO","kenya":"KE","republicofkenya":"KE","sudan":"SD","republicofthesudan":"SD","chad":"TD","republicofchad":"TD","haiti":"HT","republicofhaiti":"HT","dominicanrep":"DO","dominicanrepublic":"DO","russia":"RU","russianfederation":"RU","bahamas":"BS","thebahamas":"BS","commonwealthofthebahamas":"BS","falklandis":"FK","falklandislands":"FK","unitedkingdom":"GB","norway":"NO","kingdomofnorway":"NO","greenland":"GL","denmark":"DK","frsantarcticlands":"TF","frenchsouthernandantarcticlands":"TF","france":"FR","territoryofthefrenchsouthernandantarcticlands":"TF","timorleste":"TL","easttimor":"TL","democraticrepublicoftimorleste":"TL","southafrica":"ZA","republicofsouthafrica":"ZA","lesotho":"LS","kingdomoflesotho":"LS","mexico":"MX","unitedmexicanstates":"MX","uruguay":"UY","orientalrepublicofuruguay":"UY","brazil":"BR","federativerepublicofbrazil":"BR","bolivia":"BO","plurinationalstateofbolivia":"BO","peru":"PE","republicofperu":"PE","colombia":"CO","republicofcolombia":"CO","panama":"PA","republicofpanama":"PA","costarica":"CR","republicofcostarica":"CR","nicaragua":"NI","republicofnicaragua":"NI","honduras":"HN","republicofhonduras":"HN","elsalvador":"SV","republicofelsalvador":"SV","guatemala":"GT","republicofguatemala":"GT","belize":"BZ","venezuela":"VE","bolivarianrepublicofvenezuela":"VE","guyana":"GY","cooperativerepublicofguyana":"GY","suriname":"SR","republicofsuriname":"SR","frenchrepublic":"FR","ecuador":"EC","republicofecuador":"EC","puertorico":"PR","commonwealthofpuertorico":"PR","jamaica":"JM","cuba":"CU","republicofcuba":"CU","zimbabwe":"ZW","republicofzimbabwe":"ZW","botswana":"BW","republicofbotswana":"BW","namibia":"NA","republicofnamibia":"NA","senegal":"SN","republicofsenegal":"SN","mali":"ML","republicofmali":"ML","mauritania":"MR","islamicrepublicofmauritania":"MR","benin":"BJ","republicofbenin":"BJ","niger":"NE","republicofniger":"NE","nigeria":"NG","federalrepublicofnigeria":"NG","cameroon":"CM","republicofcameroon":"CM","togo":"TG","togoleserepublic":"TG","ghana":"GH","republicofghana":"GH","côtedivoire":"CI","ivorycoast":"CI","republicofivorycoast":"CI","guinea":"GN","republicofguinea":"GN","guineabissau":"GW","republicofguineabissau":"GW","liberia":"LR","republicofliberia":"LR","sierraleone":"SL","republicofsierraleone":"SL","burkinafaso":"BF","centralafricanrep":"CF","centralafricanrepublic":"CF","congo":"CG","republicofthecongo":"CG","gabon":"GA","gaboneserepublic":"GA","eqguinea":"GQ","equatorialguinea":"GQ","republicofequatorialguinea":"GQ","zambia":"ZM","republicofzambia":"ZM","malawi":"MW","republicofmalawi":"MW","mozambique":"MZ","republicofmozambique":"MZ","eswatini":"SZ","kingdomofeswatini":"SZ","angola":"AO","peoplesrepublicofangola":"AO","burundi":"BI","republicofburundi":"BI","israel":"IL","stateofisrael":"IL","lebanon":"LB","lebaneserepublic":"LB","madagascar":"MG","republicofmadagascar":"MG","palestine":"PS","westbankandgaza":"PS","gambia":"GM","republicofthegambia":"GM","tunisia":"TN","republicoftunisia":"TN","algeria":"DZ","peoplesdemocraticrepublicofalgeria":"DZ","jordan":"JO","hashemitekingdomofjordan":"JO","unitedarabemirates":"AE","qatar":"QA","stateofqatar":"QA","kuwait":"KW","stateofkuwait":"KW","iraq":"IQ","republicofiraq":"IQ","oman":"OM","sultanateofoman":"OM","vanuatu":"VU","republicofvanuatu":"VU","cambodia":"KH","kingdomofcambodia":"KH","thailand":"TH","kingdomofthailand":"TH","laos":"LA","laopeoplesdemocraticrepublic":"LA","myanmar":"MM","republicoftheunionofmyanmar":"MM","vietnam":"VN","socialistrepublicofvietnam":"VN","northkorea":"KP","democraticpeoplesrepublicofkorea":"KP","southkorea":"KR","republicofkorea":"KR","mongolia":"MN","india":"IN","republicofindia":"IN","bangladesh":"BD","peoplesrepublicofbangladesh":"BD","bhutan":"BT","kingdomofbhutan":"BT","nepal":"NP","pakistan":"PK","islamicrepublicofpakistan":"PK","afghanistan":"AF","islamicstateofafghanistan":"AF","tajikistan":"TJ","republicoftajikistan":"TJ","kyrgyzstan":"KG","kyrgyzrepublic":"KG","turkmenistan":"TM","iran":"IR","islamicrepublicofiran":"IR","syria":"SY","syrianarabrepublic":"SY","armenia":"AM","republicofarmenia":"AM","sweden":"SE","kingdomofsweden":"SE","belarus":"BY","republicofbelarus":"BY","ukraine":"UA","poland":"PL","republicofpoland":"PL","austria":"AT","republicofaustria":"AT","hungary":"HU","republicofhungary":"HU","moldova":"MD","republicofmoldova":"MD","romania":"RO","lithuania":"LT","republicoflithuania":"LT","latvia":"LV","republicoflatvia":"LV","estonia":"EE","republicofestonia":"EE","germany":"DE","federalrepublicofgermany":"DE","bulgaria":"BG","republicofbulgaria":"BG","greece":"GR","hellenicrepublic":"GR","turkey":"TR","republicofturkey":"TR","albania":"AL","republicofalbania":"AL","croatia":"HR","republicofcroatia":"HR","switzerland":"CH","swissconfederation":"CH","luxembourg":"LU","grandduchyofluxembourg":"LU","belgium":"BE","kingdomofbelgium":"BE","netherlands":"NL","kingdomofthenetherlands":"NL","portugal":"PT","portugueserepublic":"PT","spain":"ES","kingdomofspain":"ES","ireland":"IE","newcaledonia":"NC","solomonis":"SB","solomonislands":"SB","newzealand":"NZ","australia":"AU","commonwealthofaustralia":"AU","srilanka":"LK","democraticsocialistrepublicofsrilanka":"LK","china":"CN","peoplesrepublicofchina":"CN","taiwan":"TW","italy":"IT","italianrepublic":"IT","kingdomofdenmark":"DK","unitedkingdomofgreatbritainandnorthernireland":"GB","iceland":"IS","republicoficeland":"IS","azerbaijan":"AZ","republicofazerbaijan":"AZ","georgia":"GE","philippines":"PH","republicofthephilippines":"PH","malaysia":"MY","brunei":"BN","negarabruneidarussalam":"BN","slovenia":"SI","republicofslovenia":"SI","finland":"FI","republicoffinland":"FI","slovakia":"SK","slovakrepublic":"SK","czechia":"CZ","czechrepublic":"CZ","eritrea":"ER","stateoferitrea":"ER","japan":"JP","paraguay":"PY","republicofparaguay":"PY","yemen":"YE","republicofyemen":"YE","saudiarabia":"SA","kingdomofsaudiarabia":"SA","cyprus":"CY","republicofcyprus":"CY","morocco":"MA","kingdomofmorocco":"MA","egypt":"EG","arabrepublicofegypt":"EG","libya":"LY","ethiopia":"ET","federaldemocraticrepublicofethiopia":"ET","djibouti":"DJ","republicofdjibouti":"DJ","uganda":"UG","republicofuganda":"UG","rwanda":"RW","republicofrwanda":"RW","bosniaandherz":"BA","bosniaandherzegovina":"BA","northmacedonia":"MK","republicofnorthmacedonia":"MK","serbia":"RS","republicofserbia":"RS","montenegro":"ME","kosovo":"XK","republicofkosovo":"XK","trinidadandtobago":"TT","republicoftrinidadandtobago":"TT","ssudan":"SS","southsudan":"SS","republicofsouthsudan":"SS"},
  paths: {"FJ":"M1000 282L1000 283L996 284Z M995 286L996 286L996 288L993 288L992 286Z","TZ":"M594 239L605 245L605 247L609 250L608 255L610 256L609 260L612 266L610 267L601 270L596 269L594 263L585 260L582 255L582 249L585 246L585 243L586 241L584 240Z","EH":"M476 159L476 164L467 164L467 171L464 171L464 176L453 176L453 178L453 176L459 176L461 170L465 167L468 161L473 161L476 160Z","CA":"M159 99L151 95L146 93L144 91L145 89L141 88L141 86L138 84L139 79L134 77L130 72L124 68L118 71L114 68L108 67L108 40L121 42L127 40L131 41L140 39L141 40L144 38L151 41L154 39L155 41L163 40L180 42L184 44L180 45L195 45L198 47L201 45L198 44L200 43L205 43L210 45L218 46L226 46L226 44L229 43L233 44L233 47L235 45L237 45L238 42L232 39L232 36L236 34L242 36L246 39L243 40L248 41L248 44L252 42L256 43L255 45L257 47L262 43L262 40L270 40L274 42L274 43L272 45L274 46L274 48L265 50L262 49L257 54L254 56L248 57L248 59L245 60L238 65L237 71L241 71L244 76L248 75L264 81L272 81L272 86L274 90L278 92L280 92L282 89L280 84L278 83L283 81L287 77L285 73L282 71L285 68L283 61L295 61L302 64L307 65L308 70L312 73L316 71L321 67L330 76L328 78L341 83L342 85L345 87L345 90L333 95L316 95L310 98L302 105L315 98L319 98L322 99L319 101L321 106L324 108L329 107L332 104L332 106L334 107L318 114L316 114L316 111L321 109L314 110L312 108L312 104L308 103L304 109L301 110L292 110L287 114L281 114L280 114L281 116L271 119L269 118L272 114L271 109L264 104L254 101L245 101L238 100L237 98L236 99Z M267 61L269 59L273 59L269 62Z M278 32L275 30L277 29L283 29L288 32Z M277 62L280 62L279 63Z M240 25L238 26L231 26L236 24Z M231 15L235 16L230 17L227 17L226 14Z M255 27L243 26L242 23L239 22L230 20L231 19L246 20L248 21L247 22L252 24L275 23L278 24L278 26L276 26Z M191 16L195 17L194 18L189 19L185 18Z M192 15L195 15L187 16Z M346 92L342 96L344 95L346 96L345 97L352 98L351 100L352 100L354 103L353 105L350 105L350 102L349 102L344 104L346 103L335 102L337 101L336 100L342 92L345 91L346 91Z M267 53L278 57L275 58L269 56L262 59L262 57L258 58L260 56L261 51Z M281 33L284 32L294 34L294 36L299 35L302 37L309 38L314 42L309 43L320 46L324 48L328 48L327 50L322 54L315 50L311 50L311 52L317 54L320 58L319 60L309 57L316 62L303 59L299 58L300 57L292 54L292 55L284 56L282 55L284 53L295 52L294 51L298 47L296 45L286 43L288 42L281 39L274 40L254 38L251 37L254 36L250 36L249 33L254 30L262 29L260 30L262 32L264 30L271 29L276 32L276 34Z M238 28L249 29L238 34L235 34L233 30Z M159 22L169 18L177 18L177 20L175 21L162 23Z M131 84L134 84L133 87L136 90L130 86L130 84Z M207 13L220 15L223 17L208 16L210 15L207 14Z M157 100L151 99L147 96L144 96L143 94L151 95Z M162 27L174 28L179 30L169 32L165 34L165 36L158 37L150 34L156 29L153 27Z M200 23L206 23L206 24L205 25L188 27L184 27L184 26L190 25L173 25L179 21L197 24L193 21L196 20L198 21Z M204 31L207 32L210 37L220 39L219 41L215 41L216 42L216 43L206 42L185 44L184 42L178 42L174 40L188 38L172 38L171 37L178 36L168 35L173 32L180 30L183 31L182 32L188 31L192 32L195 31L197 32L200 35L201 34L199 31Z M221 32L218 30L221 29L230 29L230 30L228 31L232 32L231 35L227 36L215 32Z M204 29L210 30L207 32L203 30Z M226 20L228 22L227 25L220 25L220 24L215 24L215 22Z M233 10L238 8L237 8L243 8L256 10L262 13L253 16L242 16L239 15L241 13L233 12L231 11Z M246 6L262 4L269 5L271 3L280 2L317 3L328 4L312 7L318 7L307 10L302 12L286 13L290 14L288 14L291 15L278 19L284 20L276 22L251 21L251 20L256 19L255 17L264 18L256 16L264 13L258 11L268 11L273 10L257 10L252 9Z M291 47L286 48L286 46L287 45L289 44L291 45Z M233 41L234 42L233 43L223 41L227 39Z M321 96L325 97L328 98Z M322 104L323 106L328 106L325 107L322 106L321 105Z","US":"M159 99L236 99L237 98L238 100L245 101L254 101L264 104L271 109L272 114L269 118L270 119L281 116L280 114L281 114L287 114L292 110L301 110L304 109L308 103L312 104L312 108L314 110L305 114L303 117L304 119L305 119L305 118L306 118L306 119L295 121L300 121L295 122L294 125L292 127L290 125L292 128L289 132L290 130L288 129L288 126L288 129L286 129L288 130L290 136L288 139L282 141L274 148L274 152L278 161L277 166L274 166L273 164L270 158L270 156L268 152L264 153L260 151L252 151L251 152L252 154L241 153L237 154L230 158L230 164L229 164L225 162L220 154L218 153L215 153L214 155L211 154L204 147L192 148L181 144L175 145L171 141L165 139L154 123L155 118L154 116L156 108L154 101L158 101L160 104L160 103Z M68 180L70 182L68 183L66 181L67 180Z M67 178L66 179L65 178Z M61 175L62 177L61 177Z M57 174L57 175L56 174Z M38 66L40 67L40 68L35 67Z M74 73L77 74L72 77L71 76L70 75Z M108 40L108 67L114 68L118 71L124 68L130 72L134 77L139 79L139 81L137 82L133 80L133 78L129 76L128 73L117 72L112 69L100 68L91 65L88 66L89 68L79 70L79 66L82 65L82 64L72 69L74 71L72 73L66 75L60 79L47 83L42 83L50 79L54 79L62 74L64 71L58 72L56 71L56 72L55 70L50 71L50 69L49 68L45 68L41 66L41 65L39 63L40 62L43 59L47 59L53 57L51 55L53 54L48 55L42 55L38 54L33 52L43 49L45 49L45 50L51 50L41 45L37 44L38 43L43 42L50 38L65 36L71 38L77 37Z M23 57L31 58L29 59L24 58Z","KZ":"M743 98L741 100L738 100L738 103L737 104L731 103L729 108L722 110L725 115L723 116L723 117L720 116L706 115L705 115L704 117L698 116L697 118L692 120L691 122L689 121L685 121L685 118L683 118L684 116L680 113L672 114L670 112L662 108L655 110L656 120L654 120L650 117L646 119L646 116L643 115L640 111L642 111L642 109L647 109L647 105L642 104L636 106L635 106L635 104L634 102L631 102L629 100L632 94L635 96L635 94L641 91L645 91L655 94L658 93L662 93L666 94L670 94L671 92L667 90L669 89L669 88L671 87L669 86L671 84L681 84L692 81L697 81L698 84L701 83L704 84L704 86L714 83L713 84L716 86L722 93L724 92L728 94L732 93L738 97L741 96Z","UZ":"M656 120L655 110L662 108L670 112L672 114L680 113L684 116L683 118L685 118L685 121L689 121L691 122L692 120L697 118L698 118L696 120L703 122L699 124L696 123L696 121L693 122L690 125L688 125L687 126L689 127L690 129L688 132L685 131L685 130L678 127L673 124L672 121L668 120L667 118L663 116L658 119L659 120Z","PG":"M892 244L902 248L906 252L910 254L911 255L908 256L909 257L913 262L915 262L915 263L919 266L911 265L906 259L902 258L898 260L898 262L896 263L892 262Z M924 247L925 249L924 250L923 247L918 244L919 244Z M920 253L916 254L912 253L912 252L916 252L917 251L917 252L919 252L921 250L921 248L923 248L923 250Z M930 252L933 255L933 256L931 255Z","ID":"M892 244L892 262L889 260L886 259L882 260L883 258L885 257L883 252L871 247L869 248L869 246L867 245L871 243L867 243L863 239L868 238L872 239L873 244L876 246L879 243L882 241Z M847 262L848 263L846 265L843 266L844 263Z M873 256L874 252L874 254Z M828 225L826 228L828 230L827 232L830 234L827 234L826 239L824 241L823 248L822 247L819 248L818 246L815 245L811 246L810 245L806 245L806 241L803 238L803 235L805 231L807 234L810 234L812 233L818 233L822 224Z M859 244L862 245L863 248L861 246L855 246L856 245Z M852 247L850 246L853 245L854 246Z M855 230L858 233L857 236L856 236L856 237L857 239L856 239L854 234Z M842 234L845 234L847 232L846 235L834 236L833 238L836 241L837 239L843 238L842 240L841 239L838 242L840 246L840 247L842 250L842 252L841 252L840 252L841 249L838 250L838 248L836 247L836 244L834 245L834 252L833 253L832 252L832 246L830 244L833 236L836 233Z M834 266L830 264L833 263L836 265Z M837 261L841 259L841 261L837 262L833 261L833 260L835 260Z M828 260L830 260L831 261L824 262L825 260L828 259Z M801 255L802 256L807 256L808 255L813 256L814 258L821 260L818 261L796 257L795 256L793 256L795 253Z M790 240L791 243L793 244L795 245L794 253L791 253L782 244L776 236L774 232L765 223L765 221L771 222L780 231L782 231L785 233L788 236L787 239Z","AR":"M309 385L312 388L319 391L318 392L315 392L309 391Z M340 322L338 334L341 336L341 338L342 339L342 341L340 344L336 346L327 346L327 351L326 352L319 352L320 355L321 356L323 355L324 356L319 359L318 364L313 365L312 367L318 370L317 372L313 374L312 377L308 380L309 382L311 384L300 383L299 379L296 378L296 376L299 372L301 363L302 363L301 361L302 360L300 359L300 356L301 355L300 352L302 346L303 345L302 340L304 338L306 333L304 325L306 322L306 317L310 312L310 306L313 304L314 301L316 298L320 299L321 301L322 299L325 299L331 304L340 308L340 309L337 313L345 314L350 309L351 310L351 312Z","CL":"M309 385L309 391L314 391L311 393L303 392L293 386L302 389L305 386Z M307 286L310 291L309 294L312 301L314 301L313 304L310 306L310 312L306 317L306 322L304 325L306 333L304 338L302 340L303 345L302 346L300 352L301 355L300 356L300 359L302 360L301 361L302 363L301 363L299 372L296 376L296 378L299 379L300 383L310 384L303 386L303 388L302 388L292 384L290 374L291 371L294 369L290 368L292 366L294 361L297 362L298 356L296 355L295 359L294 358L297 347L296 341L297 341L302 328L301 318L303 314L305 297L304 288Z","CD":"M582 249L582 253L585 260L580 261L579 270L582 271L582 274L580 274L576 269L574 270L567 268L562 268L560 257L556 256L554 257L553 259L548 259L545 253L534 254L534 253L535 251L538 249L540 251L544 247L546 242L549 238L552 225L554 222L562 225L563 223L568 222L576 222L578 224L582 224L586 227L586 230L587 230L583 235L581 245Z","SO":"M616 241L614 239L614 229L617 225L621 223L625 222L636 210L636 204L642 203L640 211L635 222L629 229L620 236Z","KE":"M609 250L605 247L605 245L594 239L594 236L597 231L594 225L598 221L600 222L600 224L602 224L606 226L610 227L613 225L616 226L614 229L614 239L616 241L612 244Z","SD":"M568 213L565 211L565 208L562 201L561 201L564 192L566 193L566 180L569 180L569 175L602 175L604 184L607 186L602 189L601 198L595 207L594 212L594 208L592 206L592 202L591 202L589 203L590 205L587 209L586 209L583 208L580 210L574 210L572 207L570 208L568 212L566 212Z","TD":"M566 182L566 193L564 192L561 201L562 201L564 205L560 207L558 210L552 211L552 212L550 214L542 216L542 212L539 210L539 208L543 208L542 206L540 199L539 199L538 196L539 192L542 190L544 179L542 177L541 172L544 171Z","HT":"M301 181L301 186L293 185L293 184L299 184L298 182L296 181L297 180Z","DO":"M301 186L301 181L306 181L310 184L309 185L304 185L302 187Z","RU":"M996 36L1000 35L1000 37L997 37Z M636 106L630 111L635 119L633 121L626 117L611 114L602 109L606 106L605 105L609 104L606 104L606 103L610 102L611 97L598 94L597 92L595 92L596 91L594 89L588 90L587 87L591 86L585 82L586 80L578 78L576 75L577 74L576 71L581 68L578 66L588 60L583 58L585 56L582 54L584 51L581 48L583 46L579 44L579 42L589 40L594 41L601 42L614 47L614 48L607 51L592 49L597 51L597 55L603 57L603 55L602 54L603 53L610 55L612 54L610 52L617 49L622 50L624 49L621 47L623 45L621 44L628 44L630 46L626 46L627 48L629 49L633 48L634 46L649 43L651 43L649 44L663 43L666 44L670 42L667 41L668 40L676 41L690 45L692 43L689 41L686 41L687 40L685 36L694 31L702 32L702 33L700 36L702 38L702 42L705 44L698 50L701 50L708 46L707 44L708 42L705 42L704 40L707 38L703 35L708 34L707 32L710 33L709 36L712 36L711 34L716 33L721 33L726 34L724 32L724 29L741 28L739 27L742 25L759 22L769 23L780 21L783 19L790 18L795 19L791 19L797 20L798 21L808 20L817 23L816 24L804 28L814 28L815 30L821 29L842 31L842 29L853 29L857 31L858 33L857 34L865 37L867 34L872 36L888 35L886 33L890 31L915 33L925 37L942 37L944 38L944 40L947 41L966 41L971 43L974 42L972 40L974 39L988 40L1000 42L1000 54L993 55L998 59L998 61L993 60L982 63L973 68L969 66L962 68L961 67L958 68L954 68L950 73L950 74L953 74L953 78L950 78L949 81L950 82L946 84L944 87L940 87L940 90L936 93L932 81L933 77L936 74L940 73L955 64L957 60L954 61L952 63L945 66L942 63L935 64L928 68L931 70L920 71L920 69L916 69L913 70L895 70L875 82L880 83L881 85L884 85L886 84L889 84L893 87L889 100L875 114L869 116L867 115L863 118L863 116L864 116L865 112L864 110L870 110L875 100L864 102L863 99L859 97L855 96L850 88L843 86L836 87L834 88L835 89L835 90L831 94L831 95L827 97L818 95L807 98L801 98L797 95L788 96L784 94L784 92L775 90L772 93L773 95L770 96L756 94L743 98L741 96L738 97L732 93L728 94L724 92L722 93L716 86L713 84L714 83L704 86L704 84L701 83L698 84L697 81L692 81L681 84L671 84L669 86L671 87L669 88L669 89L667 90L671 92L670 94L666 94L662 93L658 93L655 94L645 91L641 91L635 94L635 96L632 94L629 100L631 102L634 102L635 104L635 106Z M760 8L766 8L778 12L778 14L764 14L753 10Z M786 13L793 15L792 16L776 17L781 13Z M886 22L903 24L901 26L886 26L880 25L882 23Z M912 24L919 25L911 26L906 25L907 24Z M888 30L895 29L899 30Z M625 10L643 9L632 11L629 11L631 10Z M563 84L555 83L555 82L559 81L563 82Z M649 29L655 26L654 25L670 22L689 20L691 21L671 25L662 27L654 33L654 35L660 37L658 38L649 37L648 36L643 35L643 34L646 33L646 32L651 29Z M897 85L898 91L902 99L898 98L896 102L899 105L899 107L896 105L895 107L895 93L893 90L894 86L896 85L895 84L896 84Z M14 47L14 49L16 50L15 48L23 48L28 51L21 52L21 55L20 56L11 54L10 52L5 52L3 51L4 50L0 51L2 52L0 54L0 42Z M4 37L0 37L0 35L7 36Z M593 107L594 106L599 109L602 108L594 112L593 111L593 110L590 109Z","BS":"M281 161L284 162L281 162Z M284 160L286 162L286 164Z M283 166L285 170L282 167Z","FK":"M330 383L337 381L340 382L335 384L334 383L331 384Z","NO":"M542 12L543 11L547 11L560 14L553 15L551 17L549 18L548 20L544 20L538 19L541 18L531 14L529 12L537 11Z M586 41L579 42L581 40L577 39L573 40L571 42L569 43L562 43L559 41L556 42L555 44L550 44L549 45L547 45L538 54L539 55L538 56L535 56L533 59L533 62L535 64L534 67L531 71L529 69L523 72L520 73L516 72L514 62L529 55L541 46L553 40L564 39L568 36L578 36L587 38L583 39Z M576 11L572 13L564 13L556 12L548 10L564 9Z M569 17L562 18L558 18L560 17L558 16L564 16Z","GL":"M370 4L393 1L425 1L442 4L437 5L413 6L431 6L436 5L439 6L436 8L456 6L464 6L466 8L453 10L444 11L451 11L445 15L445 18L449 20L440 21L445 22L446 25L443 25L446 27L440 28L443 29L442 30L434 30L438 32L438 33L433 32L431 33L438 35L440 38L435 38L429 35L430 37L427 39L438 39L423 44L412 45L405 49L389 52L387 54L386 58L381 60L382 62L380 67L376 68L372 65L366 65L357 57L355 53L351 50L352 48L350 47L353 44L357 43L359 40L352 42L348 40L349 37L357 38L350 35L345 35L348 32L341 26L337 25L337 24L330 22L310 22L302 20L314 19L296 17L297 16L318 13L318 12L311 11L327 8L326 6L341 5L353 6L360 4L376 7L370 5Z","TF":"M692 374L696 375L695 377L691 377Z","TL":"M847 262L854 260L848 263Z","ZA":"M545 317L547 316L548 318L551 318L555 317L555 306L558 310L558 312L560 312L565 308L567 309L571 308L575 303L582 299L587 299L589 305L588 309L586 309L585 312L587 314L591 312L590 318L578 329L572 332L563 332L556 335L551 333L550 328L551 326Z M580 318L579 317L578 318L575 321L578 323L582 319Z","LS":"M580 318L582 319L578 323L575 321L578 318L579 317Z","MX":"M175 145L181 144L192 148L204 147L211 154L214 155L215 153L218 153L224 159L225 162L230 164L228 173L234 184L238 186L246 183L248 182L249 178L258 176L259 178L257 181L256 185L254 184L252 186L247 186L247 188L246 188L249 191L245 191L244 196L239 192L237 191L232 192L212 185L207 180L206 179L208 176L206 172L199 166L196 165L196 162L193 160L193 158L188 155L186 149L181 147L182 152L190 162L193 168L194 168L196 171L194 172L188 167L188 163L180 158L182 158L183 156L179 153Z","UY":"M340 322L342 321L351 327L352 329L350 334L347 335L344 335L339 334L338 332Z","BR":"M352 332L351 330L352 329L351 327L342 321L340 322L351 312L351 310L350 309L348 309L349 304L346 304L345 300L339 299L338 294L340 288L338 285L338 282L333 282L332 275L321 272L318 269L318 264L315 265L310 268L305 268L304 268L304 263L302 265L297 263L297 262L294 258L297 255L298 252L303 249L306 249L307 240L306 235L308 235L308 234L306 234L306 232L312 232L312 231L314 233L318 234L324 230L322 230L321 226L320 225L325 226L331 224L331 222L333 222L333 224L335 226L333 229L336 233L341 231L344 232L344 230L353 231L358 225L360 231L361 232L361 234L359 236L360 237L365 237L365 240L367 238L375 241L377 243L376 244L379 243L389 245L397 250L401 251L404 257L402 262L393 273L391 287L386 298L384 300L383 301L376 302L368 307L365 310L364 317Z","BO":"M307 268L310 268L315 265L318 264L318 269L321 272L332 275L333 282L338 282L338 285L340 288L339 293L338 294L336 291L328 292L326 299L322 299L321 301L320 299L316 298L314 301L312 301L309 294L310 291L307 286L308 283L307 279L309 272Z","PE":"M306 249L303 249L298 252L297 255L294 258L297 262L297 263L302 265L304 263L304 268L307 268L309 272L307 279L308 283L304 288L289 278L280 260L278 257L274 254L275 253L274 250L277 246L276 249L279 249L280 251L282 249L284 245L287 244L290 241L291 237L297 243L303 243L305 244L304 247Z","CO":"M314 233L312 231L312 232L306 232L306 234L308 234L308 235L306 235L307 240L306 249L304 247L305 244L303 243L297 243L291 237L285 236L281 232L286 226L285 225L285 220L284 216L285 214L285 213L290 210L290 207L292 205L296 205L302 202L302 203L298 206L296 211L298 211L299 216L300 217L305 217L307 219L313 219L312 224L313 227L312 229Z","PA":"M285 212L285 214L284 216L282 214L283 213L280 211L277 213L278 215L275 216L275 215L270 214L270 210L274 212L280 210Z","CR":"M271 210L270 210L270 214L264 208L264 210L262 209L261 206L262 205L268 206Z","NI":"M268 206L262 205L256 200L259 199L259 198L262 198L264 195L269 194Z","HN":"M269 194L264 195L262 198L259 198L259 199L258 200L256 198L252 196L252 194L256 192L264 192Z","SV":"M252 196L256 198L256 200L250 198Z","GT":"M244 196L245 191L249 191L246 188L247 188L247 186L252 186L252 192L255 192L252 194L252 196L250 198Z","BZ":"M252 186L254 184L255 185L255 190L253 192L252 192Z","VE":"M331 222L331 224L325 226L320 225L321 226L322 230L324 230L318 234L316 235L312 229L313 227L312 224L313 219L307 219L305 217L300 217L299 216L298 211L296 211L298 207L300 204L302 203L300 204L301 207L300 209L301 211L302 211L303 209L302 206L305 205L305 203L306 202L311 207L316 207L320 208L321 207L328 206L326 207L327 209L329 209L331 210L332 212L334 213L332 215L332 217L330 218L329 220Z","GY":"M343 231L341 231L337 233L334 232L333 229L335 226L333 224L333 222L331 222L329 220L330 218L332 217L332 215L334 213L341 220L339 225Z","SR":"M348 230L344 230L344 232L343 231L340 227L339 223L341 222L341 220L350 220L349 223L350 226Z","FR":"M356 225L353 231L348 230L350 226L349 223L350 220L353 221Z M517 97L522 98L521 102L519 103L517 105L517 106L518 106L519 107L520 109L519 110L520 112L521 112L521 114L518 115L513 114L509 115L508 117L505 117L496 115L495 114L496 113L497 107L492 103L488 102L487 100L496 100L495 96L497 98L504 95L505 93L507 92L512 96Z M524 116L526 116L527 118L526 120L524 118Z","EC":"M291 237L290 241L287 244L284 245L282 249L280 251L279 249L276 249L278 244L278 243L277 244L275 243L275 240L278 234L281 233L285 236L288 235Z","PR":"M316 184L318 185L317 186L313 186L314 184Z","JM":"M284 184L288 186L284 186L282 185Z","CU":"M272 171L282 173L287 177L294 180L284 181L286 179L283 178L281 176L273 174L272 174L273 173L270 173L266 175L264 175L267 172Z","ZW":"M587 299L578 297L577 294L573 291L570 287L575 287L580 282L584 280L584 281L587 281L591 284L591 294Z","BW":"M582 299L575 303L571 308L567 309L565 308L560 312L558 312L558 310L555 306L555 298L558 298L558 288L564 287L566 288L570 287L573 291L577 294L578 297Z","NA":"M555 306L555 317L551 318L548 318L547 316L545 317L542 313L540 299L533 288L533 285L537 284L539 286L551 285L553 287L559 287L567 285L570 286L566 288L564 287L558 288L558 298L555 298Z","SN":"M454 198L451 195L455 190L460 190L463 191L466 195L468 202L454 202L453 200L462 199L458 198Z","ML":"M468 202L466 195L468 193L485 193L485 191L482 166L486 166L509 181L509 183L512 183L512 189L510 193L503 194L497 194L491 198L489 199L486 204L485 207L483 208L483 207L481 208L478 208L475 202L472 203L468 203Z","MR":"M453 178L453 176L464 176L464 171L467 171L467 164L476 164L476 159L486 166L482 166L485 191L485 193L468 193L466 195L463 191L460 190L454 191L455 180Z","BJ":"M508 219L505 219L505 211L502 207L502 206L507 202L510 204L510 206L508 213Z","NE":"M541 172L542 177L544 179L542 190L539 192L538 196L539 199L540 199L539 202L537 198L534 200L530 199L525 200L522 199L519 200L515 198L511 198L510 204L508 202L506 203L506 201L503 200L501 195L510 193L512 189L512 183L516 181L533 170L538 172L539 173Z","NG":"M508 219L508 213L510 208L510 201L512 198L515 198L519 200L522 199L525 200L530 199L534 200L537 198L540 203L533 217L531 218L528 217L526 218L524 223L516 225L512 219Z","CM":"M540 200L543 208L539 208L539 210L542 212L543 215L540 219L540 223L544 228L544 232L540 230L527 230L527 228L524 224L524 221L526 218L528 217L531 218L533 217L538 206L540 204L540 203L539 202Z","TG":"M502 206L502 207L505 211L505 219L503 220L502 217L501 208L500 206Z","GH":"M500 206L503 220L494 223L492 223L491 219L493 214L492 206Z","CI":"M478 208L481 208L483 207L483 208L485 207L488 210L490 209L492 210L493 214L491 219L492 223L487 222L479 224L479 220L476 218L477 213L478 212L477 209Z","GN":"M462 201L468 202L468 203L472 203L475 202L478 208L477 209L478 212L477 213L477 215L474 216L473 213L471 213L469 208L466 209L463 212L458 206L462 203Z","GW":"M454 202L462 201L462 203L458 206L455 204Z","LR":"M477 215L476 218L479 220L479 224L475 223L468 218L472 213L473 213L474 216Z","SL":"M463 212L466 209L469 208L471 213L472 213L468 218L464 215Z","BF":"M485 207L486 204L488 199L491 198L497 194L501 195L503 200L506 201L506 203L504 205L492 206L492 210L490 209L488 210Z","CF":"M576 222L568 222L563 223L562 225L554 222L552 225L551 227L548 226L544 230L544 228L540 223L540 219L542 216L550 214L552 212L552 211L558 210L560 207L564 205L565 208L565 211L570 215Z","CG":"M551 227L549 239L546 242L544 247L540 251L539 249L537 250L535 249L533 251L531 248L533 246L532 244L535 243L535 242L536 244L539 244L540 240L538 236L540 233L537 233L536 230L544 232L548 226Z","GA":"M531 230L536 230L537 233L540 233L538 236L540 240L539 244L536 244L535 242L535 243L532 244L533 246L531 248L524 240L526 234L531 234Z","GQ":"M527 230L531 230L531 234L526 234Z","ZM":"M585 260L592 264L592 272L591 275L592 276L584 278L584 280L580 282L575 287L567 285L564 286L561 282L561 273L567 273L566 267L571 268L572 270L576 269L580 274L582 274L582 271L579 270L579 262L581 260Z","MW":"M591 263L594 263L595 265L596 275L598 276L599 278L599 281L597 284L596 282L596 278L591 275L592 272L593 266Z","MZ":"M596 269L604 269L612 266L613 278L610 284L604 286L597 292L596 294L599 299L598 305L592 308L590 309L591 312L589 312L589 305L587 299L591 294L591 284L587 281L584 281L584 278L592 276L596 278L596 282L597 284L599 281L599 278L598 276L596 275L595 271Z","SZ":"M589 312L587 314L585 312L586 309L588 309Z","AO":"M536 250L534 253L533 251L535 249Z M534 254L545 253L548 259L553 259L554 257L556 256L560 257L562 268L565 267L567 268L567 273L561 273L561 282L564 286L559 287L553 287L551 285L539 286L537 284L533 285L534 277L538 268Z","BI":"M585 243L585 246L582 249L581 245Z","IL":"M599 144L598 145L597 147L597 148L598 148L598 149L597 154L595 149L598 143L600 143Z","LB":"M600 143L598 143L599 141L600 139L601 139L602 140Z","MG":"M638 272L640 281L639 282L638 280L638 281L638 284L631 307L626 309L622 307L620 301L621 297L623 293L622 286L624 282L629 281L632 278L633 275L634 275L636 274L637 270Z","PS":"M598 148L597 148L598 145L599 145Z","GM":"M454 198L458 198L462 199L453 200Z","TN":"M526 151L525 146L521 143L521 141L523 139L523 132L526 131L528 132L528 133L531 132L529 134L530 138L528 140L529 141L532 143L532 145L528 148L528 151Z","DZ":"M476 159L476 155L485 152L490 150L490 148L496 146L497 145L494 138L497 136L504 134L523 132L523 139L521 141L521 143L525 146L527 154L527 162L526 163L529 168L530 167L533 170L516 181L509 183L509 181Z","JO":"M599 145L599 144L602 146L608 143L609 146L603 148L606 151L600 154L597 154Z","AE":"M643 168L650 169L656 163L656 164L657 166L655 166L656 169L654 169L653 173L644 172Z","QA":"M641 167L641 165L642 163L643 166L643 167Z","KW":"M633 152L634 156L629 155L631 152Z","IQ":"M609 146L608 143L614 140L615 134L619 131L624 132L626 135L628 136L628 138L626 141L628 144L632 145L633 147L632 149L635 152L631 152L629 155L624 154L616 149Z","OM":"M653 173L654 169L656 169L655 166L657 166L660 169L663 170L666 174L662 179L661 180L660 183L657 184L657 186L655 186L652 189L648 190L644 183L653 180L655 175Z","VU":"M964 281L966 283L965 283Z M963 281L963 278L965 281Z","KH":"M785 202L784 199L786 196L790 196L795 198L796 196L798 197L799 202L794 204L795 206L788 207Z","TH":"M792 196L786 196L784 199L785 202L780 201L780 199L778 199L776 211L777 211L779 216L784 219L781 221L781 219L778 218L775 214L774 213L773 215L773 213L777 203L775 198L773 194L775 191L770 185L773 181L778 179L780 182L781 182L781 187L787 185L789 185L791 188L791 190L793 193Z","LA":"M798 197L796 196L795 198L792 196L793 193L789 185L784 186L781 187L781 182L780 182L778 179L781 176L783 177L782 174L784 173L787 178L790 178L791 181L789 182L792 184L798 192Z","MM":"M778 179L773 181L770 185L775 191L773 194L775 198L777 203L774 209L774 200L770 189L765 192L762 191L763 188L762 185L760 182L760 181L757 178L756 176L757 177L757 174L759 174L759 169L761 169L764 162L768 160L770 160L770 157L772 157L774 159L774 164L772 166L771 169L774 169L775 171L776 172L776 174L779 176L781 175Z","VN":"M790 207L795 206L794 204L799 202L799 194L792 184L789 182L791 181L790 178L787 178L784 173L790 172L793 171L796 172L796 174L797 175L800 176L796 178L794 183L802 194L804 199L803 204L792 212L791 211L792 209Z","KP":"M863 117L860 119L860 122L854 125L854 126L856 128L850 130L848 130L846 129L848 126L845 124L847 122L852 119L856 120L856 118L860 117L861 116Z","KR":"M850 130L856 128L860 133L859 138L851 140L852 136L850 133L852 133Z","MN":"M744 98L756 94L770 96L773 95L772 93L775 90L784 92L784 94L788 96L797 95L801 98L807 98L818 95L824 96L821 101L822 102L826 102L828 101L833 104L832 105L826 105L815 110L811 110L809 111L811 113L807 116L792 119L780 116L768 116L765 112L760 110L753 109L752 108L753 104L751 102L744 100Z","IN":"M770 157L770 160L768 160L764 162L761 169L759 169L759 174L757 174L756 170L755 172L753 170L757 166L750 165L750 164L746 162L745 164L747 166L745 168L746 168L747 176L742 176L742 178L740 180L736 182L728 189L728 190L723 192L722 207L720 208L719 210L720 211L717 212L715 214L713 212L707 195L704 192L702 176L696 178L692 174L694 173L689 170L691 168L697 168L695 162L693 161L696 158L699 158L707 149L707 147L709 146L707 144L705 140L706 139L714 139L716 137L719 140L719 142L720 144L720 145L718 145L719 148L725 152L722 156L731 160L745 162L745 158L746 158L747 160L749 161L756 161L755 158L763 154L765 155L767 154L768 155L767 157Z","BD":"M757 174L757 178L754 172L751 172L751 175L747 174L746 168L745 168L747 166L745 164L746 162L750 164L750 165L757 166L753 170L755 172L756 170Z","BT":"M755 158L756 161L749 161L747 160L750 157Z","NP":"M745 158L745 162L742 162L731 160L722 156L724 153L726 151L738 157Z","PK":"M716 137L714 139L706 139L705 140L707 144L709 146L707 147L707 149L699 158L696 158L693 161L695 162L697 168L691 168L689 170L687 169L684 165L671 166L672 163L676 161L674 160L674 157L672 156L669 153L678 154L684 152L684 150L686 148L692 147L692 145L695 143L694 141L697 141L698 140L699 138L698 135L700 134L709 132L712 136Z","AF":"M685 131L692 132L697 128L698 129L698 132L700 133L704 131L709 132L698 135L699 138L697 141L694 141L695 143L692 145L692 147L686 148L684 150L684 152L678 154L669 153L672 150L671 148L669 148L668 144L670 136L675 137L676 136L679 134L680 132L683 130Z","TJ":"M688 132L690 129L689 127L687 126L688 125L690 125L693 122L696 121L696 122L697 123L693 124L693 125L705 126L705 128L708 128L708 131L704 131L700 133L698 132L698 129L697 128L692 132Z","KG":"M697 118L700 116L704 117L705 115L706 115L720 116L723 117L717 121L714 121L713 123L710 122L705 124L705 126L699 126L693 125L693 124L699 124L703 122L696 120L698 118Z","TM":"M646 119L650 117L654 120L659 120L658 119L663 116L667 118L668 120L672 121L673 124L678 127L685 130L685 131L683 130L680 132L679 134L673 137L670 136L670 134L659 130L654 130L650 132L650 127L648 126L648 124L646 124L647 122L650 122L652 121L649 118L647 119L647 121Z","IR":"M635 152L632 149L633 147L632 145L628 144L626 141L628 138L628 136L626 135L623 130L622 126L624 125L626 127L628 128L634 125L634 126L633 127L636 129L637 131L641 133L650 132L654 130L659 130L670 134L668 142L669 142L668 144L669 148L671 148L672 150L669 153L672 156L674 157L674 160L676 161L672 163L671 166L659 164L658 161L657 160L652 162L649 161L643 158L639 152L636 151Z","SY":"M599 144L600 141L602 140L600 139L600 137L602 133L610 133L618 132L615 134L614 140L602 146Z","AM":"M629 127L628 128L627 125L621 123L621 121L625 120L627 122L626 122L628 123L627 124L629 126Z","SE":"M531 71L534 67L535 64L533 62L533 59L535 56L538 56L539 55L538 54L547 45L549 45L550 44L555 44L556 42L557 42L565 45L566 51L562 52L559 53L559 55L550 60L548 64L552 67L550 71L547 71L544 79L541 78L539 80L536 81Z","BY":"M578 78L586 80L585 82L591 86L587 87L588 90L586 90L585 92L570 90L565 91L564 89L566 88L565 85L571 84L572 82L574 81L574 80Z","UA":"M588 90L594 89L596 91L595 92L597 92L598 94L611 97L610 102L597 106L597 108L588 106L588 105L585 105L582 109L580 109L578 108L580 106L583 106L580 101L576 100L569 102L563 102L561 100L563 98L563 97L566 95L565 91L570 90L585 92L586 90Z","PL":"M565 85L566 88L564 89L567 94L563 97L563 98L560 97L555 98L549 95L545 95L545 94L542 93L539 87L540 87L539 85L549 82L552 83L563 84Z","AT":"M547 101L547 102L545 102L544 105L541 106L534 105L534 104L531 105L526 104L528 103L536 103L536 101L538 99L540 100L542 98L546 99Z","HU":"M561 100L563 102L558 106L551 108L545 105L545 102L547 102L547 101L550 102L557 100Z","MD":"M574 101L576 100L580 101L583 106L580 106L578 108L578 105Z","RO":"M578 108L582 109L582 110L580 110L579 114L576 112L571 114L564 113L562 112L563 111L560 110L556 107L558 106L561 102L564 101L569 102L574 101L578 105Z","LT":"M574 80L574 81L572 82L571 84L565 85L563 84L563 82L559 81L558 79L569 78Z","LV":"M576 75L578 78L574 80L569 78L558 79L560 75L563 74L565 76L567 76L568 74L570 73Z","EE":"M578 69L576 71L577 74L576 75L570 73L568 74L568 72L565 72L565 70L572 69Z","DE":"M539 85L540 87L539 87L542 93L534 95L535 97L538 99L536 101L536 103L521 102L522 98L517 97L517 95L517 91L519 90L520 85L523 86L524 84L524 82L528 82L528 83L530 84L535 83Z","BG":"M563 112L564 113L571 114L576 112L579 114L577 117L578 118L572 119L572 120L564 120L564 118L562 117L564 115L562 114Z","GR":"M573 137L569 138L565 137L566 136Z M564 120L572 120L572 119L574 120L572 122L566 122L568 124L566 124L563 123L565 126L564 127L567 129L567 130L564 130L565 131L563 132L564 134L562 134L560 133L556 125L558 122Z","TR":"M624 132L619 131L610 133L602 133L600 136L599 134L600 133L596 133L594 135L590 135L588 133L585 133L582 135L580 133L577 133L573 129L574 127L573 126L576 123L580 123L581 120L586 121L593 118L598 118L606 121L618 120L621 121L621 123L624 125L622 126L623 130Z M572 119L578 118L580 120L577 121L573 124L572 122L574 120Z","AL":"M558 122L556 125L554 123L554 118L555 116L557 118L557 121Z","HR":"M546 106L549 107L552 107L554 109L553 110L544 109L544 110L551 117L544 114L541 110L540 109L539 110L538 110L538 108L543 109L544 106Z","CH":"M527 103L526 104L529 104L528 106L526 106L525 107L520 108L518 106L517 106L519 103L524 102Z","LU":"M517 95L517 97L516 97Z","BE":"M517 94L516 97L512 96L507 92L514 92Z","NL":"M519 86L519 90L517 91L517 94L514 92L509 92L513 87Z","PT":"M475 119L477 118L478 119L482 119L482 120L481 121L480 125L479 125L480 129L478 133L475 133L475 129L474 128L476 122Z","ES":"M479 132L480 129L479 125L480 125L481 121L482 120L482 119L478 119L477 118L475 119L474 115L478 113L495 114L501 117L508 117L508 119L506 120L502 121L499 126L500 128L498 131L494 133L488 133L485 135L482 133Z","IE":"M483 85L483 87L481 89L476 91L472 91L474 88L473 85L479 81L479 84Z","NC":"M960 296L964 299L962 299L956 293Z","SB":"M950 266L951 267L949 267L948 265Z M947 264L944 264L944 263Z M943 259L944 261L940 258Z","NZ":"M991 350L987 354L985 353L987 351L986 349L983 348L985 346L985 342L980 334L984 336L987 341L987 340L988 340L989 342L993 344L996 343L994 347L992 347Z M971 359L980 351L981 353L983 352L984 353L980 359L981 360L976 361L974 366L970 368L963 367L962 366L968 361Z","AU":"M910 352L912 352L911 358L910 358L908 360L906 359L902 351L907 352Z M850 327L845 330L844 332L833 332L828 335L824 335L820 333L820 331L821 330L822 327L820 320L815 310L816 311L815 309L817 311L815 305L816 300L817 298L817 300L818 298L824 295L836 292L840 288L840 285L842 283L843 285L844 285L843 283L844 282L845 283L846 280L849 277L853 276L857 278L860 279L860 277L863 272L868 271L868 269L866 268L868 268L876 271L879 270L880 271L878 274L876 279L890 286L891 286L892 283L894 279L894 272L896 267L900 278L902 276L904 279L907 290L914 294L916 300L919 300L919 303L925 308L927 316L925 326L918 337L917 342L912 343L906 347L902 345L903 343L899 346L891 344L888 338L884 337L885 336L884 334L883 335L880 336L883 331L883 329L878 335L876 334L876 332L872 329L873 328L865 325Z","LK":"M727 215L727 218L723 220L721 214L723 209Z","CN":"M804 185L802 184L802 182L803 181L808 180L808 181L806 184Z M723 117L723 116L725 115L722 110L729 108L731 103L737 104L738 103L738 100L744 98L744 100L751 102L753 104L752 108L753 109L760 110L765 112L768 116L780 116L792 119L795 118L804 117L811 113L809 111L811 110L815 110L826 105L832 105L833 104L828 101L826 102L822 102L821 101L824 96L827 97L831 95L831 94L835 90L835 89L834 88L840 86L850 88L855 96L859 97L863 99L864 102L875 100L870 110L864 110L864 116L863 116L863 117L861 116L860 117L856 118L856 120L852 119L845 124L836 127L839 123L838 121L826 128L832 132L836 130L840 131L840 133L836 133L831 138L834 140L839 147L839 149L837 150L839 153L838 157L836 157L830 168L826 170L822 172L817 174L816 173L815 174L808 176L807 179L805 180L805 176L797 175L796 174L796 172L793 171L790 172L782 174L783 177L781 177L781 175L779 176L776 174L776 172L775 171L774 169L771 169L772 166L774 164L774 159L772 157L767 157L768 155L767 154L765 155L763 154L757 158L755 158L750 157L747 160L746 158L738 157L719 148L718 145L720 145L720 144L719 142L719 140L716 137L712 136L708 131L708 128L705 128L705 126L708 123L713 123L714 121L717 121Z","TW":"M838 168L835 175L834 170L838 165L839 166Z","IT":"M529 104L534 104L538 106L539 108L534 109L535 112L542 118L544 118L544 120L551 123L551 124L547 123L546 124L548 126L547 127L545 130L544 130L545 127L543 124L531 117L528 113L525 112L521 114L521 112L520 112L519 107L528 106Z M541 129L543 129L542 134L534 131L535 129Z M524 121L526 120L527 122L527 126L524 127L523 126L523 121Z","DK":"M528 82L524 82L522 77L524 76L529 74L528 76L530 78L527 80Z M534 79L535 80L534 82L531 81L530 80Z","GB":"M483 85L479 84L479 81L481 81L484 83Z M491 86L492 84L490 83L486 82L486 80L484 81L484 78L483 77L486 72L492 72L489 74L495 74L491 79L494 79L497 83L499 83L501 88L505 88L503 91L504 92L502 94L492 94L485 96L484 95L490 92L486 91L485 90L488 89L487 88L487 86Z","IS":"M460 49L459 51L462 53L459 55L448 58L437 56L440 55L434 54L438 53L438 52L432 52L434 50L438 50L443 52L447 50L451 51L455 49Z","AZ":"M629 119L633 121L635 119L638 122L640 123L638 123L636 129L633 127L634 126L634 125L629 127L629 126L627 124L628 123L625 120L629 121Z M628 128L626 127L624 125L627 125Z","GE":"M611 114L626 117L629 119L628 119L630 121L621 121L618 120L615 120L615 116Z","PH":"M836 201L834 199L838 200L837 202Z M840 208L842 206L843 206L843 208L845 205L844 208L842 211L840 209Z M851 213L852 216L850 219L850 216L848 218L849 220L848 221L845 219L844 217L845 216L843 215L839 217L839 216L840 214L843 212L844 213L848 211L848 209L851 210Z M829 210L826 213L832 205L832 207Z M840 185L840 188L840 191L838 192L838 196L844 198L845 201L842 198L841 200L839 198L835 198L836 196L835 195L835 196L833 193L833 190L834 192L835 184Z M839 204L839 203L842 204L842 205L839 207Z M849 202L849 206L847 205L848 207L847 208L845 204L847 204L847 203L845 201L848 201Z","MY":"M778 218L781 219L781 221L784 219L786 221L790 233L788 233L782 229L778 222Z M828 225L822 224L818 233L812 233L810 234L807 234L805 233L805 231L809 231L809 229L814 228L817 224L818 225L820 224L821 221L824 217L825 217L827 220L831 221Z","BN":"M821 221L820 224L818 225L817 224Z","SI":"M538 106L545 105L546 106L544 106L543 109L538 108Z","FI":"M579 42L579 44L583 46L581 48L584 51L582 54L585 56L583 58L588 60L586 61L578 66L564 68L559 66L560 63L558 60L560 59L571 53L570 52L566 50L565 45L557 42L559 41L562 43L569 43L571 42L573 40L577 39L581 40Z","SK":"M563 98L561 100L557 100L550 102L547 100L552 97L555 98L560 97Z","CZ":"M542 93L546 95L549 95L552 97L547 100L542 98L540 100L535 97L534 95Z","ER":"M601 196L602 189L607 186L609 192L620 201L618 201L614 197L611 196L607 196L605 194L604 197Z","JP":"M894 126L892 129L891 136L890 138L881 139L877 142L875 141L875 139L864 141L867 143L865 148L863 149L862 148L862 146L860 143L862 142L868 137L877 136L880 132L882 133L887 129L890 121L893 120Z M902 113L904 112L904 115L900 116L898 118L893 116L892 120L889 120L888 117L890 115L893 114L894 108L898 111Z M868 142L872 140L874 141L873 143L872 142L870 143L870 144L868 144Z","PY":"M338 294L339 299L345 300L346 304L349 304L348 312L345 314L337 313L340 309L340 308L331 304L326 299L328 292L336 291Z","YE":"M644 183L648 190L646 190L645 193L638 195L635 197L627 199L625 201L621 201L618 194L620 187L630 188L631 189L636 184Z","SA":"M597 154L600 154L604 152L606 151L603 148L609 146L616 149L624 154L632 155L632 156L634 156L636 159L639 161L640 164L641 167L643 167L644 172L653 173L655 175L653 180L644 183L636 184L631 189L630 188L620 187L620 190L619 191L614 182L609 177L607 170L604 168L598 158L596 158Z","CY":"M591 138L594 138L592 139L590 138Z","MA":"M494 138L497 145L496 146L490 148L490 150L485 152L476 155L476 160L468 161L465 167L461 170L459 176L453 176L460 163L465 158L468 157L473 152L473 149L474 145L481 140L484 136Z","EG":"M602 175L569 175L569 152L570 148L574 148L580 150L586 148L589 150L589 149L595 149L597 154L595 158L594 159L592 157L590 153L595 163L599 169L599 172Z","LY":"M569 175L569 180L566 180L566 182L544 171L539 173L538 172L533 170L530 167L529 168L526 163L527 162L527 155L526 151L528 151L528 148L532 145L532 143L542 146L544 148L553 151L556 149L555 147L558 144L564 145L564 146L569 147Z","ET":"M633 214L625 222L621 223L616 226L613 225L610 227L600 224L596 218L593 215L592 215L592 213L594 213L595 207L600 201L601 196L604 197L605 194L607 196L611 196L616 199L618 201L616 204L616 206L619 206L618 207L621 211Z","DJ":"M618 201L620 201L620 202L619 204L620 204L619 206L616 206L616 204Z","UG":"M594 239L582 240L583 235L587 230L586 230L586 227L593 226L594 225L597 231L594 236Z","RW":"M584 240L585 243L581 245L581 241Z","BA":"M552 116L546 113L544 110L544 109L554 110L553 112L554 113L554 114L552 115Z","MK":"M562 117L564 118L564 120L558 122L557 121L558 118Z","RS":"M552 107L556 107L560 110L563 111L562 114L564 115L563 117L560 118L560 116L558 115L556 116L553 114L554 113L553 112L554 110L553 110L554 109Z","ME":"M556 117L555 116L554 119L551 117L553 114L556 116Z","XK":"M557 119L556 117L558 115L560 116Z","TT":"M329 206L331 206L331 208L328 208Z","SS":"M586 227L582 224L578 224L570 215L566 212L568 212L570 208L572 207L574 210L580 210L583 208L586 209L587 209L590 205L589 203L592 202L592 206L594 208L594 212L592 215L595 216L598 221L593 226Z"},
};
/* ==========================================================================
   Stonx frontend — country lookup and offline choropleth map
   ========================================================================== */

function normCountryKey(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]/g, '');
}

// Common finance-data aliases that differ from Natural Earth names.
const COUNTRY_ALIASES = {
  unitedstates: 'US',
  usa: 'US',
  us: 'US',
  unitedstatesofamerica: 'US',
  america: 'US',
  unitedkingdom: 'GB',
  uk: 'GB',
  greatbritain: 'GB',
  britain: 'GB',
  southkorea: 'KR',
  korea: 'KR',
  republicofkorea: 'KR',
  koreasouth: 'KR',
  russia: 'RU',
  russianfederation: 'RU',
  czechia: 'CZ',
  czechrepublic: 'CZ',
  taiwan: 'TW',
  taiwanprovinceofchina: 'TW',
  chinesetaipei: 'TW',
  turkey: 'TR',
  turkiye: 'TR',
  hongkong: 'HK',
  hongkongsar: 'HK',
  hongkongchina: 'HK',
  macao: 'MO',
  macau: 'MO',
  unitedarabemirates: 'AE',
  uae: 'AE',
  caymanislands: 'KY',
  bermuda: 'BM',
  jersey: 'JE',
  guernsey: 'GG',
  isleofman: 'IM',
  liechtenstein: 'LI',
  monaco: 'MC',
  malta: 'MT',
  bahrain: 'BH',
  mauritius: 'MU',
  netherlands: 'NL',
  thenetherlands: 'NL',
  holland: 'NL',
  switzerland: 'CH',
  china: 'CN',
  chinamainland: 'CN',
  peoplesrepublicofchina: 'CN',
};

// Small financial centres that are too small for the 110m country shapes.
const MAP_TINY_COORDS = {
  HK: [114.17, 22.32],
  SG: [103.82, 1.35],
  KY: [-81.25, 19.31],
  BM: [-64.75, 32.3],
  JE: [-2.13, 49.21],
  GG: [-2.58, 49.45],
  IM: [-4.48, 54.23],
  LI: [9.52, 47.17],
  MC: [7.42, 43.74],
  MT: [14.51, 35.9],
  BH: [50.58, 26.07],
  MO: [113.54, 22.2],
  MU: [57.55, -20.28],
};

const MAP_LAT_TOP = 84;
const MAP_LAT_BOTTOM = -58;

function countryIso2(name) {
  const key = normCountryKey(name);
  if (!key) return null;
  if (COUNTRY_ALIASES[key]) return COUNTRY_ALIASES[key];
  return (WORLD_MAP.index && WORLD_MAP.index[key]) || null;
}

function mapProject(lon, lat) {
  const x = ((lon + 180) / 360) * WORLD_MAP.width;
  const y = ((MAP_LAT_TOP - lat) / (MAP_LAT_TOP - MAP_LAT_BOTTOM)) * WORLD_MAP.height;
  return [x, y];
}

function mapCountryFill(weight, max) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, weight / max)) : 0;
  const t = Math.sqrt(ratio);
  const hue = Math.round(252 - 82 * t);
  const light = Math.round(40 + 16 * t);
  return `hsl(${hue} 72% ${light}%)`;
}

/**
 * Offline SVG choropleth of country weights. Rows use { name, weight_percent }.
 * "Other" and unclassified buckets are skipped (they stay in the bar lists).
 */
function countryMapSvg(countries, options = {}) {
  const rows = (countries || []).filter((row) => {
    const name = String(row.name || '').trim();
    const weight = Number(row.weight_percent);
    return weight > 0 && !/^(other|not classified|unclassified)$/i.test(name);
  });
  const byIso = new Map();
  for (const row of rows) {
    const iso = countryIso2(row.name);
    if (!iso) continue;
    const weight = Number(row.weight_percent);
    if (!WORLD_MAP.paths[iso] && !MAP_TINY_COORDS[iso]) continue;
    const prev = byIso.get(iso);
    if (prev) prev.weight += weight;
    else byIso.set(iso, { name: row.name, weight });
  }
  const weighted = [...byIso.values()];
  const max = weighted.length ? Math.max(...weighted.map((item) => item.weight)) : 0;

  const pathMarkup = Object.entries(WORLD_MAP.paths).map(([iso, d]) => {
    const item = byIso.get(iso);
    if (!item) return `<path d="${d}" class="map-country"/>`;
    return `<path d="${d}" class="map-country is-weighted" style="fill:${mapCountryFill(item.weight, max)}"><title>${esc(item.name)}: ${fmtNum(item.weight, 2)}%</title></path>`;
  }).join('');

  const dotMarkup = [...byIso.entries()].filter(([iso]) => !WORLD_MAP.paths[iso] && MAP_TINY_COORDS[iso]).map(([iso, item]) => {
    const [lon, lat] = MAP_TINY_COORDS[iso];
    const [x, y] = mapProject(lon, lat);
    const ratio = max > 0 ? Math.max(0, Math.min(1, item.weight / max)) : 0;
    const r = (5.5 + Math.sqrt(ratio) * 4.5).toFixed(1);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" class="map-dot is-weighted" style="fill:${mapCountryFill(item.weight, max)}"><title>${esc(item.name)}: ${fmtNum(item.weight, 2)}%</title></circle>`;
  }).join('');

  const label = options.ariaLabel || 'World map of country weights';
  return `<div class="country-map-wrap">
    <div class="country-map">
      <svg viewBox="0 0 ${WORLD_MAP.width} ${WORLD_MAP.height}" role="img" aria-label="${esc(label)}" preserveAspectRatio="xMidYMid meet">
        <g fill-rule="evenodd">${pathMarkup}</g>
        ${dotMarkup ? `<g class="map-dots">${dotMarkup}</g>` : ''}
      </svg>
    </div>
    <div class="map-legend" aria-hidden="true">
      <span>Lower weight</span><span class="map-legend-bar"></span><span>Higher weight</span>
    </div>
  </div>`;
}

/**
 * Map plus a short caption, used in country weight cards.
 */
function countryMapHtml(countries, options = {}) {
  const rows = (countries || []).filter((row) => Number(row.weight_percent) > 0);
  if (!rows.length) return '';
  const hasOther = rows.some((row) => /^(other|not classified|unclassified)$/i.test(String(row.name || '').trim()));
  const caption = options.caption === undefined
    ? (hasOther ? 'Map shading shows country weight. “Other” and small centres stay in the list.' : 'Map shading shows the relative country weight.')
    : options.caption;
  return `${countryMapSvg(rows, options)}${caption ? `<p class="country-map-caption">${icon('info', 12)} ${esc(caption)}</p>` : ''}`;
}
/* ==========================================================================
   Stonx frontend — application shell, router, modals, and toasts
   ========================================================================== */

const NAV_MAIN = [
  { route: 'overview', label: 'Overview', icon: 'overview' },
  { route: 'research', label: 'Research', icon: 'research' },
  { route: 'portfolio', label: 'Portfolio', icon: 'portfolio' },
  { route: 'watchlist', label: 'Watchlist', icon: 'star' },
  { route: 'cash', label: 'Cash flow', icon: 'cash' },
];

const NAV_TOOLS = [
  { route: 'import', label: 'Import', icon: 'import' },
];

const PAGE_TITLES = {
  overview: 'Overview',
  research: 'Research',
  asset: 'Security',
  portfolio: 'Portfolio',
  watchlist: 'Watchlist',
  cash: 'Cash flow',
  compare: 'Comparison',
  backtest: 'Backtest',
  import: 'Import',
  guide: 'Raspberry Pi guide',
  settings: 'Settings',
};

const COMPARE_KEY = 'stonx.compare.v1';
const COMPARE_MAX = 4;
const PORTFOLIO_COMPARE_KEY = 'portfolio:current';

function compareIsPortfolio(item) {
  return Boolean(item) && (item.kind === 'portfolio' || item.isin === PORTFOLIO_COMPARE_KEY || item.asset_type === 'Portfolio');
}

function portfolioCompareItem() {
  return { isin: PORTFOLIO_COMPARE_KEY, name: 'My portfolio', wkn: '', asset_type: 'Portfolio', kind: 'portfolio' };
}

function compareLoadItems() {
  try {
    const raw = JSON.parse(localStorage.getItem(COMPARE_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((x) => x && typeof x.isin === 'string' && x.isin)
      .slice(0, COMPARE_MAX)
      .map((x) => {
        const isPf = x.kind === 'portfolio' || x.isin === PORTFOLIO_COMPARE_KEY;
        const item = {
          isin: x.isin,
          name: String(x.name || x.isin),
          wkn: x.wkn ? String(x.wkn) : '',
          asset_type: x.asset_type ? String(x.asset_type) : '',
          ...(isPf ? { kind: 'portfolio' } : {}),
        };
        if (isPf && x.custom) {
          item.custom = true;
          item.name = String(x.name || 'Portfolio');
          item.nameCustom = Boolean(x.nameCustom);
          item.asset_type = 'Portfolio';
          item.holdings = (Array.isArray(x.holdings) ? x.holdings : [])
            .filter((h) => h && typeof h.isin === 'string' && h.isin)
            .map((h) => ({
              isin: h.isin,
              name: String(h.name || h.isin),
              wkn: h.wkn ? String(h.wkn) : '',
              asset_type: h.asset_type ? String(h.asset_type) : '',
              quantity: Number(h.quantity) > 0 ? Number(h.quantity) : 1,
              buy_price: Number.isFinite(Number(h.buy_price)) && Number(h.buy_price) >= 0 ? Number(h.buy_price) : 0,
            }));
        }
        return item;
      });
  } catch (e) {
    return [];
  }
}

const RESEARCH_ASSET_MULTI_FILTERS = ['asset_class', 'asset_type', 'currency', 'distribution', 'sustainability', 'risk', 'domicile', 'provider'];
const RA_SORT_CATEGORIES = [
  { key: 'name', label: 'Asset', dir: 'asc' },
  { key: 'type', label: 'Type', dir: 'asc' },
  { key: 'cap', label: 'Market cap', dir: 'desc', num: true },
  { key: 'inception', label: 'Inception', dir: 'desc' },
  { key: 'ter', label: 'TER', dir: 'asc', num: true },
  { key: 'return', label: '1Y return', dir: 'desc', num: true },
  { key: 'currency', label: 'Currency', dir: 'asc' },
  { key: 'provider', label: 'Provider', dir: 'asc' },
  { key: 'distribution', label: 'Distribution', dir: 'asc' },
  { key: 'risk', label: 'Risk', dir: 'asc', num: true },
  { key: 'domicile', label: 'Domicile', dir: 'asc' },
  { key: 'tracking', label: 'Tracking diff', dir: 'asc', num: true },
  { key: 'sustainability', label: 'Sustainability', dir: 'asc' },
];
// Extra columns such as sustainability, provider, and risk are available but off by default.
const RA_DEFAULT_SORT_CATEGORIES = ['name', 'type', 'cap', 'inception', 'ter', 'return', 'currency'];
const RESEARCH_ASSET_FILTER_DEFAULTS = {
  q: '',
  asset_class: [],
  asset_type: [],
  currency: [],
  distribution: [],
  sustainability: [],
  risk: [],
  domicile: [],
  provider: [],
  cap_min: 'all',
  ter_max: 'all',
  return_min: 'all',
  founded: 'all',
  sort_key: 'cap',
  sort_dir: 'desc',
  sort_categories: RA_DEFAULT_SORT_CATEGORIES,
};
const RESEARCH_ASSET_PAGE_SIZE = 25;

function raDefaultAssetFilters() {
  const filters = { ...RESEARCH_ASSET_FILTER_DEFAULTS };
  for (const key of RESEARCH_ASSET_MULTI_FILTERS) filters[key] = [];
  filters.sort_categories = [...RA_DEFAULT_SORT_CATEGORIES];
  return filters;
}

const PF_STORAGE_KEY = 'stonx.portfolioId.v1';
const ACCOUNT_STORAGE_KEY = 'stonx.accountId.v1';

function storedId(key) {
  try {
    const v = Number(localStorage.getItem(key));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch (e) {
    return null;
  }
}

function storedPortfolioId() {
  return storedId(PF_STORAGE_KEY);
}

function storePortfolioId(id) {
  state.portfolioId = id || null;
  try {
    if (id) localStorage.setItem(PF_STORAGE_KEY, String(id));
    else localStorage.removeItem(PF_STORAGE_KEY);
  } catch (e) { /* ignore */ }
}

function storedAccountId() {
  return storedId(ACCOUNT_STORAGE_KEY);
}

function storeAccountId(id) {
  state.accountId = id || null;
  try {
    if (id) localStorage.setItem(ACCOUNT_STORAGE_KEY, String(id));
    else localStorage.removeItem(ACCOUNT_STORAGE_KEY);
  } catch (e) { /* ignore */ }
}

const state = {
  renderToken: 0,
  route: { section: 'overview', segments: [], query: {} },
  portfolioId: storedPortfolioId(),
  accountId: storedAccountId(),
  pfCompare: false,
  account: null,
  portfolio: null,
  cash: null,
  settings: null,
  research: {
    query: '',
    results: null,
    loading: false,
    error: null,
    token: 0,
    detail: null,
    detailKey: null,
    detailError: null,
    range: '1y',
    history: null,
    historyLoading: false,
    historyError: null,
    historyToken: 0,
    assets: null,
    assetsError: null,
    assetsToken: 0,
    watchItems: null,
    watchAliases: watchAliasLoad(),
    assetFilters: raDefaultAssetFilters(),
    assetPage: 1,
  },
  perf: { range: '1y', data: null, loading: false, error: null, token: 0 },
  compare: { items: compareLoadItems(), open: true, onlyDiff: false, chartRange: '1y', chartStart: null, chartEnd: null, bt: null },
  bt: null,
  imp: {
    kind: 'bank',
    file: null,
    loading: false,
    preview: null,
    error: null,
    committed: null,
    fileName: '',
  },
  cashFilters: { account: 'all', month: 'all', type: 'all', q: '' },
  guideCopied: {},
};

function invalidateData() {
  state.account = null;
  state.portfolio = null;
  state.cash = null;
  state.settings = null;
  state.perf.data = null;
  state.perf.error = null;
  state.perf.loading = false;
  state.bt = null;
}

function brandMark() {
  return `<svg viewBox="0 0 44 44" width="40" height="40" aria-hidden="true">
    <defs>
      <linearGradient id="brandBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#1c2244"/><stop offset="1" stop-color="#0d1123"/>
      </linearGradient>
      <linearGradient id="brandGrad" x1="22" y1="10" x2="22" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#a78bfa"/><stop offset="0.46" stop-color="#2dd4bf"/><stop offset="1" stop-color="#fbbf24"/>
      </linearGradient>
      <radialGradient id="brandGlow" cx=".28" cy=".2" r=".9">
        <stop offset="0" stop-color="#8b5cf6" stop-opacity=".3"/><stop offset=".55" stop-color="#2dd4bf" stop-opacity=".06"/><stop offset="1" stop-color="#0b0e17" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="brandGlow2" cx=".82" cy=".88" r=".65">
        <stop offset="0" stop-color="#2dd4bf" stop-opacity=".14"/><stop offset="1" stop-color="#2dd4bf" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect x="1" y="1" width="42" height="42" rx="13" fill="#111629"/>
    <rect x="1" y="1" width="42" height="42" rx="13" fill="url(#brandBg)"/>
    <rect x="1" y="1" width="42" height="42" rx="13" fill="url(#brandGlow)"/>
    <rect x="1" y="1" width="42" height="42" rx="13" fill="url(#brandGlow2)"/>
    <rect x="1.5" y="1.5" width="41" height="41" rx="12.5" fill="none" stroke="rgba(165,180,252,.24)"/>
    <path d="M11 11 L33 33" fill="none" stroke="url(#brandGrad)" stroke-width="5.2" stroke-linecap="round"/>
    <path d="M11 33 L33 11" fill="none" stroke="url(#brandGrad)" stroke-width="5.2" stroke-linecap="round"/>
    <path d="M25 10.5 H33.5 V19" fill="none" stroke="url(#brandGrad)" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

function navLink(item) {
  return `<a class="nav-link" href="#/${item.route}" data-route="${item.route}">
    <span class="nav-icon">${icon(item.icon, 18)}</span>
    <span class="nav-label-text">${esc(item.label)}</span>
  </a>`;
}

function shellHtml() {
  return `<div class="app-shell">
    <div class="scrim" id="scrim"></div>
    <aside class="sidebar" id="sidebar" aria-label="Sidebar">
      <a href="#/overview" class="brand" aria-label="Stonx overview">
        <span class="brand-mark">${brandMark()}</span>
        <span class="brand-text">
          <span class="brand-name">ston<span class="brand-x">x</span></span>
          <span class="brand-sub">Invest. Understand.</span>
        </span>
      </a>
      <div class="workspace-pill">
        <span class="pulse-dot"></span>
        <span>Local workspace</span>
        <span class="ws-cur">EUR</span>
      </div>
      <nav class="nav" aria-label="Main navigation">
        <div class="nav-label">Workspace</div>
        ${NAV_MAIN.map(navLink).join('')}
        <div class="nav-label nav-label-2">Tools</div>
        ${NAV_TOOLS.map(navLink).join('')}
      </nav>
      <div class="sidebar-foot">
        <a class="nav-link" href="#/settings" data-route="settings">
          <span class="nav-icon">${icon('settings', 18)}</span>
          <span class="nav-label-text">Settings</span>
        </a>
      </div>
    </aside>
    <div class="main-wrap">
      <header class="topbar">
        <button type="button" class="icon-btn menu-btn" id="menu-btn" aria-label="Open navigation">${icon('menu', 20)}</button>
        <div class="topbar-title" id="topbar-title">Overview</div>
        <form class="global-search" id="global-search" role="search">
          <span class="global-search-icon">${icon('research', 17)}</span>
          <input id="global-search-input" type="search" placeholder="Search name, ISIN, or ticker…" autocomplete="off" spellcheck="false" aria-label="Search assets by name, ISIN, or ticker">
          <kbd>/</kbd>
        </form>
        <div class="topbar-actions">
          <a href="#/import" class="btn btn-secondary btn-sm topbar-import">${icon('import', 15)}<span>Import</span></a>
        </div>
      </header>
      <main id="view" class="view" tabindex="-1"></main>
      <nav class="bottom-nav" aria-label="Primary navigation on small screens">
        ${NAV_MAIN.map((item) => `<a href="#/${item.route}" class="bottom-link" data-route="${item.route}">${icon(item.icon, 20)}<span>${esc(item.label === 'Cash flow' ? 'Cash' : item.label)}</span></a>`).join('')}
      </nav>
    </div>
    <div id="compare-bar-root" class="compare-bar-root"></div>
  </div>`;
}

function parseHash() {
  let raw = window.location.hash || '#/overview';
  if (raw.startsWith('#')) raw = raw.slice(1);
  if (!raw.startsWith('/')) raw = `/${raw}`;
  const [pathPart, queryPart = ''] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean).map((s) => {
    try { return decodeURIComponent(s); } catch (e) { return s; }
  });
  const query = {};
  new URLSearchParams(queryPart).forEach((v, k) => { query[k] = v; });
  return { segments, query };
}

function navigate(hash) {
  const target = hash.startsWith('#') ? hash : `#${hash}`;
  if (window.location.hash === target) {
    handleRoute();
  } else {
    window.location.hash = target;
  }
}

function setNavActive(section) {
  const active = (section === 'asset' || section === 'compare') ? 'research' : section;
  $$('.nav-link[data-route], .bottom-link[data-route]').forEach((link) => {
    const isActive = link.dataset.route === active;
    link.classList.toggle('active', isActive);
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function closeMobileNav() {
  const sidebar = $('#sidebar');
  const scrim = $('#scrim');
  if (sidebar) sidebar.classList.remove('open');
  if (scrim) scrim.classList.remove('show');
  document.body.classList.remove('nav-open');
}

function openMobileNav() {
  const sidebar = $('#sidebar');
  const scrim = $('#scrim');
  if (sidebar) sidebar.classList.add('open');
  if (scrim) scrim.classList.add('show');
  document.body.classList.add('nav-open');
}

async function handleRoute() {
  const { segments, query } = parseHash();
  const section = segments[0] || 'overview';
  state.route = { section, segments, query };
  const token = ++state.renderToken;
  closeMobileNav();
  closeModal();
  setNavActive(section);

  const title = PAGE_TITLES[section] || 'Stonx';
  document.title = `${title} · Stonx`;
  const topTitle = $('#topbar-title');
  if (topTitle) topTitle.textContent = PAGE_TITLES[section] || 'Stonx';

  const view = $('#view');
  if (!view) return;
  view.innerHTML = '';
  window.scrollTo({ top: 0, behavior: 'auto' });

  const topSearch = $('#global-search-input');
  if (topSearch) {
    topSearch.value = section === 'research' && query.q ? query.q : '';
    topSearch.blur();
  }

  try {
    switch (section) {
      case 'overview':
        await renderOverview(view, query, token);
        break;
      case 'research':
        await renderResearch(view, query, token);
        break;
      case 'asset':
        await renderAsset(view, decodeURIComponent(segments[1] || ''), token);
        break;
      case 'portfolio':
        await renderPortfolio(view, token);
        break;
      case 'analysis':
        // The analysis view now lives on the portfolio page.
        window.location.hash = '#/portfolio';
        return;
      case 'watchlist':
        await renderWatchlistPage(view, token);
        break;
      case 'cash':
        await renderCash(view, token);
        break;
      case 'compare':
        await renderComparePage(view, token);
        break;
      case 'backtest':
        await renderBacktestPage(view, token);
        break;
      case 'import':
        await renderImportPage(view, query, token);
        break;
      case 'guide':
        renderGuide(view);
        break;
      case 'settings':
        await renderSettings(view, token);
        break;
      default:
        view.innerHTML = `<div class="not-found page-enter">
          ${emptyState('Page not found', 'This page does not exist. Use the navigation to continue.', `<a class="btn btn-primary" href="#/overview">${icon('overview', 16)} Go to overview</a>`, 'research')}
        </div>`;
    }
  } catch (err) {
    if (token !== state.renderToken) return;
    console.error(err);
    view.innerHTML = `<div class="page-enter">${errorState(err.message || 'Could not load this page.')}</div>`;
  }
  renderCompareBar();
}

function bindShellEvents() {
  const globalSearch = $('#global-search');
  if (globalSearch) {
    globalSearch.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#global-search-input');
      const q = (input?.value || '').trim();
      if (!q) {
        input?.focus();
        return;
      }
      navigate(`#/research?q=${encodeURIComponent(q)}`);
    });
  }

  const menuBtn = $('#menu-btn');
  const scrim = $('#scrim');
  if (menuBtn) menuBtn.addEventListener('click', openMobileNav);
  if (scrim) scrim.addEventListener('click', closeMobileNav);

  document.addEventListener('click', (e) => {
    const link = e.target.closest?.('#sidebar a[href^="#/"]');
    if (link) closeMobileNav();
  });

  document.addEventListener('click', (e) => {
    const owner = e.target.closest?.('.rfs-picker');
    document.querySelectorAll('.rfs-picker[open]').forEach((picker) => {
      if (picker !== owner) picker.open = false;
    });
  });

  document.addEventListener('change', (e) => {
    const cb = e.target.closest?.('.ra-compare-check');
    if (!cb) return;
    const isin = cb.dataset.raCompare || '';
    const wasChecked = cb.checked;
    toggleCompareItem({
      isin,
      name: cb.dataset.raCompareName || isin,
      asset_type: cb.dataset.raCompareType || '',
    });
    cb.checked = compareHas(isin);
    if (wasChecked && !cb.checked) cb.indeterminate = false;
  });

  document.addEventListener('click', (e) => {
    const raWatchBtn = e.target.closest?.('[data-ra-watch]');
    if (raWatchBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleResearchWatch(raWatchBtn);
      return;
    }
    const addBtn = e.target.closest?.('[data-compare]');
    if (addBtn) {
      e.preventDefault();
      e.stopPropagation();
      toggleCompareItem({
        isin: addBtn.dataset.compare,
        name: addBtn.dataset.compareName,
        wkn: addBtn.dataset.compareWkn,
        asset_type: addBtn.dataset.compareType,
      });
      return;
    }
    const editPortfolioBtn = e.target.closest?.('[data-compare-edit]');
    if (editPortfolioBtn) {
      e.preventDefault();
      if (state.route.section !== 'compare') navigate('#/compare');
      return;
    }
    const pfEditOpenBtn = e.target.closest?.('[data-pf-edit-open]');
    if (pfEditOpenBtn) {
      e.preventDefault();
      openCompareHoldingDialog(pfEditOpenBtn.dataset.pfEditOpen, pfEditOpenBtn.dataset.pfEditPf || '');
      return;
    }
    const pfEditRemoveBtn = e.target.closest?.('[data-pf-edit-remove]');
    if (pfEditRemoveBtn) {
      e.preventDefault();
      const pfKey = pfEditRemoveBtn.dataset.pfEditPf || '';
      if (pfKey) removeCustomCompareHolding(pfKey, pfEditRemoveBtn.dataset.pfEditRemove, pfEditRemoveBtn.dataset.pfEditName || '');
      else removeCompareHolding(pfEditRemoveBtn.dataset.pfEditRemove, pfEditRemoveBtn.dataset.pfEditName || '');
      return;
    }
    if (e.target.closest?.('[data-pf-edit-add]')) {
      e.preventDefault();
      openHoldingModal({ onSaved: () => refreshAfterPortfolioEdit() });
      return;
    }
    const pfEditAddPfBtn = e.target.closest?.('[data-pf-edit-add-pf]');
    if (pfEditAddPfBtn) {
      e.preventDefault();
      addAssetToCustomPortfolio(pfEditAddPfBtn.dataset.pfEditAddPf);
      return;
    }
    const compareAddAssetBtn = e.target.closest?.('[data-compare-add-asset]');
    if (compareAddAssetBtn) {
      e.preventDefault();
      e.stopPropagation();
      addCompareAssetToPortfolio(compareAddAssetBtn);
      return;
    }
    const compareRenameBtn = e.target.closest?.('[data-compare-rename]');
    if (compareRenameBtn) {
      e.preventDefault();
      openCompareRenameDialog(compareRenameBtn.dataset.compareRename);
      return;
    }
    const compareWatchBtn = e.target.closest?.('[data-compare-watch]');
    if (compareWatchBtn) {
      e.preventDefault();
      toggleComparePortfolioWatch(compareWatchBtn.dataset.compareWatch);
      return;
    }
    const removeBtn = e.target.closest?.('[data-compare-remove]');
    if (removeBtn) {
      e.preventDefault();
      removeCompareItem(removeBtn.dataset.compareRemove);
      return;
    }
    if (e.target.closest?.('[data-compare-clear]')) {
      e.preventDefault();
      clearCompare();
      return;
    }
    if (e.target.closest?.('[data-compare-toggle]')) {
      e.preventDefault();
      state.compare.open = !state.compare.open;
      renderCompareBar();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal();
      closeMobileNav();
      return;
    }
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable;
      if (!typing) {
        e.preventDefault();
        const input = $('#global-search-input');
        if (input) {
          input.focus();
          input.select();
        }
      }
    }
  });
}

// ---------------------------------------------------------------------------
// Toasts
// ---------------------------------------------------------------------------

function toast(message, type = 'success', title = '') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  const iconName = type === 'error' ? 'alert' : type === 'info' ? 'info' : 'check';
  el.innerHTML = `<span class="toast-icon">${icon(iconName, 17)}</span><div class="toast-text">${title ? `<strong>${esc(title)}</strong>` : ''}<span>${esc(message)}</span></div><button type="button" class="toast-close" aria-label="Dismiss">${icon('x', 14)}</button>`;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  const remove = () => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 220);
  };
  el.querySelector('.toast-close')?.addEventListener('click', remove);
  setTimeout(remove, type === 'error' ? 6500 : 4200);
}

// ---------------------------------------------------------------------------
// Modal and confirmation dialog
// ---------------------------------------------------------------------------

function closeModal() {
  const root = document.getElementById('modal-root');
  if (root) root.innerHTML = '';
  document.body.classList.remove('modal-open');
}

function openModal({ title, subtitle = '', body = '', footer = '', size = '', onMount = null }) {
  const root = document.getElementById('modal-root');
  if (!root) return;
  root.innerHTML = `<div class="modal-overlay" data-close-modal>
    <div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="modal-head">
        <div>
          <h2>${esc(title)}</h2>
          ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
        </div>
        <button type="button" class="icon-btn modal-close" data-close-modal aria-label="Close dialog">${icon('x', 18)}</button>
      </div>
      <div class="modal-body">${body}</div>
      ${footer ? `<div class="modal-foot">${footer}</div>` : ''}
    </div>
  </div>`;
  document.body.classList.add('modal-open');
  root.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target === el) closeModal();
    });
  });
  setTimeout(() => {
    const first = root.querySelector('.modal input:not([type=hidden]):not([readonly]), .modal select, .modal textarea');
    if (first) first.focus();
  }, 40);
  if (onMount) onMount(root);
}

function confirmDialog({ title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = true, onConfirm }) {
  openModal({
    title,
    size: 'modal-sm',
    body: `<p class="confirm-text">${esc(message)}</p>`,
    footer: `<button type="button" class="btn btn-secondary" id="confirm-cancel">${esc(cancelLabel)}</button>
      <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="confirm-ok">${esc(confirmLabel)}</button>`,
    onMount: (root) => {
      $('#confirm-cancel', root)?.addEventListener('click', closeModal);
      $('#confirm-ok', root)?.addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        const original = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = `${icon('refresh', 15, 'spin')} Working…`;
        try {
          await onConfirm();
          closeModal();
        } catch (err) {
          btn.disabled = false;
          btn.innerHTML = original;
          toast(err.message || 'Action failed.', 'error');
        }
      });
    },
  });
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { /* fall through to legacy copy */ }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.top = '-1000px';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  ta.remove();
  return ok;
}

function bindCopyButtons(root = document) {
  root.querySelectorAll('[data-copy]').forEach((btn) => {
    if (btn.dataset.copyBound === '1') return;
    btn.dataset.copyBound = '1';
    btn.addEventListener('click', async (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (btn.classList.contains('copied')) return;
      const text = btn.dataset.copy || '';
      const ok = await copyText(text);
      if (ok) {
        const label = btn.querySelector('span');
        const iconOnly = !label;
        const old = label ? label.textContent : '';
        const oldHtml = iconOnly ? btn.innerHTML : '';
        const oldTitle = iconOnly ? btn.getAttribute('title') : null;
        btn.classList.add('copied');
        if (label) label.textContent = 'Copied';
        else {
          btn.innerHTML = icon('check', 12);
          btn.setAttribute('title', 'Copied');
        }
        setTimeout(() => {
          btn.classList.remove('copied');
          if (label) label.textContent = old;
          else {
            btn.innerHTML = oldHtml;
            if (oldTitle != null) btn.setAttribute('title', oldTitle);
            else btn.removeAttribute('title');
          }
        }, 1500);
      } else {
        toast('Copy failed. Select the text and copy it manually.', 'error');
      }
    });
  });
}

function setButtonLoading(btn, loading, text = 'Working…') {
  if (!btn) return;
  if (loading) {
    if (!btn.dataset.originalHtml) btn.dataset.originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `${icon('refresh', 15, 'spin')}<span>${esc(text)}</span>`;
  } else {
    btn.disabled = false;
    if (btn.dataset.originalHtml) {
      btn.innerHTML = btn.dataset.originalHtml;
      delete btn.dataset.originalHtml;
    }
  }
}

function refreshCurrentPage() {
  handleRoute();
}
/* ==========================================================================
   Stonx frontend — shared data helpers and the Overview dashboard
   ========================================================================== */

async function ensurePortfolio(force = false) {
  if (!state.portfolio || force) {
    const qs = state.portfolioId ? `?portfolio_id=${state.portfolioId}` : '';
    try {
      state.portfolio = await API.get(`/api/portfolio${qs}`);
    } catch (err) {
      if (err.status === 404 && state.portfolioId) {
        storePortfolioId(null);
        state.portfolio = await API.get('/api/portfolio');
      } else {
        throw err;
      }
    }
    if (state.portfolio?.portfolio_id) storePortfolioId(state.portfolio.portfolio_id);
  }
  return state.portfolio;
}

// The Portfolio page can show any account (Depot, money account, collection).
// Investment views (overview, watchlist comparison, import) keep using
// ensurePortfolio, which always resolves to a Depot.
async function ensureAccount(force = false) {
  if (!state.account || force) {
    const qs = state.accountId ? `?portfolio_id=${state.accountId}` : '';
    try {
      state.account = await API.get(`/api/portfolio${qs}`);
    } catch (err) {
      if (err.status === 404 && state.accountId) {
        storeAccountId(null);
        state.account = await API.get('/api/portfolio');
      } else {
        throw err;
      }
    }
    if (state.account?.portfolio_id) storeAccountId(state.account.portfolio_id);
  }
  return state.account;
}

function portfolioIdQuery(prefix = '?') {
  const viewed = state.account?.account;
  const preferred = viewed && isDepotKind(viewed.kind) ? viewed.id : null;
  const id = preferred || state.portfolio?.portfolio_id || state.portfolioId;
  return id ? `${prefix}portfolio_id=${encodeURIComponent(id)}` : '';
}

async function ensureCash(force = false) {
  if (!state.cash || force) {
    state.cash = await API.get('/api/cash');
  }
  return state.cash;
}

async function ensureSettings(force = false) {
  if (!state.settings || force) {
    state.settings = await API.get('/api/settings');
  }
  return state.settings;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function watchlistRowCompact(item) {
  const price = item.price_eur;
  const move = item.change_percent;
  const target = item.target_price;
  const atTarget = item.at_target;
  const failed = item.error || price == null;
  return `<div class="watch-row">
    <div class="watch-main">
      <span class="watch-badge">${typeBadge(item.asset_type)}</span>
      <div class="watch-name-wrap">
        <a class="watch-name" href="#/asset/${encodeURIComponent(item.isin)}">${esc(item.name)}</a>
        <div class="watch-ids"><span class="watch-id"><code>${esc(item.isin)}</code>${copyBtnHtml(item.isin, 'ISIN')}</span>${item.wkn ? `<span class="watch-id-sep">·</span><span class="watch-id"><code>${esc(item.wkn)}</code>${copyBtnHtml(item.wkn, 'WKN')}</span>` : ''}</div>
      </div>
    </div>
    <div class="watch-price">
      <strong>${price != null ? fmtMoney(price) : '—'}</strong>
      ${move != null ? `<span class="delta ${tone(move)}">${fmtPct(move)}</span>` : `<span class="muted small">${failed ? 'Price unavailable' : 'No quote'}</span>`}
    </div>
    <div class="watch-target">
      ${target != null ? `<span class="target-label">Target ${fmtMoney(target)}</span>` : '<span class="muted small">No target</span>'}
      ${atTarget ? `<span class="badge badge-target">${icon('bell', 12)} At target</span>` : (target != null && price != null ? `<span class="muted small">${esc(targetDistanceText(item.distance_to_target_percent))}</span>` : '')}
    </div>
  </div>`;
}

function transactionRowCompact(t) {
  const income = t.kind === 'income';
  return `<div class="activity-row">
    <span class="activity-icon ${income ? 'income' : 'expense'}">${icon(income ? 'downRight' : 'upRight', 16)}</span>
    <div class="activity-main">
      <div class="activity-title">${esc(t.description)}</div>
      <div class="activity-meta">${esc(t.category)} · ${esc(t.account_name)} · ${fmtDate(t.date, 'short')}</div>
    </div>
    <div class="activity-amount ${income ? 'pos' : 'neg'}">${income ? '+' : '−'}${fmtMoney(t.amount)}</div>
  </div>`;
}

async function renderOverview(view, _query, token) {
  view.innerHTML = `<div class="page-enter">
    <div id="ov-loading">
      ${skeletonCards(4, '146px')}
      <div class="overview-grid" style="margin-top:20px">
        ${skeletonBlock('340px', '20px', 'span-2')}
        ${skeletonBlock('340px', '20px')}
      </div>
    </div>
  </div>`;

  let portfolio;
  let cash;
  let accountsCompare = [];
  let settings = null;
  try {
    [portfolio, cash, accountsCompare] = await Promise.all([
      ensurePortfolio(true),
      ensureCash(true),
      API.get('/api/accounts/compare').catch(() => []),
    ]);
    settings = await ensureSettings().catch(() => null);
  } catch (err) {
    if (token !== state.renderToken) return;
    view.innerHTML = `<div class="page-enter">${errorState(err.message, { retryId: 'ov-retry' })}</div>`;
    $('#ov-retry')?.addEventListener('click', refreshCurrentPage);
    return;
  }
  if (token !== state.renderToken) return;

  const p = portfolio.summary;
  const c = cash.summary;
  const accountRows = Array.isArray(accountsCompare) ? accountsCompare : [];
  const netWorth = accountRows.length
    ? accountRows.reduce((sum, r) => sum + (Number(r.value) || 0), 0)
    : p.total_value + c.total_balance;
  const itemRows = accountRows.filter((r) => r.account?.kind === 'items');
  const itemsValue = itemRows.reduce((sum, r) => sum + (Number(r.value) || 0), 0);
  const itemsCount = itemRows.reduce((sum, r) => sum + (Number(r.count) || 0), 0);
  const savingsRate = c.savings_rate_month;
  const savingsTone = savingsRate >= 20 ? 'good' : savingsRate >= 5 ? 'ok' : 'low';
  const hasIncome = c.income_month > 0;
  const demoLoaded = settings?.demo_loaded;

  const hero = `<section class="card hero-networth">
    <div class="hero-orb hero-orb-a"></div>
    <div class="hero-orb hero-orb-b"></div>
    <div class="hero-content">
      <div class="hero-top">
        <span class="card-kicker">${icon('sparkles', 15)} Net worth</span>
        ${demoLoaded ? `<a class="pill pill-demo" href="#/settings" title="Manage demo data in Settings"><span class="dot"></span>Demo workspace</a>` : `<span class="pill pill-live"><span class="dot"></span>Local &amp; private</span>`}
      </div>
      <div class="hero-value">${fmtMoney(netWorth)}</div>
      <div class="hero-delta-row">
        ${deltaChip(p.day_change)}
        <span class="muted">today</span>
        <span class="hero-sep">·</span>
        <span class="delta ${tone(p.day_change_percent)}">${fmtPct(p.day_change_percent)}</span>
        <span class="muted">portfolio move</span>
      </div>
      <div class="hero-split">
        <div class="hero-split-item">
          <span class="split-label">${icon('portfolio', 14)} Portfolio</span>
          <strong>${fmtMoney(p.total_value)}</strong>
          <small class="${tone(p.total_pnl)}">${fmtSignedMoney(p.total_pnl)} all-time</small>
        </div>
        <div class="hero-split-item">
          <span class="split-label">${icon('cash', 14)} Cash</span>
          <strong>${fmtMoney(c.total_balance)}</strong>
          <small>${cash.accounts.length} ${cash.accounts.length === 1 ? 'account' : 'accounts'}</small>
        </div>
        ${itemsValue > 0 ? `<div class="hero-split-item">
          <span class="split-label">${icon('tag', 14)} Items</span>
          <strong>${fmtMoney(itemsValue)}</strong>
          <small>${itemsCount} ${itemsCount === 1 ? 'item' : 'items'}</small>
        </div>` : ''}
        <div class="hero-split-item">
          <span class="split-label">${icon('target', 14)} Watchlist</span>
          <strong>${portfolio.watchlist.length}</strong>
          <small>${portfolio.watchlist.filter((w) => w.at_target).length} at target</small>
        </div>
      </div>
      <div class="hero-spark" id="ov-spark"></div>
    </div>
  </section>`;

  const monthCard = `<section class="card month-card">
    <div class="card-top-row">
      <div>
        <div class="card-kicker">${icon('calendar', 15)} This month</div>
        <h2 class="card-title">${esc(monthLabel(c.current_month))}</h2>
      </div>
      <span class="badge badge-neutral">EUR</span>
    </div>
    <div class="savings-block">
      <div class="savings-number">${hasIncome ? `${fmtNum(savingsRate, 0)}%` : '—'}</div>
      <div class="savings-copy">
        <strong>Savings rate</strong>
        <span>${hasIncome ? `${fmtMoney(c.net_month)} kept from ${fmtMoney(c.income_month)} income` : 'Add income to see your savings rate'}</span>
      </div>
    </div>
    <div class="progress ${savingsTone}"><span style="width:${Math.max(0, Math.min(100, savingsRate)).toFixed(1)}%"></span></div>
    <div class="month-rows">
      <div class="month-row"><span><span class="dot teal"></span>Income</span><strong class="pos">+${fmtMoney(c.income_month)}</strong></div>
      <div class="month-row"><span><span class="dot rose"></span>Spending</span><strong class="neg">−${fmtMoney(c.expenses_month)}</strong></div>
      <div class="month-row month-row-total"><span>Net cash flow</span><strong class="${tone(c.net_month)}">${fmtSignedMoney(c.net_month)}</strong></div>
    </div>
    <div class="month-foot">
      <span>Last month: ${fmtSignedMoney(c.income_prev_month - c.expenses_prev_month)}</span>
      <a href="#/cash" class="text-link">Open cash flow ${icon('arrowRight', 13)}</a>
    </div>
  </section>`;

  const perfCard = `<section class="card chart-card span-2">
    <div class="card-head">
      <div>
        <div class="card-kicker">${icon('backtest', 15)} Portfolio performance</div>
        <h2 class="card-title">Current mix, last 12 months</h2>
      </div>
      <div class="card-actions">
        <a href="#/portfolio" class="btn btn-ghost btn-sm">Portfolio details ${icon('arrowRight', 14)}</a>
      </div>
    </div>
    <div class="metric-chips" id="ov-perf-chips">
      <span class="chip-skeleton"></span><span class="chip-skeleton"></span><span class="chip-skeleton"></span>
    </div>
    <div id="ov-perf-chart" class="chart-box">${skeletonBlock('256px', '14px')}</div>
    <p class="chart-note">Simulation of today's allocation, buy-and-hold, in EUR. <a href="#/backtest">Build your own backtest ${icon('arrowRight', 12)}</a></p>
  </section>`;

  const allocationCard = `<section class="card allocation-card">
    <div class="card-head">
      <div>
        <div class="card-kicker">${icon('pie', 15)} Allocation</div>
        <h2 class="card-title">Where your money sits</h2>
      </div>
    </div>
    ${p.positions === 0 ? emptyState('No holdings yet', 'Add your first position to see your allocation.', `<button type="button" class="btn btn-primary btn-sm" id="ov-empty-add">${icon('plus', 15)} Add holding</button>`, 'portfolio') : `
      <div class="allocation-donut-wrap">
        ${donutChart(portfolio.allocation, { size: 164, stroke: 18, centerValue: fmtCompactMoney(p.total_value, 1), centerLabel: 'portfolio', ariaLabel: 'Allocation by position' })}
      </div>
      ${allocationLegend(portfolio.allocation, { max: 5 })}
      <div class="alloc-foot">
        <div class="alloc-meta"><span>Asset classes</span><strong>${p.asset_class_count}</strong></div>
        <div class="alloc-meta"><span>Largest position</span><strong>${fmtPct(p.top_position_weight, 1, false)}</strong></div>
      </div>
    `}
  </section>`;

  const watchCard = `<section class="card span-2 watch-card">
    <div class="card-head">
      <div>
        <div class="card-kicker">${icon('star', 15)} Watchlist</div>
        <h2 class="card-title">Ideas on your radar</h2>
      </div>
      <div class="card-actions">
        <button type="button" class="btn btn-secondary btn-sm" id="ov-add-watch">${icon('plus', 14)} Add security</button>
        <a href="#/watchlist" class="btn btn-ghost btn-sm">Manage ${icon('arrowRight', 14)}</a>
      </div>
    </div>
    ${portfolio.watchlist.length === 0 ? emptyState('Your watchlist is empty', 'Add a security you want to follow. Set a target price to get a visual heads-up when it gets close.', `<button type="button" class="btn btn-primary btn-sm" id="ov-empty-watch">${icon('plus', 15)} Add to watchlist</button>`, 'star') : `<div class="watch-list">${portfolio.watchlist.slice(0, 5).map(watchlistRowCompact).join('')}</div>`}
  </section>`;

  const recent = cash.transactions.slice(0, 6);
  const activityCard = `<section class="card recent-card">
    <div class="card-head">
      <div>
        <div class="card-kicker">${icon('list', 15)} Recent activity</div>
        <h2 class="card-title">Latest cash movements</h2>
      </div>
      <a href="#/cash" class="btn btn-ghost btn-sm">All ${icon('arrowRight', 14)}</a>
    </div>
    ${recent.length === 0 ? `<div class="empty-inline">No transactions yet. <a href="#/cash" class="text-link">Add one in Cash flow</a>.</div>` : `<div class="activity-list">${recent.map(transactionRowCompact).join('')}</div>`}
  </section>`;

  const demoNote = demoLoaded
    ? `<div class="demo-note">${icon('info', 14)} <span>You are exploring with demo data. Edit or delete anything, or <a href="#/settings">manage your workspace</a>.</span></div>`
    : '';

  view.innerHTML = `<div class="page-enter">
    ${demoNote}
    <div class="overview-hero-grid">
      ${hero}
      ${monthCard}
    </div>
    <div class="overview-grid">
      ${perfCard}
      ${allocationCard}
      ${watchCard}
      ${activityCard}
    </div>
  </div>`;

  const bindAdd = (id) => {
    const btn = $(id);
    if (btn) btn.addEventListener('click', () => openHoldingModal({ onSaved: () => { invalidateData(); refreshCurrentPage(); } }));
  };
  bindAdd('#ov-add-holding');
  bindAdd('#ov-empty-add');
  const bindWatch = (id) => {
    const btn = $(id);
    if (btn) btn.addEventListener('click', () => openWatchModal({ onSaved: () => { invalidateData(); refreshCurrentPage(); } }));
  };
  bindWatch('#ov-add-watch');
  bindWatch('#ov-empty-watch');
  bindCopyButtons(view);

  // Load the 12-month performance chart after the main dashboard is visible.
  const perfToken = ++state.perf.token;
  API.get(`/api/portfolio/performance?range=1y${portfolioIdQuery('&')}`)
    .then((data) => {
      if (token !== state.renderToken || perfToken !== state.perf.token) return;
      state.perf.range = '1y';
      state.perf.data = data;
      state.perf.loading = false;
      state.perf.error = null;
      const chartEl = $('#ov-perf-chart');
      const chipsEl = $('#ov-perf-chips');
      const sparkEl = $('#ov-spark');
      if (!chartEl) return;
      if (!data.series || data.series.length === 0 || !data.metrics) {
        chartEl.innerHTML = `<div class="chart-empty">${esc(data.warnings?.[0] || 'Add holdings to see performance.')}</div>`;
        if (chipsEl) chipsEl.innerHTML = '';
        return;
      }
      const base = p.total_value;
      const points = data.series.map((pt) => ({ date: pt.date, value: pt.index * base }));
      mountLineChart(chartEl, [{ name: 'Current portfolio', color: '#8b5cf6', points }], {
        height: 262,
        formatValue: (v) => fmtCompactMoney(v, 1),
        formatTooltipValue: (v) => fmtMoney(v),
        ariaLabel: 'Simulated value of the current portfolio allocation over the last 12 months',
      });
      const m = data.metrics;
      if (chipsEl) {
        chipsEl.innerHTML = `
          <span class="metric-chip"><span class="chip-label">12M return</span><strong class="${tone(m.period_return_percent)}">${fmtPct(m.period_return_percent)}</strong></span>
          <span class="metric-chip"><span class="chip-label">Volatility</span><strong>${fmtPct(m.volatility_percent, 1, false)}</strong></span>
          <span class="metric-chip"><span class="chip-label">Max drawdown</span><strong class="neg">${fmtPct(m.max_drawdown_percent, 1, false)}</strong></span>
          <span class="metric-chip"><span class="chip-label">Sharpe</span><strong>${m.sharpe == null ? '—' : fmtNum(m.sharpe, 2)}</strong></span>`;
      }
      if (sparkEl) {
        sparkEl.innerHTML = `<div class="hero-spark-label">Simulated 12-month path</div>${miniSparkline(points.map((pt) => pt.value), '#2dd4bf', 260, 52)}`;
      }
    })
    .catch((err) => {
      if (token !== state.renderToken) return;
      const chartEl = $('#ov-perf-chart');
      if (chartEl) {
        chartEl.innerHTML = `<div class="chart-empty">${esc(err.message || 'Could not load performance history.')} <button type="button" class="text-link" id="ov-perf-retry">Try again</button></div>`;
        $('#ov-perf-retry')?.addEventListener('click', () => handleRoute());
      }
    });
}
/* ==========================================================================
   Stonx frontend — Research search and security detail
   ========================================================================== */

const RESEARCH_RANGES = ['1mo', '3mo', '6mo', '1y', '3y', '5y', '10y', 'max'];
const RESEARCH_RANGE_LABELS = { '1mo': '1M', '3mo': '3M', '6mo': '6M', '1y': '1Y', '3y': '3Y', '5y': '5Y', '10y': '10Y', 'max': 'Max' };
const RESEARCH_RANGE_MONTHS = { '1mo': 1, '3mo': 3, '6mo': 6, '1y': 12, '3y': 36, '5y': 60, '10y': 120, max: 0 };
const PF_RANGE_MONTHS = { '6mo': 6, '1y': 12, '3y': 36, '5y': 60 };

const RECENT_KEY = 'stonx.recent.v1';
const RECENT_MAX = 6;

function recentLoad() {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((x) => x && typeof x.isin === 'string' && x.isin)
      .slice(0, RECENT_MAX)
      .map((x) => ({
        isin: x.isin,
        name: String(x.name || x.isin),
        wkn: x.wkn ? String(x.wkn) : '',
        asset_type: x.asset_type ? String(x.asset_type) : '',
        exchange: x.exchange ? String(x.exchange) : '',
      }));
  } catch (e) {
    return [];
  }
}

function recentAdd(item) {
  if (!item || !item.isin) return;
  const entry = {
    isin: item.isin,
    name: item.name || item.isin,
    wkn: item.wkn || '',
    asset_type: item.asset_type || '',
    exchange: item.exchange || '',
  };
  const list = recentLoad().filter((x) => x.isin !== entry.isin);
  list.unshift(entry);
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, RECENT_MAX))); } catch (e) { /* ignore */ }
}

function recentCard(r) {
  const type = r.asset_type || '';
  const desc = r.exchange || type || 'Security';
  return `<a class="recent-item" href="#/asset/${encodeURIComponent(r.isin)}">
    <span class="recent-item-text">
      <span class="recent-item-name">${esc(r.name)}</span>
      <span class="recent-item-meta"><code>${esc(r.isin)}</code><span class="ra-meta-text"> · ${esc(desc)}</span></span>
    </span>
    ${type ? typeBadge(type) : ''}
  </a>`;
}

function researchLandingHtml() {
  const recent = recentLoad();
  const recentBody = recent.length
    ? `<div class="recent-list">${recent.map(recentCard).join('')}</div>
      <div class="recent-foot"><button type="button" class="btn btn-ghost btn-sm" id="recent-clear">${icon('trash', 14)} Clear recently viewed</button></div>`
    : `<div class="card recent-empty">
        <span class="recent-empty-icon">${icon('eye', 18)}</span>
        <div><strong>No securities yet</strong><span>Use the search in the top bar. Securities you open appear here for a quick return.</span></div>
      </div>`;
  return `<div class="research-landing">
    <details class="recent-collapse">
      <summary class="recent-summary">
        <span class="recent-summary-main">
          <span class="card-kicker">${icon('eye', 15)} Recently viewed</span>
        </span>
        <span class="recent-summary-meta">${recent.length ? `${recent.length} saved` : 'Empty'} ${icon('chevronDown', 15, 'recent-chevron')}</span>
      </summary>
      <div class="recent-body">${recentBody}</div>
    </details>
    <section class="research-assets-section">
      <div id="research-assets-panel">${skeletonBlock('44px', '12px')}<div style="height:10px"></div>${skeletonBlock('300px', '14px')}</div>
    </section>
    <section class="card pipeline-card pipeline-compact">
      <div class="pipeline-compact-row">
        <span class="pipeline-compact-title">${icon('layers', 13)} Public sources</span>
        <span class="pipeline-compact-flow">
          <span title="Finds the security by ISIN, WKN, or name and returns the primary identifiers."><b>Onvista</b> search</span>
          <span class="pipeline-arrow">→</span>
          <span title="Adds FIGI, security type, and exchange listings."><b>OpenFIGI</b> IDs</span>
          <span class="pipeline-arrow">→</span>
          <span title="Latest quote and daily adjusted closes."><b>Yahoo Finance</b> prices</span>
          <span class="pipeline-arrow">→</span>
          <span title="Holdings, asset list, asset mix, bond stats, sustainability, and yearly returns."><b>justETF / extraETF</b> funds</span>
          <span class="pipeline-arrow">→</span>
          <span title="Active mutual funds and ELTIFs by fund volume."><b>finanzfluss</b> active funds and ELTIFs</span>
          <span class="pipeline-arrow">→</span>
          <span title="Global stocks, commodities, and cryptocurrencies by market cap."><b>8MarketCap</b> world assets</span>
          <span class="pipeline-arrow">→</span>
          <span title="ECB reference rates for non-EUR conversions."><b>ECB</b> FX rates</span>
        </span>
      </div>
      <p class="pipeline-compact-note">No API keys. Data is cached locally. Not investment advice.</p>
    </section>
  </div>`;
}

function raUniqueValues(assets, key, { upper = false } = {}) {
  const values = new Set();
  for (const a of assets) {
    let value = a[key];
    if (value == null) continue;
    value = String(value).trim();
    if (!value) continue;
    values.add(upper ? value.toUpperCase() : value);
  }
  return [...values].sort((a, b) => a.localeCompare(b));
}

function raSortSummary(selected) {
  if (!selected.length) return 'None';
  if (selected.length === RA_SORT_CATEGORIES.length) return 'All categories';
  const labels = RA_SORT_CATEGORIES.filter((c) => selected.includes(c.key)).map((c) => c.label);
  return labels.length <= 2 ? labels.join(', ') : `${selected.length} categories`;
}

function raSortCategoriesIsDefault(selected) {
  const picked = Array.isArray(selected) ? selected : [];
  return picked.length === RA_DEFAULT_SORT_CATEGORIES.length && RA_DEFAULT_SORT_CATEGORIES.every((key) => picked.includes(key));
}

function raSortCategoriesPickerHtml() {
  const selected = state.research.assetFilters.sort_categories || [];
  const summary = raSortSummary(selected);
  const isDefault = raSortCategoriesIsDefault(selected);
  return `<div class="rfs-field">
    <div class="rfs-field-head">
      <span class="rfs-label">Sorting categories</span>
      <button type="button" class="rfs-clear rfs-reset" data-picker-reset="sort_categories" title="Reset sorting categories"${isDefault ? ' hidden' : ''}>Reset</button>
    </div>
    <details class="rfs-picker" id="ra-sort-cats-picker">
      <summary class="rfs-picker-btn" aria-label="Choose table columns" title="Columns shown in the table. Click a column header to sort."><span class="rfs-picker-value">${esc(summary)}</span>${icon('chevronDown', 13)}</summary>
      <div class="rfs-picker-list">
        ${RA_SORT_CATEGORIES.map((cat) => {
          const on = selected.includes(cat.key);
          return `<button type="button" class="rfs-option${on ? ' is-selected' : ''}" data-ra-sort-cat="${esc(cat.key)}" aria-pressed="${on}"><span class="rfs-option-mark" aria-hidden="true">${on ? icon('check', 12) : ''}</span><span class="rfs-option-text">${esc(cat.label)}</span></button>`;
        }).join('')}
      </div>
    </details>
  </div>`;
}

const TABLE_SORT_DEFAULTS = {
  'pf-compare': { col: 1, dir: 'desc' },
  'pf-holdings': { col: 7, dir: 'desc' },
  'an-positions': { col: 3, dir: 'desc' },
  'an-return': { col: 5, dir: 'desc' },
  'an-risk': { col: 3, dir: 'desc' },
  'bt-positions': { col: 1, dir: 'desc' },
};
const tableSortState = new Map();

function sortHeaderHtml(label, type = 'text', className = '') {
  const kind = type === 'num' ? 'num' : 'text';
  const cls = className ? ` class="${className}"` : '';
  return `<th${cls}><button type="button" class="sort-btn" data-sort-kind="${kind}" aria-label="Sort by ${esc(label)}" title="Sort by ${esc(label)}">${label}${icon('chevronDown', 12)}</button></th>`;
}

function numSortAttr(value) {
  if (value == null || value === '') return '';
  const n = Number(value);
  return Number.isFinite(n) ? ` data-sort-value="${n}"` : '';
}

function textSortAttr(value) {
  const s = value == null ? '' : String(value).trim();
  return s ? ` data-sort-value="${esc(s)}"` : '';
}

function applyTableSort(table, col, dir) {
  const tbody = table.tBodies[0];
  if (!tbody) return;
  const buttons = Array.from(table.querySelectorAll('thead .sort-btn[data-sort-kind]'));
  let kind = 'text';
  buttons.forEach((btn) => {
    const th = btn.closest('th');
    const on = Boolean(th) && th.cellIndex === col;
    if (on) kind = btn.dataset.sortKind === 'num' ? 'num' : 'text';
    btn.classList.toggle('is-active', on);
    btn.classList.toggle('is-asc', on && dir === 'asc');
    if (th) {
      if (on) th.setAttribute('aria-sort', dir === 'asc' ? 'ascending' : 'descending');
      else th.removeAttribute('aria-sort');
    }
  });
  const rows = Array.from(tbody.rows).map((tr, index) => {
    const cell = tr.cells[col];
    const raw = cell ? (cell.dataset.sortValue ?? (cell.textContent || '').trim()) : '';
    return { tr, index, raw };
  });
  const missing = (raw) => raw == null || raw === '';
  const sorted = rows.slice().sort((a, b) => {
    const am = missing(a.raw);
    const bm = missing(b.raw);
    if (am || bm) {
      if (am && bm) return a.index - b.index;
      return am ? 1 : -1;
    }
    let cmp;
    if (kind === 'num') {
      const av = Number(a.raw);
      const bv = Number(b.raw);
      const aBad = !Number.isFinite(av);
      const bBad = !Number.isFinite(bv);
      if (aBad || bBad) {
        if (aBad && bBad) return a.index - b.index;
        return aBad ? 1 : -1;
      }
      cmp = av - bv;
    } else {
      cmp = String(a.raw).localeCompare(String(b.raw), undefined, { numeric: true, sensitivity: 'base' });
    }
    if (cmp === 0) return a.index - b.index;
    return dir === 'asc' ? cmp : -cmp;
  });
  if (rows.length) tbody.append(...sorted.map((r) => r.tr));
}

function bindTableSort(root) {
  if (!root) return;
  Array.from(root.querySelectorAll('table[data-sort-table]')).forEach((table) => {
    if (table.dataset.sortBound === '1') return;
    const key = table.dataset.sortTable || '';
    const buttons = Array.from(table.querySelectorAll('thead .sort-btn[data-sort-kind]'));
    if (!buttons.length) return;
    table.dataset.sortBound = '1';
    const initial = tableSortState.get(key) || TABLE_SORT_DEFAULTS[key] || null;
    const apply = (col, dir) => {
      tableSortState.set(key, { col, dir });
      applyTableSort(table, col, dir);
    };
    if (initial) apply(initial.col, initial.dir);
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const th = btn.closest('th');
        if (!th) return;
        const col = th.cellIndex;
        const kind = btn.dataset.sortKind === 'num' ? 'num' : 'text';
        const prev = tableSortState.get(key);
        const dir = prev && prev.col === col ? (prev.dir === 'asc' ? 'desc' : 'asc') : (kind === 'num' ? 'desc' : 'asc');
        apply(col, dir);
      });
    });
  });
}

function raSortHeaderHtml(key, label, className = '') {
  const f = state.research.assetFilters;
  const enabled = Array.isArray(f.sort_categories) && f.sort_categories.includes(key);
  const cls = className ? ` class="${className}"` : '';
  if (!enabled) return `<th${cls}>${label}</th>`;
  const active = f.sort_key === key;
  const asc = f.sort_dir === 'asc';
  return `<th${cls}><button type="button" class="ra-sort-btn${active ? ' is-active' : ''}${active && asc ? ' is-asc' : ''}" data-ra-sort="${esc(key)}" aria-label="Sort by ${esc(label)}" title="Sort by ${esc(label)}">${label}${icon('chevronDown', 12)}</button></th>`;
}

function raPickerHtml(id, key, label, options, selected) {
  const picked = Array.isArray(selected) ? selected : [];
  const allLabel = (options[0] && options[0][0] === 'all' && options[0][1]) || 'All';
  const summary = picked.length
    ? picked.map((value) => (options.find(([optionValue]) => optionValue === value) || [value, value])[1]).join(', ')
    : allLabel;
  return `<div class="rfs-field">
    <div class="rfs-field-head">
      <span class="rfs-label">${esc(label)}</span>
      <button type="button" class="rfs-clear rfs-reset" data-picker-reset="${esc(key)}" title="Reset ${esc(label)}"${picked.length ? '' : ' hidden'}>Reset</button>
    </div>
    <details class="rfs-picker" id="${esc(id)}-picker" data-key="${esc(key)}">
      <summary class="rfs-picker-btn" aria-label="Filter by ${esc(label)}" title="${esc(summary)}"><span class="rfs-picker-value">${esc(summary)}</span>${icon('chevronDown', 13)}</summary>
      <div class="rfs-picker-list">
        ${options.map(([value, optionLabel]) => {
          const on = value === 'all' ? picked.length === 0 : picked.includes(value);
          return `<button type="button" class="rfs-option${on ? ' is-selected' : ''}" data-picker-value="${esc(value)}" aria-pressed="${on}"><span class="rfs-option-mark" aria-hidden="true">${on ? icon('check', 12) : ''}</span><span class="rfs-option-text">${esc(optionLabel)}</span></button>`;
        }).join('')}
      </div>
    </details>
  </div>`;
}

function raSliderHtml(id, label, min, max, step, value, display) {
  return `<label class="rfs-field rfs-slider">
    <span class="rfs-slider-head"><span class="rfs-label">${esc(label)}</span><span class="rfs-slider-value" id="${esc(id)}-value">${esc(display)}</span></span>
    <input id="${esc(id)}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${esc(label)}">
  </label>`;
}

function raCapLabel(value) {
  const v = Number(value);
  return v <= 0 ? 'Any' : `≥ ${fmtCompactMoney(v * 1e9, 1)}`;
}

function raTerLabel(value) {
  const v = Number(value);
  return v >= 5 ? 'Any' : `≤ ${fmtNum(v, 2)}%`;
}

function raReturnLabel(value) {
  const v = Number(value);
  return v <= -50 ? 'Any' : `≥ ${fmtNum(v, 0)}%`;
}

function raFoundedLabel(value) {
  const v = Number(value);
  return v <= 1950 ? 'Any' : `Since ${Number(v)}`;
}

function researchAssetFiltersHtml() {
  const f = state.research.assetFilters;
  const assets = state.research.assets || [];
  const currencies = raUniqueValues(assets, 'currency', { upper: true });
  const domiciles = raUniqueValues(assets, 'domicile', { upper: true });
  const providers = raUniqueValues(assets, 'provider');
  const withSelected = (values, selected) => {
    const missing = (selected || []).filter((value) => !values.includes(value));
    return missing.length ? [...values, ...missing] : values;
  };
  const asOptions = (values) => values.map((value) => [value, value]);
  const withAll = (items, allLabel) => [['all', allLabel], ...items];
  const capValue = f.cap_min === 'all' ? 0 : Number(f.cap_min);
  const terValue = f.ter_max === 'all' ? 5 : Number(f.ter_max);
  const returnValue = f.return_min === 'all' ? -50 : Number(f.return_min);
  const foundedValue = f.founded === 'all' ? 1950 : Number(f.founded);
  return `<aside class="research-filter-side" aria-label="Asset filters">
    <div class="rfs-head">
      <span class="rfs-title">${icon('list', 14)} Filters</span>
      <button type="button" class="rfs-clear" id="ra-clear-filters" title="Clear all filters and sorting settings">All</button>
    </div>
    <label class="rfs-field">
      <span class="rfs-label">Search</span>
      <input id="ra-filter-q" type="search" placeholder="Name, ISIN, ticker, provider…" value="${esc(f.q)}" spellcheck="false" autocomplete="off" aria-label="Search assets by name, ISIN, ticker, or provider">
    </label>
    ${raSortCategoriesPickerHtml()}
    ${raPickerHtml('ra-filter-class', 'asset_class', 'Asset class', withAll([['Equities', 'Equities (stocks)'], ['Bonds', 'Bonds'], ['Commodities', 'Commodities'], ['Crypto', 'Crypto'], ['Multi-asset', 'Multi-asset'], ['Money market', 'Money market'], ['Real estate', 'Real estate'], ['Alternatives', 'Alternatives'], ['Other', 'Other']], 'All asset classes'), f.asset_class)}
    ${raPickerHtml('ra-filter-type', 'asset_type', 'Product type', withAll([['ETF', 'ETF'], ['Active Fund', 'Active fund'], ['ELTIF', 'ELTIF'], ['ETC', 'ETC'], ['Stock Tracker', 'Stock Tracker'], ['Stock', 'Stock'], ['Commodity', 'Commodity'], ['Crypto', 'Crypto']], 'All products'), f.asset_type)}
    ${raPickerHtml('ra-filter-provider', 'provider', 'Provider', withAll(asOptions(withSelected(providers, f.provider)), 'All providers'), f.provider)}
    ${raPickerHtml('ra-filter-currency', 'currency', 'Currency', withAll(asOptions(withSelected(currencies, f.currency)), 'All currencies'), f.currency)}
    ${raPickerHtml('ra-filter-distribution', 'distribution', 'Distribution', withAll([['Accumulating', 'Accumulating'], ['Distributing', 'Distributing'], ['none', 'No data']], 'All distribution types'), f.distribution)}
    ${raPickerHtml('ra-filter-sustainability', 'sustainability', 'Sustainability', withAll([['ESG', 'ESG'], ['SRI', 'SRI'], ['Low Carbon', 'Low Carbon'], ['ex CW', 'ex CW'], ['none', 'No label']], 'All labels'), f.sustainability)}
    ${raPickerHtml('ra-filter-risk', 'risk', 'Risk indicator (SRI)', withAll([['1', '1 (low)'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6'], ['7', '7 (high)'], ['none', 'No data']], 'All risk levels'), f.risk)}
    ${raPickerHtml('ra-filter-domicile', 'domicile', 'Domicile', withAll(asOptions(withSelected(domiciles, f.domicile)), 'All countries'), f.domicile)}
    ${raSliderHtml('ra-filter-cap', 'Market cap at least', 0, 1000, 25, capValue, raCapLabel(capValue))}
    ${raSliderHtml('ra-filter-ter', 'TER up to', 0, 5, 0.05, terValue, raTerLabel(terValue))}
    ${raSliderHtml('ra-filter-return', '1Y return at least', -50, 100, 5, returnValue, raReturnLabel(returnValue))}
    ${raSliderHtml('ra-filter-founded', 'Founded', 1950, 2026, 1, foundedValue, raFoundedLabel(foundedValue))}
  </aside>`;
}

function raFilteredAssets() {
  const f = state.research.assetFilters;
  const assets = state.research.assets || [];
  const q = String(f.q || '').trim().toLowerCase();
  const filtered = assets.filter((a) => {
    if (q) {
      const hay = `${a.name || ''} ${a.isin || ''} ${a.symbol || ''} ${a.provider || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    const matches = (selected, actual) => {
      if (!Array.isArray(selected) || !selected.length) return true;
      return selected.includes(actual == null ? 'none' : String(actual));
    };
    if (!matches(f.asset_class, a.asset_class)) return false;
    if (!matches(f.asset_type, a.asset_type)) return false;
    if (!matches(f.currency, (a.currency || '').toUpperCase())) return false;
    if (!matches(f.distribution, a.distribution || 'none')) return false;
    if (!matches(f.sustainability, a.sustainability || 'none')) return false;
    if (!matches(f.risk, a.risk_sri == null ? 'none' : Number(a.risk_sri))) return false;
    if (!matches(f.domicile, (a.domicile || '').toUpperCase())) return false;
    if (!matches(f.provider, a.provider || '')) return false;
    if (f.cap_min !== 'all') {
      if (a.market_cap_eur == null || Number(a.market_cap_eur) < Number(f.cap_min) * 1000) return false;
    }
    if (f.ter_max !== 'all') {
      if (a.ter_percent == null || Number(a.ter_percent) > Number(f.ter_max)) return false;
    }
    if (f.return_min !== 'all') {
      if (a.return_1y_percent == null || Number(a.return_1y_percent) < Number(f.return_min)) return false;
    }
    if (f.founded !== 'all') {
      const year = Number(String(a.launch_date || '').slice(0, 4));
      if (!Number.isFinite(year) || year <= 0 || year < Number(f.founded)) return false;
    }
    return true;
  });
  const dir = f.sort_dir === 'asc' ? 1 : -1;
  const nameCmp = (a, b) => String(a.name || '').localeCompare(String(b.name || ''));
  const numCmp = (key, sortDir) => (a, b) => {
    const av = a[key];
    const bv = b[key];
    const aMissing = av == null || !Number.isFinite(Number(av));
    const bMissing = bv == null || !Number.isFinite(Number(bv));
    if (aMissing && bMissing) return nameCmp(a, b);
    if (aMissing) return 1;
    if (bMissing) return -1;
    const diff = (Number(av) - Number(bv)) * sortDir;
    return diff !== 0 ? diff : nameCmp(a, b);
  };
  const dateCmp = (sortDir) => (a, b) => {
    const av = a.launch_date || '';
    const bv = b.launch_date || '';
    if (!av && !bv) return nameCmp(a, b);
    if (!av) return 1;
    if (!bv) return -1;
    const diff = av.localeCompare(bv) * sortDir;
    return diff !== 0 ? diff : nameCmp(a, b);
  };
  const textCmp = (key, sortDir) => (a, b) => {
    const av = String(a[key] || '').trim();
    const bv = String(b[key] || '').trim();
    if (!av && !bv) return nameCmp(a, b);
    if (!av) return 1;
    if (!bv) return -1;
    const diff = av.localeCompare(bv) * sortDir;
    return diff !== 0 ? diff : nameCmp(a, b);
  };
  const sorters = {
    name: (a, b) => nameCmp(a, b) * dir,
    type: textCmp('asset_type', dir),
    cap: numCmp('market_cap_eur', dir),
    inception: dateCmp(dir),
    ter: numCmp('ter_percent', dir),
    return: numCmp('return_1y_percent', dir),
    currency: textCmp('currency', dir),
    provider: textCmp('provider', dir),
    distribution: textCmp('distribution', dir),
    risk: numCmp('risk_sri', dir),
    domicile: textCmp('domicile', dir),
    tracking: numCmp('tracking_difference_percent', dir),
    sustainability: textCmp('sustainability', dir),
  };
  const sorter = sorters[f.sort_key] || sorters.cap;
  return filtered.slice().sort(sorter);
}

const WATCH_ALIAS_KEY = 'stonx.research.watchaliases.v1';

function watchAliasLoad() {
  try {
    const raw = JSON.parse(localStorage.getItem(WATCH_ALIAS_KEY) || '{}');
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch (e) {
    return {};
  }
}

function watchAliasSave(map) {
  try { localStorage.setItem(WATCH_ALIAS_KEY, JSON.stringify(map)); } catch (e) { /* ignore */ }
}

function normalizeWatchName(value) {
  return String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function watchNameMatches(assetName, itemName) {
  const a = normalizeWatchName(assetName).split(' ').filter(Boolean);
  const b = normalizeWatchName(itemName).split(' ').filter(Boolean);
  if (!a.length || !b.length) return false;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short.every((t) => long.includes(t));
}

function researchWatchFor(key) {
  const k = String(key || '').toUpperCase();
  if (!k) return null;
  const items = state.research.watchItems || [];
  const direct = items.find((w) => String(w.isin || '').toUpperCase() === k);
  if (direct) return direct;
  // A saved alias links a research key to the key the server stores for it.
  const alias = String((state.research.watchAliases || {})[k] || '').toUpperCase();
  if (alias) {
    const aliased = items.find((w) => String(w.isin || '').toUpperCase() === alias);
    if (aliased) return aliased;
  }
  const asset = (state.research.assets || []).find((a) => String(a.isin || a.symbol || '').toUpperCase() === k);
  if (!asset) return null;
  // 8MarketCap uses short symbols (GOLD, BTC) that resolve to a different key
  // in the commodity and crypto catalogs (GC=F, BTC-USD). Match those too.
  const assetType = String(asset.asset_type || '').toLowerCase();
  const name = normalizeWatchName(asset.name);
  const symbol = String(asset.symbol || '').toUpperCase();
  return items.find((w) => {
    const wi = String(w.isin || '').toUpperCase();
    const ws = String(w.symbol || '').toUpperCase();
    if (symbol && ws === symbol) return true;
    if (wi && wi.startsWith(`${k}-`)) return true;
    if (assetType && String(w.asset_type || '').toLowerCase() === assetType) {
      if (name && normalizeWatchName(w.name) === name) return true;
      if (name && watchNameMatches(asset.name, w.name)) return true;
    }
    return false;
  }) || null;
}

function syncResearchWatchButtons(root = document) {
  root.querySelectorAll('[data-ra-watch]').forEach((btn) => {
    const watched = Boolean(researchWatchFor(btn.dataset.raWatch));
    const name = btn.dataset.raWatchName || btn.dataset.raWatch || '';
    btn.classList.toggle('is-watched', watched);
    btn.setAttribute('aria-pressed', String(watched));
    btn.setAttribute('aria-label', watched ? `Remove ${name} from watchlist` : `Add ${name} to watchlist`);
    btn.setAttribute('title', watched ? 'Remove from watchlist' : 'Add to watchlist');
  });
}

async function toggleResearchWatch(btn) {
  const key = btn.dataset.raWatch || '';
  const name = btn.dataset.raWatchName || key;
  if (!key || btn.dataset.busy === '1') return;
  const current = researchWatchFor(key);
  btn.dataset.busy = '1';
  btn.disabled = true;
  try {
    if (current) {
      await API.delete(`/api/watchlist/${current.id}`);
      state.research.watchItems = (state.research.watchItems || []).filter((w) => w.id !== current.id);
      toast(`${name} was removed from your watchlist.`, 'success');
    } else {
      const res = await API.post('/api/watchlist', { key });
      const item = res && res.item ? res.item : null;
      if (item) {
        const itemIsin = String(item.isin || '').toUpperCase();
        if (itemIsin && itemIsin !== key.toUpperCase()) {
          state.research.watchAliases = { ...(state.research.watchAliases || {}), [key.toUpperCase()]: itemIsin };
          watchAliasSave(state.research.watchAliases);
        }
        const list = (state.research.watchItems || []).filter((w) => w.id !== item.id && String(w.isin || '').toUpperCase() !== itemIsin);
        list.push(item);
        state.research.watchItems = list;
      } else {
        const items = await API.get('/api/watchlist');
        state.research.watchItems = Array.isArray(items) ? items : [];
      }
      toast(`${name} was added to your watchlist.`, 'success');
    }
    invalidateData();
    syncResearchWatchButtons();
  } catch (err) {
    toast(err.message || 'Could not update your watchlist.', 'error');
  } finally {
    delete btn.dataset.busy;
    btn.disabled = false;
  }
}

async function refreshResearchWatchlist(root, token) {
  try {
    const items = await API.get('/api/watchlist');
    if (token !== state.renderToken) return;
    state.research.watchItems = Array.isArray(items) ? items : [];
    syncResearchWatchButtons(root || document);
  } catch (err) {
    // Keep the current watchlist state if the request fails.
  }
}

function researchAssetRow(a, categories = RA_SORT_CATEGORIES) {
  const cap = a.market_cap_eur != null && Number.isFinite(Number(a.market_cap_eur))
    ? fmtCompactMoney(Number(a.market_cap_eur) * 1e6, 1)
    : '—';
  const ter = a.ter_percent != null && Number.isFinite(Number(a.ter_percent)) ? `${fmtNum(a.ter_percent, 2)}%` : '—';
  const ret = a.return_1y_percent != null && Number.isFinite(Number(a.return_1y_percent))
    ? `<span class="${tone(a.return_1y_percent)}">${fmtPct(a.return_1y_percent, 1)}</span>`
    : '—';
  const sustain = a.sustainability ? `<span class="sustain-pill">${esc(a.sustainability)}</span>` : '—';
  const tracking = a.tracking_difference_percent != null && Number.isFinite(Number(a.tracking_difference_percent))
    ? fmtPct(a.tracking_difference_percent, 2)
    : '—';
  const inCompare = compareHas(a.isin);
  // Stock rows use the ISIN when it is known. Commodities, crypto, and indexes
  // have no ISIN, so their symbol stays the key.
  const code = a.isin || a.symbol;
  const watchKey = a.isin || a.symbol || '';
  const watched = Boolean(researchWatchFor(watchKey));
  const watchLabel = watched ? `Remove ${a.name} from watchlist` : `Add ${a.name} to watchlist`;
  const watchBtn = watchKey
    ? `<button type="button" class="ra-watch-btn${watched ? ' is-watched' : ''}" data-ra-watch="${esc(watchKey)}" data-ra-watch-name="${esc(a.name)}" aria-pressed="${watched}" aria-label="${esc(watchLabel)}" title="${watched ? 'Remove from watchlist' : 'Add to watchlist'}">${icon('star', 14)}</button>`
    : '';
  const href = watchKey ? `#/asset/${encodeURIComponent(watchKey)}` : '#/research';
  const linkTitle = '';
  const meta = [];
  if (a.provider) meta.push(a.provider);
  if (a.distribution) meta.push(a.distribution);
  const metaTitle = [code, ...meta].filter(Boolean).join(' · ');
  const metaText = meta.length ? ` · ${meta.join(' · ')}` : '';
  const trackingBits = [];
  if (a.index_name) trackingBits.push(`Index: ${a.index_name}`);
  if (a.tracking_difference_percent != null && Number.isFinite(Number(a.tracking_difference_percent))) {
    trackingBits.push(`Tracking diff: ${fmtPct(a.tracking_difference_percent, 2)}`);
  }
  const trackingText = trackingBits.join(' · ');
  const cell = (key) => {
    switch (key) {
      case 'name':
        return `<td class="ra-asset">
          <div class="ra-asset-flex">
            <input type="checkbox" class="ra-compare-check" data-ra-compare="${esc(a.isin)}" data-ra-compare-name="${esc(a.name)}" data-ra-compare-type="${esc(a.asset_type)}" ${inCompare ? 'checked' : ''} aria-label="Add ${esc(a.name)} to comparison list" title="Add to comparison list">
            <div class="ra-asset-text">
              <a class="ra-name" href="${href}"${linkTitle}>${esc(a.name)}</a>
              <div class="ra-meta" title="${esc(metaTitle)}"><span class="ra-code"><code>${esc(code)}</code>${copyBtnHtml(code, 'ISIN')}</span>${metaText ? `<span class="ra-meta-text">${esc(metaText)}</span>` : ''}</div>
              ${trackingText ? `<div class="ra-index" title="${esc(trackingText)}">${esc(trackingText)}</div>` : ''}
            </div>
            ${watchBtn}
          </div>
        </td>`;
      case 'type':
        return `<td><div class="ra-type">${typeBadge(a.asset_type)}<span class="ra-class">${esc(a.asset_class)}</span></div></td>`;
      case 'cap':
        return `<td class="num ra-num">${cap}</td>`;
      case 'inception':
        return `<td class="ra-nowrap">${a.launch_date ? esc(fmtDate(a.launch_date)) : '—'}</td>`;
      case 'ter':
        return `<td class="num ra-num">${ter}</td>`;
      case 'return':
        return `<td class="num ra-num">${ret}</td>`;
      case 'currency':
        return `<td>${esc(a.currency || '—')}</td>`;
      case 'provider':
        return `<td>${esc(a.provider || '—')}</td>`;
      case 'distribution':
        return `<td>${esc(a.distribution || '—')}</td>`;
      case 'risk':
        return `<td class="num ra-num">${a.risk_sri != null && Number.isFinite(Number(a.risk_sri)) ? esc(String(a.risk_sri)) : '—'}</td>`;
      case 'domicile':
        return `<td>${esc(a.domicile || '—')}</td>`;
      case 'tracking':
        return `<td class="num ra-num">${tracking}</td>`;
      case 'sustainability':
        return `<td>${sustain}</td>`;
      default:
        return '';
    }
  };
  return `<tr>${categories.map((cat) => cell(cat.key)).join('')}</tr>`;
}

function raPagerHtml(page, totalPages) {
  if (totalPages <= 1) return '';
  const pages = new Set([1, totalPages, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (page >= totalPages - 2) [totalPages - 3, totalPages - 2, totalPages - 1].forEach((p) => pages.add(p));
  const list = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const btn = (p, label, opts = {}) => `<button type="button" class="ra-page-btn${opts.active ? ' is-active' : ''}" data-ra-page="${p}" ${opts.disabled ? 'disabled' : ''} ${opts.active ? 'aria-current="page"' : ''}>${label}</button>`;
  let html = `<div class="ra-pager">${btn(page - 1, `${icon('arrowLeft', 13)}<span>Prev</span>`, { disabled: page <= 1 })}`;
  let last = 0;
  for (const p of list) {
    if (p - last > 1) html += `<span class="ra-ellipsis">…</span>`;
    html += btn(p, String(p), { active: p === page });
    last = p;
  }
  html += `${btn(page + 1, `<span>Next</span>${icon('arrowRight', 13)}`, { disabled: page >= totalPages })}</div>`;
  return html;
}

function renderResearchAssetsTable(root) {
  const body = $('#research-assets-body', root);
  if (!body) return;
  const f = state.research.assetFilters;
  const enabledCats = RA_SORT_CATEGORIES.filter((cat) => Array.isArray(f.sort_categories) && f.sort_categories.includes(cat.key));
  const filtered = raFilteredAssets();
  const total = (state.research.assets || []).length;
  const pageSize = RESEARCH_ASSET_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(Math.max(1, state.research.assetPage || 1), totalPages);
  state.research.assetPage = page;
  const start = (page - 1) * pageSize;
  const shown = filtered.slice(start, start + pageSize);
  const hasChanges = Object.keys(RESEARCH_ASSET_FILTER_DEFAULTS).some((key) => {
    const value = state.research.assetFilters[key];
    const def = RESEARCH_ASSET_FILTER_DEFAULTS[key];
    if (key === 'q') return String(value || '').trim() !== '';
    if (Array.isArray(value)) {
      if (Array.isArray(def)) return value.length !== def.length || value.some((v) => !def.includes(v));
      return value.length > 0;
    }
    return value !== def;
  });
  const clearBtn = $('#ra-clear-filters', root);
  if (clearBtn) clearBtn.disabled = !hasChanges;
  const countEl = $('#research-assets-count', root);
  if (countEl) countEl.textContent = `${fmtNum(filtered.length, 0)} of ${fmtNum(total, 0)} assets`;
  if (!filtered.length) {
    const q = String(state.research.assetFilters.q || '').trim();
    body.innerHTML = `<div class="empty-inline">${q ? `No assets in the list match “${esc(q)}”. Try a shorter name, an ISIN, or a ticker.` : 'No assets match these filters.'}</div>`;
    return;
  }
  if (!enabledCats.length) {
    body.innerHTML = `<div class="empty-inline">Select at least one sorting category to show columns.</div>`;
    return;
  }
  body.innerHTML = `<div class="table-wrap research-assets-wrap">
    <table class="data-table compact-table research-assets-table">
      <thead><tr>
        ${enabledCats.map((cat) => raSortHeaderHtml(cat.key, cat.label, cat.num ? 'num' : '')).join('')}
      </tr></thead>
      <tbody>${shown.map((a) => researchAssetRow(a, enabledCats)).join('')}</tbody>
    </table>
  </div>
  <div class="research-assets-foot">
    <span class="muted small">Showing ${fmtNum(start + 1, 0)}–${fmtNum(start + shown.length, 0)} of ${fmtNum(filtered.length, 0)} · Page ${fmtNum(page, 0)} of ${fmtNum(totalPages, 0)}</span>
    ${raPagerHtml(page, totalPages)}
  </div>`;
  bindCopyButtons(body);
  body.querySelectorAll('[data-ra-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.raSort;
      const cat = RA_SORT_CATEGORIES.find((c) => c.key === key);
      if (!cat) return;
      const f = state.research.assetFilters;
      if (f.sort_key === key) {
        f.sort_dir = f.sort_dir === 'asc' ? 'desc' : 'asc';
      } else {
        f.sort_key = key;
        f.sort_dir = cat.dir;
      }
      state.research.assetPage = 1;
      renderResearchAssetsTable(root);
    });
  });
  body.querySelectorAll('[data-ra-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = Number(btn.dataset.raPage);
      if (!Number.isFinite(next) || next < 1 || next > totalPages || next === state.research.assetPage) return;
      state.research.assetPage = next;
      renderResearchAssetsTable(root);
      const card = $('.research-assets-section', root);
      if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}

function renderResearchAssetsPanel(root) {
  const panel = $('#research-assets-panel', root);
  if (!panel) return;
  panel.innerHTML = `<div class="research-assets-layout">
    ${researchAssetFiltersHtml()}
    <div class="research-assets-main">
      <div class="research-assets-toolbar">
        <span class="tx-count" id="research-assets-count"></span>
        <div class="research-toolbar-right">
          <span class="source-note">extraETF · finanzfluss · 8MarketCap · cached 24 h</span>
        </div>
      </div>
      <div id="research-assets-body"></div>
    </div>
  </div>`;
  const resetPage = () => { state.research.assetPage = 1; };
  panel.querySelectorAll('[data-ra-sort-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.raSortCat;
      const f = state.research.assetFilters;
      const current = Array.isArray(f.sort_categories) ? f.sort_categories : [];
      const next = current.includes(key) ? current.filter((k) => k !== key) : [...current, key];
      f.sort_categories = next;
      // If the active sort column was switched off, fall back to the first enabled one.
      if (!next.includes(f.sort_key)) {
        const fallback = RA_SORT_CATEGORIES.find((c) => next.includes(c.key));
        if (fallback) {
          f.sort_key = fallback.key;
          f.sort_dir = fallback.dir;
        }
      }
      const on = next.includes(key);
      btn.classList.toggle('is-selected', on);
      btn.setAttribute('aria-pressed', String(on));
      const mark = btn.querySelector('.rfs-option-mark');
      if (mark) mark.innerHTML = on ? icon('check', 12) : '';
      const picker = btn.closest('.rfs-picker');
      const summary = raSortSummary(next);
      const valueEl = picker?.querySelector('.rfs-picker-value');
      if (valueEl) valueEl.textContent = summary;
      const summaryEl = picker?.querySelector('.rfs-picker-btn');
      if (summaryEl) summaryEl.title = summary;
      const resetBtn = btn.closest('.rfs-field')?.querySelector('[data-picker-reset]');
      if (resetBtn) resetBtn.hidden = raSortCategoriesIsDefault(next);
      resetPage();
      renderResearchAssetsTable(root);
    });
  });
  panel.querySelectorAll('[data-picker-reset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.pickerReset;
      const f = state.research.assetFilters;
      if (key === 'sort_categories') {
        f.sort_categories = [...RA_DEFAULT_SORT_CATEGORIES];
        if (!f.sort_categories.includes(f.sort_key)) {
          f.sort_key = RESEARCH_ASSET_FILTER_DEFAULTS.sort_key;
          f.sort_dir = RESEARCH_ASSET_FILTER_DEFAULTS.sort_dir;
        }
        const picker = panel.querySelector('#ra-sort-cats-picker');
        if (picker) {
          picker.querySelectorAll('[data-ra-sort-cat]').forEach((option) => {
            const on = f.sort_categories.includes(option.dataset.raSortCat);
            option.classList.toggle('is-selected', on);
            option.setAttribute('aria-pressed', String(on));
            const mark = option.querySelector('.rfs-option-mark');
            if (mark) mark.innerHTML = on ? icon('check', 12) : '';
          });
          const summary = raSortSummary(f.sort_categories);
          const valueEl = picker.querySelector('.rfs-picker-value');
          if (valueEl) valueEl.textContent = summary;
          const summaryEl = picker.querySelector('.rfs-picker-btn');
          if (summaryEl) summaryEl.title = summary;
        }
      } else {
        f[key] = [];
        const picker = btn.closest('.rfs-field')?.querySelector('.rfs-picker');
        if (picker) {
          picker.querySelectorAll('.rfs-option[data-picker-value]').forEach((other) => {
            const on = other.dataset.pickerValue === 'all';
            other.classList.toggle('is-selected', on);
            other.setAttribute('aria-pressed', String(on));
            const mark = other.querySelector('.rfs-option-mark');
            if (mark) mark.innerHTML = on ? icon('check', 12) : '';
          });
          const allOption = picker.querySelector('.rfs-option[data-picker-value="all"]');
          const allLabel = allOption?.querySelector('.rfs-option-text')?.textContent || 'All';
          const valueEl = picker.querySelector('.rfs-picker-value');
          if (valueEl) valueEl.textContent = allLabel;
          const summaryEl = picker.querySelector('.rfs-picker-btn');
          if (summaryEl) summaryEl.title = allLabel;
        }
      }
      btn.hidden = true;
      resetPage();
      renderResearchAssetsTable(root);
    });
  });
  panel.querySelectorAll('.rfs-picker').forEach((picker) => {
    picker.addEventListener('toggle', () => {
      if (!picker.open) return;
      panel.querySelectorAll('.rfs-picker[open]').forEach((other) => {
        if (other !== picker) other.open = false;
      });
      const selected = picker.querySelector('.rfs-option.is-selected');
      if (selected) selected.scrollIntoView({ block: 'nearest' });
    });
    // The sorting-categories picker has its own toggle handler above.
    if (!picker.dataset.key) return;
    picker.querySelectorAll('.rfs-option[data-picker-value]').forEach((option) => {
      option.addEventListener('click', () => {
        const key = picker.dataset.key;
        const value = option.dataset.pickerValue;
        const current = state.research.assetFilters[key];
        const selectedValues = Array.isArray(current) ? current : [];
        let next;
        if (value === 'all') next = [];
        else if (selectedValues.includes(value)) next = selectedValues.filter((v) => v !== value);
        else next = [...selectedValues, value];
        state.research.assetFilters[key] = next;
        const resetBtn = picker.closest('.rfs-field')?.querySelector('[data-picker-reset]');
        if (resetBtn) resetBtn.hidden = next.length === 0;
        const allOption = picker.querySelector('.rfs-option[data-picker-value="all"]');
        const allLabel = allOption?.querySelector('.rfs-option-text')?.textContent || 'All';
        const optionButtons = [...picker.querySelectorAll('.rfs-option[data-picker-value]')];
        optionButtons.forEach((other) => {
          const v = other.dataset.pickerValue;
          const on = v === 'all' ? next.length === 0 : next.includes(v);
          other.classList.toggle('is-selected', on);
          other.setAttribute('aria-pressed', String(on));
          const mark = other.querySelector('.rfs-option-mark');
          if (mark) mark.innerHTML = on ? icon('check', 12) : '';
        });
        const summary = next.length
          ? next.map((v) => {
              const match = optionButtons.find((other) => other.dataset.pickerValue === v);
              return match?.querySelector('.rfs-option-text')?.textContent || v;
            }).join(', ')
          : allLabel;
        const valueEl = picker.querySelector('.rfs-picker-value');
        if (valueEl) valueEl.textContent = summary;
        const summaryEl = picker.querySelector('.rfs-picker-btn');
        if (summaryEl) summaryEl.title = summary;
        resetPage();
        renderResearchAssetsTable(root);
      });
    });
  });
  const bindRange = (id, key, format, normalize) => {
    const el = $(id, panel);
    if (!el) return;
    const valueEl = $(`${id}-value`, panel);
    el.addEventListener('input', () => {
      const value = normalize(el.value);
      state.research.assetFilters[key] = value;
      if (valueEl) valueEl.textContent = format(el.value);
      resetPage();
      renderResearchAssetsTable(root);
    });
  };
  bindRange('#ra-filter-cap', 'cap_min', raCapLabel, (v) => (Number(v) <= 0 ? 'all' : v));
  bindRange('#ra-filter-ter', 'ter_max', raTerLabel, (v) => (Number(v) >= 5 ? 'all' : v));
  bindRange('#ra-filter-return', 'return_min', raReturnLabel, (v) => (Number(v) <= -50 ? 'all' : v));
  bindRange('#ra-filter-founded', 'founded', raFoundedLabel, (v) => (Number(v) <= 1950 ? 'all' : v));
  const searchEl = $('#ra-filter-q', panel);
  if (searchEl) {
    searchEl.addEventListener('input', () => {
      state.research.assetFilters.q = searchEl.value;
      resetPage();
      renderResearchAssetsTable(root);
    });
  }
  $('#ra-clear-filters', panel)?.addEventListener('click', () => {
    state.research.assetFilters = raDefaultAssetFilters();
    resetPage();
    renderResearchAssetsPanel(root);
  });
  renderResearchAssetsTable(root);
}

async function loadResearchAssets(root, token, force = false) {
  const panel = $('#research-assets-panel', root);
  if (!panel) return;
  if (state.research.assets && !force) {
    renderResearchAssetsPanel(root);
    refreshResearchWatchlist(root, token);
    return;
  }
  const loadToken = ++state.research.assetsToken;
  try {
    const [data, watchRes] = await Promise.all([
      API.get('/api/research/assets'),
      API.get('/api/watchlist').catch(() => null),
    ]);
    if (loadToken !== state.research.assetsToken || token !== state.renderToken) return;
    state.research.assets = Array.isArray(data.assets) ? data.assets : [];
    if (Array.isArray(watchRes)) state.research.watchItems = watchRes;
    state.research.assetsError = null;
    renderResearchAssetsPanel(root);
  } catch (err) {
    if (loadToken !== state.research.assetsToken || token !== state.renderToken) return;
    state.research.assetsError = err.message || 'Could not load the asset list.';
    panel.innerHTML = errorState(state.research.assetsError, { title: 'Asset list unavailable', retryId: 'ra-retry' });
    $('#ra-retry', panel)?.addEventListener('click', () => loadResearchAssets(root, token, true));
  }
}

function showResearchLanding(resultsRoot, token) {
  if (!resultsRoot) return;
  resultsRoot.innerHTML = researchLandingHtml();
  $('#recent-clear', resultsRoot)?.addEventListener('click', () => {
    try { localStorage.removeItem(RECENT_KEY); } catch (e) { /* ignore */ }
    showResearchLanding(resultsRoot, token);
  });
  loadResearchAssets(resultsRoot, token);
}

const FUND_BAR_COLORS = ['#8b5cf6', '#2dd4bf', '#fbbf24', '#fb7185', '#60a5fa', '#a3e635', '#f97316', '#e879f9', '#38bdf8', '#facc15'];

function fundBarRows(rows, options = {}) {
  // "Other" is a catch-all bucket and always goes to the bottom of the list.
  const items = (rows || [])
    .filter((r) => Number(r.weight_percent) > 0)
    .slice()
    .sort((a, b) => (ltIsMuted(a.name) ? 1 : 0) - (ltIsMuted(b.name) ? 1 : 0));
  if (!items.length) return '<div class="empty-inline">No data available.</div>';
  const max = options.relative
    ? Math.max(...items.map((r) => Number(r.weight_percent)), 0.0001)
    : 100;
  const listClass = options.columns === 2 ? 'fund-bar-list fund-bar-cols-2' : 'fund-bar-list';
  return `<div class="${listClass}">${items.map((r, i) => {
    const weight = Number(r.weight_percent);
    const width = Math.max(1.5, Math.min(100, (weight / max) * 100));
    const color = r.color || FUND_BAR_COLORS[i % FUND_BAR_COLORS.length];
    return `<div class="fund-bar-row">
      <div class="fund-bar-head">
        <span class="fund-bar-name" title="${esc(r.name)}">${esc(r.name)}</span>
        <strong class="fund-bar-pct">${fmtNum(weight, 2)}%</strong>
      </div>
      <div class="fund-bar-track"><span style="width:${width.toFixed(1)}%;background:${color}"></span></div>
    </div>`;
  }).join('')}</div>`;
}

function fundHoldingsHtml(holdings) {
  const items = (holdings || []).filter((h) => Number(h.weight_percent) > 0);
  if (!items.length) return '';
  const max = Math.max(...items.map((h) => Number(h.weight_percent)), 0.0001);
  return `<div class="fund-holding-list">${items.map((h, i) => {
    const weight = Number(h.weight_percent);
    const width = Math.max(2, Math.min(100, (weight / max) * 100));
    const name = h.isin
      ? `<a class="fund-holding-name" href="#/asset/${encodeURIComponent(h.isin)}">${esc(h.name)}</a>`
      : `<span class="fund-holding-name">${esc(h.name)}</span>`;
    const meta = [];
    if (h.isin) meta.push(`<span class="fund-holding-id"><code>${esc(h.isin)}</code>${copyBtnHtml(h.isin, 'ISIN')}</span>`);
    if (h.symbol) meta.push(`<span>${esc(h.symbol)}</span>`);
    return `<div class="fund-holding-row">
      <span class="fund-rank">${i + 1}</span>
      <div class="fund-holding-main">
        ${name}
        ${meta.length ? `<div class="fund-holding-meta">${meta.join('<span class="fund-meta-sep">·</span>')}</div>` : ''}
      </div>
      <div class="fund-holding-weight">
        <strong>${fmtNum(weight, 2)}%</strong>
        <span class="fund-weight-track"><span style="width:${width.toFixed(1)}%"></span></span>
      </div>
    </div>`;
  }).join('')}</div>`;
}

function fmtOptionalDate(value) {
  const text = String(value || '').trim();
  if (!text) return '';
  const formatted = fmtDate(text);
  return formatted === '—' ? esc(text) : formatted;
}

function fundBasicsHtml(comp) {
  if (!comp) return '';
  const items = [];
  if (comp.distribution_policy) {
    const raw = String(comp.distribution_policy).trim();
    const label = /acc|thesaur/i.test(raw) ? 'Accumulating' : /dist|dividend|aussch/i.test(raw) ? 'Distributing' : raw;
    items.push(['Distribution', esc(label)]);
  }
  if (comp.ter_percent != null && Number.isFinite(Number(comp.ter_percent))) {
    items.push(['Total expense ratio', `${fmtNum(comp.ter_percent, 2)}% p.a.`]);
  }
  if (comp.replication) items.push(['Replication', esc(comp.replication)]);
  if (comp.fund_size != null && Number.isFinite(Number(comp.fund_size))) {
    const size = Number(comp.fund_size);
    const cur = esc(comp.fund_size_currency || 'EUR');
    const sizeText = Math.abs(size) >= 1000
      ? `${fmtNum(size / 1000, 2)} bn ${cur}`
      : `${fmtNum(size, 0)} m ${cur}`;
    items.push(['Fund volume', sizeText]);
  }
  if (comp.launch_date) items.push(['Inception date', fmtOptionalDate(comp.launch_date)]);
  if (comp.index_name) items.push(['Index', esc(comp.index_name)]);
  const tdCurrency = comp.tracking_difference_currency ? ` (${comp.tracking_difference_currency})` : '';
  if (comp.tracking_difference_percent != null && Number.isFinite(Number(comp.tracking_difference_percent))) {
    items.push(['Tracking difference (avg/yr)', esc(`${fmtPct(comp.tracking_difference_percent, 2)}${tdCurrency}`)]);
  }
  if (comp.tracking_difference_1y_percent != null && Number.isFinite(Number(comp.tracking_difference_1y_percent))) {
    items.push(['Tracking difference (1Y)', esc(`${fmtPct(comp.tracking_difference_1y_percent, 2)}${tdCurrency}`)]);
  }
  if (comp.fund_currency) items.push(['Fund currency', esc(comp.fund_currency)]);
  if (comp.domicile) items.push(['Domicile', esc(comp.domicile)]);
  if (!items.length) return '';
  const footer = [comp.source ? `Basics via ${comp.source}` : '', comp.as_of ? `holdings as of ${fmtOptionalDate(comp.as_of)}` : ''].filter(Boolean).join(' · ');
  return `<div class="asset-extras-block">
    <div class="extras-heading">
      <div>
        <div class="eyebrow">Fund basics</div>
        <h2 class="extras-title">Key fund data</h2>
      </div>
    </div>
    <section class="card fund-basics-card">
      <div class="fund-basics-grid">
        ${items.map(([label, value]) => `<div class="fund-basics-item"><span>${esc(label)}</span><strong>${value}</strong></div>`).join('')}
      </div>
      ${footer ? `<p class="table-note">${icon('info', 14)} ${esc(footer)}.</p>` : ''}
    </section>
  </div>`;
}

function fundCompositionHtml(comp) {
  if (!comp) return '';
  const holdings = (comp.holdings || []).filter((h) => Number(h.weight_percent) > 0);
  const countries = (comp.countries || []).filter((c) => Number(c.weight_percent) > 0);
  const sectors = (comp.sectors || []).filter((s) => Number(s.weight_percent) > 0);
  if (!holdings.length && !countries.length && !sectors.length) return '';

  const pills = [];
  if (comp.as_of) pills.push(`<span class="meta-pill">${icon('calendar', 13)} As of ${esc(fmtDate(comp.as_of))}</span>`);
  if (comp.holdings_count != null) pills.push(`<span class="meta-pill">${icon('layers', 13)} ${fmtNum(comp.holdings_count, 0)} holdings</span>`);
  if (comp.top_weight_percent != null) pills.push(`<span class="meta-pill">${icon('pie', 13)} Top ${holdings.length || '10'} = ${fmtNum(comp.top_weight_percent, 2)}%</span>`);
  if (comp.source) pills.push(`<span class="meta-pill">${icon('check', 13)} ${esc(comp.source)}</span>`);

  const sideCards = [
    countries.length ? `<section class="card fund-card">
      <div class="card-head">
        <div><div class="card-kicker">${icon('globe', 15)} Countries</div><h2 class="card-title">Country weights</h2></div>
        <span class="fund-card-tag">${countries.length} shown</span>
      </div>
      ${countryMapHtml(countries, { ariaLabel: 'Country weights map' })}
      ${fundBarRows(countries)}
    </section>` : '',
    sectors.length ? `<section class="card fund-card">
      <div class="card-head">
        <div><div class="card-kicker">${icon('pie', 15)} Sectors</div><h2 class="card-title">Sector weights</h2></div>
        <span class="fund-card-tag">${sectors.length} shown</span>
      </div>
      ${fundBarRows(sectors)}
    </section>` : '',
  ].filter(Boolean).join('');

  const familyLine = [comp.fund_family, comp.legal_type].filter(Boolean).join(' · ');
  const holdingsCard = holdings.length ? `<section class="card fund-card fund-holdings-card">
    <div class="card-head">
      <div><div class="card-kicker">${icon('list', 15)} Positions</div><h2 class="card-title">Largest holdings</h2></div>
      <span class="fund-card-tag">${comp.holdings_count && comp.holdings_count > holdings.length ? `Top ${holdings.length} of ${fmtNum(comp.holdings_count, 0)}` : `${holdings.length} shown`}</span>
    </div>
    ${fundHoldingsHtml(holdings)}
    <p class="table-note">${icon('info', 14)} ${esc(familyLine || 'Weights are a share of the fund portfolio')}${comp.source ? ` · Data via ${esc(comp.source)}` : ''}.${comp.holdings_count && comp.holdings_count > holdings.length ? ' Only the largest positions are published by the source.' : ''}</p>
  </section>` : '';

  const layoutClass = holdingsCard && sideCards ? 'fund-grid' : 'fund-grid fund-grid-single';
  return `<div class="asset-extras-block">
    <div class="extras-heading">
      <div>
        <div class="eyebrow">Fund portfolio</div>
        <h2 class="extras-title">What this fund holds</h2>
      </div>
      <div class="extras-pills">${pills.join('')}</div>
    </div>
    <div class="${layoutClass}">
      ${holdingsCard}
      ${sideCards ? `<div class="fund-side">${sideCards}</div>` : ''}
    </div>
  </div>`;
}

function fundAnalyticsHtml(comp) {
  if (!comp) return '';
  const allocation = (comp.asset_allocation || []).filter((a) => Number(a.weight_percent) > 0);
  const bond = comp.bond_stats || null;
  const bondExposure = (bond?.bond_exposure || []).filter((b) => Number(b.weight_percent) > 0);
  const creditRatings = (bond?.credit_ratings || []).filter((r) => Number(r.weight_percent) > 0);
  const maturityBuckets = (bond?.maturity_buckets || []).filter((m) => Number(m.weight_percent) > 0);
  const annualReturns = (comp.annual_returns || []);
  const yearlyReturns = (comp.yearly_returns || []);
  const trackingYearly = (comp.tracking_difference_yearly || []);
  const hasBond = bond && (bondExposure.length || creditRatings.length || maturityBuckets.length || bond.effective_duration != null || bond.yield_to_maturity != null || bond.bond_type || bond.credit_quality);
  if (!allocation.length && !hasBond && !annualReturns.length && !yearlyReturns.length && !trackingYearly.length) return '';

  const pills = [];
  const asOf = bond?.as_of || comp.as_of;
  if (asOf) pills.push(`<span class="meta-pill">${icon('calendar', 13)} As of ${esc(fmtDate(asOf))}</span>`);
  const source = comp.analytics_source || bond?.source;
  if (source) pills.push(`<span class="meta-pill">${icon('check', 13)} ${esc(source)}</span>`);

  const allocationCard = allocation.length ? `<section class="card fund-card">
    <div class="card-head">
      <div><div class="card-kicker">${icon('pie', 15)} Asset mix</div><h2 class="card-title">Stocks, bonds, cash</h2></div>
    </div>
    ${fundBarRows(allocation)}
    ${bondExposure.length ? `<div class="fund-subblock">
      <div class="fund-subblock-title">Bond types</div>
      ${fundBarRows(bondExposure)}
    </div>` : ''}
  </section>` : '';

  const bondFacts = [];
  const pushPct = (label, value) => {
    if (value != null && Number.isFinite(Number(value))) bondFacts.push([label, `${fmtNum(value, 2)}%`]);
  };
  const pushNum = (label, value, suffix = '') => {
    if (value != null && Number.isFinite(Number(value))) bondFacts.push([label, `${fmtNum(value, 2)}${suffix}`]);
  };
  if (hasBond) {
    pushPct('Yield to maturity', bond.yield_to_maturity);
    pushPct('Current yield', bond.current_yield);
    pushNum('Effective duration', bond.effective_duration, ' years');
    pushNum('Effective maturity', bond.effective_maturity, ' years');
    pushPct('Average coupon', bond.average_coupon);
  }
  const categoryChips = hasBond ? [bond.bond_type, bond.credit_quality, bond.maturity_category].filter(Boolean).map((t) => `<span class="meta-pill">${esc(t)}</span>`).join('') : '';
  const bondCard = hasBond ? `<section class="card fund-card">
    <div class="card-head">
      <div><div class="card-kicker">${icon('shieldCheck', 15)} Bond stats</div><h2 class="card-title">Duration, credit, yield</h2></div>
    </div>
    ${categoryChips ? `<div class="bond-category-row">${categoryChips}</div>` : ''}
    ${bondFacts.length ? `<div class="fund-basics-grid bond-facts-grid">${bondFacts.map(([label, value]) => `<div class="fund-basics-item"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('')}</div>` : ''}
    ${creditRatings.length ? `<div class="fund-subblock">
      <div class="fund-subblock-title">Credit rating</div>
      ${fundBarRows(creditRatings)}
    </div>` : ''}
    ${maturityBuckets.length ? `<div class="fund-subblock">
      <div class="fund-subblock-title">Maturity</div>
      ${fundBarRows(maturityBuckets)}
    </div>` : ''}
  </section>` : '';

  const annualHtml = annualReturns.length ? `<div class="fund-subblock">
    <div class="fund-subblock-title">Annualised returns</div>
    <div class="return-rows">${annualReturns.map((r) => `<div class="return-row"><span>${esc(r.label)}</span><strong class="${tone(r.fund_percent)}">${fmtPct(r.fund_percent, 2)}</strong></div>`).join('')}</div>
  </div>` : '';
  const maxYear = Math.max(...yearlyReturns.map((r) => Math.abs(Number(r.weight_percent) || 0)), 0.01);
  const yearlyHtml = yearlyReturns.length ? `<div class="fund-subblock">
    <div class="fund-subblock-title">Calendar-year returns (EUR)</div>
    <div class="year-return-list">${yearlyReturns.map((r) => {
      const v = Number(r.weight_percent) || 0;
      const width = Math.max(2, Math.min(100, (Math.abs(v) / maxYear) * 100));
      return `<div class="year-return-row"><span class="year-return-year">${esc(r.name)}</span><span class="year-return-track"><span class="year-return-fill ${tone(v)}" style="width:${width.toFixed(1)}%"></span></span><strong class="year-return-val ${tone(v)}">${fmtPct(v, 1)}</strong></div>`;
    }).join('')}</div>
  </div>` : '';
  const tdYearlyHtml = trackingYearly.length ? `<div class="fund-subblock">
    <div class="fund-subblock-title">Tracking difference per year${comp.tracking_difference_currency ? ` (${esc(comp.tracking_difference_currency)})` : ''}</div>
    <div class="return-rows">${trackingYearly.map((r) => `<div class="return-row"><span>${esc(r.name)}</span><strong class="${tone(r.weight_percent)}">${fmtPct(r.weight_percent, 2)}</strong></div>`).join('')}</div>
  </div>` : '';
  const returnsCard = annualHtml || yearlyHtml || tdYearlyHtml ? `<section class="card fund-card">
    <div class="card-head">
      <div><div class="card-kicker">${icon('backtest', 15)} Returns</div><h2 class="card-title">Return per year</h2></div>
    </div>
    ${annualHtml}${yearlyHtml}${tdYearlyHtml}
  </section>` : '';

  return `<div class="asset-extras-block">
    <div class="extras-heading">
      <div>
        <div class="eyebrow">Fund analytics</div>
        <h2 class="extras-title">Allocation, bonds &amp; returns</h2>
      </div>
      <div class="extras-pills">${pills.join('')}</div>
    </div>
    <div class="fund-analytics-grid">
      ${allocationCard}
      ${bondCard}
      ${returnsCard}
    </div>
  </div>`;
}

function stockYearlyReturnsHtml(returns) {
  const list = (returns || []).filter((r) => r && r.name);
  if (!list.length) return '';
  const maxYear = Math.max(...list.map((r) => Math.abs(Number(r.weight_percent) || 0)), 0.01);
  return `<div class="asset-extras-block">
    <div class="extras-heading">
      <div>
        <div class="eyebrow">Returns</div>
        <h2 class="extras-title">Return per year</h2>
      </div>
      <div class="extras-pills"><span class="meta-pill">${icon('check', 13)} Yahoo Finance</span></div>
    </div>
    <section class="card fund-card">
      <div class="card-head">
        <div><div class="card-kicker">${icon('backtest', 15)} Calendar years</div><h2 class="card-title">Calendar-year returns (EUR)</h2></div>
      </div>
      <div class="year-return-list">${list.map((r) => {
        const v = Number(r.weight_percent) || 0;
        const width = Math.max(2, Math.min(100, (Math.abs(v) / maxYear) * 100));
        return `<div class="year-return-row"><span class="year-return-year">${esc(r.name)}</span><span class="year-return-track"><span class="year-return-fill ${tone(v)}" style="width:${width.toFixed(1)}%"></span></span><strong class="year-return-val ${tone(v)}">${fmtPct(v, 1)}</strong></div>`;
      }).join('')}</div>
      <p class="table-note">${icon('info', 14)} Adjusted close at the end of each calendar year against the end of the previous year, converted to EUR with ECB reference rates. Dividends and splits are reflected in the adjusted series. The current year runs to today.</p>
    </section>
  </div>`;
}

function stockKeyFiguresHtml(kf) {
  if (!kf) return '';
  const items = [];
  const cur = kf.currency || '';
  const pushRatio = (label, value) => {
    if (value != null && Number.isFinite(Number(value))) items.push([label, esc(fmtNum(value, 2))]);
  };
  const pushPct = (label, value) => {
    if (value != null && Number.isFinite(Number(value))) items.push([label, esc(fmtPct(value, 2, false))]);
  };
  pushRatio('P/E ratio (KGV)', kf.pe_ratio);
  pushRatio('PEG ratio', kf.peg_ratio);
  pushPct('Dividend yield', kf.dividend_yield_percent);
  if (kf.dividend_rate != null && Number.isFinite(Number(kf.dividend_rate))) {
    items.push(['Dividend per share', esc(`${fmtNum(kf.dividend_rate, 2)}${cur ? ` ${cur}` : ''}`)]);
  }
  if (kf.ex_dividend_date) items.push(['Ex-dividend date', esc(fmtDate(kf.ex_dividend_date))]);
  pushPct('Payout ratio', kf.payout_ratio_percent);
  pushRatio('Price/cash flow (KCV)', kf.price_to_cashflow);
  if (kf.operating_cashflow != null && Number.isFinite(Number(kf.operating_cashflow))) {
    items.push(['Operating cash flow (TTM)', esc(fmtCompactCurrency(kf.operating_cashflow, cur, 2))]);
  }
  if (kf.free_cashflow != null && Number.isFinite(Number(kf.free_cashflow))) {
    items.push(['Free cash flow (TTM)', esc(fmtCompactCurrency(kf.free_cashflow, cur, 2))]);
  }
  if (!items.length) return '';
  const pills = kf.source ? `<span class="meta-pill">${icon('check', 13)} ${esc(kf.source)}</span>` : '';
  return `<div class="asset-extras-block">
    <div class="extras-heading">
      <div>
        <div class="eyebrow">Valuation</div>
        <h2 class="extras-title">Key figures for the company</h2>
      </div>
      <div class="extras-pills">${pills}</div>
    </div>
    <section class="card fund-basics-card">
      <div class="fund-basics-grid">
        ${items.map(([label, value]) => `<div class="fund-basics-item"><span>${esc(label)}</span><strong>${value}</strong></div>`).join('')}
      </div>
      <p class="table-note">${icon('info', 14)} KGV is the share price divided by earnings per share over the last twelve months. PEG adds expected earnings growth. KCV is market value divided by operating cash flow. Dividend yield is the yearly dividend per share as a share of the price. Cash flow figures are trailing twelve months in ${esc(cur || 'the reporting currency')}.</p>
    </section>
  </div>`;
}

function stockFinancialsHtml(fin) {
  if (!fin || !Array.isArray(fin.years) || !fin.years.length) return '';
  const income = fin.income || [];
  const balance = fin.balance || [];
  const cashflow = fin.cashflow || [];
  if (!income.length && !balance.length && !cashflow.length) return '';
  const cur = fin.currency || '';
  const periodEnds = fin.period_ends || [];
  // Newest fiscal year first.
  const order = fin.years.map((_, i) => i).reverse();
  const headYears = order.map((i) => `<th class="num"${periodEnds[i] ? ` title="Fiscal year ends ${esc(fmtDate(periodEnds[i]))}"` : ''}>${fmtNum(fin.years[i], 0)}</th>`).join('');
  const cell = (v) => (v == null || !Number.isFinite(Number(v)) ? '—' : fmtCompactCurrency(v, cur, 2));
  const table = (label, rows) => `<div class="table-wrap fin-table-wrap"><table class="data-table compact-table fin-table">
      <thead><tr><th class="fin-label-col">${esc(label)}${cur ? ` in ${esc(cur)}` : ''}</th>${headYears}</tr></thead>
      <tbody>${rows.map((r) => {
        const vals = r.values || [];
        return `<tr${r.emphasis ? ' class="fin-emphasis"' : ''}><td class="fin-label-col">${esc(r.label)}</td>${order.map((i) => {
          const v = vals[i];
          const neg = v != null && Number(v) < 0;
          return `<td class="num${neg ? ' neg' : ''}">${cell(v)}</td>`;
        }).join('')}</tr>`;
      }).join('')}</tbody>
    </table></div>`;
  const pills = [];
  if (fin.source) pills.push(`<span class="meta-pill">${icon('check', 13)} ${esc(fin.source)}</span>`);
  if (periodEnds.length) pills.push(`<span class="meta-pill">${icon('calendar', 13)} Fiscal year ends ${esc(fmtDate(periodEnds[periodEnds.length - 1]))}</span>`);
  return `<div class="asset-extras-block">
    <div class="extras-heading">
      <div>
        <div class="eyebrow">Company finances</div>
        <h2 class="extras-title">Profit &amp; loss and balance sheet</h2>
      </div>
      <div class="extras-pills">${pills.join('')}</div>
    </div>
    <div class="stock-fin-grid">
      <section class="card fund-card">
        <div class="card-head">
          <div><div class="card-kicker">${icon('list', 15)} Profit &amp; loss</div><h2 class="card-title">Income statement</h2></div>
        </div>
        ${income.length ? table('Profit & loss', income) : '<div class="empty-inline">No income statement data is available.</div>'}
      </section>
      <section class="card fund-card">
        <div class="card-head">
          <div><div class="card-kicker">${icon('layers', 15)} Balance sheet</div><h2 class="card-title">Assets, debt, and equity</h2></div>
        </div>
        ${balance.length ? table('Balance sheet', balance) : '<div class="empty-inline">No balance sheet data is available.</div>'}
      </section>
      ${cashflow.length ? `<section class="card fund-card">
        <div class="card-head">
          <div><div class="card-kicker">${icon('backtest', 15)} Cash flow</div><h2 class="card-title">Cash from operations</h2></div>
        </div>
        ${table('Cash flow', cashflow)}
      </section>` : ''}
    </div>
    <p class="table-note">${icon('info', 14)} Annual figures in ${esc(cur || 'the reporting currency')} from Yahoo Finance. Total liabilities are total assets minus shareholders' equity. Capital expenditure, dividends paid, and share buybacks are shown as negative amounts when cash goes out. A fiscal year can end in a month other than December. Values are rounded to two decimals in compact form.</p>
  </div>`;
}

function fundSustainabilityHtml(comp) {
  const s = comp && comp.sustainability ? comp.sustainability : null;
  if (!s) return '';
  const items = [];
  const label = s.label ? s.label : 'No sustainability label';
  if (s.label || s.sfdr_article || s.risk_indicator != null) items.push(['Sustainability label', esc(label)]);
  if (s.sfdr_article) {
    const raw = String(s.sfdr_article).trim();
    const article = /^\d+$/.test(raw) ? `Article ${raw}` : raw;
    items.push(['SFDR article', esc(article)]);
  }
  if (s.risk_indicator != null && Number.isFinite(Number(s.risk_indicator))) {
    items.push(['Risk indicator (SRI)', `${fmtNum(s.risk_indicator, 0)} / 7`]);
  }
  if (!items.length) return '';
  const pills = s.source ? `<div class="extras-pills"><span class="meta-pill">${icon('check', 13)} ${esc(s.source)}</span></div>` : '';
  return `<div class="asset-extras-block">
    <div class="extras-heading">
      <div>
        <div class="eyebrow">Sustainability</div>
        <h2 class="extras-title">ESG and risk profile</h2>
      </div>
      ${pills}
    </div>
    <section class="card fund-basics-card">
      <div class="fund-basics-grid">
        ${items.map(([labelText, value]) => `<div class="fund-basics-item"><span>${esc(labelText)}</span><strong>${value}</strong></div>`).join('')}
      </div>
      <p class="table-note">${icon('info', 14)} ESG, SRI, and Low Carbon are extraETF sustainability labels. SFDR is the EU sustainability disclosure class. The risk indicator runs from 1 (low) to 7 (high).</p>
    </section>
  </div>`;
}

function ownershipHtml(own) {
  if (!own) return '';
  const holders = (own.holders || []).filter((h) => Number(h.percent_held) > 0);
  const insiders = own.insiders_percent != null ? Number(own.insiders_percent) : null;
  const institutions = own.institutions_percent != null ? Number(own.institutions_percent) : null;
  const hasBreakdown = insiders != null && institutions != null;
  const other = hasBreakdown ? Math.max(0, 100 - insiders - institutions) : null;
  if (!hasBreakdown && !holders.length) return '';

  const slices = [];
  if (hasBreakdown) {
    if (insiders > 0) slices.push({ label: 'Insiders', value: insiders, weight: insiders, color: '#fbbf24' });
    if (institutions > 0) slices.push({ label: 'Institutions', value: institutions, weight: institutions, color: '#8b5cf6' });
    if (other > 0.01) slices.push({ label: 'Other holders', value: other, weight: other, color: '#2dd4bf' });
  }
  const legend = hasBreakdown
    ? `<div class="ownership-legend">${slices.map((s) => `<div class="legend-row"><span class="legend-dot" style="background:${s.color}"></span><span class="legend-label">${esc(s.label)}</span><span class="legend-pct">${fmtNum(s.weight, 2)}%</span></div>`).join('')}</div>`
    : '';
  const donut = hasBreakdown && slices.length
    ? `<div class="ownership-donut">${donutChart(slices, { size: 164, stroke: 18, centerValue: `${fmtNum(institutions, 1)}%`, centerLabel: 'institutions', ariaLabel: 'Shareholder ownership split' })}</div>`
    : '';
  const stats = [];
  if (insiders != null) stats.push(`<div class="ownership-stat"><span>Insiders</span><strong>${fmtNum(insiders, 2)}%</strong></div>`);
  if (institutions != null) stats.push(`<div class="ownership-stat"><span>Institutions</span><strong>${fmtNum(institutions, 2)}%</strong></div>`);
  if (own.institutions_float_percent != null) stats.push(`<div class="ownership-stat"><span>Institutional float</span><strong>${fmtNum(own.institutions_float_percent, 2)}%</strong></div>`);
  if (own.institutions_count != null) stats.push(`<div class="ownership-stat"><span>Institutions tracked</span><strong>${fmtNum(own.institutions_count, 0)}</strong></div>`);

  const summaryCard = hasBreakdown ? `<section class="card ownership-summary-card">
    <div class="card-head">
      <div><div class="card-kicker">${icon('pie', 15)} Ownership split</div><h2 class="card-title">Who owns the shares</h2></div>
    </div>
    <div class="ownership-summary">
      ${donut}
      <div class="ownership-summary-main">
        ${legend}
        <p class="ownership-note">${icon('info', 14)} Insiders are company officers and directors. Institutions are funds, banks, and other filers. Other holders are the remaining shares.</p>
      </div>
    </div>
    ${stats.length ? `<div class="ownership-stats">${stats.join('')}</div>` : ''}
  </section>` : '';

  let holdersCard = '';
  if (holders.length) {
    const max = Math.max(...holders.map((h) => Number(h.percent_held)), 0.0001);
    holdersCard = `<section class="card ownership-holders-card">
      <div class="card-head">
        <div><div class="card-kicker">${icon('users', 15)} Major holders</div><h2 class="card-title">Top institutional holders</h2></div>
      </div>
      <div class="fund-holding-list">
        ${holders.map((h, i) => {
          const pct = Number(h.percent_held);
          const width = Math.max(2, Math.min(100, (pct / max) * 100));
          const meta = [];
          if (h.shares != null) meta.push(`${fmtCompactNumber(h.shares)} shares`);
          if (h.value != null) meta.push(`${fmtCompactCurrency(h.value, own.currency)} held`);
          if (h.change_percent != null) meta.push(`${fmtPct(h.change_percent, 2)} vs prior filing`);
          return `<div class="fund-holding-row owner-row">
            <span class="fund-rank">${i + 1}</span>
            <div class="fund-holding-main">
              <span class="fund-holding-name">${esc(h.name)}</span>
              ${meta.length ? `<div class="fund-holding-meta">${esc(meta.join(' · '))}</div>` : ''}
            </div>
            <div class="fund-holding-weight">
              <strong>${fmtNum(pct, 2)}%</strong>
              <span class="fund-weight-track"><span style="width:${width.toFixed(1)}%"></span></span>
            </div>
          </div>`;
        }).join('')}
      </div>
    </section>`;
  } else if (hasBreakdown) {
    holdersCard = `<section class="card ownership-holders-card ownership-holders-empty">
      <div class="card-kicker">${icon('users', 15)} Major holders</div>
      <h2 class="card-title">Top institutional holders</h2>
      <p class="ownership-note">${icon('info', 14)} Individual institutional holder filings are not available for this listing. The ownership split is still shown from Yahoo Finance.</p>
    </section>`;
  }

  const pills = [];
  if (own.as_of) pills.push(`<span class="meta-pill">${icon('calendar', 13)} As of ${esc(fmtDate(own.as_of))}</span>`);
  if (own.source) pills.push(`<span class="meta-pill">${icon('check', 13)} ${esc(own.source)}</span>`);
  const layoutClass = summaryCard && holdersCard ? '' : ' ownership-grid-single';
  return `<div class="asset-extras-block">
    <div class="extras-heading">
      <div>
        <div class="eyebrow">Shareholders</div>
        <h2 class="extras-title">Who owns it</h2>
      </div>
      <div class="extras-pills">${pills.join('')}</div>
    </div>
    <div class="ownership-grid${layoutClass}">
      ${summaryCard}
      ${holdersCard}
    </div>
  </div>`;
}

async function renderResearch(view, query, token) {
  const initialQuery = (query.q || '').trim();
  state.research.query = initialQuery;
  state.research.results = null;
  state.research.error = null;
  state.research.loading = false;
  // A lookup from the top bar searches the whole asset list, so start from
  // the default filters and apply the query to the list search.
  if (initialQuery) state.research.assetFilters = raDefaultAssetFilters();
  state.research.assetFilters.q = initialQuery;
  state.research.assetPage = 1;

  view.innerHTML = `<div class="page-enter"><div id="research-results" class="research-results"></div></div>`;
  showResearchLanding($('#research-results'), token);
}

// ---------------------------------------------------------------------------
// Security detail
// ---------------------------------------------------------------------------

function nativeMoney(value, currency) {
  return `${fmtNum(value, 2)} ${esc(currency || '')}`.trim();
}

function factRow(label, valueHtml) {
  return `<div class="fact-row"><span class="fact-label">${esc(label)}</span><span class="fact-value">${valueHtml}</span></div>`;
}

function assetPriceHtml(detail) {
  const q = detail.quote;
  if (!q) {
    return `<div class="asset-price-empty">${icon('alert', 22)}<strong>Price unavailable</strong><span>Master data is available, but no live quote could be loaded.</span></div>`;
  }
  const isForeign = q.currency && q.currency !== 'EUR';
  return `<div class="asset-price-top">
      <div class="asset-price">${fmtNum(q.price, 2)} <span class="price-cur">${esc(q.currency)}</span></div>
      <div class="asset-price-change">
        ${deltaChip(q.change)} ${q.change_percent != null ? deltaChip(q.change_percent, { percent: true }) : ''}
        <span class="muted">today</span>
      </div>
    </div>
    ${isForeign && q.price_eur != null ? `<div class="asset-price-eur">≈ ${fmtMoney(q.price_eur)} <span class="muted">at ECB rate ${fmtNum(q.fx_rate, 4)}</span></div>` : ''}
    <div class="asset-price-meta">
      ${q.exchange ? `${esc(q.exchange)}` : 'Market'}${q.market_time ? ` · ${fmtDateTime(q.market_time)}` : ''}${q.stale ? ' · cached quote' : ''}
      ${q.symbol ? ` · <code>${esc(q.symbol)}</code>` : ''}
    </div>`;
}

async function renderAsset(view, key, token) {
  const cleanKey = (key || '').trim();
  view.innerHTML = `<div class="page-enter">
    <div class="crumb-row"><a href="#/research" class="crumb-link">${icon('arrowLeft', 14)} Research</a><span class="crumb-sep">/</span><span class="crumb-current">Loading security…</span></div>
    ${skeletonBlock('240px', '22px')}
    <div class="asset-layout" style="margin-top:20px">
      ${skeletonBlock('440px', '20px')}
      ${skeletonBlock('440px', '20px')}
    </div>
  </div>`;

  if (!cleanKey) {
    view.innerHTML = `<div class="page-enter">${errorState('No ISIN or WKN was provided.', { title: 'Security not specified' })}<div style="text-align:center;margin-top:16px"><a class="btn btn-primary" href="#/research">${icon('research', 16)} Back to research</a></div></div>`;
    return;
  }

  let detail;
  let watchItems = [];
  try {
    const [detailRes, watchRes] = await Promise.all([
      API.get(`/api/instruments/${encodeURIComponent(cleanKey)}`),
      API.get('/api/watchlist').catch(() => []),
    ]);
    detail = detailRes;
    watchItems = Array.isArray(watchRes) ? watchRes : [];
  } catch (err) {
    if (token !== state.renderToken) return;
    view.innerHTML = `<div class="page-enter">
      <div class="crumb-row"><a href="#/research" class="crumb-link">${icon('arrowLeft', 14)} Research</a><span class="crumb-sep">/</span><span class="crumb-current">${esc(cleanKey)}</span></div>
      ${errorState(err.message, { title: 'Could not load this security', retryId: 'asset-retry' })}
      <div style="text-align:center;margin-top:16px"><a class="btn btn-secondary" href="#/research">${icon('research', 16)} Search another security</a></div>
    </div>`;
    $('#asset-retry')?.addEventListener('click', () => renderAsset(view, cleanKey, token));
    return;
  }
  if (token !== state.renderToken) return;

  const inst = detail.instrument;
  const quote = detail.quote;
  const history = detail.history;
  recentAdd({
    isin: inst.isin,
    name: inst.name,
    wkn: inst.wkn,
    asset_type: inst.asset_type,
    exchange: inst.exchange || quote?.exchange || '',
  });
  const existingWatch = watchItems.find((w) => w.isin === inst.isin) || null;
  const currency = (quote && quote.currency) || history?.currency || inst.currency || 'EUR';
  state.research.detail = detail;
  state.research.detailKey = cleanKey;
  state.research.range = '1y';
  state.research.history = history;

  const rangePos = quote && quote.fifty_two_week_low != null && quote.fifty_two_week_high != null && quote.fifty_two_week_high > quote.fifty_two_week_low
    ? Math.min(100, Math.max(0, ((quote.price - quote.fifty_two_week_low) / (quote.fifty_two_week_high - quote.fifty_two_week_low)) * 100))
    : null;

  const facts = [];
  if (quote) {
    facts.push(factRow('Previous close', quote.previous_close != null ? nativeMoney(quote.previous_close, quote.currency) : '—'));
    facts.push(factRow('Day range', quote.day_low != null && quote.day_high != null ? `${fmtNum(quote.day_low, 2)} – ${fmtNum(quote.day_high, 2)}` : '—'));
    facts.push(factRow('52-week range', quote.fifty_two_week_low != null && quote.fifty_two_week_high != null ? `${fmtNum(quote.fifty_two_week_low, 2)} – ${fmtNum(quote.fifty_two_week_high, 2)}` : '—'));
  }
  facts.push(factRow('Currency', esc(currency)));
  facts.push(factRow('Exchange', esc(inst.exchange || quote?.exchange || '—')));
  facts.push(factRow('Asset type', typeBadge(inst.asset_type)));
  facts.push(factRow('FIGI', inst.figi ? `<code>${esc(inst.figi)}</code>` : '—'));
  facts.push(factRow('Listings', inst.listings_count != null ? `${fmtNum(inst.listings_count, 0)} tracked listings` : '—'));
  facts.push(factRow('Market sector', esc(inst.market_sector || '—')));

  const warningsHtml = detail.warnings && detail.warnings.length
    ? `<div class="warning-list">${detail.warnings.map((w) => `<div class="warning-item">${icon('alert', 15)}<span>${esc(w)}</span></div>`).join('')}</div>`
    : '';

  const providerHtml = (inst.providers || []).map((p) => `<span class="provider-chip">${icon('check', 12)} ${esc(p)}</span>`).join('');

  view.innerHTML = `<div class="page-enter">
    <div class="crumb-row">
      <a href="#/research" class="crumb-link">${icon('arrowLeft', 14)} Research</a><span class="crumb-sep">/</span><span class="crumb-current">${esc(inst.name)}</span>
    </div>

    <section class="card asset-hero">
      <div class="asset-hero-orb"></div>
      <div class="asset-hero-main">
        <div class="asset-badges">
          ${typeBadge(inst.asset_type)}
          ${quote?.stale ? `<span class="badge badge-amber">Cached price</span>` : ''}
          <span class="badge badge-neutral">${esc(inst.exchange || 'Market data')}</span>
        </div>
        <h1>${esc(inst.name)}</h1>
        <div class="asset-ids">${idChips(inst, { ticker: true })}</div>
        <div class="asset-actions">
          <button type="button" class="btn btn-primary" id="asset-add-holding">${icon('plus', 16)} Add to portfolio</button>
          <button type="button" class="btn btn-secondary" id="asset-add-watch">${icon(existingWatch ? 'check' : 'star', 16)} ${existingWatch ? 'Edit watchlist entry' : 'Add to watchlist'}</button>
          ${compareToggleBtn({ isin: inst.isin, name: inst.name, wkn: inst.wkn, asset_type: inst.asset_type }, { idle: 'Add to comparison', active: 'In comparison' })}
        </div>
      </div>
      <div class="asset-price-block">${assetPriceHtml(detail)}</div>
    </section>
    ${warningsHtml}

    <div class="asset-layout">
      <section class="card chart-card">
        <div class="card-head">
          <div>
            <div class="card-kicker">${icon('backtest', 15)} Price history</div>
            <h2 class="card-title">Adjusted close</h2>
          </div>
          <div class="range-tabs" id="asset-ranges" role="tablist" aria-label="Chart time range">
            ${RESEARCH_RANGES.map((r) => `<button type="button" class="range-tab ${r === '1y' ? 'active' : ''}" data-range="${r}" role="tab" aria-selected="${r === '1y'}">${RESEARCH_RANGE_LABELS[r] || r}</button>`).join('')}
          </div>
        </div>
        <div class="duration-row">${durationControlHtml('asset-duration', { start: compareAddMonthsISO(todayISO(), -12), end: todayISO() })}</div>
        <div class="asset-inflation-row">${inflationControlHtml('asset')}</div>
        <div id="asset-chart" class="chart-box">${skeletonBlock('300px', '14px')}</div>
        <p class="chart-note" id="asset-chart-note">Adjusted close in ${esc(currency)} via Yahoo Finance. Dividends and splits are reflected in the adjusted series.</p>
      </section>

      <aside class="card facts-card">
        <div class="card-kicker">${icon('info', 15)} Key facts</div>
        <h2 class="card-title">At a glance</h2>
        ${rangePos != null ? `<div class="range-block">
          <div class="range-head"><span>52-week range</span><strong>${fmtPct((quote.price / quote.fifty_two_week_low - 1) * 100, 1)} above low</strong></div>
          <div class="range-track"><span class="range-fill" style="width:${rangePos.toFixed(1)}%"></span><span class="range-marker" style="left:${rangePos.toFixed(1)}%"></span></div>
          <div class="range-labels"><span>${fmtNum(quote.fifty_two_week_low, 2)}</span><span>${fmtNum(quote.fifty_two_week_high, 2)}</span></div>
        </div>` : ''}
        <div class="fact-list">${facts.join('')}</div>
      </aside>
    </div>

    <div id="asset-extras" class="asset-extras"></div>

    <div class="asset-bottom-grid">
      <section class="card identity-card">
        <div class="card-kicker">${icon('tag', 15)} Identifiers</div>
        <h2 class="card-title">What this security is</h2>
        <div class="identity-grid">
          <div class="identity-item"><span>${isSymbolKey(inst) ? 'Symbol' : 'ISIN'}</span><div class="identity-value"><code>${esc(inst.isin)}</code>${copyBtnHtml(inst.isin, isSymbolKey(inst) ? 'Symbol' : 'ISIN')}</div></div>
          <div class="identity-item"><span>WKN</span><div class="identity-value"><code>${esc(inst.wkn || '—')}</code>${inst.wkn ? copyBtnHtml(inst.wkn, 'WKN') : ''}</div></div>
          <div class="identity-item"><span>Yahoo ticker</span><div class="identity-value"><code>${esc(inst.symbol || '—')}</code>${inst.symbol ? copyBtnHtml(inst.symbol, 'ticker') : ''}</div><small>Used only for pricing</small></div>
          <div class="identity-item"><span>FIGI</span><div class="identity-value"><code>${esc(inst.figi || '—')}</code>${inst.figi ? copyBtnHtml(inst.figi, 'FIGI') : ''}</div></div>
          <div class="identity-item"><span>Security type</span><span>${esc(inst.security_type || inst.asset_type)}</span></div>
          <div class="identity-item"><span>Market sector</span><span>${esc(inst.market_sector || '—')}</span></div>
        </div>
        <p class="identity-note">${icon('info', 14)} ISIN and WKN identify the security. Tickers depend on the exchange, so Stonx resolves them from the identifiers instead of asking you to type them.</p>
      </section>
      <section class="card sources-card">
        <div class="card-kicker">${icon('layers', 15)} Data sources</div>
        <h2 class="card-title">Where these numbers come from</h2>
        <div class="provider-chips">${providerHtml || '<span class="muted">Local data</span>'}</div>
        <p class="source-copy">Search and master data come from Onvista. OpenFIGI adds listing metadata. Yahoo Finance supplies quotes, adjusted closes, shareholder data, company financial statements, and stock calendar-year returns${currency !== 'EUR' ? ', and Frankfurter (ECB) converts the quote to EUR' : ''}. justETF supplies ETF holdings, country, and sector weights when available. extraETF supplies fund asset mix, bond stats, sustainability, and yearly returns.</p>
        <p class="source-copy">${icon('info', 14)} Quotes may be delayed by 15 minutes or more and can be cached for up to five minutes. Research only — not investment advice.</p>
      </section>
    </div>
  </div>`;

  // Chart rendering and range switching.
  let currentHistory = history;
  let assetInflSeries = null;
  let assetInflSeq = 0;
  const chartEl = $('#asset-chart');
  const noteEl = $('#asset-chart-note');
  const drawChart = (hist) => {
    if (!chartEl) return;
    if (!hist || !hist.points || !hist.points.length) {
      chartEl.innerHTML = `<div class="chart-empty">No price history is available for this range.</div>`;
      return;
    }
    const cur = hist.currency || currency;
    const render = (series) => {
      let pts = hist.points.map((pt) => ({ date: pt.date, value: pt.close }));
      const adjusted = Boolean(series);
      if (adjusted) pts = deflatePoints(pts, series);
      mountLineChart(chartEl, [{ name: adjusted ? `${inst.name} (inflationsbereinigt)` : inst.name, color: '#8b5cf6', points: pts }], {
        height: 310,
        formatValue: (v) => fmtNum(v, 2),
        formatTooltipValue: (v) => nativeMoney(v, cur),
        ariaLabel: `Adjusted close price of ${inst.name}`,
      });
      if (noteEl) {
        noteEl.textContent = adjusted
          ? `Inflationsbereinigt mit ${inflationLabel(inflationState.series)}: values in ${cur} at end-date purchasing power.`
          : `Adjusted close in ${cur} via Yahoo Finance${hist.stale ? ' (cached)' : ''}. Dividends and splits are reflected in the adjusted series.`;
      }
    };
    if (!inflationState.toggle) {
      assetInflSeries = null;
      render(null);
      return;
    }
    if (assetInflSeries && assetInflSeries.id === inflationState.series) {
      render(assetInflSeries);
      return;
    }
    render(null);
    const seq = ++assetInflSeq;
    loadInflationSeries(inflationState.series).then((series) => {
      if (seq !== assetInflSeq || currentHistory !== hist) return;
      assetInflSeries = series;
      if (series) render(series);
      else if (noteEl) noteEl.textContent = 'Inflation data is not available right now. Showing nominal values.';
    }).catch(() => {
      if (seq !== assetInflSeq) return;
      if (noteEl) noteEl.textContent = 'Inflation data is not available right now. Showing nominal values.';
    });
  };
  drawChart(currentHistory);
  bindInflationControl($('#asset-inflation'), () => {
    assetInflSeries = null;
    drawChart(currentHistory);
  });

  const markRangeTab = (key) => {
    $$('#asset-ranges .range-tab').forEach((b) => {
      const on = Boolean(key) && b.dataset.range === key;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  };

  const loadAssetPeriod = async (start, end, rangeKey = '') => {
    markRangeTab(rangeKey);
    const myToken = ++state.research.historyToken;
    state.research.range = rangeKey || 'custom';
    if (chartEl) chartEl.innerHTML = skeletonBlock('310px', '14px');
    try {
      const data = await API.get(`/api/instruments/${encodeURIComponent(inst.isin)}/history?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`);
      if (myToken !== state.research.historyToken) return;
      currentHistory = data.history;
      state.research.history = data.history;
      drawChart(currentHistory);
    } catch (err) {
      if (myToken !== state.research.historyToken) return;
      if (chartEl) chartEl.innerHTML = errorState(err.message, { title: 'Could not load history', retryId: 'asset-history-retry' });
      $('#asset-history-retry')?.addEventListener('click', () => loadAssetPeriod(start, end, rangeKey));
    }
  };

  const assetDuration = bindDurationControl($('#asset-duration'), {
    start: compareAddMonthsISO(todayISO(), -12),
    end: todayISO(),
    onChange: (start, end) => loadAssetPeriod(start, end, ''),
  });

  $$('#asset-ranges .range-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const range = tab.dataset.range;
      if (!range) return;
      const period = compareRangeFor({ value: range, months: RESEARCH_RANGE_MONTHS[range] });
      assetDuration.set(period.start, period.end);
      void loadAssetPeriod(period.start, period.end, range);
    });
  });

  $('#asset-add-holding')?.addEventListener('click', () => {
    openHoldingModal({
      presetKey: inst.isin,
      presetName: inst.name,
      presetType: inst.asset_type,
      onSaved: () => { invalidateData(); handleRoute(); },
    });
  });
  $('#asset-add-watch')?.addEventListener('click', () => {
    openWatchModal({
      presetKey: inst.isin,
      presetName: inst.name,
      presetType: inst.asset_type,
      existing: existingWatch,
      onSaved: () => { invalidateData(); handleRoute(); },
    });
  });

  bindCopyButtons(view);

  // Load fund portfolio composition and shareholder data after the main page.
  const extrasRoot = $('#asset-extras');
  const fundLike = /etf|fund/i.test(`${inst.asset_type || ''} ${inst.security_type || ''}`);
  if (extrasRoot) {
    const loadExtras = async () => {
      if (fundLike) {
        extrasRoot.innerHTML = `<div class="card extras-loading">${icon('refresh', 16, 'spin')} <span>Loading fund data, bond stats, and shareholder data…</span></div>`;
      }
      try {
        const fund = await API.get(`/api/instruments/${encodeURIComponent(inst.isin)}/fundamentals`);
        if (token !== state.renderToken) return;
        const basics = fund.composition ? fundBasicsHtml(fund.composition) : '';
        const sustainability = fund.composition ? fundSustainabilityHtml(fund.composition) : '';
        const analytics = fund.composition ? fundAnalyticsHtml(fund.composition) : '';
        const composition = fund.composition ? fundCompositionHtml(fund.composition) : '';
        const keyFigures = fund.key_figures ? stockKeyFiguresHtml(fund.key_figures) : '';
        const stockReturns = !fund.composition ? stockYearlyReturnsHtml(fund.yearly_returns) : '';
        const financials = fund.financials ? stockFinancialsHtml(fund.financials) : '';
        const ownership = fund.ownership ? ownershipHtml(fund.ownership) : '';
        let emptyNote = '';
        if (!composition && !analytics && !sustainability && !ownership && fundLike) {
          emptyNote = `<section class="card extras-empty">${icon('info', 18)}<div><strong>Fund composition data is not available for this fund.</strong><span>Stonx reads ETF holdings, country weights, and sector weights from justETF, and asset mix, bond stats, sustainability, and returns from extraETF, with Yahoo Finance as a fallback. This fund is not covered by those sources right now.</span></div></section>`;
        }
        extrasRoot.innerHTML = `${basics}${sustainability}${analytics}${composition}${keyFigures}${stockReturns}${financials}${ownership}${emptyNote}`;
        bindCopyButtons(extrasRoot);
      } catch (err) {
        if (token !== state.renderToken) return;
        extrasRoot.innerHTML = `<section class="card extras-empty extras-error">${icon('alert', 18)}<div><strong>Could not load fund and shareholder data.</strong><span>${esc(err.message || 'Try again in a moment.')}</span></div><button type="button" class="btn btn-secondary btn-sm" id="asset-extras-retry">${icon('refresh', 14)} Retry</button></section>`;
        $('#asset-extras-retry')?.addEventListener('click', loadExtras);
      }
    };
    loadExtras();
  }
}
/* ==========================================================================
   Stonx frontend — look-through analysis (countries, sectors, breakdown)
   ========================================================================== */

const LT_UNCLASSIFIED = 'Not classified';
const LT_MUTED = '#64748b';
const LT_BREAKDOWN_LIMIT = 12;

// Normalise sector names between justETF (Morningstar-style) and Yahoo Finance.
const SECTOR_ALIASES = {
  technology: 'Technology',
  informationtechnology: 'Technology',
  tech: 'Technology',
  finance: 'Financials',
  financials: 'Financials',
  financialservices: 'Financials',
  banks: 'Financials',
  banking: 'Financials',
  healthcare: 'Healthcare',
  health: 'Healthcare',
  industrials: 'Industrials',
  industrial: 'Industrials',
  consumernoncyclicals: 'Consumer defensive',
  consumerdefensive: 'Consumer defensive',
  consumerstaples: 'Consumer defensive',
  consumercyclicals: 'Consumer cyclical',
  consumercyclical: 'Consumer cyclical',
  consumerdiscretionary: 'Consumer cyclical',
  nonenergymaterials: 'Basic materials',
  basicmaterials: 'Basic materials',
  materials: 'Basic materials',
  energy: 'Energy',
  utilities: 'Utilities',
  consumerservices: 'Consumer services',
  telecommunication: 'Communication services',
  telecommunications: 'Communication services',
  communicationservices: 'Communication services',
  communication: 'Communication services',
  businessservices: 'Business services',
  realestate: 'Real estate',
  other: 'Other',
};

const COUNTRY_NAME_ALIASES = {
  usa: 'United States',
  'united states of america': 'United States',
  us: 'United States',
  uk: 'United Kingdom',
  'great britain': 'United Kingdom',
  'republic of korea': 'South Korea',
  korea: 'South Korea',
  'russian federation': 'Russia',
  'czech republic': 'Czechia',
  'türkiye': 'Turkey',
  turkiye: 'Turkey',
};

function canonicalSector(name) {
  const raw = String(name || '').trim();
  if (!raw) return LT_UNCLASSIFIED;
  return SECTOR_ALIASES[normCountryKey(raw)] || raw;
}

function canonicalCountry(name) {
  const raw = String(name || '').trim();
  if (!raw) return LT_UNCLASSIFIED;
  return COUNTRY_NAME_ALIASES[raw.toLowerCase()] || raw;
}

function ltIsMuted(name) {
  return /^(other|not classified|unclassified)$/i.test(String(name || '').trim());
}

function ltAddExposure(map, rawName, weight, canonicalize) {
  if (!(weight > 0)) return;
  const label = (canonicalize ? canonicalize(rawName) : String(rawName || '').trim()) || LT_UNCLASSIFIED;
  const key = label.toLowerCase();
  const existing = map.get(key);
  if (existing) existing.weight_percent += weight;
  else map.set(key, { name: label, weight_percent: weight });
}

function ltPartKey(item) {
  const isin = String(item.isin || '').trim().toUpperCase();
  if (isin) return `isin:${isin}`;
  const symbol = String(item.symbol || '').trim().toUpperCase();
  if (symbol) return `sym:${symbol}`;
  return `name:${String(item.name || '').trim().toLowerCase()}`;
}

function ltFinishExposure(map) {
  return [...map.values()]
    .filter((row) => row.weight_percent > 0)
    .map((row) => ({
      ...row,
      weight_percent: Math.round(row.weight_percent * 10000) / 10000,
      color: ltIsMuted(row.name) ? LT_MUTED : undefined,
    }))
    .sort((a, b) => {
      const muted = (ltIsMuted(a.name) ? 1 : 0) - (ltIsMuted(b.name) ? 1 : 0);
      if (muted !== 0) return muted;
      return b.weight_percent - a.weight_percent;
    });
}

/**
 * Look through positions into countries, sectors, and underlying assets.
 * positions: [{ isin, name, asset_type, weight }] (weights in percent, any scale)
 * fundamentalsMap: { [ISIN]: InstrumentFundamentals }
 */
function buildLookthrough(positions, fundamentalsMap) {
  const clean = (positions || []).filter((p) => p && p.isin && Number(p.weight) > 0);
  const total = clean.reduce((sum, p) => sum + Number(p.weight), 0) || 1;
  const countries = new Map();
  const sectors = new Map();
  const breakdown = new Map();
  const residuals = [];

  const addSource = (item, src) => {
    if (!item.sources) item.sources = [];
    let row = item.sources.find((s) => s.key === src.key);
    if (!row) {
      row = { key: src.key, name: src.name, isin: src.isin || null, weight: 0, fund_weight: 0, direct: Boolean(src.direct) };
      item.sources.push(row);
    }
    row.weight += src.weight;
    if (!row.direct && src.fund_weight != null) row.fund_weight += src.fund_weight;
    if (!row.isin && src.isin) row.isin = src.isin;
  };

  for (const pos of clean) {
    const pct = (Number(pos.weight) / total) * 100;
    const isin = String(pos.isin).trim().toUpperCase();
    const fund = (fundamentalsMap && (fundamentalsMap[isin] || fundamentalsMap[pos.isin])) || null;
    const comp = fund && fund.composition ? fund.composition : null;
    const profile = fund && fund.profile ? fund.profile : null;
    const holdingRows = ((comp && comp.holdings) || []).filter((h) => Number(h.weight_percent) > 0 && String(h.name || h.isin || h.symbol || '').trim());
    const countryRows = ((comp && comp.countries) || []).filter((c) => Number(c.weight_percent) > 0 && String(c.name || '').trim());
    const sectorRows = ((comp && comp.sectors) || []).filter((s) => Number(s.weight_percent) > 0 && String(s.name || '').trim());
    const assetLabel = `${pos.asset_type || ''} ${(fund && fund.asset_type) || ''}`.toLowerCase();
    const hasProfile = !!(profile && (profile.country || profile.sector || profile.industry));
    const hasComposition = !!(holdingRows.length || countryRows.length || sectorRows.length);
    const treatsAsFund = /etf|fund/.test(assetLabel) || (!hasProfile && hasComposition);

    if (treatsAsFund) {
      if (countryRows.length) {
        for (const row of countryRows) ltAddExposure(countries, row.name, (pct * Number(row.weight_percent)) / 100, canonicalCountry);
      } else {
        ltAddExposure(countries, LT_UNCLASSIFIED, pct);
      }
      if (sectorRows.length) {
        for (const row of sectorRows) ltAddExposure(sectors, row.name, (pct * Number(row.weight_percent)) / 100, canonicalSector);
      } else {
        ltAddExposure(sectors, LT_UNCLASSIFIED, pct);
      }
    } else {
      if (profile && profile.country) ltAddExposure(countries, profile.country, pct, canonicalCountry);
      else ltAddExposure(countries, LT_UNCLASSIFIED, pct);
      if (profile && profile.sector) ltAddExposure(sectors, profile.sector, pct, canonicalSector);
      else ltAddExposure(sectors, LT_UNCLASSIFIED, pct);
    }

    if (treatsAsFund) {
      if (holdingRows.length) {
        let topSum = 0;
        for (const holding of holdingRows) {
          const holdingWeight = Math.max(0, Number(holding.weight_percent));
          topSum += holdingWeight;
          const key = ltPartKey(holding);
          const existing = breakdown.get(key) || {
            name: String(holding.name || holding.symbol || 'Unnamed holding').trim(),
            isin: String(holding.isin || '').trim().toUpperCase() || null,
            symbol: holding.symbol || null,
            weight_percent: 0,
            direct: false,
            funds: new Set(),
            sources: [],
            unbroken: false,
          };
          const contribution = (pct * holdingWeight) / 100;
          existing.weight_percent += contribution;
          existing.funds.add(pos.name);
          addSource(existing, {
            key: isin ? `isin:${isin}` : `name:${String(pos.name || '').trim().toLowerCase()}`,
            name: pos.name || isin,
            isin: isin || null,
            weight: contribution,
            fund_weight: holdingWeight,
            direct: false,
          });
          if (!existing.isin && holding.isin) existing.isin = String(holding.isin).trim().toUpperCase();
          if (!existing.symbol && holding.symbol) existing.symbol = holding.symbol;
          breakdown.set(key, existing);
        }
        const residualPct = Math.max(0, 100 - Math.min(100, topSum));
        if (residualPct > 0.05) {
          residuals.push({
            kind: 'residual',
            name: `Other positions in ${pos.name}`,
            meta: `Remaining ${fmtNum(residualPct, 1)}% of this fund is not in its top holdings`,
            isin: null,
            weight_percent: (pct * residualPct) / 100,
            sources: [{
              name: pos.name || isin,
              isin: isin || null,
              weight: (pct * residualPct) / 100,
              fund_weight: residualPct,
              direct: false,
            }],
          });
        }
      } else {
        const key = `fund:${isin}`;
        const existing = breakdown.get(key) || {
          name: pos.name || isin,
          isin: isin || null,
          weight_percent: 0,
          direct: false,
          funds: new Set(),
          sources: [],
          unbroken: true,
        };
        existing.weight_percent += pct;
        existing.funds.add(pos.name);
        addSource(existing, {
          key: isin ? `isin:${isin}` : `name:${String(pos.name || '').trim().toLowerCase()}`,
          name: pos.name || isin,
          isin: isin || null,
          weight: pct,
          fund_weight: null,
          direct: false,
        });
        breakdown.set(key, existing);
      }
    } else {
      const key = isin ? `isin:${isin}` : `name:${String(pos.name || '').trim().toLowerCase()}`;
      const existing = breakdown.get(key) || {
        name: pos.name || isin,
        isin: isin || null,
        weight_percent: 0,
        direct: false,
        funds: new Set(),
        sources: [],
        unbroken: false,
      };
      existing.direct = true;
      existing.weight_percent += pct;
      addSource(existing, {
        key: 'direct',
        name: 'Direct holding',
        isin: isin || null,
        weight: pct,
        fund_weight: null,
        direct: true,
      });
      breakdown.set(key, existing);
    }
  }

  const assetRows = [...breakdown.values()].map((item) => {
    let meta = '';
    if (item.unbroken) {
      meta = 'Look-through data is not available for this fund';
    } else {
      const sourceBits = [];
      if (item.direct) sourceBits.push('Direct holding');
      const fundNames = [...item.funds];
      if (fundNames.length) {
        const shown = fundNames.length > 2
          ? `${fundNames.slice(0, 2).join(', ')} +${fundNames.length - 2} more`
          : fundNames.join(', ');
        sourceBits.push(`via ${shown}`);
      }
      meta = sourceBits.join(' · ');
    }
    return {
      kind: item.unbroken ? 'fund' : 'asset',
      name: item.name,
      isin: item.isin,
      symbol: item.symbol || null,
      weight_percent: Math.round(item.weight_percent * 10000) / 10000,
      meta,
      sources: (item.sources || [])
        .map((s) => ({
          name: s.name,
          isin: s.isin,
          weight: Math.round(s.weight * 10000) / 10000,
          fund_weight: s.direct || !(s.fund_weight > 0) ? null : Math.round(s.fund_weight * 10000) / 10000,
          direct: Boolean(s.direct),
        }))
        .sort((a, b) => (Number(b.weight) || 0) - (Number(a.weight) || 0)),
    };
  }).sort((a, b) => b.weight_percent - a.weight_percent);
  // Residual "Other positions" rows stay below the named assets so the companies lead the list.
  const residualRows = residuals.map((row) => ({
    ...row,
    weight_percent: Math.round(row.weight_percent * 10000) / 10000,
    sources: (row.sources || []).map((s) => ({
      name: s.name,
      isin: s.isin,
      weight: Math.round(s.weight * 10000) / 10000,
      fund_weight: Math.round((s.fund_weight || 0) * 10000) / 10000,
      direct: false,
    })),
  })).sort((a, b) => b.weight_percent - a.weight_percent);

  return {
    countries: ltFinishExposure(countries),
    sectors: ltFinishExposure(sectors),
    breakdown: assetRows.concat(residualRows),
  };
}

function ltHeadHtml(options = {}, loading = false) {
  const title = options.title || 'What you really own';
  const subtitle = options.subtitle || 'Countries, sectors, and underlying assets after looking inside your funds and ETFs.';
  return `<div class="lt-heading">
    <div>
      <div class="eyebrow">Look-through</div>
      <h2 class="lt-title">${esc(title)}</h2>
      <p class="lt-sub">${esc(subtitle)}</p>
    </div>
    ${loading ? `<span class="meta-pill lt-loading-pill">${icon('refresh', 13, 'spin')} Loading fund data</span>` : ''}
  </div>`;
}

function lookthroughSkeletonHtml(options = {}) {
  return `<div class="lt-section" aria-busy="true">
    ${ltHeadHtml(options, true)}
    <div class="card lt-card">${skeletonBlock('220px', '16px')}</div>
    <div class="card lt-card">${skeletonBlock('140px', '16px')}</div>
    <div class="card lt-card">${skeletonBlock('240px', '16px')}</div>
  </div>`;
}

function ltPartRowHtml(row, index, maxWeight) {
  const weight = Number(row.weight_percent) || 0;
  const width = Math.max(2, Math.min(100, maxWeight > 0 ? (weight / maxWeight) * 100 : 0));
  const color = row.kind === 'residual' ? '#475569' : row.kind === 'fund' ? LT_MUTED : FUND_BAR_COLORS[index % FUND_BAR_COLORS.length];
  const nameHtml = row.isin && row.kind !== 'residual'
    ? `<a class="lt-part-name" href="#/asset/${encodeURIComponent(row.isin)}">${esc(row.name)}</a>`
    : `<span class="lt-part-name">${esc(row.name)}</span>`;
  const metaBits = [];
  if (row.meta) metaBits.push(`<span>${esc(row.meta)}</span>`);
  if (row.isin) metaBits.push(`<span class="lt-part-id"><code>${esc(row.isin)}</code>${copyBtnHtml(row.isin, 'ISIN')}</span>`);
  const rank = row.kind === 'residual'
    ? icon('layers', 12)
    : row.kind === 'fund'
      ? icon('pie', 12)
      : String(index + 1);
  const isExtra = row.kind !== 'residual' && index >= LT_BREAKDOWN_LIMIT;
  return `<div class="lt-part-row${isExtra ? ' lt-part-extra' : ''}">
    <span class="lt-part-rank">${rank}</span>
    <div class="lt-part-main">
      <div class="lt-part-title">${nameHtml}<strong class="lt-part-pct">${fmtNum(weight, 2)}%</strong></div>
      <div class="lt-part-bar"><span style="width:${width.toFixed(1)}%;background:${color}"></span></div>
      ${metaBits.length ? `<div class="lt-part-meta">${metaBits.join('')}</div>` : ''}
    </div>
  </div>`;
}

function lookthroughHtml(lt, options = {}) {
  const countries = lt.countries || [];
  const sectors = lt.sectors || [];
  const breakdown = lt.breakdown || [];
  const mutedFilter = (row) => !ltIsMuted(row.name);
  const realCountryCount = countries.filter(mutedFilter).length;
  const realSectorCount = sectors.filter(mutedFilter).length;

  const countryCard = countries.length ? `<section class="card lt-card lt-country-card">
    <div class="card-head">
      <div>
        <div class="card-kicker">${icon('globe', 15)} Countries</div>
        <h2 class="card-title">Country exposure</h2>
      </div>
      <span class="fund-card-tag">${realCountryCount} ${realCountryCount === 1 ? 'country' : 'countries'}</span>
    </div>
    <div class="lt-country-layout">
      <div class="lt-map-col">${countryMapHtml(countries, { ariaLabel: 'Country exposure map', caption: '' })}</div>
      <div class="lt-bars-col">${fundBarRows(countries, { columns: 2 })}</div>
    </div>
    <p class="table-note">${icon('info', 14)} Weights are a share of the analyzed portfolio after look-through. “Other” and “Not classified” are not shown on the map.</p>
  </section>` : '';

  const sectorCard = sectors.length ? `<section class="card lt-card lt-sector-card">
    <div class="card-head">
      <div>
        <div class="card-kicker">${icon('pie', 15)} Sectors</div>
        <h2 class="card-title">Sector exposure</h2>
      </div>
      <span class="fund-card-tag">${realSectorCount} ${realSectorCount === 1 ? 'sector' : 'sectors'}</span>
    </div>
    ${fundBarRows(sectors, { columns: 2 })}
    <p class="table-note">${icon('info', 14)} Sector weights use the same look-through mix. “Not classified” collects positions without sector data.</p>
  </section>` : '';

  const nativeRows = breakdown.filter((row) => row.kind !== 'residual');
  const breakdownMax = nativeRows.length ? Math.max(...nativeRows.map((row) => Number(row.weight_percent) || 0)) : 0;
  const extraCount = Math.max(0, nativeRows.length - LT_BREAKDOWN_LIMIT);
  const hasExtraRows = extraCount > 0;
  const breakdownCard = breakdown.length ? `<section class="card lt-card lt-breakdown-card">
    <div class="card-head">
      <div>
        <div class="card-kicker">${icon('layers', 15)} Breakdown</div>
        <h2 class="card-title">Underlying assets</h2>
      </div>
      <span class="fund-card-tag">${breakdown.length} ${breakdown.length === 1 ? 'part' : 'parts'}</span>
    </div>
    <p class="lt-breakdown-intro">Each fund or ETF is split into its individual holdings. A fund holding Apple at 4.74% inside a 100% fund shows Apple at 4.74% here. Direct holdings are included next to fund holdings.</p>
    <div class="lt-breakdown-list${hasExtraRows ? ' is-collapsed' : ''}" data-lt-list>
      ${breakdown.map((row, i) => ltPartRowHtml(row, i, breakdownMax)).join('')}
    </div>
    ${hasExtraRows ? `<button type="button" class="btn btn-secondary btn-sm lt-toggle" data-lt-toggle data-lt-total="${breakdown.length}" aria-expanded="false">Show all ${breakdown.length} parts</button>` : ''}
    <p class="table-note">${icon('info', 14)} ${esc(options.weightNote || 'Percentages are the share of this 100% portfolio.')} Each fund shows its top positions; “Other positions” is the rest of that fund.</p>
  </section>` : '';

  return `<div class="lt-section">
    ${ltHeadHtml(options)}
    ${countryCard}
    ${sectorCard}
    ${breakdownCard}
  </div>`;
}

function bindLookthrough(rootEl) {
  if (!rootEl) return;
  bindCopyButtons(rootEl);
  rootEl.querySelectorAll('[data-lt-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const list = rootEl.querySelector('[data-lt-list]');
      if (!list) return;
      const collapsed = list.classList.toggle('is-collapsed');
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      btn.textContent = collapsed ? `Show all ${btn.dataset.ltTotal || ''} parts`.trim() : 'Show fewer';
    });
  });
}

async function mountLookthrough(rootEl, positions, options = {}) {
  if (!rootEl) return;
  const rows = (positions || []).filter((p) => p && p.isin && Number(p.weight) > 0);
  if (!rows.length) {
    rootEl.innerHTML = '';
    return;
  }
  const reqId = `${Date.now()}:${Math.random().toString(36).slice(2)}`;
  rootEl.dataset.ltReq = reqId;
  rootEl.innerHTML = lookthroughSkeletonHtml(options);
  const isins = [...new Set(rows.map((p) => String(p.isin).trim().toUpperCase()).filter(Boolean))];
  const entries = await Promise.all(isins.map(async (isin) => {
    try {
      const data = await API.get(`/api/instruments/${encodeURIComponent(isin)}/fundamentals`);
      return [isin, data];
    } catch (err) {
      return [isin, null];
    }
  }));
  if (!rootEl.isConnected || rootEl.dataset.ltReq !== reqId) return;
  try {
    const fundamentals = {};
    entries.forEach(([isin, data]) => {
      if (data) fundamentals[isin] = data;
    });
    const lt = buildLookthrough(rows, fundamentals);
    rootEl.innerHTML = lookthroughHtml(lt, options);
    bindLookthrough(rootEl);
  } catch (err) {
    rootEl.innerHTML = `<div class="lt-section">
      ${ltHeadHtml(options)}
      <div class="card">${errorState('Look-through data could not be built from the current holdings.', { title: 'Look-through analysis failed' })}</div>
    </div>`;
  }
}
/* ==========================================================================
   Stonx frontend — Portfolio, watchlist, and holding/watch modals
   ========================================================================== */

function lookupPreviewHtml(res, rawKey) {
  if (!res) {
    return `<div class="lookup-card lookup-miss">${icon('alert', 15)}<span>No security found for “${esc(rawKey)}”. Check the ISIN or WKN.</span></div>`;
  }
  return `<div class="lookup-card lookup-ok">
    <span class="lookup-check">${icon('check', 14)}</span>
    <div class="lookup-main">
      <strong>${esc(res.name)}</strong>
      <span>${typeBadge(res.asset_type)} <code>${esc(res.isin)}</code>${res.wkn ? ` <span class="muted">· WKN</span> <code>${esc(res.wkn)}</code>` : ''}${res.ticker ? ` <span class="lookup-ticker">Ticker ${esc(res.ticker)}</span>` : ''}</span>
    </div>
  </div>`;
}

function attachLookup(input, previewEl, { initial = false } = {}) {
  if (!input || !previewEl) return;
  let seq = 0;
  let timer = null;
  const run = async () => {
    const q = input.value.trim();
    if (!q) {
      previewEl.hidden = true;
      previewEl.innerHTML = '';
      return;
    }
    const mySeq = ++seq;
    previewEl.hidden = false;
    previewEl.innerHTML = `<div class="lookup-card lookup-loading">${icon('refresh', 15, 'spin')}<span>Looking up “${esc(q)}”…</span></div>`;
    try {
      const data = await API.get(`/api/search?q=${encodeURIComponent(q)}&limit=1`);
      if (mySeq !== seq) return;
      const res = (data.results || [])[0] || null;
      previewEl.innerHTML = lookupPreviewHtml(res, q);
    } catch (err) {
      if (mySeq !== seq) return;
      previewEl.innerHTML = `<div class="lookup-card lookup-miss">${icon('alert', 15)}<span>${esc(err.message || 'Lookup failed.')}</span></div>`;
    }
  };
  input.addEventListener('input', () => {
    clearTimeout(timer);
    seq++;
    timer = setTimeout(run, 480);
    previewEl.hidden = true;
  });
  if (initial) run();
}

function portfolioSelectField(h, portfolios = [], fallbackId = null) {
  const list = portfolios || [];
  if (list.length < 2) return '';
  const selected = h?.portfolio_id || fallbackId;
  return `<label class="field field-full">
      <span>Portfolio</span>
      <select id="h-portfolio" name="portfolio_id">
        ${list.map((p) => `<option value="${p.id}" ${p.id === selected ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
      </select>
    </label>`;
}

function holdingFormInner(h, portfolios = [], fallbackId = null) {
  const fees = h && h.fees != null ? Number(h.fees) || 0 : 0;
  const total = h ? (Number(h.quantity) || 0) * (Number(h.buy_price) || 0) + fees : null;
  return `
    <div class="form-grid form-grid-2 field-full">
      <label class="field">
        <span>Quantity</span>
        <input id="h-qty" name="quantity" type="number" step="any" min="0.000001" placeholder="10" value="${h ? esc(h.quantity) : ''}" required>
      </label>
      <label class="field">
        <span>Buy price <small>EUR per share</small></span>
        <input id="h-price" name="buy_price" type="number" step="any" min="0" placeholder="120.50" value="${h ? esc(h.buy_price) : ''}" required>
      </label>
    </div>
    <div class="form-grid form-grid-2 field-full">
      <label class="field">
        <span>Fees <small>EUR · optional</small></span>
        <input id="h-fees" name="fees" type="number" step="any" min="0" placeholder="0.00" value="${h ? esc(fees) : ''}">
      </label>
      <label class="field">
        <span>Total buy price <small>EUR</small></span>
        <input id="h-total" name="total" type="number" step="any" min="0" placeholder="Calculated automatically" value="${h ? esc(total.toFixed(2)) : ''}">
        <small class="field-hint">Quantity × buy price + fees. Type a total to calculate the buy price per share.</small>
      </label>
    </div>
    <div class="form-grid form-grid-2 field-full">
      <label class="field">
        <span>Buy date <small>optional</small></span>
        <input id="h-date" name="buy_date" type="date" max="${todayISO()}" value="${h && h.buy_date ? esc(h.buy_date) : ''}">
      </label>
      <label class="field">
        <span>Buy time <small>optional</small></span>
        <input id="h-time" name="buy_time" type="time" value="${h && h.buy_time ? esc(h.buy_time) : ''}">
      </label>
    </div>
    ${portfolioSelectField(h, portfolios, fallbackId)}
    <div class="form-error field-full" id="h-error" hidden></div>`;
}

function bindHoldingCalc(root) {
  const qtyEl = $('#h-qty', root);
  const priceEl = $('#h-price', root);
  const feesEl = $('#h-fees', root);
  const totalEl = $('#h-total', root);
  if (!qtyEl || !priceEl || !feesEl || !totalEl) return;
  const round2 = (v) => Math.round(v * 100) / 100;
  const syncTotal = () => {
    const qtyRaw = qtyEl.value.trim();
    const priceRaw = priceEl.value.trim();
    const qty = Number(qtyRaw);
    const price = Number(priceRaw);
    const fees = Number(feesEl.value) || 0;
    if (qtyRaw === '' || priceRaw === '' || !Number.isFinite(qty) || !Number.isFinite(price)) {
      totalEl.value = '';
      return;
    }
    totalEl.value = String(round2(qty * price + fees));
  };
  [qtyEl, priceEl, feesEl].forEach((el) => el.addEventListener('input', syncTotal));
  totalEl.addEventListener('input', () => {
    const totalRaw = totalEl.value.trim();
    const total = Number(totalRaw);
    const qty = Number(qtyEl.value);
    const fees = Number(feesEl.value) || 0;
    if (totalRaw === '' || !Number.isFinite(total) || !Number.isFinite(qty) || qty <= 0) return;
    const price = Math.max(0, (total - fees) / qty);
    priceEl.value = price ? String(Math.round(price * 1e6) / 1e6) : '0';
  });
}

async function openHoldingModal({ presetKey = '', presetName = '', presetType = '', existing = null, onSaved = null } = {}) {
  let portfolios = (state.portfolio?.portfolios || state.account?.portfolios || []).filter((p) => isDepotKind(p.kind));
  if (!portfolios.length) {
    portfolios = await API.get('/api/portfolios').catch(() => []);
  }
  const fallbackPortfolioId = (isDepotKind(state.portfolio?.account?.kind) ? state.portfolio?.portfolio_id : null) || portfolios[0]?.id || state.portfolioId || null;
  if (existing) {
    const body = `<div class="modal-sec-head">
        <span class="modal-sec-icon">${icon('portfolio', 18)}</span>
        <div><strong>${esc(existing.name)}</strong><span><code>${esc(existing.isin)}</code>${existing.wkn ? ` · WKN ${esc(existing.wkn)}` : ''} · ${esc(existing.asset_type)}</span></div>
      </div>
      <div class="form-note">${icon('info', 14)} Values are in EUR. Fees are added to your cost basis, so changing the buy price or fees changes your profit.</div>
      <form id="holding-form" class="form-grid">${holdingFormInner(existing, portfolios, fallbackPortfolioId)}</form>`;
    openModal({
      title: 'Edit holding',
      subtitle: 'Adjust quantity, buy price, fees, or purchase details.',
      size: 'modal-md',
      body,
      footer: `<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
        <button type="submit" form="holding-form" class="btn btn-primary" id="h-submit">${icon('check', 16)} Save changes</button>`,
      onMount: (root) => {
        const form = $('#holding-form', root);
        const errorEl = $('#h-error', root);
        bindHoldingCalc(root);
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const qty = Number($('#h-qty', root).value);
          const price = Number($('#h-price', root).value);
          const feesRaw = $('#h-fees', root).value.trim();
          const fees = feesRaw === '' ? 0 : Number(feesRaw);
          const date = $('#h-date', root).value || null;
          const time = $('#h-time', root).value || null;
          const fail = (msg) => {
            errorEl.hidden = false;
            errorEl.textContent = msg;
          };
          if (!Number.isFinite(qty) || qty <= 0) return fail('Enter a quantity greater than zero.');
          if (!Number.isFinite(price) || price < 0) return fail('Enter a buy price of zero or more.');
          if (!Number.isFinite(fees) || fees < 0) return fail('Enter fees of zero or more.');
          errorEl.hidden = true;
          const btn = $('#h-submit', root);
          setButtonLoading(btn, true, 'Saving…');
          const pfSelect = $('#h-portfolio', root);
          const portfolioId = pfSelect ? Number(pfSelect.value) : (existing.portfolio_id || fallbackPortfolioId || undefined);
          try {
            await API.put(`/api/holdings/${existing.id}`, { portfolio_id: portfolioId, quantity: qty, buy_price: price, fees, buy_date: date, buy_time: time });
            closeModal();
            toast(`${existing.name} was updated.`, 'success');
            if (onSaved) onSaved();
          } catch (err) {
            setButtonLoading(btn, false);
            fail(err.message || 'Could not save the holding.');
          }
        });
      },
    });
    return;
  }

  const body = `
    <div class="form-note">${icon('info', 14)} Add a position with its ISIN or WKN. If you already hold it, Stonx merges the quantities and calculates a weighted average buy price.</div>
    <form id="holding-form" class="form-grid" autocomplete="off">
      <label class="field field-full">
        <span>Security <small>ISIN, WKN, or name</small></span>
        <div class="input-with-icon">${icon('research', 16)}<input id="h-key" name="key" type="text" placeholder="e.g. DE0007164600 or 716460" value="${esc(presetKey)}" required spellcheck="false"></div>
        ${presetName ? '' : '<small class="field-hint">ISIN and WKN are fastest. Examples: 716460 (SAP), A2PKXG (Vanguard All-World).</small>'}
      </label>
      <div id="h-lookup" class="lookup-wrap field-full" hidden></div>
      ${holdingFormInner(null, portfolios, fallbackPortfolioId)}
    </form>`;

  openModal({
    title: 'Add a holding',
    subtitle: 'Buy prices, fees, and position values are kept in EUR.',
    size: 'modal-md',
    body,
    footer: `<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
      <button type="submit" form="holding-form" class="btn btn-primary" id="h-submit">${icon('plus', 16)} Add holding</button>`,
    onMount: (root) => {
      const keyInput = $('#h-key', root);
      const lookupEl = $('#h-lookup', root);
      attachLookup(keyInput, lookupEl, { initial: Boolean(presetKey) });
      const form = $('#holding-form', root);
      const errorEl = $('#h-error', root);
      bindHoldingCalc(root);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const key = keyInput.value.trim();
        const qty = Number($('#h-qty', root).value);
        const price = Number($('#h-price', root).value);
        const feesRaw = $('#h-fees', root).value.trim();
        const fees = feesRaw === '' ? 0 : Number(feesRaw);
        const date = $('#h-date', root).value || null;
        const time = $('#h-time', root).value || null;
        const fail = (msg) => {
          errorEl.hidden = false;
          errorEl.textContent = msg;
        };
        if (!key) return fail('Enter an ISIN or WKN for the holding.');
        if (!Number.isFinite(qty) || qty <= 0) return fail('Enter a quantity greater than zero.');
        if (!Number.isFinite(price) || price < 0) return fail('Enter a buy price of zero or more.');
        if (!Number.isFinite(fees) || fees < 0) return fail('Enter fees of zero or more.');
        errorEl.hidden = true;
        const btn = $('#h-submit', root);
        setButtonLoading(btn, true, 'Adding…');
        const pfSelect = $('#h-portfolio', root);
        const portfolioId = pfSelect ? Number(pfSelect.value) : (fallbackPortfolioId || undefined);
        try {
          const res = await API.post('/api/holdings', { key, portfolio_id: portfolioId, quantity: qty, buy_price: price, fees, buy_date: date, buy_time: time });
          closeModal();
          toast(res.merged ? `${res.holding.name} was merged into your existing position.` : `${res.holding.name} was added to your portfolio.`, 'success');
          if (onSaved) onSaved();
        } catch (err) {
          setButtonLoading(btn, false);
          fail(err.message || 'Could not add the holding.');
        }
      });
    },
  });
}

function openWatchModal({ presetKey = '', presetName = '', presetType = '', existing = null, onSaved = null } = {}) {
  if (existing) {
    const body = `<div class="modal-sec-head">
        <span class="modal-sec-icon">${icon('star', 18)}</span>
        <div><strong>${esc(existing.name)}</strong><span><code>${esc(existing.isin)}</code>${existing.wkn ? ` · WKN ${esc(existing.wkn)}` : ''} · ${esc(existing.asset_type)}</span></div>
      </div>
      <form id="watch-form" class="form-grid" autocomplete="off">
        <label class="field field-full">
          <span>Buy target <small>EUR · optional</small></span>
          <input id="w-target" type="number" step="any" min="0.01" placeholder="e.g. 150.00" value="${existing.target_price != null ? esc(existing.target_price) : ''}">
          <small class="field-hint">Stonx marks this security as “At target” when its EUR price is at or below this level. Leave empty to remove the target.</small>
        </label>
        <label class="field field-full">
          <span>Note <small>optional</small></span>
          <textarea id="w-note" rows="3" maxlength="500" placeholder="Why are you watching this security?">${esc(existing.note || '')}</textarea>
        </label>
        <div class="form-error field-full" id="w-error" hidden></div>
      </form>`;
    openModal({
      title: 'Edit watchlist entry',
      subtitle: 'Set a target or keep a note for later.',
      size: 'modal-md',
      body,
      footer: `<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
        <button type="submit" form="watch-form" class="btn btn-primary" id="w-submit">${icon('check', 16)} Save changes</button>`,
      onMount: (root) => {
        const form = $('#watch-form', root);
        const errorEl = $('#w-error', root);
        form.addEventListener('submit', async (e) => {
          e.preventDefault();
          const rawTarget = $('#w-target', root).value.trim();
          const target = rawTarget === '' ? null : Number(rawTarget);
          if (target != null && (!Number.isFinite(target) || target <= 0)) {
            errorEl.hidden = false;
            errorEl.textContent = 'Target price must be a positive number.';
            return;
          }
          errorEl.hidden = true;
          const note = $('#w-note', root).value.trim();
          const btn = $('#w-submit', root);
          setButtonLoading(btn, true, 'Saving…');
          try {
            await API.patch(`/api/watchlist/${existing.id}`, { target_price: target, note: note || null });
            closeModal();
            toast(`${existing.name} was updated in your watchlist.`, 'success');
            if (onSaved) onSaved();
          } catch (err) {
            setButtonLoading(btn, false);
            errorEl.hidden = false;
            errorEl.textContent = err.message || 'Could not update the watchlist entry.';
          }
        });
      },
    });
    return;
  }

  const body = `<div class="form-note">${icon('info', 14)} Follow a security without adding it to your portfolio. A target is optional.</div>
    <form id="watch-form" class="form-grid" autocomplete="off">
      <label class="field field-full">
        <span>Security <small>ISIN, WKN, or name</small></span>
        <div class="input-with-icon">${icon('research', 16)}<input id="w-key" type="text" placeholder="e.g. DE0005557508 or 555750" value="${esc(presetKey)}" required spellcheck="false"></div>
        ${presetName ? '' : '<small class="field-hint">Try 918422 (Nvidia), 555750 (Deutsche Telekom), or A0RPWH (iShares MSCI World).</small>'}
      </label>
      <div id="w-lookup" class="lookup-wrap field-full" hidden></div>
      <label class="field field-full">
        <span>Buy target <small>EUR · optional</small></span>
        <input id="w-target" type="number" step="any" min="0.01" placeholder="e.g. 150.00">
        <small class="field-hint">You will see an “At target” badge when the EUR price is at or below this level.</small>
      </label>
      <label class="field field-full">
        <span>Note <small>optional</small></span>
        <textarea id="w-note" rows="3" maxlength="500" placeholder="Why are you watching this security?"></textarea>
      </label>
      <div class="form-error field-full" id="w-error" hidden></div>
    </form>`;

  openModal({
    title: 'Add to watchlist',
    subtitle: 'Observe a security and set an optional buy target.',
    size: 'modal-md',
    body,
    footer: `<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
      <button type="submit" form="watch-form" class="btn btn-primary" id="w-submit">${icon('star', 16)} Add to watchlist</button>`,
    onMount: (root) => {
      const keyInput = $('#w-key', root);
      attachLookup(keyInput, $('#w-lookup', root), { initial: Boolean(presetKey) });
      const form = $('#watch-form', root);
      const errorEl = $('#w-error', root);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const key = keyInput.value.trim();
        const rawTarget = $('#w-target', root).value.trim();
        const target = rawTarget === '' ? null : Number(rawTarget);
        const fail = (msg) => {
          errorEl.hidden = false;
          errorEl.textContent = msg;
        };
        if (!key) return fail('Enter an ISIN or WKN.');
        if (target != null && (!Number.isFinite(target) || target <= 0)) return fail('Target price must be a positive number.');
        errorEl.hidden = true;
        const note = $('#w-note', root).value.trim();
        const btn = $('#w-submit', root);
        setButtonLoading(btn, true, 'Adding…');
        try {
          const res = await API.post('/api/watchlist', { key, target_price: target, note: note || null });
          closeModal();
          toast(`${res.item.name} is now on your watchlist.`, 'success');
          if (onSaved) onSaved();
        } catch (err) {
          setButtonLoading(btn, false);
          fail(err.message || 'Could not add the security to your watchlist.');
        }
      });
    },
  });
}

// ---------------------------------------------------------------------------
// Portfolio page
// ---------------------------------------------------------------------------

function kpiCard({ iconName, label, value, valueClass = '', sub = '', accent = '#8b5cf6', primary = false }) {
  return `<div class="kpi-card ${primary ? 'kpi-primary' : ''}" style="--accent:${accent}">
    <div class="kpi-top"><span class="kpi-icon" style="--accent:${accent}">${icon(iconName, 17)}</span><span class="kpi-label">${esc(label)}</span></div>
    <div class="kpi-value ${valueClass}">${value}</div>
    ${sub ? `<div class="kpi-sub">${sub}</div>` : ''}
  </div>`;
}

function holdingRow(h) {
  const hasPrice = h.price_eur != null && !Number.isNaN(Number(h.price_eur));
  const err = h.error;
  const stale = h.quote?.stale;
  const foreign = h.quote_currency && h.quote_currency !== 'EUR';
  const securityHref = `#/asset/${encodeURIComponent(h.isin)}`;
  const security = `<div class="table-security">
      <a class="security-avatar-link" href="${securityHref}" aria-label="Open ${esc(h.name)}">
        <span class="security-avatar" style="--c:${h.asset_type === 'ETF' ? '#2dd4bf' : h.asset_type === 'Stock' ? '#8b5cf6' : '#fbbf24'}">${esc((h.name || '?').trim().charAt(0).toUpperCase())}</span>
      </a>
      <div class="security-info">
        <a class="sec-name" href="${securityHref}">${esc(h.name)}</a>
        <span class="sec-meta"><span class="sec-id"><code>${esc(h.isin)}</code>${copyBtnHtml(h.isin, 'ISIN')}</span>${h.wkn ? `<span class="sec-sep">·</span><span class="sec-id"><code>${esc(h.wkn)}</code>${copyBtnHtml(h.wkn, 'WKN')}</span>` : ''}${typeBadge(h.asset_type)}</span>
      </div>
    </div>`;
  return `<tr data-holding-row="${h.id}">
    <td${textSortAttr(h.name)}>${security}</td>
    <td class="num"${numSortAttr(h.quantity)}>${fmtQty(h.quantity)}</td>
    <td class="num"${numSortAttr(h.buy_price)}>${fmtMoney(h.buy_price)}${Number(h.fees) > 0 ? `<span class="cell-sub">Fees ${fmtMoney(h.fees)}</span>` : ''}</td>
    <td class="num"${numSortAttr(hasPrice ? h.price_eur : null)}>
      ${hasPrice ? `<strong>${fmtMoney(h.price_eur)}</strong>${foreign ? `<span class="cell-sub">${nativeMoney(h.price_native, h.quote_currency)}</span>` : ''}${stale ? '<span class="cell-sub"><span class="badge badge-amber badge-xs">cached</span></span>' : ''}` : `<span class="neg">Unavailable</span><span class="cell-sub cell-error" title="${esc(err || '')}">${icon('alert', 12)} No quote</span>`}
    </td>
    <td class="num"${numSortAttr(hasPrice ? h.day_change_eur : null)}>
      ${hasPrice ? `${deltaChip(h.day_change_eur)}<span class="cell-sub ${tone(h.day_change_percent)}">${h.day_change_percent != null ? fmtPct(h.day_change_percent) : ''}</span>` : '<span class="muted">—</span>'}
    </td>
    <td class="num"${numSortAttr(hasPrice ? h.market_value : null)}><strong>${hasPrice ? fmtMoney(h.market_value) : '—'}</strong></td>
    <td class="num"${numSortAttr(hasPrice ? h.pnl : null)}>
      ${hasPrice ? `<strong class="${tone(h.pnl)}">${fmtSignedMoney(h.pnl)}</strong><span class="cell-sub ${tone(h.pnl_percent)}">${fmtPct(h.pnl_percent)}</span>` : '<span class="muted">—</span>'}
    </td>
    <td class="num"${numSortAttr(h.weight)}>
      <span class="weight-cell"><span>${fmtPct(h.weight, 1, false)}</span><span class="weight-bar"><span style="width:${Math.max(0, Math.min(100, h.weight)).toFixed(1)}%"></span></span></span>
    </td>
    <td class="actions-cell">
      <button type="button" class="icon-btn icon-btn-sm" data-edit-holding="${h.id}" aria-label="Edit ${esc(h.name)}" title="Edit holding">${icon('edit', 15)}</button>
      <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-holding="${h.id}" aria-label="Remove ${esc(h.name)}" title="Remove holding">${icon('trash', 15)}</button>
    </td>
  </tr>`;
}

const HOLDING_ACTION_META = {
  added: { label: 'Added', cls: 'badge-income', icon: 'plus', color: '#2dd4bf' },
  imported: { label: 'Imported', cls: 'badge-etf', icon: 'import', color: '#60a5fa' },
  merged: { label: 'Merged', cls: 'badge-etf', icon: 'layers', color: '#8b5cf6' },
  updated: { label: 'Updated', cls: 'badge-amber', icon: 'edit', color: '#fbbf24' },
  removed: { label: 'Removed', cls: 'badge-expense', icon: 'trash', color: '#fb7185' },
};

function holdingEventRow(ev) {
  const meta = HOLDING_ACTION_META[ev.action] || { label: ev.action || 'Event', cls: 'badge-neutral', icon: 'list', color: '#94a3b8' };
  const figures = [];
  if (ev.quantity != null) figures.push(`<span>Quantity <b>${fmtQty(ev.quantity)}</b></span>`);
  if (ev.buy_price != null) figures.push(`<span>Buy price <b>${fmtMoney(ev.buy_price)}</b></span>`);
  if (ev.fees != null) figures.push(`<span>Fees <b>${fmtMoney(ev.fees)}</b></span>`);
  if (ev.total_cost != null) figures.push(`<span>Total buy price <b>${fmtMoney(ev.total_cost)}</b></span>`);
  if (ev.buy_date) figures.push(`<span>Buy date <b>${fmtDate(ev.buy_date)}${ev.buy_time ? ` · ${esc(ev.buy_time)}` : ''}</b></span>`);
  else if (ev.buy_time) figures.push(`<span>Buy time <b>${esc(ev.buy_time)}</b></span>`);
  const when = fmtDateTime(ev.created_at);
  const rel = timeAgo(ev.created_at);
  const relDay = fmtDate(String(ev.created_at || '').slice(0, 10));
  const exactWhen = rel === relDay ? '' : `<span class="history-when-exact">${esc(when)}</span>`;
  return `<div class="history-row">
    <span class="history-icon" style="--c:${meta.color}">${icon(meta.icon, 16)}</span>
    <div class="history-main">
      <div class="history-top">
        <strong class="history-name">${esc(ev.name)}</strong>
        <span class="badge ${meta.cls} badge-xs">${esc(meta.label)}</span>
        <code class="history-isin">${esc(ev.isin)}</code>
      </div>
      ${ev.detail ? `<div class="history-detail">${esc(ev.detail)}</div>` : ''}
      ${figures.length ? `<div class="history-figures">${figures.join('')}</div>` : ''}
    </div>
    <div class="history-when" title="${esc(when)}"><span>${esc(rel)}</span>${exactWhen}</div>
  </div>`;
}

function holdingHistoryHtml(history) {
  return `<details class="card holding-history-card">
    <summary class="card-head holding-history-summary">
      <div>
        <div class="card-kicker">${icon('list', 15)} History</div>
        <h2 class="card-title">Holding history</h2>
      </div>
      <span class="holding-history-meta">
        <span class="badge badge-neutral">${history.length} ${history.length === 1 ? 'event' : 'events'}</span>
        <span class="holding-history-chevron" aria-hidden="true">${icon('chevronDown', 16)}</span>
      </span>
    </summary>
    <div class="history-list">${history.map(holdingEventRow).join('')}</div>
    <p class="table-note">${icon('info', 14)} Shows the latest 100 changes to your holdings: new positions, merges, edits, removals, and PDF imports. Newest first.</p>
  </details>`;
}

function watchRowManage(w) {
  const hasPrice = w.price_eur != null;
  return `<div class="watch-row watch-row-manage">
    <div class="watch-main">
      <span class="watch-badge">${typeBadge(w.asset_type)}</span>
      <div class="watch-name-wrap">
        <a class="watch-name" href="#/asset/${encodeURIComponent(w.isin)}">${esc(w.name)}</a>
        <div class="watch-ids"><span class="watch-id"><code>${esc(w.isin)}</code>${copyBtnHtml(w.isin, 'ISIN')}</span>${w.wkn ? `<span class="watch-id-sep">·</span><span class="watch-id"><code>${esc(w.wkn)}</code>${copyBtnHtml(w.wkn, 'WKN')}</span>` : ''}</div>
        ${w.note ? `<div class="watch-note">${icon('tag', 12)} ${esc(w.note)}</div>` : ''}
      </div>
    </div>
    <div class="watch-price">
      <strong>${hasPrice ? fmtMoney(w.price_eur) : '—'}</strong>
      ${w.change_percent != null ? `<span class="delta ${tone(w.change_percent)}">${fmtPct(w.change_percent)}</span>` : `<span class="muted small">${w.error ? 'Price unavailable' : 'No quote'}</span>`}
    </div>
    <div class="watch-target">
      ${w.target_price != null ? `<span class="target-label">Target ${fmtMoney(w.target_price)}</span>` : '<span class="muted small">No target</span>'}
      ${w.at_target ? `<span class="badge badge-target">${icon('bell', 12)} At target</span>` : (w.target_price != null && hasPrice ? `<span class="muted small">${esc(targetDistanceText(w.distance_to_target_percent))}</span>` : '')}
    </div>
    <div class="watch-actions">
      <button type="button" class="icon-btn icon-btn-sm" data-edit-watch="${w.id}" aria-label="Edit ${esc(w.name)}" title="Edit watchlist entry">${icon('edit', 15)}</button>
      <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-watch="${w.id}" aria-label="Remove ${esc(w.name)} from watchlist" title="Remove from watchlist">${icon('trash', 15)}</button>
    </div>
  </div>`;
}

function bindPortfolioPage(view, data, pageToken) {
  const holdings = data.holdings || [];
  const summary = data.summary;

  const addHolding = () => openHoldingModal({ onSaved: () => { invalidateData(); refreshCurrentPage(); } });
  $('#pf-add-holding')?.addEventListener('click', addHolding);
  $('#pf-empty-add')?.addEventListener('click', addHolding);
  $('#pf-refresh')?.addEventListener('click', () => { invalidateData(); refreshCurrentPage(); });
  $('#pf-jump-analysis')?.addEventListener('click', () => {
    $('#pf-analysis')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $$('[data-edit-holding]', view).forEach((btn) => {
    btn.addEventListener('click', () => {
      const h = holdings.find((x) => String(x.id) === btn.dataset.editHolding);
      if (h) openHoldingModal({ existing: h, onSaved: () => { invalidateData(); refreshCurrentPage(); } });
    });
  });
  $$('[data-del-holding]', view).forEach((btn) => {
    btn.addEventListener('click', () => {
      const h = holdings.find((x) => String(x.id) === btn.dataset.delHolding);
      if (!h) return;
      confirmDialog({
        title: 'Remove holding?',
        message: `Remove ${h.name} (${fmtQty(h.quantity)} shares) from your portfolio? This only deletes the position; it does not touch your cash accounts.`,
        confirmLabel: 'Remove holding',
        danger: true,
        onConfirm: async () => {
          await API.delete(`/api/holdings/${h.id}`);
          toast(`${h.name} was removed from your portfolio.`, 'success');
          invalidateData();
          refreshCurrentPage();
        },
      });
    });
  });

  // Performance and risk analysis for the current allocation.
  let activeRange = '1y';
  let perfPeriod = { start: compareAddMonthsISO(todayISO(), -12), end: todayISO() };

  const updateRangeTabs = () => {
    $$('#pf-perf-ranges .range-tab').forEach((b) => {
      const on = b.dataset.range === activeRange;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  };

  const perfDuration = bindDurationControl($('#pf-perf-duration', view), {
    start: perfPeriod.start,
    end: perfPeriod.end,
    onChange: (start, end) => {
      activeRange = '';
      perfPeriod = { start, end };
      updateRangeTabs();
      void loadPerf('', perfPeriod);
    },
  });

  const setRiskPlaceholders = (loading) => {
    ['risk-vol', 'risk-dd', 'risk-sharpe', 'risk-annual'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = loading ? '…' : '—';
    });
  };

  const loadPerf = async (range, period = perfPeriod) => {
    activeRange = range;
    perfPeriod = period;
    updateRangeTabs();
    const runId = ++state.perf.token;
    state.perf.range = range || 'custom';
    state.perf.loading = true;
    state.perf.error = null;
    const chartEl = $('#pf-perf-chart');
    const chipsEl = $('#pf-perf-chips');
    if (chartEl) chartEl.innerHTML = skeletonBlock('270px', '14px');
    if (chipsEl) chipsEl.innerHTML = '<span class="chip-skeleton"></span><span class="chip-skeleton"></span><span class="chip-skeleton"></span>';
    setRiskPlaceholders(true);
    try {
      const perf = await API.get(`/api/portfolio/performance?start=${encodeURIComponent(perfPeriod.start)}&end=${encodeURIComponent(perfPeriod.end)}${portfolioIdQuery('&')}`);
      if (runId !== state.perf.token || pageToken !== state.renderToken) return;
      state.perf.data = perf;
      state.perf.loading = false;
      if (!chartEl) return;
      if (!perf.metrics || !perf.series || perf.series.length === 0) {
        chartEl.innerHTML = `<div class="chart-empty">${esc(perf.warnings?.[0] || 'Add holdings to see performance and risk.')}</div>`;
        if (chipsEl) chipsEl.innerHTML = '';
        setRiskPlaceholders(false);
        return;
      }
      const base = summary.total_value;
      let pts = perf.series.map((pt) => ({ date: pt.date, value: pt.index * base }));
      let m = perf.metrics;
      let inflationOn = false;
      if (inflationState.toggle) {
        try {
          const series = await loadInflationSeries(inflationState.series);
          if (runId !== state.perf.token || pageToken !== state.renderToken) return;
          if (series) {
            pts = deflatePoints(pts, series);
            const realIdx = deflatePoints(perf.series.map((pt) => ({ date: pt.date, value: pt.index })), series);
            const first = realIdx[0].value;
            const last = realIdx[realIdx.length - 1].value;
            const pr = first > 0 ? (last / first - 1) * 100 : 0;
            const days = Math.max(1, (new Date(realIdx[realIdx.length - 1].date) - new Date(realIdx[0].date)) / 86400000);
            const annual = (Math.pow(1 + pr / 100, 365 / days) - 1) * 100;
            let peak = -Infinity;
            let dd = 0;
            for (const p of realIdx) {
              if (p.value > peak) peak = p.value;
              if (peak > 0) dd = Math.min(dd, p.value / peak - 1);
            }
            let vol = m.volatility_percent;
            let sharpe = m.sharpe;
            const daily = [];
            for (let i = 1; i < realIdx.length; i += 1) {
              if (realIdx[i - 1].value > 0) daily.push(realIdx[i].value / realIdx[i - 1].value - 1);
            }
            if (daily.length >= 2) {
              const mean = daily.reduce((s, v) => s + v, 0) / daily.length;
              const variance = daily.reduce((s, v) => s + (v - mean) ** 2, 0) / (daily.length - 1);
              vol = Math.sqrt(variance) * Math.sqrt(252) * 100;
              sharpe = vol > 0 ? ((mean * 252 - 0.02) / (vol / 100)) : null;
            }
            m = { ...m, period_return_percent: pr, annual_return_percent: annual, volatility_percent: vol, max_drawdown_percent: dd * 100, sharpe };
            inflationOn = true;
          }
        } catch (err) { /* fall back to nominal values */ }
        if (runId !== state.perf.token || pageToken !== state.renderToken) return;
      }
      mountLineChart(chartEl, [{ name: inflationOn ? 'Current portfolio (inflation-adjusted)' : 'Current portfolio', color: '#8b5cf6', points: pts }], {
        height: 276,
        formatValue: (v) => fmtCompactMoney(v, 1),
        formatTooltipValue: (v) => fmtMoney(v),
        ariaLabel: 'Simulated value of the current portfolio allocation',
      });
      const noteEl = $('#pf-perf-note');
      if (noteEl) noteEl.innerHTML = `${inflationOn ? `Inflationsbereinigt mit ${esc(inflationLabel(inflationState.series))}. ` : ''}Simulation of today’s weights, buy-and-hold, in EUR. It is not your personal past return. Rebalancing and contributions are tested in the <a href="#/backtest">Backtest lab</a>.`;
      if (chipsEl) {
        chipsEl.innerHTML = `
          <span class="metric-chip"><span class="chip-label">Period return</span><strong class="${tone(m.period_return_percent)}">${fmtPct(m.period_return_percent)}</strong></span>
          <span class="metric-chip"><span class="chip-label">Per year</span><strong class="${tone(m.annual_return_percent)}">${fmtPct(m.annual_return_percent)}</strong></span>
          <span class="metric-chip"><span class="chip-label">Volatility</span><strong>${fmtPct(m.volatility_percent, 1, false)}</strong></span>
          <span class="metric-chip"><span class="chip-label">Max drawdown</span><strong class="neg">${fmtPct(m.max_drawdown_percent, 1, false)}</strong></span>
          <span class="metric-chip"><span class="chip-label">Sharpe</span><strong>${m.sharpe == null ? '—' : fmtNum(m.sharpe, 2)}</strong></span>`;
      }
      const setText = (id, text, cls) => {
        const el = document.getElementById(id);
        if (el) {
          el.textContent = text;
          if (cls) el.className = cls;
        }
      };
      setText('risk-vol', fmtPct(m.volatility_percent, 1, false));
      setText('risk-dd', fmtPct(m.max_drawdown_percent, 1, false), 'neg');
      setText('risk-sharpe', m.sharpe == null ? '—' : fmtNum(m.sharpe, 2));
      setText('risk-annual', fmtPct(m.annual_return_percent), tone(m.annual_return_percent));
      const warnEl = $('#pf-perf-warnings');
      if (warnEl) {
        warnEl.innerHTML = (perf.warnings || []).map((w) => `<div class="warning-item">${icon('alert', 14)}<span>${esc(w)}</span></div>`).join('');
      }
    } catch (err) {
      if (runId !== state.perf.token || pageToken !== state.renderToken) return;
      state.perf.loading = false;
      state.perf.error = err.message;
      setRiskPlaceholders(false);
      if (chartEl) {
        chartEl.innerHTML = errorState(err.message, { title: 'Could not load risk analysis', retryId: 'pf-perf-retry' });
        $('#pf-perf-retry')?.addEventListener('click', () => loadPerf(activeRange));
      }
      if (chipsEl) chipsEl.innerHTML = '';
    }
  };

  $$('#pf-perf-ranges .range-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const range = tab.dataset.range;
      if (!range || range === activeRange) return;
      const end = todayISO();
      const period = { start: compareAddMonthsISO(end, -(PF_RANGE_MONTHS[range] || 12)), end };
      perfDuration.set(period.start, period.end);
      void loadPerf(range, period);
    });
  });
  bindInflationControl($('#pf-perf-inflation', view), () => { void loadPerf(activeRange || 'custom', perfPeriod); });
  bindCopyButtons(view);
  loadPerf('1y', perfPeriod);
}

const PIE_COLORS = ['#8b5cf6', '#2dd4bf', '#fbbf24', '#fb7185', '#60a5fa', '#a3e635', '#f97316', '#e879f9', '#38bdf8', '#facc15'];

const AN_COLORS = ['#3b82f6', '#06b6d4', '#14b8a6', '#22c55e', '#eab308', '#f97316', '#ef4444', '#ec4899', '#a855f7', '#8b5cf6', '#0ea5e9', '#84cc16'];

const ANALYSIS_TABS = [
  { key: 'investments', label: 'Investments', icon: 'layers', color: '#3b82f6' },
  { key: 'classes', label: 'Asset classes', icon: 'container', color: '#14b8a6' },
  { key: 'regions', label: 'Regions', icon: 'globe', color: '#22c55e' },
  { key: 'sectors', label: 'Sectors', icon: 'pie', color: '#eab308' },
  { key: 'volatility', label: 'Volatility', icon: 'shieldCheck', color: '#f97316' },
  { key: 'currencies', label: 'Currencies', icon: 'wallet', color: '#ec4899' },
  { key: 'return', label: 'Return', icon: 'backtest', color: '#a855f7' },
];

function analysisTabsHtml(active) {
  return `<nav class="an-tabs" aria-label="Portfolio analysis sections">
    ${ANALYSIS_TABS.map((t) => {
      const common = `class="an-tab${t.key === active ? ' active' : ''}" style="--tab:${t.color}"`;
      const inner = `${icon(t.icon, 16)}<span>${esc(t.label)}</span>`;
      return `<button type="button" ${common} data-an-tab="${t.key}" role="tab" aria-selected="${t.key === active}">${inner}</button>`;
    }).join('')}
  </nav>`;
}

const COUNTRY_REGIONS = {
  'North America': [
    'United States', 'Canada', 'Mexico', 'Bermuda', 'Puerto Rico', 'Cayman Islands', 'Panama',
    'Costa Rica', 'Dominican Republic', 'Jamaica', 'Bahamas', 'El Salvador', 'Guatemala', 'Honduras',
    'Nicaragua', 'Trinidad and Tobago', 'Curaçao', 'Curacao', 'Barbados', 'Belize', 'Haiti', 'Anguilla',
    'Antigua and Barbuda', 'Aruba', 'Dominica', 'Grenada', 'Saint Kitts and Nevis', 'Saint Lucia',
    'Saint Vincent and the Grenadines', 'Turks and Caicos Islands', 'British Virgin Islands',
    'U.S. Virgin Islands',
  ],
  'South America': [
    'Brazil', 'Argentina', 'Chile', 'Colombia', 'Peru', 'Bolivia', 'Ecuador', 'Paraguay', 'Uruguay',
    'Venezuela', 'Suriname', 'Guyana', 'French Guiana', 'Falkland Islands',
  ],
  Europe: [
    'United Kingdom', 'Ireland', 'Germany', 'France', 'Switzerland', 'Netherlands', 'Italy', 'Spain',
    'Sweden', 'Denmark', 'Norway', 'Finland', 'Belgium', 'Austria', 'Portugal', 'Poland', 'Czechia',
    'Hungary', 'Greece', 'Luxembourg', 'Iceland', 'Romania', 'Turkey', 'Russia', 'Ukraine', 'Estonia',
    'Latvia', 'Lithuania', 'Slovenia', 'Slovakia', 'Croatia', 'Bulgaria', 'Serbia', 'Malta', 'Cyprus',
    'Monaco', 'Liechtenstein', 'Jersey', 'Guernsey', 'Isle of Man', 'Gibraltar', 'Faroe Islands',
    'Georgia', 'Andorra', 'Bosnia and Herzegovina', 'North Macedonia', 'Albania', 'Moldova', 'Belarus',
    'Armenia', 'Azerbaijan', 'Kazakhstan', 'Montenegro', 'Kosovo', 'San Marino',
  ],
  Asia: [
    'Japan', 'China', 'Taiwan', 'South Korea', 'India', 'Hong Kong', 'Singapore', 'Indonesia', 'Thailand',
    'Malaysia', 'Philippines', 'Vietnam', 'Pakistan', 'Bangladesh', 'Sri Lanka', 'Israel', 'Saudi Arabia',
    'United Arab Emirates', 'Qatar', 'Kuwait', 'Bahrain', 'Oman', 'Jordan', 'Lebanon', 'Iraq', 'Iran',
    'Macao', 'Macau', 'Mongolia', 'Myanmar', 'Cambodia', 'Laos', 'Brunei', 'Nepal', 'Uzbekistan',
    'Maldives', 'Bhutan', 'Kyrgyzstan', 'Tajikistan', 'Turkmenistan', 'Palestine',
  ],
  Oceania: [
    'Australia', 'New Zealand', 'Papua New Guinea', 'Fiji', 'New Caledonia', 'Solomon Islands', 'Vanuatu',
    'Samoa', 'Tonga', 'French Polynesia', 'Guam', 'Marshall Islands', 'Palau', 'Cook Islands', 'Nauru', 'Tuvalu',
  ],
  Africa: [
    'South Africa', 'Egypt', 'Morocco', 'Nigeria', 'Kenya', 'Ghana', 'Tunisia', 'Mauritius', 'Ethiopia',
    'Tanzania', 'Uganda', 'Zambia', 'Zimbabwe', 'Botswana', 'Namibia', 'Senegal', 'Ivory Coast', 'Cameroon',
    'Algeria', 'Libya', 'Angola', 'Mozambique', 'Rwanda', 'Malawi', 'Madagascar', 'Gabon', 'Seychelles',
    'Cabo Verde', 'Eswatini', 'Lesotho', 'Mauritania', 'Djibouti', 'Somalia', 'Chad', 'Guinea', 'Gambia',
    'Burundi', 'Burkina Faso', 'Mali', 'Niger', 'Benin', 'Togo', 'Sierra Leone', 'Liberia',
    'Democratic Republic of the Congo', 'Republic of the Congo', 'Central African Republic', 'Equatorial Guinea',
    'Guinea-Bissau', 'South Sudan', 'Eritrea',
  ],
};

const COUNTRY_REGION_MAP = (() => {
  const map = new Map();
  for (const [region, names] of Object.entries(COUNTRY_REGIONS)) {
    for (const name of names) map.set(name.toLowerCase(), region);
  }
  return map;
})();

function countryRegion(name) {
  const raw = String(name || '').trim();
  if (!raw || ltIsMuted(raw)) return 'Not classified';
  return COUNTRY_REGION_MAP.get(raw.toLowerCase()) || 'Other';
}

function bindDonutDetail(rootEl, slices, onPick) {
  if (!rootEl) return;
  const items = (slices || []).filter((s) => Number(s.value) > 0);
  const svg = rootEl.querySelector('.donut-svg');
  const valueEl = svg ? svg.querySelector('.donut-center-value') : null;
  const labelEl = svg ? svg.querySelector('.donut-center-label') : null;
  const baseValue = valueEl ? valueEl.textContent : '';
  const baseLabel = labelEl ? labelEl.textContent : '';
  const showHover = (slice) => {
    if (!slice) return;
    if (valueEl && slice.hoverValue) valueEl.textContent = slice.hoverValue;
    if (labelEl && slice.hoverLabel) labelEl.textContent = slice.hoverLabel;
  };
  const clearHover = () => {
    if (valueEl) valueEl.textContent = baseValue;
    if (labelEl) labelEl.textContent = baseLabel;
  };
  rootEl.querySelectorAll('.donut-slice').forEach((el) => {
    const sliceAt = () => items[Number(el.dataset.sliceIndex)];
    const pick = () => {
      const slice = sliceAt();
      if (slice) onPick(slice);
    };
    el.addEventListener('pointerenter', () => showHover(sliceAt()));
    el.addEventListener('pointerleave', clearHover);
    el.addEventListener('focus', () => showHover(sliceAt()));
    el.addEventListener('blur', clearHover);
    el.addEventListener('click', pick);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        pick();
      }
    });
  });
}

function analysisSecurityCell(h) {
  const href = `#/asset/${encodeURIComponent(h.isin)}`;
  return `<div class="table-security"><div class="security-info"><a class="sec-name" href="${href}">${esc(h.name)}</a><span class="sec-meta"><span class="sec-id"><code>${esc(h.isin)}</code></span>${typeBadge(h.asset_type)}</span></div></div>`;
}

function portfolioReturnSlices(holdings) {
  const rows = (holdings || [])
    .map((h) => ({ holding: h, pnl: Number(h.pnl) }))
    .filter((r) => Number.isFinite(r.pnl) && Math.abs(r.pnl) > 0.005)
    .sort((a, b) => Math.abs(b.pnl) - Math.abs(a.pnl));
  const totalAbs = rows.reduce((sum, r) => sum + Math.abs(r.pnl), 0) || 1;
  return rows.map((r, i) => ({
    label: r.holding.name,
    value: Math.abs(r.pnl),
    weight: (Math.abs(r.pnl) / totalAbs) * 100,
    color: r.pnl < 0 ? '#fb7185' : PIE_COLORS[i % PIE_COLORS.length],
    pnl: r.pnl,
    holding: r.holding,
  }));
}

function seriesAnnualVolatility(points) {
  const closes = (points || []).map((p) => Number(p.close)).filter((v) => Number.isFinite(v) && v > 0);
  if (closes.length < 3) return null;
  const rets = [];
  for (let i = 1; i < closes.length; i++) rets.push(closes[i] / closes[i - 1] - 1);
  if (rets.length < 2) return null;
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const variance = rets.reduce((a, b) => a + (b - mean) ** 2, 0) / (rets.length - 1);
  const vol = Math.sqrt(variance) * Math.sqrt(252) * 100;
  return Number.isFinite(vol) ? vol : null;
}

async function analyzeVolatility(holdings) {
  const priced = (holdings || []).filter((h) => h && h.isin && Number(h.market_value) > 0);
  if (!priced.length) return { rows: [], missing: [] };
  const results = await Promise.all(priced.map(async (h) => {
    try {
      const data = await API.get(`/api/instruments/${encodeURIComponent(h.isin)}/history?range=1y`);
      return { h, vol: seriesAnnualVolatility(data.history?.points) };
    } catch (err) {
      return { h, vol: null };
    }
  }));
  const rows = results
    .filter((r) => r.vol != null && r.vol > 0)
    .map((r) => ({ holding: r.h, vol: r.vol, weight: Number(r.h.weight) || 0, risk: (Number(r.h.weight) || 0) * r.vol }))
    .sort((a, b) => b.risk - a.risk);
  const missing = results.filter((r) => r.vol == null).map((r) => r.h.name);
  return { rows, missing };
}

async function anLoadFundamentals(holdings) {
  const map = {};
  const isins = [...new Set((holdings || []).map((h) => String(h.isin || '').trim().toUpperCase()).filter(Boolean))];
  await Promise.all(isins.map(async (isin) => {
    try {
      map[isin] = await API.get(`/api/instruments/${encodeURIComponent(isin)}/fundamentals`);
    } catch (err) {
      // No look-through data for this holding.
    }
  }));
  return map;
}

function anGroupHoldings(holdings, keyFor) {
  const groups = new Map();
  for (const h of holdings) {
    const label = keyFor(h) || 'Other';
    if (!groups.has(label)) groups.set(label, { label, value: 0, items: [] });
    const g = groups.get(label);
    g.value += Number(h.market_value) || 44;
    g.items.push(h);
  }
  return [...groups.values()].filter((g) => g.value > 0).sort((a, b) => b.value - a.value);
}

function anIsOtherLabel(label) {
  return ltIsMuted(label) || /^other positions$/i.test(String(label || '').trim());
}

/** Sort largest first, but keep catch-all buckets ("Other positions", "Other", "Not classified") at the end. */
function anSortChildren(children) {
  return children.slice().sort((a, b) => {
    const other = (anIsOtherLabel(a.label) ? 1 : 0) - (anIsOtherLabel(b.label) ? 1 : 0);
    if (other !== 0) return other;
    return (Number(b.value) || 0) - (Number(a.value) || 0);
  });
}

function anMergeSources(sourceLists) {
  const map = new Map();
  for (const list of sourceLists || []) {
    for (const s of list || []) {
      const name = String(s.name || '').trim();
      if (!name || !(Number(s.weight) > 0)) continue;
      const key = s.direct ? 'direct' : `${String(s.isin || '').toUpperCase()}|${name.toLowerCase()}`;
      const row = map.get(key) || {
        name,
        isin: s.isin || null,
        weight: 0,
        fund_weight: s.direct ? null : 0,
        direct: Boolean(s.direct),
      };
      row.weight += Number(s.weight) || 0;
      if (!row.direct && s.fund_weight != null) row.fund_weight += Number(s.fund_weight) || 0;
      if (!row.isin && s.isin) row.isin = s.isin;
      map.set(key, row);
    }
  }
  return [...map.values()]
    .map((s) => ({
      ...s,
      weight: Math.round(s.weight * 10000) / 10000,
      fund_weight: s.direct || !(s.fund_weight > 0) ? null : Math.round((s.fund_weight || 0) * 10000) / 10000,
    }))
    .sort((a, b) => {
      const direct = (b.direct ? 1 : 0) - (a.direct ? 1 : 0);
      if (direct !== 0) return direct;
      return b.weight - a.weight;
    });
}

function anFundChildren(holding, fundamentalsMap) {
  const isin = String(holding.isin || '').trim().toUpperCase();
  const pos = { isin, name: holding.name, asset_type: holding.asset_type, weight: 100 };
  const map = {};
  if (fundamentalsMap && fundamentalsMap[isin]) map[isin] = fundamentalsMap[isin];
  const fund = map[isin] || null;
  const hasHoldings = !!(fund && fund.composition && (fund.composition.holdings || []).some((h) => Number(h.weight_percent) > 0));
  if (!hasHoldings) return [];
  const lt = buildLookthrough([pos], map);
  const rows = lt.breakdown || [];
  const named = rows.filter((r) => r.kind === 'asset' && Number(r.weight_percent) > 0);
  if (!named.length) return [];
  const value = Number(holding.market_value) || 0;
  const children = named.map((r) => {
    const w = Number(r.weight_percent) || 0;
    const v = (value * w) / 100;
    return {
      label: r.name,
      value: v,
      leaf: { kind: 'slice', slice: { label: r.name, value: v, weight: w, weightLabel: 'Share of fund', isin: r.isin, symbol: r.symbol, meta: r.meta, kind: r.kind, sources: r.sources || [] } },
    };
  });
  const residualRows = rows.filter((r) => r.kind === 'residual');
  const otherWeight = rows.filter((r) => r.kind === 'residual' || r.kind === 'fund').reduce((sum, r) => sum + (Number(r.weight_percent) || 0), 0);
  if (otherWeight > 0.05) {
    const v = (value * otherWeight) / 100;
    children.push({
      label: 'Other positions',
      value: v,
      leaf: {
        kind: 'slice',
        slice: {
          label: 'Other positions',
          value: v,
          weight: otherWeight,
          weightLabel: 'Share of fund',
          kind: 'residual',
          meta: `Rest of ${holding.name} not in its top holdings`,
          sources: anMergeSources(residualRows.map((r) => r.sources)),
        },
      },
    });
  }
  return anSortChildren(children);
}

function anAssetChildren(lt, total) {
  const rows = lt && lt.breakdown ? lt.breakdown : [];
  const children = [];
  let other = 0;
  const otherSourceLists = [];
  for (const r of rows) {
    const w = Number(r.weight_percent) || 0;
    if (w <= 0) continue;
    if (r.kind === 'residual') {
      other += w;
      otherSourceLists.push(r.sources || []);
      continue;
    }
    const v = (total * w) / 100;
    children.push({
      label: r.name,
      value: v,
      leaf: { kind: 'slice', slice: { label: r.name, value: v, weight: w, isin: r.isin, symbol: r.symbol, meta: r.meta, kind: r.kind, sources: r.sources || [] } },
    });
  }
  if (other > 0.005) {
    const v = (total * other) / 100;
    children.push({
      label: 'Other positions',
      value: v,
      leaf: {
        kind: 'slice',
        slice: {
          label: 'Other positions',
          value: v,
          weight: other,
          kind: 'residual',
          meta: 'Parts of funds that are not in their top holdings',
          sources: anMergeSources(otherSourceLists),
        },
      },
    });
  }
  return anSortChildren(children);
}

function anRegionChildren(lt, total) {
  const countries = ((lt && lt.countries) || []).filter((c) => Number(c.weight_percent) > 0);
  const groups = new Map();
  for (const c of countries) {
    const region = countryRegion(c.name);
    if (!groups.has(region)) groups.set(region, []);
    groups.get(region).push(c);
  }
  const children = [...groups.entries()].map(([region, rows]) => {
    const sub = rows.map((r) => {
      const w = Number(r.weight_percent) || 0;
      const v = (total * w) / 100;
      return {
        label: r.name,
        value: v,
        leaf: { kind: 'slice', slice: { label: r.name, value: v, weight: w, group: region } },
      };
    }).sort((a, b) => b.value - a.value);
    const value = sub.reduce((sum, s) => sum + s.value, 0);
    return { label: region, value, children: sub };
  });
  return anSortChildren(children);
}

function anMapLimit(items, limit, fn) {
  const queue = items.slice();
  const run = async () => {
    while (queue.length) {
      const item = queue.shift();
      await fn(item);
    }
  };
  return Promise.all(Array.from({ length: Math.min(limit, queue.length) }, run));
}

function anProfileFor(ctx, key) {
  const raw = String(key || '').trim();
  if (!raw) return Promise.resolve(null);
  const cacheKey = raw.toUpperCase();
  if (!ctx.profileCache) ctx.profileCache = new Map();
  if (ctx.profileCache.has(cacheKey)) return ctx.profileCache.get(cacheKey);
  const req = (async () => {
    const fund = ctx.fundamentals && (ctx.fundamentals[cacheKey] || ctx.fundamentals[raw]);
    if (fund && fund.profile && (fund.profile.sector || fund.profile.industry)) return fund.profile;
    try {
      return await API.get(`/api/instruments/${encodeURIComponent(raw)}/profile`);
    } catch (err) {
      return null;
    }
  })();
  ctx.profileCache.set(cacheKey, req);
  return req;
}

function anIsFundPosition(ctx, pos) {
  const isin = String(pos.isin || '').trim().toUpperCase();
  const fund = (ctx.fundamentals && (ctx.fundamentals[isin] || ctx.fundamentals[pos.isin])) || null;
  const comp = fund && fund.composition ? fund.composition : null;
  const profile = fund && fund.profile ? fund.profile : null;
  const holdingRows = ((comp && comp.holdings) || []).filter((h) => Number(h.weight_percent) > 0 && String(h.name || h.isin || h.symbol || '').trim());
  const sectorRows = ((comp && comp.sectors) || []).filter((s) => Number(s.weight_percent) > 0 && String(s.name || '').trim());
  const assetLabel = `${pos.asset_type || ''} ${(fund && fund.asset_type) || ''}`.toLowerCase();
  const hasProfile = !!(profile && (profile.country || profile.sector || profile.industry));
  const hasComposition = !!(holdingRows.length || sectorRows.length);
  return /etf|fund/.test(assetLabel) || (!hasProfile && hasComposition);
}

/** Split each sector into industries using company profiles of the holdings and fund top holdings. */
function anBuildSectorIndustries(ctx) {
  if (ctx.sectorIndustriesPromise) return ctx.sectorIndustriesPromise;
  ctx.sectorIndustriesPromise = (async () => {
    const lt = ctx.lookthrough || {};
    const total = ctx.total || 0;
    const sectorTotals = new Map();
    for (const row of lt.sectors || []) {
      const w = Number(row.weight_percent) || 0;
      if (w > 0) {
        const label = canonicalSector(row.name);
        sectorTotals.set(label.toLowerCase(), label);
      }
    }

    const keys = new Set();
    for (const pos of ctx.holdings || []) {
      const isin = String(pos.isin || '').trim().toUpperCase();
      const fund = (ctx.fundamentals && (ctx.fundamentals[isin] || ctx.fundamentals[pos.isin])) || null;
      if (anIsFundPosition(ctx, pos)) {
        for (const h of (fund && fund.composition && fund.composition.holdings) || []) {
          if (!(Number(h.weight_percent) > 0)) continue;
          const key = h.isin || h.symbol;
          if (key) keys.add(String(key).trim());
        }
      } else {
        const profile = fund && fund.profile;
        if (!(profile && profile.sector) && pos.isin) keys.add(String(pos.isin).trim());
      }
    }
    await anMapLimit([...keys], 6, (key) => anProfileFor(ctx, key));

    const industries = new Map();
    const addIndustry = (sectorKey, industry, weight) => {
      if (!(weight > 0) || !sectorTotals.has(sectorKey)) return;
      if (!industries.has(sectorKey)) industries.set(sectorKey, new Map());
      const map = industries.get(sectorKey);
      const name = String(industry || '').trim() || 'Other';
      map.set(name, (map.get(name) || 0) + weight);
    };
    const portfolioWeight = (h) => {
      const value = Number(h.market_value) || 0;
      return total > 0 ? (value / total) * 100 : (Number(h.weight) || 0);
    };
    const unclassifiedKey = canonicalSector(LT_UNCLASSIFIED).toLowerCase();

    for (const pos of ctx.holdings || []) {
      const pct = portfolioWeight(pos);
      if (!(pct > 0)) continue;
      const isin = String(pos.isin || '').trim().toUpperCase();
      const fund = (ctx.fundamentals && (ctx.fundamentals[isin] || ctx.fundamentals[pos.isin])) || null;
      if (anIsFundPosition(ctx, pos)) {
        const comp = fund && fund.composition ? fund.composition : null;
        const sectorRows = ((comp && comp.sectors) || []).filter((s) => Number(s.weight_percent) > 0 && String(s.name || '').trim());
        if (!sectorRows.length) {
          addIndustry(unclassifiedKey, LT_UNCLASSIFIED, pct);
          continue;
        }
        const sectorKnown = new Map();
        for (const row of sectorRows) {
          const key = canonicalSector(row.name).toLowerCase();
          if (!sectorTotals.has(key)) continue;
          const w = (pct * Number(row.weight_percent)) / 100;
          const prev = sectorKnown.get(key) || { total: 0, known: 0 };
          prev.total += w;
          sectorKnown.set(key, prev);
        }
        for (const h of (comp && comp.holdings) || []) {
          const hw = Number(h.weight_percent) || 0;
          if (!(hw > 0)) continue;
          const key = h.isin || h.symbol;
          if (!key) continue;
          const profile = await anProfileFor(ctx, key);
          if (!profile || !profile.sector) continue;
          const secKey = canonicalSector(profile.sector).toLowerCase();
          const entry = sectorKnown.get(secKey);
          if (!entry) continue;
          const contribution = (pct * hw) / 100;
          addIndustry(secKey, profile.industry, contribution);
          entry.known += contribution;
        }
        for (const [secKey, entry] of sectorKnown.entries()) {
          const residual = entry.total - entry.known;
          if (residual > 0.0001) addIndustry(secKey, 'Other', residual);
        }
      } else {
        const profile = await anProfileFor(ctx, pos.isin);
        if (profile && profile.sector) {
          addIndustry(canonicalSector(profile.sector).toLowerCase(), profile.industry, pct);
        } else {
          addIndustry(unclassifiedKey, LT_UNCLASSIFIED, pct);
        }
      }
    }

    const result = new Map();
    for (const [secKey, map] of industries.entries()) {
      const children = [...map.entries()]
        .map(([label, weight]) => ({ label, value: (total * weight) / 100, weight }))
        .filter((c) => c.value > 0)
        .sort((a, b) => b.value - a.value);
      result.set(secKey, children);
    }
    return result;
  })();
  return ctx.sectorIndustriesPromise;
}

function anSectorChildren(ctx, total) {
  return ((ctx.lookthrough && ctx.lookthrough.sectors) || [])
    .filter((r) => Number(r.weight_percent) > 0)
    .map((r) => {
      const w = Number(r.weight_percent) || 0;
      const v = (total * w) / 100;
      const key = canonicalSector(r.name).toLowerCase();
      return {
        label: r.name,
        value: v,
        weight: w,
        loadChildren: async () => {
          const map = await anBuildSectorIndustries(ctx);
          return map.get(key) || [];
        },
      };
    });
}

function anGroupModel(ctx, dim, title, keyFor) {
  const groups = anGroupHoldings(ctx.holdings, keyFor);
  const children = anSortChildren(groups.map((g) => ({
    label: g.label,
    value: g.value,
    children: g.items.slice().sort((a, b) => (Number(b.market_value) || 0) - (Number(a.market_value) || 0)).map((h) => ({
      label: h.name,
      value: Number(h.market_value) || 0,
      leaf: { kind: 'holding', holding: h },
    })),
  })));
  return {
    dim,
    title,
    centerMode: 'money',
    value: ctx.total,
    rootValueText: fmtMoney(ctx.total),
    rootLabel: 'Portfolio',
    children,
  };
}

function anModelFor(ctx, dim) {
  const { holdings, total, summary, lookthrough } = ctx;
  if (dim === 'investments') {
    const children = holdings.map((h) => {
      const kids = anFundChildren(h, ctx.fundamentals);
      return {
        label: h.name,
        value: Number(h.market_value) || 0,
        leaf: { kind: 'holding', holding: h },
        children: kids.length ? kids : undefined,
      };
    });
    return {
      dim,
      title: 'Investments',
      centerMode: 'money',
      value: total,
      rootValueText: fmtMoney(total),
      rootLabel: 'Portfolio',
      children,
      note: 'Click a fund to see the companies inside it.',
    };
  }
  if (dim === 'classes') {
    return anGroupModel(ctx, dim, 'Asset classes', (h) => h.asset_type || 'Other');
  }
  if (dim === 'currencies') {
    return anGroupModel(ctx, dim, 'Currencies', (h) => String(h.quote_currency || h.currency || 'EUR').toUpperCase());
  }
  if (dim === 'regions') {
    return {
      dim,
      title: 'Regions',
      centerMode: 'money',
      value: total,
      rootValueText: fmtMoney(total),
      rootLabel: 'Portfolio',
      children: anRegionChildren(lookthrough, total),
      note: 'Regions group the countries from the look-through of your holdings and funds. Click a region to see its countries.',
    };
  }
  if (dim === 'sectors') {
    return {
      dim,
      title: 'Sectors',
      centerMode: 'money',
      value: total,
      rootValueText: fmtMoney(total),
      rootLabel: 'Portfolio',
      children: anSectorChildren(ctx, total),
      note: 'Sector weights use the look-through mix of your holdings and funds. Click a sector to see its industries.',
    };
  }
  if (dim === 'assets') {
    return {
      dim,
      title: 'Underlying assets',
      centerMode: 'money',
      value: total,
      rootValueText: fmtMoney(total),
      rootLabel: 'Portfolio',
      children: anAssetChildren(lookthrough, total),
      note: 'Each fund is split into its individual holdings. Other positions are fund parts that are not in their top holdings.',
    };
  }
  if (dim === 'return') {
    const slices = portfolioReturnSlices(holdings);
    return {
      dim,
      title: 'Return',
      centerMode: 'percent',
      value: slices.reduce((sum, sl) => sum + sl.value, 0) || 1,
      rootValueText: fmtPct(Number(summary.total_pnl_percent) || 0, 1),
      rootLabel: 'Total return',
      children: slices.map((sl) => ({
        label: sl.label,
        value: sl.value,
        color: sl.color,
        leaf: { kind: 'return', slice: sl },
      })),
      emptyText: 'No profit or loss yet.',
      note: 'Each slice is a position\'s share of the total profit and loss (absolute). Green = gain, red = loss.',
    };
  }
  return {
    dim,
    title: 'Investments',
    centerMode: 'money',
    value: total,
    rootValueText: fmtMoney(total),
    rootLabel: 'Portfolio',
    children: [],
  };
}

function anShortLabel(text, max = 24) {
  const s = String(text || '');
  return s.length > max ? `${s.slice(0, max - 1).trim()}…` : s;
}

function anCenterMoney(value) {
  const v = Number(value) || 0;
  return Math.abs(v) >= 1e6 ? fmtCompactMoney(v, 2) : fmtMoney(v);
}

function anChildColor(child, i) {
  return child.color || AN_COLORS[i % AN_COLORS.length];
}

function anSlicesFor(model, children) {
  return children.map((c, i) => {
    const pct = model.value > 0 ? (Number(c.value) / model.value) * 100 : 0;
    return {
      label: c.label,
      value: Number(c.value) || 0,
      color: anChildColor(c, i),
      child: c,
      hoverValue: model.centerMode === 'money' ? anCenterMoney(c.value) : fmtPct(pct, 1, false),
      hoverLabel: anShortLabel(c.label),
    };
  });
}

function anPanelHtml(model, stack) {
  const node = stack.length ? stack[stack.length - 1] : null;
  const source = node ? (node.children || []) : (model.children || []);
  const children = source.filter((c) => Number(c.value) > 0);
  const slices = anSlicesFor(model, children);

  let centerValue;
  let centerLabel;
  if (node) {
    centerValue = model.centerMode === 'money' ? anCenterMoney(node.value) : fmtPct((node.value / (model.value || 1)) * 100, 1, false);
    centerLabel = anShortLabel(node.label);
  } else {
    centerValue = model.rootValueText;
    centerLabel = anShortLabel(model.rootLabel);
  }

  const rows = children.map((c, i) => {
    const pct = model.value > 0 ? (Number(c.value) / model.value) * 100 : 0;
    const color = anChildColor(c, i);
    const drillable = Boolean((c.children && c.children.length) || typeof c.loadChildren === 'function');
    const inner = `<span class="an-row-top"><span class="an-dot" style="background:${color}"></span><span class="an-row-name">${esc(c.label)}</span></span>
        <span class="an-row-bar-wrap"><span class="an-row-bar"><span style="width:${Math.max(0, Math.min(100, pct)).toFixed(2)}%;background:${color}"></span></span><span class="an-row-pct">${fmtPct(pct, 2, false)}</span></span>`;
    if (!drillable) return `<div class="an-row an-row-static">${inner}</div>`;
    return `<button type="button" class="an-row" data-an-row="${i}" aria-label="${esc(c.label)}: ${fmtPct(pct, 2, false)}. Show breakdown">${inner}</button>`;
  }).join('');

  const listHead = node
    ? `<button type="button" class="an-back" id="an-back">${icon('chevronLeft', 15)} <span>${esc(model.title)}</span></button>
       <div class="an-list-title"><h2>${esc(node.label)}</h2><strong>${fmtPct((node.value / (model.value || 1)) * 100, 2, false)}</strong></div>`
    : `<div class="an-list-title"><h2>${esc(model.title)}</h2></div>`;

  const loading = Boolean(node && node.loading);
  const emptyText = `<div class="empty-inline">${esc(loading ? 'Loading industry breakdown…' : (model.emptyText || 'No data for this view yet.'))}</div>`;
  const drillable = children.some((c) => (c.children && c.children.length) || typeof c.loadChildren === 'function');

  return `<div class="an-panel-grid">
      <div class="an-donut-col">
        ${slices.length ? donutChart(slices, {
          size: 320,
          stroke: 48,
          centerValue,
          centerLabel,
          ariaLabel: model.title,
          interactive: drillable,
        }) : emptyText}
      </div>
      <div class="an-side-col">
        <div class="an-list-head">${listHead}</div>
        <div class="an-list" id="an-list">${rows || emptyText}</div>
      </div>
    </div>
    ${model.note ? `<p class="chart-note an-note">${icon('info', 14)} ${esc(model.note)}</p>` : ''}`;
}

function mountAnalysisPanel(panelEl, model) {
  if (!panelEl) return;
  const stack = [];
  const pickChild = (child) => {
    if (!child) return;
    if (child.children && child.children.length) {
      stack.push(child);
      paint();
      return;
    }
    if (typeof child.loadChildren === 'function' && !child.children && !child.loading) {
      child.loading = true;
      stack.push(child);
      paint();
      Promise.resolve()
        .then(() => child.loadChildren())
        .then((kids) => { child.children = Array.isArray(kids) ? kids : []; })
        .catch(() => { child.children = []; })
        .finally(() => {
          child.loading = false;
          if (panelEl.isConnected && stack[stack.length - 1] === child) paint();
        });
    }
  };
  const paint = () => {
    panelEl.innerHTML = anPanelHtml(model, stack);
    const node = stack.length ? stack[stack.length - 1] : null;
    const source = node ? (node.children || []) : (model.children || []);
    const children = source.filter((c) => Number(c.value) > 0);
    const slices = anSlicesFor(model, children);
    bindDonutDetail(panelEl, slices, (slice) => pickChild(slice.child));
    panelEl.querySelectorAll('[data-an-row]').forEach((btn) => {
      btn.addEventListener('click', () => pickChild(children[Number(btn.dataset.anRow)]));
    });
    panelEl.querySelector('#an-back')?.addEventListener('click', () => {
      stack.pop();
      paint();
    });
  };
  paint();
}

function anPositionsTableHtml(holdings) {
  const total = holdings.reduce((s, h) => s + (Number(h.market_value) || 0), 0) || 0;
  const rows = holdings.map((h) => `<tr>
      <td${textSortAttr(h.name)}>${analysisSecurityCell(h)}</td>
      <td class="num"${numSortAttr(h.quantity)}>${fmtQty(h.quantity)}</td>
      <td class="num"${numSortAttr(h.price_eur)}>${h.price_eur != null ? fmtMoney(h.price_eur) : '—'}</td>
      <td class="num"${numSortAttr(h.market_value)}><strong>${fmtMoney(h.market_value)}</strong></td>
      <td class="num"${numSortAttr(h.weight)}>${fmtPct(Number(h.weight) || 0, 1, false)}</td>
    </tr>`).join('');
  return `<section class="card">
      <div class="card-head">
        <div>
          <div class="card-kicker">${icon('layers', 15)} Positions</div>
          <h2 class="card-title">Holdings in detail</h2>
        </div>
        <span class="fund-card-tag">${holdings.length} ${holdings.length === 1 ? 'position' : 'positions'}</span>
      </div>
      <div class="table-wrap">
        <table class="data-table" data-sort-table="an-positions">
          <thead><tr>
            ${sortHeaderHtml('Security', 'text')}
            ${sortHeaderHtml('Quantity', 'num', 'num')}
            ${sortHeaderHtml('Price (EUR)', 'num', 'num')}
            ${sortHeaderHtml('Market value', 'num', 'num')}
            ${sortHeaderHtml('Weight', 'num', 'num')}
          </tr></thead>
          <tbody>${rows}</tbody>
          <tfoot><tr class="analysis-total-row"><td>Total</td><td class="num"></td><td class="num"></td><td class="num">${fmtMoney(total)}</td><td class="num">100.0%</td></tr></tfoot>
        </table>
      </div>
    </section>`;
}

function anReturnTableHtml(holdings, summary) {
  const slices = portfolioReturnSlices(holdings);
  const rowsSorted = (holdings || [])
    .filter((h) => Number.isFinite(Number(h.pnl)))
    .slice()
    .sort((a, b) => Math.abs(Number(b.pnl)) - Math.abs(Number(a.pnl)));
  const totalAbs = slices.reduce((sum, sl) => sum + sl.value, 0) || 1;
  const totalCost = holdings.reduce((sum, h) => sum + (Number(h.cost_basis) || 0), 0);
  const totalValue = holdings.reduce((sum, h) => sum + (Number(h.market_value) || 0), 0);
  const totalPnl = totalValue - totalCost;
  const rows = rowsSorted.map((h) => {
    const pnl = Number(h.pnl) || 0;
    const share = Math.abs(pnl) > 0.005 ? (Math.abs(pnl) / totalAbs) * 100 : null;
    return `<tr>
      <td${textSortAttr(h.name)}>${analysisSecurityCell(h)}</td>
      <td class="num"${numSortAttr(h.cost_basis)}>${fmtMoney(h.cost_basis)}</td>
      <td class="num"${numSortAttr(h.market_value)}>${fmtMoney(h.market_value)}</td>
      <td class="num"${numSortAttr(pnl)}><strong class="${tone(pnl)}">${fmtSignedMoney(pnl)}</strong></td>
      <td class="num"${numSortAttr(h.pnl_percent)}><span class="${tone(h.pnl_percent)}">${fmtPct(h.pnl_percent)}</span></td>
      <td class="num"${numSortAttr(share)}>${share != null ? fmtPct(share, 1, false) : '—'}</td>
    </tr>`;
  }).join('');
  return `<section class="card">
      <div class="card-head">
        <div>
          <div class="card-kicker">${icon('list', 15)} Positions</div>
          <h2 class="card-title">Return by position</h2>
        </div>
        <span class="fund-card-tag">${rowsSorted.length} ${rowsSorted.length === 1 ? 'position' : 'positions'}</span>
      </div>
      <div class="table-wrap">
        <table class="data-table" data-sort-table="an-return">
          <thead><tr>
            ${sortHeaderHtml('Security', 'text')}
            ${sortHeaderHtml('Cost basis', 'num', 'num')}
            ${sortHeaderHtml('Market value', 'num', 'num')}
            ${sortHeaderHtml('Profit / loss', 'num', 'num')}
            ${sortHeaderHtml('Return', 'num', 'num')}
            ${sortHeaderHtml('Share of P / L', 'num', 'num')}
          </tr></thead>
          <tbody>${rows}</tbody>
          <tfoot><tr class="analysis-total-row">
            <td>Total</td>
            <td class="num">${fmtMoney(totalCost)}</td>
            <td class="num">${fmtMoney(totalValue)}</td>
            <td class="num ${tone(totalPnl)}">${fmtSignedMoney(totalPnl)}</td>
            <td class="num ${tone(summary.total_pnl_percent)}">${fmtPct(summary.total_pnl_percent)}</td>
            <td class="num">100.0%</td>
          </tr></tfoot>
        </table>
      </div>
      <p class="table-note">${icon('info', 14)} Return is profit or loss divided by cost basis. Click a column header to sort.</p>
    </section>`;
}

function anSourceSummaryHtml(sources) {
  const list = (sources || []).filter((s) => Number(s.weight) > 0);
  if (!list.length) return '<span class="muted small">—</span>';
  return `<div class="an-source-list">${list.map((s) => `<span class="an-source-line">${s.direct
    ? '<strong>Direct holding</strong>'
    : `${s.isin ? `<a href="#/asset/${encodeURIComponent(s.isin)}">${esc(s.name)}</a>` : `<span>${esc(s.name)}</span>`}${s.fund_weight != null ? ` <span class="muted small">${fmtNum(s.fund_weight, 2)}% of fund</span>` : ''}`}<span class="an-source-pct">${fmtPct(s.weight, 2, false)}</span></span>`).join('')}</div>`;
}

function anAssetRowsFromLookthrough(lt, total) {
  const rows = (lt && lt.breakdown) || [];
  const out = [];
  let otherWeight = 0;
  const otherSources = [];
  for (const r of rows) {
    const w = Number(r.weight_percent) || 0;
    if (w <= 0) continue;
    if (r.kind === 'residual') {
      otherWeight += w;
      for (const s of r.sources || []) otherSources.push(s);
      continue;
    }
    out.push({
      label: r.name,
      name: r.name,
      isin: r.isin || null,
      symbol: r.symbol || null,
      weight: w,
      value: (total * w) / 100,
      sources: r.sources || [],
      kind: r.kind,
    });
  }
  if (otherWeight > 0.005) {
    out.push({
      label: 'Other positions',
      name: 'Other positions',
      isin: null,
      symbol: null,
      weight: otherWeight,
      value: (total * otherWeight) / 100,
      sources: anMergeSources([otherSources]),
      kind: 'residual',
    });
  }
  return anSortChildren(out);
}

function anAssetsTableHtml(lt, total) {
  const rows = anAssetRowsFromLookthrough(lt, total);
  if (!rows.length) return '';
  const body = rows.map((r, i) => `<tr>
      <td class="num muted">${i + 1}</td>
      <td><div class="table-security"><div class="security-info">
        ${r.isin ? `<a class="sec-name" href="#/asset/${encodeURIComponent(r.isin)}">${esc(r.name)}</a>` : `<strong class="sec-name">${esc(r.name)}</strong>`}
        <span class="sec-meta">${r.isin ? `<span class="sec-id"><code>${esc(r.isin)}</code>${copyBtnHtml(r.isin, 'ISIN')}</span>` : ''}${r.symbol ? `<span class="muted small">${esc(r.symbol)}</span>` : ''}${r.kind === 'fund' ? `<span class="muted small">No look-through data</span>` : ''}</span>
      </div></div></td>
      <td class="num">${fmtMoney(r.value)}</td>
      <td class="num"><strong>${fmtPct(r.weight, 2, false)}</strong></td>
      <td>${anSourceSummaryHtml(r.sources)}</td>
    </tr>`).join('');
  return `<section class="card">
      <div class="card-head">
        <div>
          <div class="card-kicker">${icon('layers', 15)} Look-through</div>
          <h2 class="card-title">Underlying assets in detail</h2>
        </div>
        <span class="fund-card-tag">${rows.length} ${rows.length === 1 ? 'asset' : 'assets'}</span>
      </div>
      <div class="table-wrap">
        <table class="data-table an-assets-table">
          <thead><tr><th class="num">#</th><th>Asset</th><th class="num">Value</th><th class="num">Weight</th><th>Held via</th></tr></thead>
          <tbody>${body}</tbody>
          <tfoot><tr class="analysis-total-row"><td></td><td>Total</td><td class="num">${fmtMoney(total)}</td><td class="num">100.0%</td><td></td></tr></tfoot>
        </table>
      </div>
      <p class="table-note">${icon('info', 14)} Each fund is split into its individual holdings. “Held via” shows the fund, the weight of the asset inside that fund, and the part of your portfolio it adds. “Other positions” is the part of a fund that is not in its top holdings.</p>
    </section>`;
}

function anInvestToggleHtml(activeView) {
  const btn = (view, label, iconName) => `<button type="button" class="an-view-btn${activeView === view ? ' active' : ''}" data-an-view="${view}" role="tab" aria-selected="${activeView === view}">${icon(iconName, 15)}<span>${label}</span></button>`;
  return `<div class="an-view-toggle" role="tablist" aria-label="Investments view">${btn('positions', 'Positions', 'layers')}${btn('assets', 'Underlying assets', 'container')}</div>`;
}

function renderAnalysisTab(ctx, dim) {
  if (ctx.isCurrent && !ctx.isCurrent()) return;
  const body = ctx.body;
  const isInvest = dim === 'investments';
  const investView = isInvest ? (ctx.state.investView === 'assets' ? 'assets' : 'positions') : null;
  const model = anModelFor(ctx, investView === 'assets' ? 'assets' : dim);
  let extra = '';
  if (investView === 'assets') extra = anAssetsTableHtml(ctx.lookthrough, ctx.total);
  else if (dim === 'investments') extra = anPositionsTableHtml(ctx.holdings);
  else if (dim === 'return') extra = anReturnTableHtml(ctx.holdings, ctx.summary);
  const toggle = investView ? anInvestToggleHtml(investView) : '';
  body.innerHTML = `${toggle}<section class="card an-panel" id="an-panel"></section>${extra}`;
  bindCopyButtons(body);
  bindTableSort(body);
  mountAnalysisPanel($('#an-panel', body), model);
  if (toggle) {
    body.querySelectorAll('[data-an-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.anView === 'assets' ? 'assets' : 'positions';
        if (next === investView) return;
        ctx.state.investView = next;
        renderAnalysisTab(ctx, dim);
      });
    });
  }
}

async function renderAnalysisVolatility(ctx) {
  const body = ctx.body;
  body.innerHTML = `<section class="card an-panel" id="an-panel">${skeletonBlock('420px', '18px')}</section>
    <div id="an-risk-top">${skeletonBlock('110px', '16px')}</div>
    <section class="card" id="an-risk-table">${skeletonBlock('220px', '16px')}</section>`;
  const [perf, vol] = await Promise.all([
    API.get(`/api/portfolio/performance?range=1y${portfolioIdQuery('&')}`).catch(() => null),
    analyzeVolatility(ctx.holdings),
  ]);
  if (ctx.token !== state.renderToken || !body.isConnected || (ctx.isCurrent && !ctx.isCurrent())) return;

  const { rows, missing } = vol;
  const topEl = $('#an-risk-top', body);
  if (topEl) {
    const m = perf?.metrics;
    topEl.innerHTML = m ? `<section class="card">
        <div class="card-head">
          <div>
            <div class="card-kicker">${icon('shieldCheck', 15)} Risk snapshot</div>
            <h2 class="card-title">Current allocation, last 12 months</h2>
          </div>
          <span class="fund-card-tag">simulated</span>
        </div>
        <div class="metric-chips">
          <span class="metric-chip"><span class="chip-label">Period return</span><strong class="${tone(m.period_return_percent)}">${fmtPct(m.period_return_percent)}</strong></span>
          <span class="metric-chip"><span class="chip-label">Per year</span><strong class="${tone(m.annual_return_percent)}">${fmtPct(m.annual_return_percent)}</strong></span>
          <span class="metric-chip"><span class="chip-label">Volatility</span><strong>${fmtPct(m.volatility_percent, 1, false)}</strong></span>
          <span class="metric-chip"><span class="chip-label">Max drawdown</span><strong class="neg">${fmtPct(m.max_drawdown_percent, 1, false)}</strong></span>
          <span class="metric-chip"><span class="chip-label">Sharpe</span><strong>${m.sharpe == null ? '—' : fmtNum(m.sharpe, 2)}</strong></span>
        </div>
        <p class="chart-note">${icon('info', 14)} Simulated buy-and-hold of today's weights in EUR. It is not your personal past return.</p>
      </section>` : `<section class="card"><div class="empty-inline">Risk metrics are not available right now.</div></section>`;
  }

  const panelEl = $('#an-panel', body);
  const tableEl = $('#an-risk-table', body);
  if (!rows.length) {
    if (panelEl) panelEl.innerHTML = emptyState('No volatility data', 'Add priced holdings with price history to see the risk breakdown.', '', 'shieldCheck');
    if (tableEl) tableEl.remove();
    return;
  }

  const totalRisk = rows.reduce((sum, r) => sum + r.risk, 0) || 1;
  const weightedVol = rows.reduce((sum, r) => sum + (r.weight / 100) * r.vol, 0);
  const model = {
    dim: 'volatility',
    title: 'Volatility',
    centerMode: 'percent',
    value: totalRisk,
    rootValueText: fmtPct(weightedVol, 1, false),
    rootLabel: 'Weighted volatility',
    children: rows.map((r) => ({
      label: r.holding.name,
      value: r.risk,
      leaf: { kind: 'risk', slice: { holding: r.holding, vol: r.vol, risk: r.risk, weight: (r.risk / totalRisk) * 100 } },
    })),
    note: `Share of risk = position weight × annual volatility from 1-year daily returns. Correlations are ignored.${missing.length ? ` No history: ${missing.join(', ')}.` : ''}`,
  };
  mountAnalysisPanel(panelEl, model);

  if (tableEl) {
    tableEl.innerHTML = `<div class="card-head">
        <div>
          <div class="card-kicker">${icon('layers', 15)} Positions</div>
          <h2 class="card-title">Risk by position</h2>
        </div>
        <span class="fund-card-tag">${rows.length} ${rows.length === 1 ? 'position' : 'positions'}</span>
      </div>
      <div class="table-wrap">
        <table class="data-table" data-sort-table="an-risk">
          <thead><tr>
            ${sortHeaderHtml('Security', 'text')}
            ${sortHeaderHtml('Weight', 'num', 'num')}
            ${sortHeaderHtml('Annual volatility', 'num', 'num')}
            ${sortHeaderHtml('Share of risk', 'num', 'num')}
          </tr></thead>
          <tbody>${rows.map((r) => `<tr>
            <td${textSortAttr(r.holding.name)}>${analysisSecurityCell(r.holding)}</td>
            <td class="num"${numSortAttr(r.weight)}>${fmtPct(r.weight, 1, false)}</td>
            <td class="num"${numSortAttr(r.vol)}>${fmtPct(r.vol, 1, false)}</td>
            <td class="num"${numSortAttr((r.risk / totalRisk) * 100)}><strong>${fmtPct((r.risk / totalRisk) * 100, 1, false)}</strong></td>
          </tr>`).join('')}</tbody>
          <tfoot><tr class="analysis-total-row">
            <td>Weighted average</td>
            <td class="num">${fmtPct(rows.reduce((sum, r) => sum + r.weight, 0), 1, false)}</td>
            <td class="num">${fmtPct(weightedVol, 1, false)}</td>
            <td class="num">100.0%</td>
          </tr></tfoot>
        </table>
      </div>
      <p class="table-note">${icon('info', 14)} Annual volatility uses 1-year daily prices. Weighted average volatility uses the portfolio weights. Correlations between positions are ignored. Click a column header to sort.</p>`;
    bindTableSort(tableEl);
  }
}

async function renderAnalysisBody(body, active, token, data, options = {}) {
  const holdings = [...(data.holdings || [])].sort((a, b) => (Number(b.market_value) || 0) - (Number(a.market_value) || 0));
  if (!holdings.length) {
    body.innerHTML = `<div class="card">${emptyState('Your portfolio is empty', 'Add a holding on the portfolio page to see the analysis.', `<a class="btn btn-primary btn-sm" href="#/portfolio">${icon('portfolio', 15)} Open portfolio</a>`, 'portfolio')}</div>`;
    return;
  }

  const ctx = {
    holdings,
    total: holdings.reduce((sum, h) => sum + (Number(h.market_value) || 0), 0),
    summary: data.summary,
    token,
    body,
    fundamentals: null,
    lookthrough: null,
    state: options.state || { investView: 'positions' },
    isCurrent: options.isCurrent || null,
  };
  const isCurrent = () => token === state.renderToken && body.isConnected && (!ctx.isCurrent || ctx.isCurrent());

  const needsLookthrough = active === 'investments' || active === 'regions' || active === 'sectors';
  if (needsLookthrough) {
    try {
      ctx.fundamentals = await anLoadFundamentals(holdings);
      ctx.lookthrough = buildLookthrough(
        holdings.map((h) => ({ isin: h.isin, name: h.name, asset_type: h.asset_type, weight: Number(h.weight) || 0 })),
        ctx.fundamentals
      );
    } catch (err) {
      ctx.fundamentals = ctx.fundamentals || {};
      ctx.lookthrough = ctx.lookthrough || { countries: [], sectors: [], breakdown: [] };
    }
    if (!isCurrent()) return;
  }

  try {
    if (active === 'volatility') await renderAnalysisVolatility(ctx);
    else renderAnalysisTab(ctx, active);
  } catch (err) {
    if (!isCurrent()) return;
    body.innerHTML = errorState(err.message || 'Could not load this analysis.', { retryId: 'analysis-retry' });
    $('#analysis-retry')?.addEventListener('click', refreshCurrentPage);
  }
}

function mountPortfolioAnalysis(view, data) {
  const tabsEl = $('#pf-analysis-tabs', view);
  const bodyEl = $('#pf-analysis-body', view);
  if (!tabsEl || !bodyEl) return;
  const token = state.renderToken;
  const sharedState = { investView: 'positions' };
  const viewState = { tab: 'investments' };
  let runId = 0;

  const run = async () => {
    const req = ++runId;
    bodyEl.innerHTML = skeletonBlock('420px', '20px');
    await renderAnalysisBody(bodyEl, viewState.tab, token, data, {
      state: sharedState,
      isCurrent: () => req === runId,
    });
  };

  const paintTabs = () => {
          tabsEl.innerHTML = analysisTabsHtml(viewState.tab);
    tabsEl.querySelectorAll('[data-an-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.anTab;
        if (!key || key === viewState.tab) return;
        viewState.tab = key;
        paintTabs();
        void run();
      });
    });
  };

  paintTabs();
  void run();
}


function switchAccount(id, kind = null) {
  const num = Number(id);
  if (!num) return;
  let accountKind = kind;
  if (!accountKind) {
    const found = (state.account?.portfolios || []).find((p) => p.id === num);
    accountKind = found?.kind;
  }
  storeAccountId(num);
  if (accountKind && isDepotKind(accountKind)) storePortfolioId(num);
  invalidateData();
  refreshCurrentPage();
}

function portfolioSwitcherHtml(data) {
  const list = data.portfolios || [];
  if (!list.length) return '';
  const activeId = data.portfolio_id;
  return `<div class="pf-switcher" id="pf-switcher">
    <div class="pf-tabs" role="tablist" aria-label="Accounts">
      ${list.map((p) => {
        const active = p.id === activeId;
        const kind = p.kind || 'depot';
        return `<div class="pf-tab-wrap ${active ? 'active' : ''}">
          <button type="button" class="pf-tab ${active ? 'active' : ''}" data-pf-select="${p.id}" role="tab" aria-selected="${active}" title="${esc(accountKindLabel(kind))}">
            <span class="pf-tab-icon">${icon(accountIcon(kind), 15)}</span>
            <span class="pf-tab-name">${esc(p.name)}</span><span class="pf-tab-count">${p.positions}</span>
          </button>
          ${active ? `<button type="button" class="icon-btn icon-btn-sm" data-pf-edit="${p.id}" title="Edit account" aria-label="Edit account">${icon('edit', 13)}</button>` : ''}
          ${list.length > 1 ? `<button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-pf-delete="${p.id}" title="Delete account" aria-label="Delete account">${icon('trash', 13)}</button>` : ''}
        </div>`;
      }).join('')}
    </div>
    <div class="pf-switcher-actions">
      <button type="button" class="btn btn-secondary btn-sm" id="pf-new-portfolio">${icon('plus', 14)} New account</button>
      <button type="button" class="btn btn-secondary btn-sm" id="pf-compare-toggle">${icon('compare', 14)} ${state.pfCompare ? 'Hide comparison' : 'Compare accounts'}</button>
    </div>
  </div>`;
}

function portfolioCompareHtml(rows) {
  if (!rows.length) return `<div class="card"><div class="empty-inline">No accounts to compare yet.</div></div>`;
  const maxValue = Math.max(...rows.map((r) => Number(r.value) || 0), 0);
  const tableRows = rows.map((r) => {
    const a = r.account || {};
    const kind = a.kind || 'depot';
    const isActive = state.account?.portfolio_id === a.id;
    const alloc = (r.type_allocation || []).map((s) => `<span class="pfc-alloc-seg" style="width:${Math.max(0, Number(s.weight) || 0)}%;background:${s.color}" title="${esc(s.label)}: ${fmtPct(s.weight, 1, false)}"></span>`).join('');
    const allocLegend = (r.type_allocation || []).slice(0, 4).map((s) => `<span class="pfc-legend-item"><i style="background:${s.color}"></i>${esc(s.label)} ${fmtPct(s.weight, 0, false)}</span>`).join('');
    const invested = r.invested != null ? fmtMoney(r.invested) : '—';
    const pnl = r.pnl != null
      ? `<span class="${tone(r.pnl)}">${fmtSignedMoney(r.pnl)}</span>${r.pnl_percent != null ? `<br><small class="${tone(r.pnl_percent)}">${fmtPct(r.pnl_percent)}</small>` : ''}`
      : '—';
    const day = r.day_change != null
      ? `<span class="${tone(r.day_change)}">${fmtSignedMoney(r.day_change)}</span>${r.day_change_percent != null ? `<br><small class="${tone(r.day_change_percent)}">${fmtPct(r.day_change_percent)}</small>` : ''}`
      : '—';
    return `<tr>
      <td${textSortAttr(a.name)}><div class="pfc-name"><strong>${esc(a.name)}</strong>${isActive ? '<span class="badge badge-neutral">Active</span>' : ''}</div>
        <div class="pfc-kind"><span class="badge badge-neutral">${icon(accountIcon(kind), 12)} ${esc(accountKindLabel(kind))}</span>${a.institution ? `<span class="muted small">${esc(a.institution)}</span>` : ''}</div>
        ${alloc ? `<div class="pfc-alloc-bar">${alloc}</div><div class="pfc-legend">${allocLegend}</div>` : ''}
      </td>
      <td class="num"${numSortAttr(r.value)}><strong>${fmtMoney(r.value || 0)}</strong>${maxValue > 0 && (r.value || 0) === maxValue ? ' <span class="badge badge-green">Largest</span>' : ''}</td>
      <td class="num"${numSortAttr(r.invested)}>${invested}</td>
      <td class="num"${numSortAttr(r.pnl)}>${pnl}</td>
      <td class="num"${numSortAttr(r.day_change)}>${day}</td>
      <td${numSortAttr(r.count)}>${fmtNum(r.count ?? 0, 0)} <small class="muted">${esc(r.count_label || '')}</small></td>
      <td>${isActive ? '' : `<button type="button" class="btn btn-secondary btn-sm" data-pf-select="${a.id}" data-pf-kind="${esc(kind)}">Open</button>`}</td>
    </tr>`;
  }).join('');
  return `<section class="card pf-compare-card">
    <div class="card-head">
      <div>
        <div class="card-kicker">${icon('compare', 15)} Account comparison</div>
        <h2 class="card-title">All accounts side by side</h2>
      </div>
    </div>
    <div class="table-wrap">
      <table class="data-table pf-compare-table" data-sort-table="pf-compare">
        <thead><tr>
          ${sortHeaderHtml('Account', 'text')}
          ${sortHeaderHtml('Value', 'num', 'num')}
          ${sortHeaderHtml('Invested', 'num', 'num')}
          ${sortHeaderHtml('Return', 'num', 'num')}
          ${sortHeaderHtml('Today', 'num', 'num')}
          ${sortHeaderHtml('Details', 'num')}
          <th></th>
        </tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
    </div>
    <p class="table-note">${icon('info', 14)} Values in EUR. Depot values use ECB rates and live quotes. Money accounts show opening balance + income − spending. Collections show quantity × current value. Quotes may be delayed or cached.</p>
  </section>`;
}

async function renderPortfolioCompare(wrap, token) {
  if (!wrap) return;
  wrap.innerHTML = skeletonBlock('180px', '16px');
  try {
    const rows = await API.get('/api/accounts/compare');
    if (token !== state.renderToken) return;
    wrap.innerHTML = portfolioCompareHtml(rows || []);
    bindTableSort(wrap);
    $$('[data-pf-select]', wrap).forEach((btn) => {
      btn.addEventListener('click', () => switchAccount(btn.dataset.pfSelect, btn.dataset.pfKind || null));
    });
  } catch (err) {
    if (token !== state.renderToken) return;
    wrap.innerHTML = `<div class="card">${errorState(err.message || 'Could not compare the accounts.')}</div>`;
  }
}

function openPortfolioNameModal({ title, initial = '', confirmLabel = 'Save', onSave }) {
  const body = `<form id="pf-name-form" class="form-grid">
      <label class="field field-full">
        <span>Portfolio name</span>
        <input id="pf-name-input" type="text" maxlength="60" value="${esc(initial)}" placeholder="e.g. ETF savings plan" required autocomplete="off">
      </label>
      <div class="form-error field-full" id="pf-name-error" hidden></div>
    </form>`;
  openModal({
    title,
    size: 'modal-sm',
    body,
    footer: `<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
      <button type="submit" form="pf-name-form" class="btn btn-primary" id="pf-name-submit">${icon('check', 16)} ${esc(confirmLabel)}</button>`,
    onMount: (root) => {
      const form = $('#pf-name-form', root);
      const input = $('#pf-name-input', root);
      const errorEl = $('#pf-name-error', root);
      const btn = $('#pf-name-submit', root);
      input?.focus();
      input?.select();
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = (input.value || '').trim();
        if (!name) {
          errorEl.hidden = false;
          errorEl.textContent = 'Enter a portfolio name.';
          return;
        }
        setButtonLoading(btn, true, 'Saving…');
        try {
          await onSave(name);
          closeModal();
        } catch (err) {
          setButtonLoading(btn, false);
          errorEl.hidden = false;
          errorEl.textContent = err.message || 'Could not save the portfolio.';
        }
      });
    },
  });
}

function bindPortfolioSwitcher(view, data, token) {
  const wrap = $('#pf-switcher', view);
  if (!wrap) return;
  const list = data.portfolios || [];
  const find = (id) => list.find((p) => String(p.id) === String(id));
  $$('[data-pf-select]', wrap).forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.pfSelect);
      if (!id || id === data.portfolio_id) return;
      const p = find(id);
      switchAccount(id, p?.kind || null);
    });
  });
  $$('[data-pf-edit]', wrap).forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = find(btn.dataset.pfEdit);
      if (!p) return;
      openAccountModal({
        existing: p,
        scope: 'all',
        onSaved: () => { invalidateData(); refreshCurrentPage(); },
      });
    });
  });
  $$('[data-pf-delete]', wrap).forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = Number(btn.dataset.pfDelete);
      const p = find(id);
      const name = p?.name || 'this account';
      const kind = p?.kind || 'depot';
      const what = kind === 'depot' ? 'holdings' : (kind === 'items' ? 'items' : 'transactions');
      confirmDialog({
        title: 'Delete account?',
        message: `Delete “${name}” and all of its ${what}? This cannot be undone.`,
        confirmLabel: 'Delete account',
        danger: true,
        onConfirm: async () => {
          try {
            await API.delete(`/api/accounts/${id}`);
          } catch (err) {
            toast(err.message || 'Could not delete the account.', 'error');
            return;
          }
          if (state.accountId === id) storeAccountId(null);
          if (state.portfolioId === id) storePortfolioId(null);
          toast(`${name} was deleted.`, 'success');
          invalidateData();
          refreshCurrentPage();
        },
      });
    });
  });
  $('#pf-new-portfolio', wrap)?.addEventListener('click', () => {
    openAccountModal({
      scope: 'all',
      onSaved: (created) => {
        if (created?.id) {
          storeAccountId(created.id);
          if (isDepotKind(created.kind)) storePortfolioId(created.id);
        }
        invalidateData();
        refreshCurrentPage();
      },
    });
  });
  $('#pf-compare-toggle', wrap)?.addEventListener('click', () => {
    state.pfCompare = !state.pfCompare;
    refreshCurrentPage();
  });
  if (state.pfCompare) void renderPortfolioCompare($('#pf-compare-wrap', view), token);
}

async function renderPortfolio(view, token) {
  view.innerHTML = `<div class="page-enter">
    <div id="pf-loading">${skeletonCards(4, '118px')}<div style="height:20px"></div>${skeletonBlock('320px', '20px')}</div>
  </div>`;

  let data;
  try {
    data = await ensureAccount(true);
  } catch (err) {
    if (token !== state.renderToken) return;
    view.innerHTML = `<div class="page-enter">${errorState(err.message, { retryId: 'pf-retry' })}</div>`;
    $('#pf-retry')?.addEventListener('click', refreshCurrentPage);
    return;
  }
  if (token !== state.renderToken) return;
  const acct = data.account || { id: data.portfolio_id, name: data.portfolio_name, kind: 'depot' };
  const kind = acct.kind || 'depot';
  if (kind === 'items') {
    await renderItemsAccount(view, token, data, acct);
    return;
  }
  if (!isDepotKind(kind)) {
    await renderCashAccount(view, token, data, acct);
    return;
  }
  await renderDepotAccount(view, token, data, acct);
}

async function renderDepotAccount(view, token, data, acct) {
  const s = data.summary;
  const holdings = [...(data.holdings || [])].sort((a, b) => (b.weight || 0) - (a.weight || 0));
  const history = data.history || [];

  view.innerHTML = `<div class="page-enter">
    <div class="page-toolbar">
      <button type="button" class="btn btn-primary" id="pf-add-holding">${icon('plus', 16)} Add holding</button>
      <button type="button" class="btn btn-secondary" id="pf-jump-analysis">${icon('pie', 16)} Portfolio analysis</button>
      <a href="#/import?kind=portfolio" class="btn btn-secondary">${icon('import', 16)} Import</a>
      ${compareToggleBtn(portfolioCompareItem(), { idle: 'Compare portfolio', active: 'In comparison' })}
    </div>

    ${portfolioSwitcherHtml(data)}
    <div id="pf-compare-wrap"></div>

    ${s.positions === 0 ? `<div class="card empty-portfolio">${emptyState('Your portfolio is empty', 'Add a holding by ISIN or WKN, or import a portfolio PDF. Stonx fetches prices and builds your analysis automatically.', `<div class="inline-actions"><button type="button" class="btn btn-primary" id="pf-empty-add">${icon('plus', 16)} Add your first holding</button><a class="btn btn-secondary" href="#/import?kind=portfolio">${icon('import', 16)} Import portfolio PDF</a></div>`, 'portfolio')}</div>` : `
    <div class="kpi-grid">
      ${kpiCard({ iconName: 'portfolio', label: 'Portfolio value', value: fmtMoney(s.total_value), sub: `${s.positions} ${s.positions === 1 ? 'position' : 'positions'} · Cost basis ${fmtMoney(s.total_cost)}`, accent: '#8b5cf6', primary: true })}
      ${kpiCard({ iconName: s.total_pnl >= 0 ? 'backtest' : 'trendDown', label: 'Total return', value: fmtSignedMoney(s.total_pnl), valueClass: tone(s.total_pnl), sub: `<span class="${tone(s.total_pnl_percent)}">${fmtPct(s.total_pnl_percent)}</span> on invested capital`, accent: s.total_pnl >= 0 ? '#2dd4bf' : '#fb7185' })}
      ${kpiCard({ iconName: 'calendar', label: 'Today’s move', value: fmtSignedMoney(s.day_change), valueClass: tone(s.day_change), sub: `<span class="${tone(s.day_change_percent)}">${fmtPct(s.day_change_percent)}</span> since previous close`, accent: '#fbbf24' })}
    </div>

    <section class="card holdings-card">
      <div class="card-head holdings-head">
        <div>
          <div class="card-kicker">${icon('layers', 15)} Holdings</div>
          <h2 class="card-title">Your positions</h2>
        </div>
        <div class="card-actions">
          ${s.stale_prices > 0 ? `<span class="badge badge-amber">${s.stale_prices} cached ${s.stale_prices === 1 ? 'price' : 'prices'}</span>` : ''}
          <button type="button" class="btn btn-secondary btn-sm" id="pf-refresh">${icon('refresh', 14)} Refresh quotes</button>
          <button type="button" class="btn btn-primary btn-sm" id="pf-add-holding-top">${icon('plus', 14)} Add holding</button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table holdings-table" data-sort-table="pf-holdings">
          <thead>
            <tr>
              ${sortHeaderHtml('Security', 'text')}
              ${sortHeaderHtml('Quantity', 'num', 'num')}
              ${sortHeaderHtml('Avg buy', 'num', 'num')}
              ${sortHeaderHtml('Price (EUR)', 'num', 'num')}
              ${sortHeaderHtml('Today', 'num', 'num')}
              ${sortHeaderHtml('Market value', 'num', 'num')}
              ${sortHeaderHtml('P / L', 'num', 'num')}
              ${sortHeaderHtml('Weight', 'num', 'num')}
              <th class="actions-col"><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>${holdings.map(holdingRow).join('')}</tbody>
        </table>
      </div>
      <p class="table-note">${icon('info', 14)} Values converted to EUR with ECB reference rates. Buy prices and fees are stored in EUR. ${data.holdings.some((h) => h.quote_currency && h.quote_currency !== 'EUR') ? 'Native-currency prices are shown in small text under the EUR price.' : ''}</p>
    </section>`}

    ${history.length ? holdingHistoryHtml(history) : ''}

    ${s.positions === 0 ? '' : `
    <div class="portfolio-analytics-grid">
      <section class="card chart-card">
        <div class="card-head">
          <div>
            <div class="card-kicker">${icon('backtest', 15)} Performance &amp; risk</div>
            <h2 class="card-title">Current allocation over time</h2>
          </div>
          <div class="range-tabs" id="pf-perf-ranges" role="tablist" aria-label="Risk analysis period">
            ${['6mo', '1y', '3y', '5y'].map((r) => `<button type="button" class="range-tab ${r === '1y' ? 'active' : ''}" data-range="${r}" role="tab" aria-selected="${r === '1y'}">${r === '6mo' ? '6M' : r === '1y' ? '1Y' : r === '3y' ? '3Y' : '5Y'}</button>`).join('')}
          </div>
        </div>
        <div class="duration-row">${durationControlHtml('pf-perf-duration', { start: compareAddMonthsISO(todayISO(), -12), end: todayISO() })}</div>
        <div class="pf-inflation-row">${inflationControlHtml('pf')}</div>
        <div class="metric-chips" id="pf-perf-chips"></div>
        <div id="pf-perf-chart" class="chart-box">${skeletonBlock('270px', '14px')}</div>
        <div class="warning-list compact" id="pf-perf-warnings"></div>
        <p class="chart-note" id="pf-perf-note">Simulation of today’s weights, buy-and-hold, in EUR. It is not your personal past return. Rebalancing and contributions are tested in the <a href="#/backtest">Backtest lab</a>.</p>
      </section>

      <aside class="card health-card">
        <div class="card-kicker">${icon('shieldCheck', 15)} Portfolio health</div>
        <h2 class="card-title">Portfolio health</h2>
        <div class="health-stats">
          <div class="health-stat"><span>Positions</span><strong>${s.positions}</strong></div>
          <div class="health-stat"><span>Asset classes</span><strong>${s.asset_class_count}</strong></div>
          <div class="health-stat"><span>Currencies</span><strong>${s.currency_count}</strong></div>
          <div class="health-stat"><span>Top position</span><strong>${fmtPct(s.top_position_weight, 1, false)}</strong></div>
        </div>
        <div class="health-risk">
          <div class="health-risk-title">Risk snapshot <span class="muted small">selected period</span></div>
          <div class="fact-row"><span class="fact-label">Annual return</span><span class="fact-value" id="risk-annual">—</span></div>
          <div class="fact-row"><span class="fact-label">Volatility</span><span class="fact-value" id="risk-vol">—</span></div>
          <div class="fact-row"><span class="fact-label">Max drawdown</span><span class="fact-value" id="risk-dd">—</span></div>
          <div class="fact-row"><span class="fact-label">Sharpe ratio</span><span class="fact-value" id="risk-sharpe">—</span></div>
        </div>
      </aside>
    </div>`}

    ${s.positions === 0 ? '' : `
    <section class="pf-analysis" id="pf-analysis">
      <div class="pf-analysis-head">
        <div class="eyebrow">Portfolio analysis</div>
        <h2>Breakdown of your portfolio</h2>
        <p>Pick a category, then click a slice or a row to go deeper.</p>
      </div>
      <div id="pf-analysis-tabs">${analysisTabsHtml('investments')}</div>
      <div id="pf-analysis-body">${skeletonBlock('420px', '20px')}</div>
    </section>`}
  </div>`;

  bindPortfolioSwitcher(view, data, token);
  bindTableSort(view);
  if (s.positions > 0) {
    const topAdd = $('#pf-add-holding-top');
    if (topAdd) topAdd.addEventListener('click', () => openHoldingModal({ onSaved: () => { invalidateData(); refreshCurrentPage(); } }));
    bindPortfolioPage(view, data, token);
    mountPortfolioAnalysis(view, data);
  } else {
    $('#pf-add-holding')?.addEventListener('click', () => openHoldingModal({ onSaved: () => { invalidateData(); refreshCurrentPage(); } }));
    $('#pf-empty-add')?.addEventListener('click', () => openHoldingModal({ onSaved: () => { invalidateData(); refreshCurrentPage(); } }));
  }
}

async function renderCashAccount(view, token, data, acct) {
  let cash;
  try {
    cash = await ensureCash(true);
  } catch (err) {
    if (token !== state.renderToken) return;
    view.innerHTML = `<div class="page-enter">${errorState(err.message, { retryId: 'pf-retry' })}</div>`;
    $('#pf-retry')?.addEventListener('click', refreshCurrentPage);
    return;
  }
  if (token !== state.renderToken) return;
  const accounts = cash.accounts || [];
  const account = accounts.find((a) => a.id === acct.id) || { ...acct, balance: acct.opening_balance || 0, income_month: 0, expense_month: 0 };
  const txs = (cash.transactions || []).filter((t) => t.account_id === acct.id);
  const kind = account.kind || acct.kind || 'checking';
  const onSaved = () => { invalidateData(); refreshCurrentPage(); };

  view.innerHTML = `<div class="page-enter">
    <div class="page-toolbar">
      <button type="button" class="btn btn-primary" id="pf-add-tx">${icon('plus', 16)} Add transaction</button>
      <a href="#/import?kind=bank" class="btn btn-secondary">${icon('import', 16)} Import bank PDF</a>
      <a href="#/cash" class="btn btn-secondary">${icon('cash', 16)} Open Cash flow</a>
    </div>

    ${portfolioSwitcherHtml(data)}
    <div id="pf-compare-wrap"></div>

    <div class="kpi-grid">
      ${kpiCard({ iconName: accountIcon(kind), label: `${accountKindLabel(kind)} balance`, value: fmtMoney(account.balance || 0), sub: `${account.institution ? `${esc(account.institution)} · ` : ''}${txs.length} ${txs.length === 1 ? 'transaction' : 'transactions'}`, accent: account.color || '#2dd4bf', primary: true })}
      ${kpiCard({ iconName: 'downRight', label: 'Income this month', value: `+${fmtMoney(account.income_month || 0)}`, valueClass: 'pos', sub: 'Money in during the current month', accent: '#a3e635' })}
      ${kpiCard({ iconName: 'upRight', label: 'Spending this month', value: `−${fmtMoney(account.expense_month || 0)}`, valueClass: 'neg', sub: 'Money out during the current month', accent: '#fb7185' })}
    </div>

    <section class="card transactions-card">
      <div class="card-head">
        <div>
          <div class="card-kicker">${icon('list', 15)} Transactions</div>
          <h2 class="card-title">${esc(account.name)}</h2>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="pf-add-tx-top">${icon('plus', 14)} Add transaction</button>
      </div>
      ${txs.length === 0
        ? `<div class="empty-inline">No transactions in this account yet. Add income or spending to change its balance. <button type="button" class="text-link" id="pf-empty-tx">Add transaction</button></div>`
        : `<div class="table-wrap"><table class="data-table tx-table">
             <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Type</th><th class="num">Amount</th><th class="actions-col"><span class="sr-only">Actions</span></th></tr></thead>
             <tbody>${txs.map((t) => txRowHtml(t, true)).join('')}</tbody>
           </table></div>`}
      <p class="table-note">${icon('info', 14)} Balance = opening balance ${fmtMoney(account.opening_balance || 0)} + income − spending.</p>
    </section>
  </div>`;

  bindPortfolioSwitcher(view, data, token);
  const openAddTx = () => openTransactionModal({ accounts, defaultAccountId: acct.id, onSaved });
  $('#pf-add-tx')?.addEventListener('click', openAddTx);
  $('#pf-add-tx-top')?.addEventListener('click', openAddTx);
  $('#pf-empty-tx')?.addEventListener('click', openAddTx);
  $$('[data-edit-tx]', view).forEach((btn) => {
    const id = Number(btn.dataset.editTx);
    const t = txs.find((x) => x.id === id);
    if (t) btn.addEventListener('click', () => openTransactionModal({ existing: t, accounts, onSaved }));
  });
  $$('[data-del-tx]', view).forEach((btn) => {
    const id = Number(btn.dataset.delTx);
    const t = txs.find((x) => x.id === id);
    if (!t) return;
    btn.addEventListener('click', () => {
      confirmDialog({
        title: 'Delete transaction?',
        message: `Delete “${t.description}” (${fmtMoney(t.amount)}) from ${t.account_name}? The account balance will change to match.`,
        confirmLabel: 'Delete transaction',
        danger: true,
        onConfirm: async () => {
          try {
            await API.delete(`/api/transactions/${t.id}`);
          } catch (err) {
            toast(err.message || 'Could not delete the transaction.', 'error');
            return;
          }
          toast('Transaction deleted.', 'success');
          onSaved();
        },
      });
    });
  });
}

function itemRowHtml(i) {
  const value = i.quantity * i.unit_value;
  const cost = i.quantity * i.buy_price;
  const pnl = value - cost;
  const pnlPct = cost > 0 ? (pnl / cost) * 100 : 0;
  return `<tr>
    <td><div class="item-name">${esc(i.name)}</div>${i.note ? `<div class="muted small">${esc(i.note)}</div>` : ''}</td>
    <td class="num">${fmtQty(i.quantity)}</td>
    <td class="num">${fmtMoney(i.unit_value)}</td>
    <td class="num"><strong>${fmtMoney(value)}</strong></td>
    <td class="num">${fmtMoney(i.buy_price)}</td>
    <td class="num"><span class="${tone(pnl)}">${fmtSignedMoney(pnl)}</span><br><small class="${tone(pnlPct)}">${fmtPct(pnlPct)}</small></td>
    <td class="actions-cell">
      <button type="button" class="icon-btn icon-btn-sm" data-edit-item="${i.id}" aria-label="Edit ${esc(i.name)}" title="Edit item">${icon('edit', 15)}</button>
      <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-item="${i.id}" aria-label="Delete ${esc(i.name)}" title="Delete item">${icon('trash', 15)}</button>
    </td>
  </tr>`;
}

function openItemModal({ existing = null, accountId, accountName = '', onSaved = null } = {}) {
  const body = `<div class="form-note">${icon('info', 14)} Total value = quantity × current value per item. Buy price is optional and only used for the return calculation.</div>
    <form id="item-form" class="form-grid" autocomplete="off">
      <label class="field field-full">
        <span>Item name</span>
        <input id="it-name" type="text" maxlength="120" placeholder="e.g. AK-47 | Redline (Field-Tested)" value="${esc(existing?.name || '')}" required>
      </label>
      <label class="field">
        <span>Quantity</span>
        <input id="it-qty" type="number" step="any" min="0.000001" placeholder="1" value="${existing ? esc(existing.quantity) : '1'}" required>
      </label>
      <label class="field">
        <span>Current value each <small>EUR</small></span>
        <input id="it-value" type="number" step="any" min="0" placeholder="28.50" value="${existing ? esc(existing.unit_value) : ''}" required>
      </label>
      <label class="field">
        <span>Buy price each <small>EUR · optional</small></span>
        <input id="it-buy" type="number" step="any" min="0" placeholder="21.00" value="${existing ? esc(existing.buy_price) : ''}">
      </label>
      <label class="field field-full">
        <span>Note <small>optional</small></span>
        <input id="it-note" type="text" maxlength="240" placeholder="e.g. Wear 0.18, StatTrak" value="${esc(existing?.note || '')}">
      </label>
      <div class="form-error field-full" id="it-error" hidden></div>
    </form>`;

  openModal({
    title: existing ? 'Edit item' : (accountName ? `Add item to ${accountName}` : 'Add item'),
    subtitle: 'Track CSGO skins or other collectibles in this account.',
    size: 'modal-md',
    body,
    footer: `<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
      <button type="submit" form="item-form" class="btn btn-primary" id="it-submit">${icon('check', 16)} ${existing ? 'Save changes' : 'Add item'}</button>`,
    onMount: (root) => {
      const form = $('#item-form', root);
      const errorEl = $('#it-error', root);
      const btn = $('#it-submit', root);
      $('#it-name', root)?.focus();
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = $('#it-name', root).value.trim();
        const qty = Number($('#it-qty', root).value);
        const unitValue = Number($('#it-value', root).value);
        const buyRaw = $('#it-buy', root).value.trim();
        const buyPrice = buyRaw === '' ? 0 : Number(buyRaw);
        const note = $('#it-note', root).value.trim();
        const fail = (msg) => {
          errorEl.hidden = false;
          errorEl.textContent = msg;
        };
        if (!name) return fail('Enter an item name.');
        if (!Number.isFinite(qty) || qty <= 0) return fail('Quantity must be greater than zero.');
        if (!Number.isFinite(unitValue) || unitValue < 0) return fail('Enter a valid current value.');
        if (!Number.isFinite(buyPrice) || buyPrice < 0) return fail('Enter a valid buy price (zero is fine).');
        errorEl.hidden = true;
        setButtonLoading(btn, true, 'Saving…');
        const payload = { name, quantity: qty, unit_value: unitValue, buy_price: buyPrice, note: note || null };
        try {
          if (existing) await API.put(`/api/items/${existing.id}`, payload);
          else await API.post(`/api/accounts/${accountId}/items`, payload);
          closeModal();
          toast(existing ? `${name} was updated.` : `${name} was added.`, 'success');
          if (onSaved) onSaved();
        } catch (err) {
          setButtonLoading(btn, false);
          fail(err.message || 'Could not save the item.');
        }
      });
    },
  });
}

async function renderItemsAccount(view, token, data, acct) {
  let items;
  try {
    items = await API.get(`/api/accounts/${acct.id}/items`);
  } catch (err) {
    if (token !== state.renderToken) return;
    view.innerHTML = `<div class="page-enter">${errorState(err.message, { retryId: 'pf-retry' })}</div>`;
    $('#pf-retry')?.addEventListener('click', refreshCurrentPage);
    return;
  }
  if (token !== state.renderToken) return;
  items = Array.isArray(items) ? items : [];
  const totalValue = items.reduce((sum, i) => sum + i.quantity * i.unit_value, 0);
  const totalCost = items.reduce((sum, i) => sum + i.quantity * i.buy_price, 0);
  const gain = totalValue - totalCost;
  const gainPct = totalCost > 0 ? (gain / totalCost) * 100 : 0;
  const onSaved = () => { invalidateData(); refreshCurrentPage(); };
  const openAdd = () => openItemModal({ accountId: acct.id, accountName: acct.name, onSaved });

  view.innerHTML = `<div class="page-enter">
    <div class="page-toolbar">
      <button type="button" class="btn btn-primary" id="pf-add-item">${icon('plus', 16)} Add item</button>
    </div>

    ${portfolioSwitcherHtml(data)}
    <div id="pf-compare-wrap"></div>

    ${items.length === 0 ? `<div class="card empty-portfolio">${emptyState(`No items in ${acct.name} yet`, 'Add CSGO skins or other collectibles with quantity, current value, and buy price to track their worth.', `<button type="button" class="btn btn-primary" id="pf-empty-add-item">${icon('plus', 16)} Add your first item</button>`, 'tag')}</div>` : `
    <div class="kpi-grid">
      ${kpiCard({ iconName: 'tag', label: 'Collection value', value: fmtMoney(totalValue), sub: `${items.length} ${items.length === 1 ? 'item' : 'items'} · Cost basis ${fmtMoney(totalCost)}`, accent: '#fb7185', primary: true })}
      ${kpiCard({ iconName: gain >= 0 ? 'backtest' : 'trendDown', label: 'Total return', value: fmtSignedMoney(gain), valueClass: tone(gain), sub: `<span class="${tone(gainPct)}">${fmtPct(gainPct)}</span> on invested capital`, accent: gain >= 0 ? '#2dd4bf' : '#fb7185' })}
    </div>

    <section class="card holdings-card">
      <div class="card-head holdings-head">
        <div>
          <div class="card-kicker">${icon('tag', 15)} Items</div>
          <h2 class="card-title">${esc(acct.name)}</h2>
        </div>
        <div class="card-actions">
          <button type="button" class="btn btn-primary btn-sm" id="pf-add-item-top">${icon('plus', 14)} Add item</button>
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table holdings-table">
          <thead><tr><th>Item</th><th class="num">Quantity</th><th class="num">Value each</th><th class="num">Total value</th><th class="num">Buy price each</th><th class="num">P / L</th><th class="actions-col"><span class="sr-only">Actions</span></th></tr></thead>
          <tbody>${items.map(itemRowHtml).join('')}</tbody>
        </table>
      </div>
      <p class="table-note">${icon('info', 14)} Values are in EUR. Total value = quantity × current value per item. You update the current value by hand.</p>
    </section>`}
  </div>`;

  bindPortfolioSwitcher(view, data, token);
  $('#pf-add-item')?.addEventListener('click', openAdd);
  $('#pf-add-item-top')?.addEventListener('click', openAdd);
  $('#pf-empty-add-item')?.addEventListener('click', openAdd);
  $$('[data-edit-item]', view).forEach((btn) => {
    const item = items.find((x) => String(x.id) === btn.dataset.editItem);
    if (item) btn.addEventListener('click', () => openItemModal({ existing: item, accountId: acct.id, accountName: acct.name, onSaved }));
  });
  $$('[data-del-item]', view).forEach((btn) => {
    const item = items.find((x) => String(x.id) === btn.dataset.delItem);
    if (!item) return;
    btn.addEventListener('click', () => {
      confirmDialog({
        title: 'Delete item?',
        message: `Delete “${item.name}” from ${acct.name}? This cannot be undone.`,
        confirmLabel: 'Delete item',
        danger: true,
        onConfirm: async () => {
          try {
            await API.delete(`/api/items/${item.id}`);
          } catch (err) {
            toast(err.message || 'Could not delete the item.', 'error');
            return;
          }
          toast(`${item.name} was deleted.`, 'success');
          onSaved();
        },
      });
    });
  });
}
/* ==========================================================================
   Stonx frontend — Watchlist page
   ========================================================================== */

function watchlistHoldingRow(h) {
  const hasPrice = h.price_eur != null && Number.isFinite(Number(h.price_eur));
  const dayPct = h.day_change_percent;
  const pnl = Number(h.pnl) || 0;
  const pnlPct = Number(h.pnl_percent) || 0;
  return `<div class="watch-row">
    <div class="watch-main">
      <span class="watch-badge">${typeBadge(h.asset_type)}</span>
      <div class="watch-name-wrap">
        <a class="watch-name" href="#/asset/${encodeURIComponent(h.isin)}">${esc(h.name)}</a>
        <div class="watch-ids"><span class="watch-id"><code>${esc(h.isin)}</code>${copyBtnHtml(h.isin, 'ISIN')}</span>${h.wkn ? `<span class="watch-id-sep">·</span><span class="watch-id"><code>${esc(h.wkn)}</code>${copyBtnHtml(h.wkn, 'WKN')}</span>` : ''}</div>
      </div>
    </div>
    <div class="watch-price">
      <strong>${hasPrice ? fmtMoney(h.price_eur) : '—'}</strong>
      ${dayPct != null ? `<span class="delta ${tone(dayPct)}">${fmtPct(dayPct)}</span>` : `<span class="muted small">${hasPrice ? '' : 'No quote'}</span>`}
    </div>
    <div class="watch-target">
      <span class="target-label">Qty ${fmtQty(h.quantity)}</span>
      <span class="muted small">${hasPrice ? fmtMoney(h.market_value) : '—'} · <span class="${tone(pnl)}">${fmtSignedMoney(pnl)} (${fmtPct(pnlPct)})</span></span>
    </div>
  </div>`;
}

function watchlistPortfolioCardHtml(entry) {
  const wp = entry.wp;
  const pf = entry.portfolio;
  const s = pf?.summary;
  const holdings = pf ? [...(pf.holdings || [])].sort((a, b) => (b.weight || 0) - (a.weight || 0)) : [];
  return `<section class="card watch-pf-card">
    <div class="card-head">
      <div>
        <div class="card-kicker">${icon('layers', 15)} Portfolio</div>
        <h2 class="card-title">${esc(wp.name)}</h2>
      </div>
      <div class="card-actions">
        <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-wl-remove-pf="${esc(wp.key)}" data-wl-remove-name="${esc(wp.name)}" aria-label="Remove ${esc(wp.name)} from watchlist" title="Remove from watchlist">${icon('trash', 15)}</button>
      </div>
    </div>
    ${pf && s ? `
      <div class="wl-pf-stats">
        <div class="wl-pf-stat"><span>Value</span><strong>${fmtMoney(s.total_value)}</strong></div>
        <div class="wl-pf-stat"><span>Today</span><strong class="${tone(s.day_change)}">${fmtSignedMoney(s.day_change)}</strong><small class="${tone(s.day_change_percent)}">${fmtPct(s.day_change_percent)}</small></div>
        <div class="wl-pf-stat"><span>Return</span><strong class="${tone(s.total_pnl)}">${fmtSignedMoney(s.total_pnl)}</strong><small class="${tone(s.total_pnl_percent)}">${fmtPct(s.total_pnl_percent)}</small></div>
        <div class="wl-pf-stat"><span>Positions</span><strong>${fmtNum(s.positions, 0)}</strong></div>
      </div>
      <div class="watch-list">${holdings.map(watchlistHoldingRow).join('')}</div>
    ` : `<div class="empty-inline">${icon('alert', 14)} ${esc(entry.error || 'Could not load this portfolio.')}</div>`}
  </section>`;
}

function bindWatchlistAddButtons(root) {
  ['#wl-add-security', '#wl-add-security-2', '#wl-empty-add', '#wl-empty-sec'].forEach((sel) => {
    const btn = $(sel, root);
    if (btn) {
      btn.addEventListener('click', () => openWatchModal({
        onSaved: () => { invalidateData(); refreshCurrentPage(); },
      }));
    }
  });
}

function bindWatchlistSecurityRows(root, watch) {
  const after = () => { invalidateData(); refreshCurrentPage(); };
  $$('[data-edit-watch]', root).forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = watch.find((x) => String(x.id) === btn.dataset.editWatch);
      if (w) openWatchModal({ existing: w, onSaved: after });
    });
  });
  $$('[data-del-watch]', root).forEach((btn) => {
    btn.addEventListener('click', () => {
      const w = watch.find((x) => String(x.id) === btn.dataset.delWatch);
      if (!w) return;
      confirmDialog({
        title: 'Remove from watchlist?',
        message: `Stop watching ${w.name}? You can add it again at any time.`,
        confirmLabel: 'Remove',
        danger: true,
        onConfirm: async () => {
          await API.delete(`/api/watchlist/${w.id}`);
          toast(`${w.name} was removed from your watchlist.`, 'success');
          invalidateData();
          refreshCurrentPage();
        },
      });
    });
  });
}

async function renderWatchlistPage(view, token) {
  view.innerHTML = `<div class="page-enter">
    ${pageHead({
      eyebrow: 'Watchlist',
      title: 'Ideas on your',
      titleAccent: 'radar.',
      subtitle: 'Follow securities with optional buy targets, and keep comparison portfolios close by.',
      actions: `<button type="button" class="btn btn-primary" id="wl-add-security">${icon('plus', 16)} Add security</button>`,
    })}
    <div id="wl-body">${skeletonBlock('320px', '20px')}</div>
  </div>`;

  const body = $('#wl-body');
  if (!body) return;

  const wpList = watchlistPortfolios();
  let watch = [];
  let realPortfolio = null;
  let errorMsg = '';
  try {
    const needReal = wpList.some((wp) => !wp.custom);
    const [watchRes, pfRes] = await Promise.all([
      API.get('/api/watchlist'),
      needReal ? ensurePortfolio(true).catch(() => null) : Promise.resolve(null),
    ]);
    watch = Array.isArray(watchRes) ? watchRes : [];
    realPortfolio = pfRes;
  } catch (err) {
    errorMsg = err.message || 'Could not load your watchlist.';
  }
  if (token !== state.renderToken) return;

  const portfolioEntries = await Promise.all(wpList.map(async (wp) => {
    try {
      if (!wp.custom) {
        if (!realPortfolio || !realPortfolio.summary || !Array.isArray(realPortfolio.holdings) || !realPortfolio.holdings.length) {
          return { wp, portfolio: null, error: 'The portfolio has no holdings.' };
        }
        return { wp, portfolio: realPortfolio, error: null };
      }
      const portfolio = await buildCustomPortfolioView(wp);
      return { wp, portfolio, error: portfolio ? null : 'The portfolio has no holdings.' };
    } catch (err) {
      return { wp, portfolio: null, error: err.message || 'Could not load the portfolio.' };
    }
  }));
  if (token !== state.renderToken) return;

  if (errorMsg) {
    body.innerHTML = errorState(errorMsg, { retryId: 'wl-retry' });
    $('#wl-retry')?.addEventListener('click', refreshCurrentPage);
    bindWatchlistAddButtons(view);
    return;
  }

  if (!wpList.length && !watch.length) {
    body.innerHTML = `<div class="card">${emptyState('Your watchlist is empty', 'Add a security you want to follow, or add a comparison portfolio to your watchlist from the Comparison page.', `<div class="inline-actions"><button type="button" class="btn btn-primary btn-sm" id="wl-empty-add">${icon('plus', 15)} Add security</button><a class="btn btn-secondary btn-sm" href="#/compare">${icon('compare', 15)} Open comparison</a></div>`, 'star')}</div>`;
    bindWatchlistAddButtons(view);
    return;
  }

  const pfHtml = portfolioEntries.length
    ? `<div class="wl-pf-grid">${portfolioEntries.map(watchlistPortfolioCardHtml).join('')}</div>`
    : '';
  const secHtml = `<section class="card watch-card">
      <div class="card-head">
        <div>
          <div class="card-kicker">${icon('star', 15)} Securities</div>
          <h2 class="card-title">Securities you follow</h2>
        </div>
        <div class="card-actions">
          <button type="button" class="btn btn-secondary btn-sm" id="wl-add-security-2">${icon('plus', 14)} Add security</button>
        </div>
      </div>
      ${watch.length === 0
        ? emptyState('No securities on your watchlist', 'Follow a stock or ETF and set a buy target. Stonx shows an “At target” badge when the EUR price reaches it.', `<button type="button" class="btn btn-primary btn-sm" id="wl-empty-sec">${icon('plus', 15)} Add security</button>`, 'star')
        : `<div class="watch-list">${watch.map(watchRowManage).join('')}</div>`}
      <p class="table-note">${icon('info', 14)} Targets are compared with the EUR price. Notes and targets stay on this device.</p>
    </section>`;

  body.innerHTML = `${pfHtml}${secHtml}`;
  bindCopyButtons(body);
  bindWatchlistAddButtons(view);
  bindWatchlistSecurityRows(body, watch);

  $$('[data-wl-remove-pf]', body).forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.wlRemovePf;
      const name = btn.dataset.wlRemoveName || 'this portfolio';
      confirmDialog({
        title: 'Remove from watchlist?',
        message: `Stop watching ${name}? The portfolio stays in your comparison list.`,
        confirmLabel: 'Remove',
        danger: true,
        onConfirm: async () => {
          removePortfolioFromWatchlist(key);
          toast(`${name} was removed from your watchlist.`, 'success');
          refreshCurrentPage();
        },
      });
    });
  });
}
/* ==========================================================================
   Stonx frontend — Cash flow: accounts, transactions, budgets, cash modals
   ========================================================================== */

const ACCOUNT_COLORS = ['#8b5cf6', '#2dd4bf', '#fbbf24', '#fb7185', '#60a5fa', '#a3e635', '#f97316', '#f472b6'];
const CATEGORY_COLORS = ['#8b5cf6', '#2dd4bf', '#fbbf24', '#fb7185', '#60a5fa', '#a3e635', '#f97316', '#e879f9', '#38bdf8', '#facc15'];

function accountIcon(kind) {
  if (kind === 'depot') return 'portfolio';
  if (kind === 'daily') return 'calendar';
  if (kind === 'savings') return 'shieldCheck';
  if (kind === 'items') return 'tag';
  if (kind === 'cash') return 'wallet';
  if (kind === 'paypal') return 'cash';
  if (kind === 'credit') return 'cash';
  return 'bank';
}

function accountKindHint(kind) {
  if (kind === 'depot') return 'Holds securities. Add holdings, import a portfolio PDF, and see risk and performance analysis.';
  if (kind === 'items') return 'For CSGO skins and other collections. Add each item with quantity, current value, and buy price.';
  return 'Money account. Balance = opening balance + income − spending. Add transactions here or in Cash flow.';
}

function accountCard(a, txCount) {
  return `<article class="account-card" style="--accent:${a.color}">
    <div class="account-top">
      <span class="account-icon" style="background:${hexToRgba(a.color, 0.16)};color:${a.color}">${icon(accountIcon(a.kind), 19)}</span>
      <span class="badge badge-neutral">${esc(ACCOUNT_KINDS[a.kind] || a.kind)}</span>
      <div class="account-actions">
        <button type="button" class="icon-btn icon-btn-sm" data-edit-account="${a.id}" aria-label="Edit ${esc(a.name)}" title="Edit account">${icon('edit', 14)}</button>
        <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-account="${a.id}" aria-label="Delete ${esc(a.name)}" title="Delete account">${icon('trash', 14)}</button>
      </div>
    </div>
    <div class="account-name">${esc(a.name)}</div>
    <div class="account-inst">${esc(a.institution || '—')} <span class="muted">· ${txCount} ${txCount === 1 ? 'transaction' : 'transactions'}</span></div>
    <div class="account-balance">${fmtMoney(a.balance)}</div>
    <div class="account-flow">
      <span class="${a.income_month > 0 ? 'pos' : 'muted'}">${a.income_month > 0 ? '+' : ''}${fmtMoney(a.income_month)}</span>
      <span class="${a.expense_month > 0 ? 'neg' : 'muted'}">${a.expense_month > 0 ? '−' : ''}${fmtMoney(a.expense_month)}</span>
      <span class="muted">this month</span>
    </div>
  </article>`;
}

function sankeyFoldRows(rows, max) {
  if (rows.length <= max) return rows.map((r) => ({ ...r }));
  const head = rows.slice(0, max - 1).map((r) => ({ ...r }));
  const tail = rows.slice(max - 1);
  const sum = tail.reduce((s, r) => s + r.value, 0);
  const otherIdx = head.findIndex((r) => /^other$/i.test(r.name));
  if (otherIdx >= 0) head[otherIdx].value += sum;
  else head.push({ name: `Other (${tail.length})`, value: sum });
  return head;
}

function cashSankeyData(transactions, summary) {
  const tx = transactions || [];
  const monthOf = (t) => String(t.date || '').slice(0, 7);
  let month = String(summary?.current_month || '');
  if (!month || !tx.some((t) => monthOf(t) === month)) {
    const months = [...new Set(tx.map(monthOf).filter(Boolean))].sort();
    month = months[months.length - 1] || '';
  }
  const inMap = new Map();
  const exMap = new Map();
  if (month) {
    for (const t of tx) {
      if (monthOf(t) !== month) continue;
      const amount = Number(t.amount);
      if (!Number.isFinite(amount) || amount <= 0) continue;
      const category = String(t.category || '').trim() || (t.kind === 'income' ? 'Income' : 'Other');
      const map = t.kind === 'income' ? inMap : exMap;
      map.set(category, (map.get(category) || 0) + amount);
    }
  }
  const sorted = (map) => [...map.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
  const income = sorted(inMap);
  const expenses = sorted(exMap);
  return {
    month,
    income,
    expenses,
    totalIncome: income.reduce((s, r) => s + r.value, 0),
    totalExpenses: expenses.reduce((s, r) => s + r.value, 0),
  };
}

function cashSankeyCardHtml(transactions, summary) {
  const d = cashSankeyData(transactions, summary);
  const title = d.month ? monthLabel(d.month) : '';
  const head = `<div class="card-head">
      <div>
        <div class="card-kicker">${icon('layers', 15)} Money flow</div>
        <h2 class="card-title">Where money comes from and goes</h2>
      </div>
      ${title ? `<span class="badge badge-neutral">${esc(title)}</span>` : ''}
    </div>`;
  if (!d.month || (!d.income.length && !d.expenses.length)) {
    return `<section class="card sankey-card">${head}<div class="empty-inline">No income or spending is recorded for this month yet.</div></section>`;
  }
  const income = sankeyFoldRows(d.income, 6);
  const expenses = sankeyFoldRows(d.expenses, 8);
  const hasDeficit = d.totalExpenses > d.totalIncome + 0.005;
  const hasSurplus = d.totalIncome > d.totalExpenses + 0.005;
  const sources = income.map((r) => ({ name: r.name, value: r.value, color: '#2dd4bf' }));
  if (hasDeficit) sources.push({ name: 'From savings', value: d.totalExpenses - d.totalIncome, color: '#94a3b8' });
  const destColors = ['#fb7185', '#f97316', '#fbbf24', '#e879f9', '#60a5fa', '#fb7185', '#f472b6', '#fbbf24'];
  const dests = expenses.map((r, i) => ({ name: r.name, value: r.value, color: destColors[i % destColors.length] }));
  if (hasSurplus) dests.push({ name: 'Saved', value: d.totalIncome - d.totalExpenses, color: '#a3e635' });
  const total = Math.max(d.totalIncome, d.totalExpenses, 1e-9);

  const W = 920;
  const gap = 10;
  const top = 28;
  const bottom = 12;
  const H = Math.max(380, top + bottom + Math.max(sources.length, dests.length) * 26);
  const availH = H - top - bottom;
  const srcX = 196;
  const midX = 452;
  const dstX = 712;
  const nodeW = 14;

  const columnLayout = (nodes, x) => {
    const n = nodes.length;
    const usable = availH - gap * Math.max(0, n - 1);
    const minH = Math.min(14, usable / Math.max(1, n));
    const extra = Math.max(0, usable - minH * n);
    let y = top;
    const items = nodes.map((node) => {
      const h = minH + (node.value / total) * extra;
      const item = { ...node, x, y, h, cy: y + h / 2 };
      y += h + gap;
      return item;
    });
    return { items, colH: items.reduce((s, it) => s + it.h, 0), columnH: items.reduce((s, it) => s + it.h, 0) + gap * Math.max(0, n - 1) };
  };

  const srcCol = columnLayout(sources, srcX);
  const dstCol = columnLayout(dests, dstX);
  const midY = top;
  const midH = availH;

  const ribbon = (x1, y1, x2, y2, w) => {
    const half = Math.max(1, w) / 2;
    const c1 = x1 + (x2 - x1) * 0.45;
    const c2 = x2 - (x2 - x1) * 0.45;
    return `M${x1.toFixed(1)},${(y1 - half).toFixed(1)} C${c1.toFixed(1)},${(y1 - half).toFixed(1)} ${c2.toFixed(1)},${(y2 - half).toFixed(1)} ${x2.toFixed(1)},${(y2 - half).toFixed(1)} L${x2.toFixed(1)},${(y2 + half).toFixed(1)} C${c2.toFixed(1)},${(y2 + half).toFixed(1)} ${c1.toFixed(1)},${(y1 + half).toFixed(1)} ${x1.toFixed(1)},${(y1 + half).toFixed(1)} Z`;
  };
  const short = (name, max = 17) => (String(name).length > max ? `${String(name).slice(0, max - 1)}…` : String(name));

  let inCursor = midY + (midH - srcCol.colH) / 2;
  const inLinks = srcCol.items.map((n) => {
    const y1 = n.cy;
    const y2 = inCursor + n.h / 2;
    inCursor += n.h;
    return `<path class="sankey-link" d="${ribbon(n.x + nodeW, y1, midX, y2, n.h)}" fill="${n.color}"><title>${esc(n.name)} → Total: ${esc(fmtMoney(n.value))}</title></path>`;
  }).join('');
  let outCursor = midY + (midH - dstCol.colH) / 2;
  const outLinks = dstCol.items.map((n) => {
    const y1 = outCursor + n.h / 2;
    const y2 = n.cy;
    outCursor += n.h;
    return `<path class="sankey-link" d="${ribbon(midX + nodeW, y1, n.x, y2, n.h)}" fill="${n.color}"><title>Total → ${esc(n.name)}: ${esc(fmtMoney(n.value))}</title></path>`;
  }).join('');

  const srcNodes = srcCol.items.map((n) => `<g>
      <rect class="sankey-node" x="${n.x}" y="${n.y.toFixed(1)}" width="${nodeW}" height="${n.h.toFixed(1)}" rx="3" fill="${n.color}"><title>${esc(n.name)}: ${esc(fmtMoney(n.value))}</title></rect>
      <text class="sankey-label" x="${n.x - 10}" y="${(n.cy + 4).toFixed(1)}" text-anchor="end">${esc(short(n.name))} <tspan class="sankey-amount">${esc(fmtMoney(n.value, 0))}</tspan></text>
    </g>`).join('');
  const dstNodes = dstCol.items.map((n) => `<g>
      <rect class="sankey-node" x="${n.x}" y="${n.y.toFixed(1)}" width="${nodeW}" height="${n.h.toFixed(1)}" rx="3" fill="${n.color}"><title>${esc(n.name)}: ${esc(fmtMoney(n.value))}</title></rect>
      <text class="sankey-label" x="${n.x + nodeW + 10}" y="${(n.cy + 4).toFixed(1)}" text-anchor="start">${esc(short(n.name))} <tspan class="sankey-amount">${esc(fmtMoney(n.value, 0))}</tspan></text>
    </g>`).join('');
  const midLabel = `<text class="sankey-label" x="${(midX + nodeW / 2).toFixed(1)}" y="${(top - 10).toFixed(1)}" text-anchor="middle">Total <tspan class="sankey-amount">${esc(fmtMoney(total, 0))}</tspan></text>`;
  const midNode = `<rect class="sankey-node" x="${midX}" y="${midY}" width="${nodeW}" height="${midH.toFixed(1)}" rx="3" fill="#8b5cf6"><title>Total: ${esc(fmtMoney(total))}</title></rect>`;
  const svg = `<svg class="sankey-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cash flow diagram for ${esc(title)}" preserveAspectRatio="xMidYMid meet">
      ${inLinks}${outLinks}${srcNodes}${midNode}${dstNodes}${midLabel}
    </svg>`;
  const note = `<p class="chart-note">${icon('info', 14)} Left: where the money came from. Right: where it went. <strong>Saved</strong> is income that was not spent this month.</p>`;
  return `<section class="card sankey-card">${head}<div class="sankey-scroll">${svg}</div>${note}</section>`;
}

function cashflowBarsHtml(monthly) {
  const max = Math.max(1, ...monthly.flatMap((m) => [m.income, m.expenses]));
  return `<div class="bars-legend">
      <span><i class="dot teal"></i> Income</span>
      <span><i class="dot rose"></i> Spending</span>
    </div>
    <div class="cf-bars" style="--bars:${monthly.length}">
      ${monthly.map((m) => {
        const incH = Math.max(0, Math.min(100, (m.income / max) * 100));
        const expH = Math.max(0, Math.min(100, (m.expenses / max) * 100));
        return `<div class="cf-month">
          <div class="cf-bar-pair">
            <div class="cf-bar income" style="height:${incH.toFixed(1)}%" title="${esc(m.label)} income: ${fmtMoney(m.income)}"></div>
            <div class="cf-bar expense" style="height:${expH.toFixed(1)}%" title="${esc(m.label)} spending: ${fmtMoney(m.expenses)}"></div>
          </div>
          <div class="cf-month-label">${esc(m.label.replace(' ', ' ’').replace('20', ''))}</div>
        </div>`;
      }).join('')}
    </div>
    <div class="cf-net-row">
      ${monthly.map((m) => `<div class="cf-net-item"><span>${esc(m.label)}</span><strong class="${tone(m.net)}">${fmtSignedMoney(m.net, 0)}</strong></div>`).join('')}
    </div>`;
}

function categoryBreakdownHtml(categories) {
  if (!categories.length) {
    return `<div class="empty-inline">No spending has been recorded this month yet.</div>`;
  }
  return `<div class="cat-list">${categories.slice(0, 8).map((c, i) => {
    const color = CATEGORY_COLORS[i % CATEGORY_COLORS.length];
    return `<div class="cat-row">
      <div class="cat-head"><span class="legend-dot" style="background:${color}"></span><span class="cat-name">${esc(c.category)}</span><strong>${fmtMoney(c.amount)}</strong></div>
      <div class="progress"><span style="width:${Math.max(2, Math.min(100, c.share)).toFixed(1)}%;background:${color}"></span></div>
      <div class="cat-meta">${fmtPct(c.share, 1, false)} of spending · ${c.count} ${c.count === 1 ? 'transaction' : 'transactions'}</div>
    </div>`;
  }).join('')}</div>`;
}

function cashSummaryKpis(summary) {
  const c = summary;
  const hasIncome = c.income_month > 0;
  const sr = c.savings_rate_month;
  const srClass = sr >= 20 ? 'pos' : sr >= 0 ? '' : 'neg';
  return `<div class="kpi-grid">
    ${kpiCard({ iconName: 'cash', label: 'Cash across accounts', value: fmtMoney(c.total_balance), sub: `Base currency EUR · ${esc(monthLabel(c.current_month))}`, accent: '#2dd4bf', primary: true })}
    ${kpiCard({ iconName: 'downRight', label: 'Income this month', value: `+${fmtMoney(c.income_month)}`, valueClass: 'pos', sub: `Previous month ${fmtMoney(c.income_prev_month)}`, accent: '#a3e635' })}
    ${kpiCard({ iconName: 'upRight', label: 'Spending this month', value: `−${fmtMoney(c.expenses_month)}`, valueClass: 'neg', sub: `Previous month ${fmtMoney(c.expenses_prev_month)}`, accent: '#fb7185' })}
    ${kpiCard({ iconName: 'target', label: 'Savings rate', value: hasIncome ? `${fmtNum(sr, 0)}%` : '—', valueClass: srClass, sub: hasIncome ? `${fmtSignedMoney(c.net_month)} net cash flow this month` : 'Add income to calculate it', accent: '#fbbf24' })}
  </div>`;
}

function txRowHtml(t, hideAccount = false) {
  const income = t.kind === 'income';
  return `<tr data-tx-row="${t.id}">
    <td class="nowrap">${fmtDate(t.date)}</td>
    <td>
      <div class="tx-desc">${esc(t.description)}</div>
      ${t.payee && t.payee !== t.description ? `<div class="tx-payee">${esc(t.payee)}</div>` : ''}
    </td>
    ${hideAccount ? '' : `<td>${esc(t.account_name)}</td>`}
    <td><span class="badge badge-category">${esc(t.category)}</span></td>
    <td><span class="badge ${income ? 'badge-income' : 'badge-expense'}">${income ? 'Income' : 'Expense'}</span></td>
    <td class="num"><strong class="${income ? 'pos' : 'neg'}">${income ? '+' : '−'}${fmtMoney(t.amount)}</strong></td>
    <td class="actions-cell">
      <button type="button" class="icon-btn icon-btn-sm" data-edit-tx="${t.id}" aria-label="Edit ${esc(t.description)}" title="Edit transaction">${icon('edit', 15)}</button>
      <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-del-tx="${t.id}" aria-label="Delete ${esc(t.description)}" title="Delete transaction">${icon('trash', 15)}</button>
    </td>
  </tr>`;
}

// ---------------------------------------------------------------------------
// Account modal
// ---------------------------------------------------------------------------

function openAccountModal({ existing = null, onSaved = null, scope = 'cash' } = {}) {
  const color = existing?.color || ACCOUNT_COLORS[0];
  const kindList = scope === 'all' ? Object.keys(ACCOUNT_KINDS) : CASH_ACCOUNT_KINDS;
  const defaultKind = scope === 'all' ? 'depot' : 'checking';
  const kind = existing?.kind && kindList.includes(existing.kind) ? existing.kind : defaultKind;
  const namePlaceholder = scope === 'all' ? 'e.g. Depot, Girokonto, CSGO-Skins' : 'e.g. Everyday Checking';
  const swatches = ACCOUNT_COLORS.map((c) => `<label class="color-swatch"><input type="radio" name="a-color" value="${c}" ${c.toLowerCase() === color.toLowerCase() ? 'checked' : ''}><span style="background:${c}">${icon('check', 12)}</span></label>`).join('');
  const kindOptions = kindList.map((value) => `<option value="${value}" ${value === kind ? 'selected' : ''}>${esc(accountKindLabel(value))}</option>`).join('');
  const body = `<div class="form-note">${icon('info', 14)} <span id="a-kind-hint">${esc(accountKindHint(kind))}</span></div>
    <form id="account-form" class="form-grid" autocomplete="off">
      <label class="field">
        <span>Account name</span>
        <input id="a-name" type="text" maxlength="60" placeholder="${esc(namePlaceholder)}" value="${esc(existing?.name || '')}" required>
      </label>
      <label class="field">
        <span>Bank, broker, or provider <small>optional</small></span>
        <input id="a-institution" type="text" maxlength="80" placeholder="e.g. Nordbank, Trade Republic, Steam" value="${esc(existing?.institution || '')}">
      </label>
      <label class="field field-full">
        <span>Account type</span>
        <select id="a-kind">${kindOptions}</select>
      </label>
      <label class="field field-full" id="a-opening-field">
        <span>Opening balance <small>EUR</small></span>
        <input id="a-opening" type="number" step="any" placeholder="0.00" value="${existing && isCashKind(existing.kind) ? esc(existing.opening_balance) : ''}">
        <small class="field-hint">Current balance = opening balance + income − spending.</small>
      </label>
      <div class="field field-full">
        <span>Accent color</span>
        <div class="color-swatches">${swatches}</div>
      </div>
      <div class="form-error field-full" id="a-error" hidden></div>
    </form>`;

  openModal({
    title: existing ? 'Edit account' : (scope === 'all' ? 'New account' : 'Add an account'),
    subtitle: existing ? 'Update the account name, type, provider, color, or opening balance.' : 'Track a Depot, a bank account, cash, PayPal, or a collection such as CSGO skins.',
    size: 'modal-md',
    body,
    footer: `<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
      <button type="submit" form="account-form" class="btn btn-primary" id="a-submit">${icon('check', 16)} ${existing ? 'Save changes' : (scope === 'all' ? 'Create account' : 'Add account')}</button>`,
    onMount: (root) => {
      const form = $('#account-form', root);
      const errorEl = $('#a-error', root);
      const kindEl = $('#a-kind', root);
      const openingField = $('#a-opening-field', root);
      const openingEl = $('#a-opening', root);
      const hintEl = $('#a-kind-hint', root);
      const syncKind = () => {
        const k = kindEl.value;
        if (hintEl) hintEl.textContent = accountKindHint(k);
        if (openingField) openingField.hidden = !isCashKind(k);
        if (openingEl) openingEl.required = isCashKind(k);
      };
      kindEl?.addEventListener('change', syncKind);
      syncKind();
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = $('#a-name', root).value.trim();
        const institution = $('#a-institution', root).value.trim();
        const kindVal = kindEl.value;
        const openingRaw = openingEl ? openingEl.value.trim() : '0';
        const opening = isCashKind(kindVal) ? Number(openingRaw === '' ? 0 : openingRaw) : 0;
        const selectedColor = $('input[name="a-color"]:checked', root)?.value || ACCOUNT_COLORS[0];
        const fail = (msg) => {
          errorEl.hidden = false;
          errorEl.textContent = msg;
        };
        if (!name) return fail('Enter an account name.');
        if (isCashKind(kindVal) && !Number.isFinite(opening)) return fail('Enter an opening balance (zero is fine).');
        errorEl.hidden = true;
        const btn = $('#a-submit', root);
        setButtonLoading(btn, true, 'Saving…');
        const payload = { name, institution: institution || null, kind: kindVal, opening_balance: opening, color: selectedColor };
        try {
          const res = existing
            ? await API.put(`/api/accounts/${existing.id}`, payload)
            : await API.post('/api/accounts', payload);
          closeModal();
          toast(existing ? `${name} was updated.` : `${name} was added.`, 'success');
          if (onSaved) onSaved(res?.account || res?.portfolio || null);
        } catch (err) {
          setButtonLoading(btn, false);
          fail(err.message || 'Could not save the account.');
        }
      });
    },
  });
}

// ---------------------------------------------------------------------------
// Transaction modal
// ---------------------------------------------------------------------------

function categorySelectHtml(kind, selected) {
  const list = kind === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const merged = [...new Set([...(selected ? [selected] : []), ...list])];
  const fallback = kind === 'income' ? 'Other Income' : 'Other Expense';
  let chosen = selected || fallback;
  if (!merged.includes(chosen)) chosen = fallback;
  return merged.map((c) => `<option value="${esc(c)}" ${c === chosen ? 'selected' : ''}>${esc(c)}</option>`).join('');
}

function openTransactionModal({ existing = null, accounts = [], defaultAccountId = null, onSaved = null } = {}) {
  if (!accounts.length) {
    toast('Add an account first, then record transactions.', 'info');
    openAccountModal({ onSaved });
    return;
  }
  const kind = existing?.kind || 'expense';
  const accountId = existing?.account_id || defaultAccountId || accounts[0].id;
  const body = `<form id="tx-form" class="form-grid" autocomplete="off">
      <div class="field field-full">
        <span>Type</span>
        <div class="kind-toggle" role="group" aria-label="Transaction type">
          <label class="${kind === 'expense' ? 'active expense' : ''}"><input type="radio" name="tx-kind" value="expense" ${kind === 'expense' ? 'checked' : ''}>${icon('upRight', 15)} Expense</label>
          <label class="${kind === 'income' ? 'active income' : ''}"><input type="radio" name="tx-kind" value="income" ${kind === 'income' ? 'checked' : ''}>${icon('downRight', 15)} Income</label>
        </div>
      </div>
      <label class="field">
        <span>Amount <small>EUR</small></span>
        <input id="tx-amount" type="number" step="any" min="0.01" placeholder="42.50" value="${existing ? esc(existing.amount) : ''}" required>
      </label>
      <label class="field">
        <span>Date</span>
        <input id="tx-date" type="date" value="${existing?.date || todayISO()}" required>
      </label>
      <label class="field field-full">
        <span>Description</span>
        <input id="tx-desc" type="text" maxlength="200" placeholder="e.g. Weekly groceries" value="${esc(existing?.description || '')}" required>
      </label>
      <label class="field">
        <span>Payee <small>optional</small></span>
        <input id="tx-payee" type="text" maxlength="120" placeholder="e.g. Frischemarkt" value="${esc(existing?.payee || '')}">
      </label>
      <label class="field">
        <span>Category</span>
        <select id="tx-category">${categorySelectHtml(kind, existing?.category || '')}</select>
      </label>
      <label class="field field-full">
        <span>Account</span>
        <select id="tx-account">
          ${accounts.map((a) => `<option value="${a.id}" ${Number(a.id) === Number(accountId) ? 'selected' : ''}>${esc(a.name)} · ${fmtMoney(a.balance)}</option>`).join('')}
        </select>
      </label>
      <div class="form-error field-full" id="tx-error" hidden></div>
    </form>`;

  openModal({
    title: existing ? 'Edit transaction' : 'Add a transaction',
    subtitle: 'Money moves are recorded as income or expense. Transfers between accounts are not supported.',
    size: 'modal-md',
    body,
    footer: `<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
      <button type="submit" form="tx-form" class="btn btn-primary" id="tx-submit">${icon('check', 16)} ${existing ? 'Save changes' : 'Add transaction'}</button>`,
    onMount: (root) => {
      const form = $('#tx-form', root);
      const errorEl = $('#tx-error', root);
      const categorySelect = $('#tx-category', root);
      $$('input[name="tx-kind"]', root).forEach((radio) => {
        radio.addEventListener('change', () => {
          const newKind = $('input[name="tx-kind"]:checked', root).value;
          $$('.kind-toggle label', root).forEach((lab) => {
            const on = $('input', lab).checked;
            lab.classList.toggle('active', on);
            lab.classList.toggle('expense', on && lab.querySelector('input').value === 'expense');
            lab.classList.toggle('income', on && lab.querySelector('input').value === 'income');
          });
          const prev = categorySelect.value;
          const list = newKind === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
          categorySelect.innerHTML = categorySelectHtml(newKind, list.includes(prev) ? prev : '');
        });
      });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const kindVal = $('input[name="tx-kind"]:checked', root).value;
        const amount = Number($('#tx-amount', root).value);
        const date = $('#tx-date', root).value;
        const description = $('#tx-desc', root).value.trim();
        const payee = $('#tx-payee', root).value.trim();
        const category = categorySelect.value;
        const account = Number($('#tx-account', root).value);
        const fail = (msg) => {
          errorEl.hidden = false;
          errorEl.textContent = msg;
        };
        if (!Number.isFinite(amount) || amount <= 0) return fail('Enter an amount greater than zero.');
        if (!date) return fail('Choose a date.');
        if (!description) return fail('Enter a short description.');
        errorEl.hidden = true;
        const btn = $('#tx-submit', root);
        setButtonLoading(btn, true, 'Saving…');
        const payload = {
          account_id: account,
          date,
          description,
          payee: payee || null,
          category,
          kind: kindVal,
          amount,
          source: existing?.source || 'manual',
        };
        try {
          if (existing) await API.put(`/api/transactions/${existing.id}`, payload);
          else await API.post('/api/transactions', payload);
          closeModal();
          toast(existing ? 'Transaction updated.' : `${kindVal === 'income' ? 'Income' : 'Expense'} of ${fmtMoney(amount)} recorded.`, 'success');
          if (onSaved) onSaved();
        } catch (err) {
          setButtonLoading(btn, false);
          fail(err.message || 'Could not save the transaction.');
        }
      });
    },
  });
}

// ---------------------------------------------------------------------------
// Cash flow page
// ---------------------------------------------------------------------------

async function renderCash(view, token) {
  view.innerHTML = `<div class="page-enter">
    <div id="cash-loading">${skeletonCards(4, '118px')}<div style="height:20px"></div>${skeletonBlock('220px', '20px')}<div style="height:20px"></div>${skeletonBlock('360px', '20px')}</div>
  </div>`;

  let data;
  try {
    data = await ensureCash(true);
  } catch (err) {
    if (token !== state.renderToken) return;
    view.innerHTML = `<div class="page-enter">${errorState(err.message, { retryId: 'cash-retry' })}</div>`;
    $('#cash-retry')?.addEventListener('click', refreshCurrentPage);
    return;
  }
  if (token !== state.renderToken) return;

  const accounts = data.accounts || [];
  const transactions = data.transactions || [];
  const months = [...new Set(transactions.map((t) => String(t.date).slice(0, 7)))].sort().reverse();
  const accountIds = new Set(accounts.map((a) => String(a.id)));
  // Drop filters that point at deleted accounts or months with no data.
  if (state.cashFilters.account !== 'all' && !accountIds.has(String(state.cashFilters.account))) state.cashFilters.account = 'all';
  if (state.cashFilters.month !== 'all' && !months.includes(state.cashFilters.month)) state.cashFilters.month = 'all';
  if (state.cashFilters.type !== 'all' && !['income', 'expense'].includes(state.cashFilters.type)) state.cashFilters.type = 'all';

  const txCountByAccount = {};
  transactions.forEach((t) => { txCountByAccount[t.account_id] = (txCountByAccount[t.account_id] || 0) + 1; });

  view.innerHTML = `<div class="page-enter">
    <div class="page-toolbar">
      <button type="button" class="btn btn-primary" id="cash-add-tx-top">${icon('plus', 16)} Add transaction</button>
      <a href="#/import?kind=bank" class="btn btn-secondary">${icon('import', 16)} Import bank PDF</a>
    </div>

    ${cashSummaryKpis(data.summary)}

    <section class="cash-accounts-section">
      <div class="section-heading">
        <div>
          <div class="card-kicker">${icon('bank', 15)} Accounts</div>
          <h2>Where your cash lives</h2>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" id="cash-add-account-top">${icon('plus', 14)} Add account</button>
      </div>
      ${accounts.length === 0
        ? `<div class="card">${emptyState('No accounts yet', 'Add a Girokonto, Tageskonto, Sparbuch, PayPal-Konto, Bar, or Kreditkarte. You need at least one account to record transactions or import a bank statement.', `<button type="button" class="btn btn-primary" id="cash-empty-add-account">${icon('plus', 16)} Add your first account</button>`, 'bank')}</div>`
        : `<div class="accounts-grid">${accounts.map((a) => accountCard(a, txCountByAccount[a.id] || 0)).join('')}<button type="button" class="add-account-card" id="cash-add-account-card">${icon('plus', 20)}<span>Add account</span><small>Girokonto, Tageskonto, Sparbuch, Bar, PayPal, credit</small></button></div>`}
    </section>

    <div class="cash-mid-grid">
      <section class="card cashflow-card">
        <div class="card-head">
          <div>
            <div class="card-kicker">${icon('backtest', 15)} Monthly cash flow</div>
            <h2 class="card-title">Income vs spending</h2>
          </div>
          <span class="muted small">Last 6 months</span>
        </div>
        ${cashflowBarsHtml(data.monthly || [])}
        <p class="chart-note">Bars show monthly income and spending across all accounts. Net cash flow is income minus spending.</p>
      </section>
      <section class="card category-card">
        <div class="card-head">
          <div>
            <div class="card-kicker">${icon('pie', 15)} Spending breakdown</div>
            <h2 class="card-title">${esc(monthLabel(data.summary.current_month))}</h2>
          </div>
          <span class="badge badge-neutral">${fmtMoney(data.summary.expenses_month)}</span>
        </div>
        ${categoryBreakdownHtml(data.categories_month || [])}
      </section>
    </div>

    ${cashSankeyCardHtml(transactions, data.summary)}

    <section class="card transactions-card">
      <div class="card-head transactions-head">
        <div>
          <div class="card-kicker">${icon('list', 15)} Transactions</div>
          <h2 class="card-title">All money movements</h2>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="cash-add-tx">${icon('plus', 14)} Add transaction</button>
      </div>
      <div class="filter-bar">
        <div class="filter-search">${icon('research', 15)}<input id="cash-search" type="search" placeholder="Search description, payee, or category…" value="${esc(state.cashFilters.q)}" aria-label="Search transactions"></div>
        <select id="cash-filter-account" aria-label="Filter by account">
          <option value="all">All accounts</option>
          ${accounts.map((a) => `<option value="${a.id}" ${String(state.cashFilters.account) === String(a.id) ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}
        </select>
        <select id="cash-filter-month" aria-label="Filter by month">
          <option value="all">All months</option>
          ${months.map((m) => `<option value="${esc(m)}" ${state.cashFilters.month === m ? 'selected' : ''}>${esc(monthLabel(m))}</option>`).join('')}
        </select>
        <select id="cash-filter-type" aria-label="Filter by type">
          <option value="all" ${state.cashFilters.type === 'all' ? 'selected' : ''}>All types</option>
          <option value="income" ${state.cashFilters.type === 'income' ? 'selected' : ''}>Income only</option>
          <option value="expense" ${state.cashFilters.type === 'expense' ? 'selected' : ''}>Expenses only</option>
        </select>
        <button type="button" class="btn btn-ghost btn-sm" id="cash-clear-filters" hidden>${icon('x', 14)} Clear filters</button>
      </div>
      <div class="tx-count" id="cash-tx-count"></div>
      <div id="cash-tx-table-wrap"></div>
    </section>
  </div>`;

  const onSaved = () => { invalidateData(); refreshCurrentPage(); };
  const openAddTx = () => openTransactionModal({ accounts, defaultAccountId: accounts[0]?.id, onSaved });
  const openAddAccount = () => openAccountModal({ onSaved });

  $('#cash-add-tx-top')?.addEventListener('click', openAddTx);
  $('#cash-add-tx')?.addEventListener('click', openAddTx);
  $('#cash-add-account-top')?.addEventListener('click', openAddAccount);
  $('#cash-add-account-card')?.addEventListener('click', openAddAccount);
  $('#cash-empty-add-account')?.addEventListener('click', openAddAccount);

  $$('[data-edit-account]', view).forEach((btn) => {
    btn.addEventListener('click', () => {
      const a = accounts.find((x) => String(x.id) === btn.dataset.editAccount);
      if (a) openAccountModal({ existing: a, onSaved });
    });
  });
  $$('[data-del-account]', view).forEach((btn) => {
    btn.addEventListener('click', () => {
      const a = accounts.find((x) => String(x.id) === btn.dataset.delAccount);
      if (!a) return;
      const count = txCountByAccount[a.id] || 0;
      confirmDialog({
        title: 'Delete account?',
        message: `Delete “${a.name}”?${count ? ` This also deletes ${count} ${count === 1 ? 'transaction' : 'transactions'} linked to this account.` : ''} This cannot be undone.`,
        confirmLabel: 'Delete account',
        danger: true,
        onConfirm: async () => {
          await API.delete(`/api/accounts/${a.id}`);
          toast(`${a.name} was deleted.`, 'success');
          invalidateData();
          refreshCurrentPage();
        },
      });
    });
  });

  const txWrap = $('#cash-tx-table-wrap');
  const txCountEl = $('#cash-tx-count');
  const clearBtn = $('#cash-clear-filters');
  const searchInput = $('#cash-search');
  const filterAccount = $('#cash-filter-account');
  const filterMonth = $('#cash-filter-month');
  const filterType = $('#cash-filter-type');

  const filtersActive = () => state.cashFilters.q || state.cashFilters.account !== 'all' || state.cashFilters.month !== 'all' || state.cashFilters.type !== 'all';

  const drawTable = () => {
    if (!txWrap) return;
    const f = state.cashFilters;
    const q = f.q.trim().toLowerCase();
    const filtered = transactions.filter((t) => {
      if (f.account !== 'all' && String(t.account_id) !== String(f.account)) return false;
      if (f.month !== 'all' && String(t.date).slice(0, 7) !== f.month) return false;
      if (f.type !== 'all' && t.kind !== f.type) return false;
      if (q) {
        const hay = `${t.description} ${t.payee || ''} ${t.category} ${t.account_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (clearBtn) clearBtn.hidden = !filtersActive();
    if (txCountEl) {
      txCountEl.textContent = filtersActive()
        ? `Showing ${Math.min(filtered.length, 200)} of ${filtered.length} filtered ${filtered.length === 1 ? 'transaction' : 'transactions'} (${transactions.length} total)`
        : `${transactions.length} ${transactions.length === 1 ? 'transaction' : 'transactions'} in total`;
    }
    if (transactions.length === 0) {
      txWrap.innerHTML = emptyState('No transactions yet', 'Add income or expenses manually, or import a bank statement PDF. Imported rows are shown for review before they are saved.', `<div class="inline-actions"><button type="button" class="btn btn-primary btn-sm" id="cash-empty-add-tx">${icon('plus', 15)} Add transaction</button><a class="btn btn-secondary btn-sm" href="#/import?kind=bank">${icon('import', 15)} Import bank PDF</a></div>`, 'list');
      $('#cash-empty-add-tx')?.addEventListener('click', openAddTx);
      return;
    }
    if (filtered.length === 0) {
      txWrap.innerHTML = `<div class="empty-inline table-empty">No transactions match these filters. <button type="button" class="text-link" id="cash-reset-filters-inline">Clear filters</button></div>`;
      $('#cash-reset-filters-inline')?.addEventListener('click', resetFilters);
      return;
    }
    const shown = filtered.slice(0, 200);
    txWrap.innerHTML = `<div class="table-wrap">
      <table class="data-table tx-table">
        <thead>
          <tr><th>Date</th><th>Description</th><th>Account</th><th>Category</th><th>Type</th><th class="num">Amount</th><th class="actions-col"><span class="sr-only">Actions</span></th></tr>
        </thead>
        <tbody>${shown.map(txRowHtml).join('')}</tbody>
      </table>
    </div>
    ${filtered.length > 200 ? `<p class="table-note">${icon('info', 14)} Showing the first 200 matching rows. Use the filters to narrow the list.</p>` : ''}`;
  };

  const resetFilters = () => {
    state.cashFilters = { account: 'all', month: 'all', type: 'all', q: '' };
    if (searchInput) searchInput.value = '';
    if (filterAccount) filterAccount.value = 'all';
    if (filterMonth) filterMonth.value = 'all';
    if (filterType) filterType.value = 'all';
    drawTable();
  };

  searchInput?.addEventListener('input', () => {
    state.cashFilters.q = searchInput.value;
    drawTable();
  });
  filterAccount?.addEventListener('change', () => {
    state.cashFilters.account = filterAccount.value;
    drawTable();
  });
  filterMonth?.addEventListener('change', () => {
    state.cashFilters.month = filterMonth.value;
    drawTable();
  });
  filterType?.addEventListener('change', () => {
    state.cashFilters.type = filterType.value;
    drawTable();
  });
  clearBtn?.addEventListener('click', resetFilters);

  txWrap?.addEventListener('click', (e) => {
    const editBtn = e.target.closest('[data-edit-tx]');
    if (editBtn) {
      const t = transactions.find((x) => String(x.id) === editBtn.dataset.editTx);
      if (t) openTransactionModal({ existing: t, accounts, onSaved });
      return;
    }
    const delBtn = e.target.closest('[data-del-tx]');
    if (delBtn) {
      const t = transactions.find((x) => String(x.id) === delBtn.dataset.delTx);
      if (!t) return;
      confirmDialog({
        title: 'Delete transaction?',
        message: `Delete “${t.description}” (${fmtMoney(t.amount)}) from ${t.account_name}? The account balance will change to match.`,
        confirmLabel: 'Delete transaction',
        danger: true,
        onConfirm: async () => {
          await API.delete(`/api/transactions/${t.id}`);
          toast('Transaction deleted.', 'success');
          invalidateData();
          refreshCurrentPage();
        },
      });
    }
  });

  drawTable();
}
/* ==========================================================================
   Stonx frontend — comparison list and compare page
   ========================================================================== */

function compareSave() {
  try { localStorage.setItem(COMPARE_KEY, JSON.stringify(state.compare.items)); } catch (e) { /* ignore */ }
}

function compareHas(isin) {
  return state.compare.items.some((i) => i.isin === isin);
}

function compareToggleBtn(item, opts = {}) {
  const on = compareHas(item.isin);
  const size = opts.sm ? 14 : 16;
  const idle = opts.idle || 'Compare';
  const active = opts.active || 'Added';
  return `<button type="button" class="btn btn-secondary compare-toggle${opts.sm ? ' btn-sm' : ''}${on ? ' active' : ''}" data-compare="${esc(item.isin)}" data-compare-name="${esc(item.name || '')}" data-compare-wkn="${esc(item.wkn || '')}" data-compare-type="${esc(item.asset_type || '')}" data-compare-idle="${esc(idle)}" data-compare-active="${esc(active)}" data-compare-size="${size}" aria-pressed="${on}">${icon(on ? 'check' : 'plus', size)}<span>${esc(on ? active : idle)}</span></button>`;
}

function syncCompareButtons() {
  $$('[data-compare]').forEach((btn) => {
    const on = compareHas(btn.dataset.compare);
    const idle = btn.dataset.compareIdle || 'Compare';
    const active = btn.dataset.compareActive || 'Added';
    const size = Number(btn.dataset.compareSize) || 16;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.innerHTML = `${icon(on ? 'check' : 'plus', size)}<span>${esc(on ? active : idle)}</span>`;
  });
  $$('.ra-compare-check').forEach((cb) => {
    cb.checked = compareHas(cb.dataset.raCompare);
  });
}

function compareBarHtml() {
  const items = state.compare.items;
  const open = state.compare.open;
  const hasPortfolio = items.some((it) => compareIsPortfolio(it));
  const noun = hasPortfolio
    ? (items.length === 1 ? 'Item' : 'Items')
    : (items.length === 1 ? 'Security' : 'Securities');
  return `<section class="compare-bar" aria-label="Comparison list">
    <button type="button" class="compare-bar-head" data-compare-toggle aria-expanded="${open}">
      <span class="compare-bar-count">${items.length}</span>
      <span class="compare-bar-title">${noun} in comparison list</span>
      ${icon(open ? 'chevronDown' : 'chevronRight', 16)}
    </button>
    ${open ? `<div class="compare-bar-list">
      ${items.map((it) => `<div class="compare-bar-item">
        <span class="compare-bar-item-main">
          ${typeBadge(it.asset_type)}
          <span class="compare-bar-item-name" title="${esc(it.name)}">${esc(it.name)}</span>
          ${it.wkn ? `<small class="compare-bar-item-id">${esc(it.wkn)}</small>` : compareIsPortfolio(it) ? '' : `<small class="compare-bar-item-id">${esc(it.isin)}</small>`}
        </span>
        ${compareIsPortfolio(it)
          ? `<button type="button" class="icon-btn icon-btn-sm" data-compare-edit="${esc(it.isin)}" aria-label="Edit ${esc(it.name)}" title="Edit portfolio">${icon('edit', 14)}</button>`
          : `<button type="button" class="btn btn-ghost btn-sm compare-bar-add" data-compare-add-asset="${esc(it.isin)}" data-compare-add-name="${esc(it.name)}" data-compare-add-wkn="${esc(it.wkn || '')}" data-compare-add-type="${esc(it.asset_type)}" aria-label="Add an asset to make a portfolio with ${esc(it.name)}" title="Add asset to make a portfolio">${icon('plus', 13)}<span>Add asset</span></button>`}
        <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-compare-remove="${esc(it.isin)}" aria-label="Remove ${esc(it.name)} from comparison" title="Remove">${icon('trash', 14)}</button>
      </div>`).join('')}
    </div>` : ''}
    <div class="compare-bar-actions">
      <button type="button" class="btn btn-secondary btn-sm" data-compare-clear>${icon('trash', 14)} Clear list</button>
      <a class="btn btn-primary btn-sm compare-bar-go" href="#/compare">${icon('compare', 14)} Compare now</a>
    </div>
  </section>`;
}

function renderCompareBar() {
  const root = $('#compare-bar-root');
  if (!root) return;
  const show = state.route.section !== 'compare' && state.compare.items.length > 0;
  root.innerHTML = show ? compareBarHtml() : '';
  document.body.classList.toggle('has-compare-bar', show);
}

function syncCompareUi() {
  syncCompareButtons();
  renderCompareBar();
}

function removeCompareItem(isin) {
  state.compare.items = state.compare.items.filter((i) => i.isin !== isin);
  compareSave();
  syncCompareUi();
  if (state.route.section === 'compare') void handleRoute();
}

function clearCompare() {
  state.compare.items = [];
  compareSave();
  syncCompareUi();
  if (state.route.section === 'compare') void handleRoute();
}

function refreshAfterPortfolioEdit() {
  invalidateData();
  syncCompareUi();
  if (state.route.section === 'compare' || state.route.section === 'portfolio') void handleRoute();
}

function compareItemByKey(key) {
  return state.compare.items.find((i) => i.isin === key) || null;
}

function customComparePortfolioName(holdings) {
  const list = holdings || [];
  if (!list.length) return 'Portfolio';
  if (list.length <= 2) return list.map((h) => h.name || h.isin).join(' + ');
  return `${list[0].name || list[0].isin} + ${list.length - 1} more`;
}

// Portfolios saved to the watchlist. They live on this device because
// comparison portfolios are local to the browser only.
const WATCH_PF_KEY = 'stonx.watchlist.portfolios.v1';

function normalizeWatchHolding(h) {
  return {
    isin: h.isin,
    name: String(h.name || h.isin),
    wkn: h.wkn ? String(h.wkn) : '',
    asset_type: h.asset_type ? String(h.asset_type) : '',
    quantity: Number(h.quantity) > 0 ? Number(h.quantity) : 1,
    buy_price: Number.isFinite(Number(h.buy_price)) && Number(h.buy_price) >= 0 ? Number(h.buy_price) : 0,
  };
}

function watchlistPortfolios() {
  try {
    const raw = JSON.parse(localStorage.getItem(WATCH_PF_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((x) => x && typeof x.key === 'string' && x.key)
      .map((x) => ({
        key: x.key,
        name: String(x.name || 'Portfolio'),
        custom: Boolean(x.custom),
        holdings: x.custom && Array.isArray(x.holdings)
          ? x.holdings.filter((h) => h && typeof h.isin === 'string' && h.isin).map(normalizeWatchHolding)
          : [],
      }));
  } catch (e) {
    return [];
  }
}

function saveWatchlistPortfolios(list) {
  try { localStorage.setItem(WATCH_PF_KEY, JSON.stringify(list)); } catch (e) { /* ignore */ }
}

function watchlistHasPortfolio(key) {
  return watchlistPortfolios().some((x) => x.key === key);
}

function addPortfolioToWatchlist(item) {
  const list = watchlistPortfolios().filter((x) => x.key !== item.isin);
  list.push({
    key: item.isin,
    name: item.name || 'Portfolio',
    custom: Boolean(item.custom),
    holdings: item.custom ? (item.holdings || []).map(normalizeWatchHolding) : [],
  });
  saveWatchlistPortfolios(list);
}

function removePortfolioFromWatchlist(key) {
  saveWatchlistPortfolios(watchlistPortfolios().filter((x) => x.key !== key));
}

function syncWatchlistPortfolio(item, override = {}) {
  const list = watchlistPortfolios();
  const name = override.name !== undefined ? override.name : item.name;
  const custom = override.custom !== undefined ? override.custom : Boolean(item.custom);
  const holdings = override.holdings !== undefined ? override.holdings : item.holdings;
  let changed = false;
  const updated = list.map((wp) => {
    if (wp.key !== item.isin) return wp;
    changed = true;
    return {
      key: wp.key,
      name: name || wp.name,
      custom,
      holdings: custom ? (holdings || []).map(normalizeWatchHolding) : [],
    };
  });
  if (changed) saveWatchlistPortfolios(updated);
}

function toggleComparePortfolioWatch(key) {
  const item = compareItemByKey(key);
  if (!item || !compareIsPortfolio(item)) return;
  if (watchlistHasPortfolio(key)) {
    removePortfolioFromWatchlist(key);
    toast(`${item.name} was removed from your watchlist.`, 'success');
  } else {
    addPortfolioToWatchlist(item);
    toast(`${item.name} was added to your watchlist.`, 'success');
  }
  refreshCompareView();
}

function openCompareRenameDialog(key) {
  const item = compareItemByKey(key);
  if (!item || !compareIsPortfolio(item)) return;
  const body = `<form id="compare-rename-form" class="form-grid" autocomplete="off">
      <label class="field field-full">
        <span>Portfolio name</span>
        <input id="cr-name" type="text" maxlength="60" value="${esc(item.name)}" placeholder="e.g. Tech mix" required spellcheck="false">
        <small class="field-hint">The name shows in the comparison table and in your watchlist.</small>
      </label>
      <div class="form-error field-full" id="cr-error" hidden></div>
    </form>`;
  openModal({
    title: 'Rename portfolio',
    subtitle: 'Choose a short name for this portfolio.',
    size: 'modal-sm',
    body,
    footer: `<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
      <button type="submit" form="compare-rename-form" class="btn btn-primary" id="cr-submit">${icon('check', 16)} Save name</button>`,
    onMount: (root) => {
      const form = $('#compare-rename-form', root);
      const input = $('#cr-name', root);
      const errorEl = $('#cr-error', root);
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = input.value.trim();
        if (!name) {
          errorEl.hidden = false;
          errorEl.textContent = 'Enter a name for the portfolio.';
          return;
        }
        item.name = name;
        if (item.custom) item.nameCustom = true;
        compareSave();
        syncWatchlistPortfolio(item);
        closeModal();
        toast(`Portfolio renamed to ${name}.`, 'success');
        refreshCompareView();
      });
    },
  });
}

function refreshCompareView() {
  syncCompareUi();
  if (state.route.section === 'compare') void handleRoute();
}

function openCompareAssetDialog({ title, subtitle, note, onPick }) {
  const body = `<div class="form-note">${icon('info', 14)} ${esc(note)}</div>
    <form id="compare-asset-form" class="form-grid" autocomplete="off">
      <label class="field field-full">
        <span>Security <small>ISIN, WKN, or name</small></span>
        <div class="input-with-icon">${icon('research', 16)}<input id="ca-key" type="text" placeholder="e.g. DE0007164600 or 716460" required spellcheck="false"></div>
        <small class="field-hint">ISIN and WKN are fastest. Examples: 716460 (SAP), A2PKXG (Vanguard All-World).</small>
      </label>
      <div id="ca-lookup" class="lookup-wrap field-full" hidden></div>
      <div class="form-grid form-grid-2 field-full">
        <label class="field">
          <span>Quantity</span>
          <input id="ca-qty" type="number" step="any" min="0.000001" placeholder="10" required>
        </label>
        <label class="field">
          <span>Buy price <small>EUR per share</small></span>
          <input id="ca-price" type="number" step="any" min="0" placeholder="120.50" required>
        </label>
      </div>
      <div class="form-error field-full" id="ca-error" hidden></div>
    </form>`;
  openModal({
    title,
    subtitle,
    size: 'modal-md',
    body,
    footer: `<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
      <button type="submit" form="compare-asset-form" class="btn btn-primary" id="ca-submit">${icon('plus', 16)} Add asset</button>`,
    onMount: (root) => {
      const keyInput = $('#ca-key', root);
      attachLookup(keyInput, $('#ca-lookup', root), {});
      const form = $('#compare-asset-form', root);
      const errorEl = $('#ca-error', root);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const key = keyInput.value.trim();
        const qty = Number($('#ca-qty', root).value);
        const price = Number($('#ca-price', root).value);
        const fail = (msg) => {
          errorEl.hidden = false;
          errorEl.textContent = msg;
        };
        if (!key) return fail('Enter an ISIN, WKN, or security name.');
        if (!Number.isFinite(qty) || qty <= 0) return fail('Enter a quantity greater than zero.');
        if (!Number.isFinite(price) || price < 0) return fail('Enter a buy price of zero or more.');
        errorEl.hidden = true;
        const btn = $('#ca-submit', root);
        setButtonLoading(btn, true, 'Adding…');
        try {
          const data = await API.get(`/api/search?q=${encodeURIComponent(key)}&limit=1`);
          const res = (data.results || [])[0] || null;
          if (!res) {
            setButtonLoading(btn, false);
            return fail(`No security found for “${key}”.`);
          }
          const security = { isin: res.isin, name: res.name, wkn: res.wkn || '', asset_type: res.asset_type || '' };
          await onPick({ security, quantity: qty, buy_price: price });
          closeModal();
        } catch (err) {
          setButtonLoading(btn, false);
          fail(err.message || 'Could not add the asset.');
        }
      });
    },
  });
}

function addCompareAssetToPortfolio(btn) {
  const isin = btn.dataset.compareAddAsset;
  if (!isin) return;
  const current = {
    isin,
    name: btn.dataset.compareAddName || isin,
    wkn: btn.dataset.compareAddWkn || '',
    asset_type: btn.dataset.compareAddType || '',
  };
  openCompareAssetDialog({
    title: 'Add asset',
    subtitle: 'Make a portfolio from the current asset and the asset you add.',
    note: 'The portfolio is only in the comparison list. Your portfolio does not change.',
    onPick: async ({ security, quantity, buy_price }) => {
      if (security.isin === current.isin) throw new Error(`${security.name} is already the current asset.`);
      let currentPrice = 0;
      try {
        const detail = await API.get(`/api/instruments/${encodeURIComponent(current.isin)}`);
        const p = detail?.quote?.price_eur;
        if (p != null && Number.isFinite(Number(p))) currentPrice = Number(p);
      } catch (err) { /* keep zero */ }
      const holdings = [
        { isin: current.isin, name: current.name, wkn: current.wkn, asset_type: current.asset_type, quantity: 1, buy_price: currentPrice },
        { isin: security.isin, name: security.name, wkn: security.wkn, asset_type: security.asset_type, quantity, buy_price },
      ];
      const item = {
        isin: `portfolio:custom:${Date.now().toString(36)}`,
        kind: 'portfolio',
        custom: true,
        name: customComparePortfolioName(holdings),
        wkn: '',
        asset_type: 'Portfolio',
        holdings,
      };
      state.compare.items = state.compare.items.map((i) => (i.isin === current.isin ? item : i));
      compareSave();
      toast(`${item.name} is now a portfolio in the comparison list.`, 'success');
      refreshCompareView();
    },
  });
}

function addAssetToCustomPortfolio(pfKey) {
  const item = compareItemByKey(pfKey);
  if (!item || !item.custom) return;
  openCompareAssetDialog({
    title: 'Add asset',
    subtitle: `Add an asset to ${item.name}.`,
    note: 'The portfolio is only in the comparison list. Your portfolio does not change.',
    onPick: async ({ security, quantity, buy_price }) => {
      if (item.holdings.some((h) => h.isin === security.isin)) {
        throw new Error(`${security.name} is already in this portfolio.`);
      }
      item.holdings = [...item.holdings, { isin: security.isin, name: security.name, wkn: security.wkn, asset_type: security.asset_type, quantity, buy_price }];
      if (!item.nameCustom) item.name = customComparePortfolioName(item.holdings);
      compareSave();
      syncWatchlistPortfolio(item);
      toast(`${security.name} was added to ${item.name}.`, 'success');
      refreshCompareView();
    },
  });
}

function compareHoldingEditRow(h, opts = {}) {
  const pfAttr = opts.custom ? ` data-pf-edit-pf="${esc(opts.pfKey)}"` : '';
  return `<div class="pf-edit-row" data-pf-edit-row="${esc(h.id)}">
    <span class="pf-edit-main">
      ${typeBadge(h.asset_type)}
      <strong class="pf-edit-name" title="${esc(h.name)}">${esc(h.name)}</strong>
    </span>
    <span class="pf-edit-row-actions">
      <button type="button" class="icon-btn icon-btn-sm" data-pf-edit-open="${esc(h.id)}"${pfAttr} aria-label="Edit ${esc(h.name)}" title="Edit quantity and buy price">${icon('edit', 14)}</button>
      <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-pf-edit-remove="${esc(h.id)}"${pfAttr} data-pf-edit-name="${esc(h.name)}" aria-label="Remove ${esc(h.name)}" title="Remove holding">${icon('trash', 14)}</button>
    </span>
  </div>`;
}

function comparePortfolioEditorHtml(entry) {
  const pf = entry.portfolio;
  const custom = Boolean(entry.item.custom);
  const pfKey = entry.item.isin;
  const watched = watchlistHasPortfolio(pfKey);
  const holdings = pf ? [...(pf.holdings || [])].sort((a, b) => (b.weight || 0) - (a.weight || 0)) : [];
  return `<section class="compare-pf-editor" aria-label="Portfolio holdings">
    ${holdings.length ? `<div class="pf-edit-list">${holdings.map((h) => compareHoldingEditRow(h, { custom, pfKey })).join('')}</div>` : ''}
    <div class="pf-edit-actions">
      ${custom
        ? `<button type="button" class="btn btn-ghost btn-sm compare-add-asset" data-pf-edit-add-pf="${esc(pfKey)}">${icon('plus', 13)} Add asset</button>`
        : `<button type="button" class="btn btn-ghost btn-sm compare-add-asset" data-pf-edit-add>${icon('plus', 13)} Add holding</button>`}
      <button type="button" class="btn btn-ghost btn-sm compare-add-asset compare-watch-btn${watched ? ' is-watched' : ''}" data-compare-watch="${esc(pfKey)}" aria-pressed="${watched}" aria-label="${watched ? `Remove ${esc(entry.item.name)} from watchlist` : `Add ${esc(entry.item.name)} to watchlist`}" title="${watched ? 'Remove from watchlist' : 'Add to watchlist'}">${icon(watched ? 'check' : 'star', 13)} ${watched ? 'In watchlist' : 'Add to watchlist'}</button>
    </div>
  </section>`;
}

function openCompareHoldingDialog(id, pfKey = '') {
  const customItem = pfKey ? compareItemByKey(pfKey) : null;
  const h = customItem
    ? (customItem.holdings || []).find((x) => String(x.isin) === String(id))
    : (state.portfolio?.holdings || []).find((x) => String(x.id) === String(id));
  if (!h) return;
  const body = `<div class="modal-sec-head">
      <span class="modal-sec-icon">${icon('portfolio', 18)}</span>
      <div><strong>${esc(h.name)}</strong><span><code>${esc(h.isin)}</code>${h.wkn ? ` · WKN ${esc(h.wkn)}` : ''} · ${esc(h.asset_type)}</span></div>
    </div>
    <form id="compare-holding-form" class="form-grid">
      <div class="form-grid form-grid-2 field-full">
        <label class="field">
          <span>Quantity</span>
          <input id="ch-qty" type="number" step="any" min="0.000001" value="${esc(h.quantity)}" required>
        </label>
        <label class="field">
          <span>Buy price <small>EUR per share</small></span>
          <input id="ch-price" type="number" step="any" min="0" value="${esc(h.buy_price)}" required>
        </label>
      </div>
      <div class="form-error field-full" id="ch-error" hidden></div>
    </form>`;
  openModal({
    title: 'Edit holding',
    subtitle: 'Set the quantity and buy price.',
    size: 'modal-sm',
    body,
    footer: `<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>
      <button type="submit" form="compare-holding-form" class="btn btn-primary" id="ch-submit">${icon('check', 16)} Save changes</button>`,
    onMount: (root) => {
      const form = $('#compare-holding-form', root);
      const errorEl = $('#ch-error', root);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const qty = Number($('#ch-qty', root).value);
        const price = Number($('#ch-price', root).value);
        const fail = (msg) => {
          errorEl.hidden = false;
          errorEl.textContent = msg;
        };
        if (!Number.isFinite(qty) || qty <= 0) return fail('Enter a quantity greater than zero.');
        if (!Number.isFinite(price) || price < 0) return fail('Enter a buy price of zero or more.');
        errorEl.hidden = true;
        const btn = $('#ch-submit', root);
        setButtonLoading(btn, true, 'Saving…');
        if (customItem) {
          h.quantity = qty;
          h.buy_price = price;
          compareSave();
          syncWatchlistPortfolio(customItem);
          closeModal();
          toast(`${h.name} was updated.`, 'success');
          refreshCompareView();
          return;
        }
        try {
          await API.put(`/api/holdings/${h.id}`, {
            quantity: qty,
            buy_price: price,
            fees: Number(h.fees) || 0,
            buy_date: h.buy_date || null,
            buy_time: h.buy_time || null,
          });
          closeModal();
          toast(`${h.name} was updated.`, 'success');
          refreshAfterPortfolioEdit();
        } catch (err) {
          setButtonLoading(btn, false);
          fail(err.message || 'Could not save the holding.');
        }
      });
    },
  });
}

function removeCustomCompareHolding(pfKey, isin, name) {
  const item = compareItemByKey(pfKey);
  if (!item || !item.custom) return;
  const h = (item.holdings || []).find((x) => x.isin === isin);
  if (!h) return;
  const remaining = item.holdings.filter((x) => x.isin !== isin);
  const message = remaining.length === 1
    ? `Remove ${h.name} from ${item.name}? With one asset left, the comparison column shows ${remaining[0].name} again.`
    : `Remove ${h.name} from ${item.name}?`;
  confirmDialog({
    title: 'Remove holding?',
    message,
    confirmLabel: 'Remove holding',
    danger: true,
    onConfirm: async () => {
      let replacement = null;
      if (remaining.length === 1) {
        const only = remaining[0];
        replacement = { isin: only.isin, name: only.name, wkn: only.wkn || '', asset_type: only.asset_type || '' };
      } else if (remaining.length > 1) {
        replacement = { ...item, holdings: remaining, name: item.nameCustom ? item.name : customComparePortfolioName(remaining) };
        if (item.nameCustom) replacement.nameCustom = true;
      }
      if (replacement) state.compare.items = state.compare.items.map((i) => (i.isin === item.isin ? replacement : i));
      else state.compare.items = state.compare.items.filter((i) => i.isin !== item.isin);
      compareSave();
      if (remaining.length >= 1) syncWatchlistPortfolio(item, { custom: true, holdings: remaining });
      else removePortfolioFromWatchlist(item.isin);
      toast(`${h.name || name || 'The holding'} was removed from ${item.name}.`, 'success');
      refreshCompareView();
    },
  });
}

function removeCompareHolding(id, name) {
  const h = (state.portfolio?.holdings || []).find((x) => String(x.id) === String(id));
  const label = h ? h.name : (name || 'this holding');
  confirmDialog({
    title: 'Remove holding?',
    message: h
      ? `Remove ${h.name} (${fmtQty(h.quantity)} shares) from your portfolio? This only deletes the position; it does not touch your cash accounts.`
      : `Remove ${label} from your portfolio?`,
    confirmLabel: 'Remove holding',
    danger: true,
    onConfirm: async () => {
      await API.delete(`/api/holdings/${id}`);
      toast(`${label} was removed from your portfolio.`, 'success');
      refreshAfterPortfolioEdit();
    },
  });
}

async function loadPortfolioLookthrough(holdings) {
  const positions = (holdings || [])
    .filter((h) => h && h.isin && Number(h.weight) > 0)
    .map((h) => ({ isin: h.isin, name: h.name, asset_type: h.asset_type, weight: Number(h.weight) || 0 }));
  if (!positions.length) return null;
  const isins = [...new Set(positions.map((p) => String(p.isin).trim().toUpperCase()).filter(Boolean))];
  const entries = await Promise.all(isins.map(async (isin) => {
    try {
      return [isin, await API.get(`/api/instruments/${encodeURIComponent(isin)}/fundamentals`)];
    } catch (err) {
      return [isin, null];
    }
  }));
  const fundamentalsMap = {};
  entries.forEach(([isin, data]) => {
    if (data) fundamentalsMap[isin] = data;
  });
  return buildLookthrough(positions, fundamentalsMap);
}

// Build a portfolio view for a comparison-only portfolio (made with "Add asset").
// It has the same shape as the portfolio API response, so the compare table,
// look-through, chart, and backtest work with it.
async function buildCustomPortfolioView(item) {
  const holdings = Array.isArray(item?.holdings) ? item.holdings : [];
  if (!holdings.length) return null;
  const details = await Promise.all(holdings.map(async (h) => {
    try {
      return await API.get(`/api/instruments/${encodeURIComponent(h.isin)}`);
    } catch (err) {
      return null;
    }
  }));
  const rows = holdings.map((h, i) => {
    const detail = details[i];
    const inst = detail?.instrument || {};
    const quote = detail?.quote || null;
    const p = quote?.price_eur;
    const priceEur = p != null && Number.isFinite(Number(p)) ? Number(p) : null;
    const quantity = Number(h.quantity) || 0;
    const buyPrice = Number(h.buy_price) || 0;
    const marketValue = priceEur != null ? quantity * priceEur : 0;
    const costBasis = quantity * buyPrice;
    const fx = quote && Number.isFinite(Number(quote.fx_rate)) ? Number(quote.fx_rate) : 1;
    const dayChangeEur = quote && priceEur != null && quote.change != null ? quantity * Number(quote.change) * fx : 0;
    return {
      id: h.isin,
      isin: h.isin,
      wkn: h.wkn || inst.wkn || null,
      name: h.name || inst.name || h.isin,
      asset_type: h.asset_type || inst.asset_type || '',
      quantity,
      buy_price: buyPrice,
      fees: 0,
      price_eur: priceEur,
      market_value: marketValue,
      cost_basis: costBasis,
      pnl: marketValue - costBasis,
      pnl_percent: costBasis > 0 ? ((marketValue - costBasis) / costBasis) * 100 : 0,
      day_change_eur: dayChangeEur,
      day_change_percent: quote?.change_percent ?? null,
      quote,
      error: detail ? null : 'Price unavailable',
    };
  });
  const totalValue = rows.reduce((s, r) => s + r.market_value, 0);
  const totalCost = rows.reduce((s, r) => s + r.cost_basis, 0);
  const totalPnl = totalValue - totalCost;
  const dayChange = rows.reduce((s, r) => s + (r.day_change_eur || 0), 0);
  const prevValue = totalValue - dayChange;
  const withWeight = rows.map((r) => ({ ...r, weight: totalValue > 0 ? (r.market_value / totalValue) * 100 : 0 }));
  const top = withWeight.slice().sort((a, b) => b.market_value - a.market_value)[0];
  const summary = {
    total_value: totalValue,
    total_cost: totalCost,
    total_pnl: totalPnl,
    total_pnl_percent: totalCost > 0 ? (totalPnl / totalCost) * 100 : 0,
    day_change: dayChange,
    day_change_percent: prevValue > 0 ? (dayChange / prevValue) * 100 : 0,
    positions: rows.length,
    top_position_weight: totalValue > 0 && top ? top.weight : 0,
    top_position_name: top?.name || null,
    asset_class_count: new Set(rows.map((r) => r.asset_type).filter(Boolean)).size,
    currency_count: new Set(rows.map((r) => r.quote?.currency || 'EUR')).size,
    stale_prices: 0,
  };
  return { summary, holdings: withWeight, allocation: [], type_allocation: [], watchlist: [], history: [] };
}

function toggleCompareItem(item) {
  if (!item || !item.isin) return;
  if (compareHas(item.isin)) {
    removeCompareItem(item.isin);
    return;
  }
  if (state.compare.items.length >= COMPARE_MAX) {
    toast(`You can compare up to ${COMPARE_MAX} items at once.`, 'info');
    return;
  }
  const entry = {
    isin: item.isin,
    name: item.name || item.isin,
    wkn: item.wkn || '',
    asset_type: item.asset_type || '',
  };
  if (compareIsPortfolio(item)) {
    entry.kind = 'portfolio';
    const watched = watchlistPortfolios().find((x) => x.key === item.isin);
    entry.name = watched?.name || item.name || 'My portfolio';
    entry.asset_type = 'Portfolio';
  }
  state.compare.items.push(entry);
  state.compare.open = true;
  compareSave();
  syncCompareUi();
}

function compareRowGroups(entries) {
  const m = entries.map((e) => {
    const isPortfolio = compareIsPortfolio(e.item);
    const inst = isPortfolio ? {} : (e.detail?.instrument || {});
    return {
      isPortfolio,
      portfolio: isPortfolio ? (e.portfolio || null) : null,
      lookthrough: isPortfolio ? (e.lookthrough || null) : null,
      isin: isPortfolio ? e.item.isin : (inst.isin || e.item.isin),
      name: isPortfolio ? e.item.name : (inst.name || e.item.name),
      wkn: isPortfolio ? '' : (inst.wkn || e.item.wkn || ''),
      asset_type: isPortfolio ? 'Portfolio' : (inst.asset_type || e.item.asset_type || ''),
      inst,
      quote: isPortfolio ? null : (e.detail?.quote || null),
      fund: isPortfolio ? null : (e.fundamentals || null),
    };
  });
  const DASH = { html: '—', value: '—' };
  const money = (v, cur) => (v == null || !Number.isFinite(Number(v)))
    ? DASH
    : { html: `${fmtNum(v, 2)} ${esc(cur || '')}`.trim(), value: String(v) };
  const range = (lo, hi, cur) => (lo == null || hi == null)
    ? DASH
    : { html: `${fmtNum(lo, 2)} – ${fmtNum(hi, 2)} ${esc(cur || '')}`.trim(), value: `${lo}|${hi}` };
  const text = (v) => (v == null || v === '' ? DASH : { html: esc(v), value: String(v) });
  const each = (fn, pfn) => m.map((x) => (x.isPortfolio ? (pfn ? pfn(x) : DASH) : fn(x)));
  const pfSummary = (x) => x.portfolio?.summary || null;
  const pfLookthrough = (x) => x.lookthrough || null;
  const pfTopAssets = (x) => ((x.lookthrough?.breakdown) || []).filter((r) => r.kind !== 'residual' && Number(r.weight_percent) > 0);
  const comp = (x) => x.fund?.composition || null;
  const pctCell = (v) => (v == null || !Number.isFinite(Number(v)) ? DASH : { html: `${fmtNum(v, 2)}%`, value: String(v) });
  const distLabel = (raw) => {
    const s = String(raw || '').trim();
    if (!s) return '';
    return /acc/i.test(s) ? 'Accumulating' : /dist/i.test(s) ? 'Distributing' : s;
  };
  const fundSizeText = (c) => {
    if (!c || c.fund_size == null || !Number.isFinite(Number(c.fund_size))) return '';
    const size = Number(c.fund_size);
    const cur = c.fund_size_currency || 'EUR';
    return Math.abs(size) >= 1000 ? `${fmtNum(size / 1000, 2)} bn ${cur}` : `${fmtNum(size, 0)} m ${cur}`;
  };
  // Bars for fund composition rows: same bar list as the portfolio analysis.
  const barsCell = (rows, options = {}) => {
    const list = (rows || [])
      .filter((r) => String(r.name || '').trim() && Number(r.weight_percent) > 0)
      .slice()
      .sort((a, b) => {
        const muted = (r) => (r.kind === 'residual' || ltIsMuted(r.name) ? 1 : 0);
        const m = muted(a) - muted(b);
        if (m !== 0) return m;
        return Number(b.weight_percent) - Number(a.weight_percent);
      });
    if (!list.length) return DASH;
    return {
      html: fundBarRows(list, options),
      value: list.map((r) => `${r.name}|${r.weight_percent}`).join(';'),
    };
  };

  const defs = [
    { group: 'Quote' },
    { label: 'Price', cells: each((x) => {
        const q = x.quote;
        if (!q) return { html: '<span class="compare-missing">Unavailable</span>', value: 'unavailable' };
        const foreign = q.currency && q.currency !== 'EUR' && q.price_eur != null;
        return {
          html: `<strong>${fmtNum(q.price, 2)} ${esc(q.currency || '')}</strong>`.trim() + (foreign ? `<small>≈ ${fmtMoney(q.price_eur)} at ECB rate</small>` : ''),
          value: `${q.price}|${q.currency}`,
        };
      }) },
    { label: 'Price in EUR', cells: each((x) => {
        const v = x.quote?.price_eur;
        return v == null || !Number.isFinite(Number(v)) ? DASH : { html: fmtMoney(v), value: String(v) };
      }) },
    { label: 'Day change', cells: each((x) => {
        const q = x.quote;
        if (!q || (q.change == null && q.change_percent == null)) return DASH;
        const html = `${q.change != null ? deltaChip(q.change) : ''}${q.change_percent != null ? deltaChip(q.change_percent, { percent: true }) : ''}`;
        return { html, value: `${q.change}|${q.change_percent}` };
      }, (x) => {
        const s = pfSummary(x);
        if (!s || (s.day_change == null && s.day_change_percent == null)) return DASH;
        const html = `${s.day_change != null ? deltaChip(s.day_change) : ''}${s.day_change_percent != null ? deltaChip(s.day_change_percent, { percent: true }) : ''}`;
        return { html, value: `${s.day_change}|${s.day_change_percent}` };
      }) },
    { label: 'Previous close', cells: each((x) => money(x.quote?.previous_close, x.quote?.currency)) },
    { label: 'Day range', cells: each((x) => range(x.quote?.day_low, x.quote?.day_high, x.quote?.currency)) },
    { label: '52-week range', cells: each((x) => range(x.quote?.fifty_two_week_low, x.quote?.fifty_two_week_high, x.quote?.currency)) },
    { group: 'Trading' },
    { label: 'Exchange', cells: each((x) => text(x.inst.exchange || x.quote?.exchange)) },
    { label: 'Currency', cells: each((x) => text(x.quote?.currency || x.inst.currency), () => ({ html: 'EUR', value: 'EUR' })) },
    { group: 'Classification' },
    { label: 'Asset type', cells: each((x) => ({ html: typeBadge(x.asset_type), value: x.asset_type || '—' }), (x) => ({ html: typeBadge('Portfolio'), value: 'Portfolio' })) },
    { label: 'Security type', cells: each((x) => text(x.inst.security_type)) },
    { label: 'Market sector', cells: each((x) => text(x.inst.market_sector)) },
    { group: 'Identifiers' },
    { label: 'ISIN', cells: each((x) => ({ html: `<code>${esc(x.isin)}</code>${copyBtnHtml(x.isin, 'ISIN')}`, value: x.isin })) },
    { label: 'WKN', cells: each((x) => text(x.wkn)) },
    { label: 'Ticker', cells: each((x) => (x.inst.symbol ? { html: `<code>${esc(x.inst.symbol)}</code>`, value: x.inst.symbol } : DASH)) },
    { label: 'FIGI', cells: each((x) => (x.inst.figi ? { html: `<code>${esc(x.inst.figi)}</code>`, value: x.inst.figi } : DASH)) },
    { group: 'Coverage' },
    { label: 'Listings tracked', cells: each((x) => (x.inst.listings_count != null ? { html: fmtNum(x.inst.listings_count, 0), value: String(x.inst.listings_count) } : DASH)) },
    { label: 'Data sources', cells: each((x) => { const list = x.inst.providers || []; return list.length ? { html: esc(list.join(', ')), value: list.join(', ') } : DASH; }) },
  ];

  if (m.some((x) => x.fund?.composition)) {
    defs.push(
      { group: 'Fund' },
      { label: 'Distribution', cells: each((x) => text(distLabel(comp(x)?.distribution_policy))) },
      { label: 'Total expense ratio', cells: each((x) => {
          const v = comp(x)?.ter_percent;
          return v == null || !Number.isFinite(Number(v)) ? DASH : { html: `${fmtNum(v, 2)}% p.a.`, value: String(v) };
        }) },
      { label: 'Replication', cells: each((x) => text(comp(x)?.replication)) },
      { label: 'Fund volume', cells: each((x) => {
          const t = fundSizeText(comp(x));
          return t ? { html: esc(t), value: t } : DASH;
        }) },
      { label: 'Inception date', cells: each((x) => {
          const v = comp(x)?.launch_date;
          return v ? { html: esc(fmtOptionalDate(v)), value: String(v) } : DASH;
        }) },
      { label: 'Fund currency', cells: each((x) => text(comp(x)?.fund_currency)) },
      { label: 'Index', cells: each((x) => text(comp(x)?.index_name)) },
      { label: 'Domicile', cells: each((x) => text(comp(x)?.domicile)) },
      { label: 'Fund family', cells: each((x) => text(comp(x)?.fund_family)) },
      { label: 'Legal type', cells: each((x) => text(comp(x)?.legal_type)) },
    );
  }

  const hasFundPortfolio = (x) => {
    if (x.isPortfolio) {
      const lt = pfLookthrough(x);
      return !!(lt && ((lt.breakdown || []).length || (lt.countries || []).length || (lt.sectors || []).length));
    }
    const c = comp(x);
    return !!(c && ((c.holdings || []).length || (c.countries || []).length || (c.sectors || []).length || c.holdings_count != null || c.as_of || c.source));
  };
  if (m.some(hasFundPortfolio)) {
    defs.push(
      { group: 'Fund portfolio' },
      { label: 'Holdings tracked', cells: each((x) => {
          const v = comp(x)?.holdings_count;
          return v == null ? DASH : { html: fmtNum(v, 0), value: String(v) };
        }, (x) => {
          if (!pfLookthrough(x)) return DASH;
          const count = pfTopAssets(x).length;
          return count ? { html: fmtNum(count, 0), value: String(count) } : DASH;
        }) },
      { label: 'Top holdings weight', cells: each((x) => {
          const v = comp(x)?.top_weight_percent;
          return v == null || !Number.isFinite(Number(v)) ? DASH : { html: fmtPct(v, 2, false), value: String(v) };
        }, (x) => {
          const top = pfTopAssets(x).slice(0, 10);
          if (!top.length) return DASH;
          const sum = top.reduce((s, r) => s + Number(r.weight_percent || 0), 0);
          return { html: fmtPct(sum, 2, false), value: String(sum) };
        }) },
      { label: 'Holdings as of', cells: each((x) => {
          const v = comp(x)?.as_of;
          return v ? { html: esc(fmtOptionalDate(v)), value: String(v) } : DASH;
        }, (x) => {
          if (!pfLookthrough(x)) return DASH;
          const today = todayISO();
          return { html: esc(fmtOptionalDate(today)), value: today };
        }) },
      { label: 'Top holdings', cells: each((x) => barsCell(comp(x)?.holdings, { relative: true }), (x) => {
          const rows = (x.lookthrough?.breakdown || []).filter((r) => Number(r.weight_percent) > 0);
          return barsCell(rows, { relative: true });
        }) },
      { label: 'Countries', cells: each((x) => barsCell(comp(x)?.countries), (x) => barsCell(x.lookthrough?.countries)) },
      { label: 'Sectors', cells: each((x) => barsCell(comp(x)?.sectors), (x) => barsCell(x.lookthrough?.sectors)) },
      { label: 'Fund data source', cells: each((x) => text(comp(x)?.source), (x) => text(pfLookthrough(x) ? 'Portfolio look-through' : null)) },
    );
  }

  if (m.some((x) => {
    const p = x.fund?.profile;
    return p && (p.country || p.sector || p.industry || p.source);
  })) {
    defs.push(
      { group: 'Company profile' },
      { label: 'Country', cells: each((x) => text(x.fund?.profile?.country)) },
      { label: 'Sector', cells: each((x) => text(x.fund?.profile?.sector)) },
      { label: 'Industry', cells: each((x) => text(x.fund?.profile?.industry)) },
      { label: 'Profile source', cells: each((x) => text(x.fund?.profile?.source)) },
    );
  }

  if (m.some((x) => x.fund?.ownership)) {
    defs.push(
      { group: 'Ownership' },
      { label: 'Insiders', cells: each((x) => pctCell(x.fund?.ownership?.insiders_percent)) },
      { label: 'Institutions', cells: each((x) => pctCell(x.fund?.ownership?.institutions_percent)) },
      { label: 'Institutional float', cells: each((x) => pctCell(x.fund?.ownership?.institutions_float_percent)) },
      { label: 'Institutions tracked', cells: each((x) => {
          const v = x.fund?.ownership?.institutions_count;
          return v == null ? DASH : { html: fmtNum(v, 0), value: String(v) };
        }) },
      { label: 'Major holders', cells: each((x) => {
          const holders = (x.fund?.ownership?.holders || [])
            .filter((h) => Number(h.percent_held) > 0)
            .slice()
            .sort((a, b) => Number(b.percent_held) - Number(a.percent_held))
            .slice(0, 8);
          if (!holders.length) return DASH;
          return {
            html: `<div class="compare-tags">${holders.map((h) => `<span class="compare-tag">${esc(h.name)} <b>${fmtNum(h.percent_held, 2)}%</b></span>`).join('')}</div>`,
            value: holders.map((h) => `${h.name}|${h.percent_held}`).join(';'),
          };
        }) },
    );
  }

  if (m.some((x) => x.isPortfolio)) {
    defs.push(
      { group: 'Portfolio' },
      { label: 'Total value', cells: each(() => DASH, (x) => {
          const s = pfSummary(x);
          return s ? { html: `<strong>${fmtMoney(s.total_value)}</strong>`, value: String(s.total_value) } : DASH;
        }) },
      { label: 'Positions', cells: each(() => DASH, (x) => {
          const s = pfSummary(x);
          return s ? { html: fmtNum(s.positions, 0), value: String(s.positions) } : DASH;
        }) },
      { label: 'Cost basis', cells: each(() => DASH, (x) => {
          const s = pfSummary(x);
          return s ? { html: fmtMoney(s.total_cost), value: String(s.total_cost) } : DASH;
        }) },
      { label: 'Total return', cells: each(() => DASH, (x) => {
          const s = pfSummary(x);
          if (!s) return DASH;
          return {
            html: `<strong class="${tone(s.total_pnl)}">${fmtSignedMoney(s.total_pnl)}</strong><small class="${tone(s.total_pnl_percent)}">${fmtPct(s.total_pnl_percent)}</small>`,
            value: `${s.total_pnl}|${s.total_pnl_percent}`,
          };
        }) },
      { label: 'Top position', cells: each(() => DASH, (x) => {
          const s = pfSummary(x);
          if (!s || !s.top_position_name) return DASH;
          return {
            html: `${esc(s.top_position_name)}<small>${fmtPct(s.top_position_weight, 1, false)} of portfolio</small>`,
            value: `${s.top_position_name}|${s.top_position_weight}`,
          };
        }) },
      { label: 'Asset classes', cells: each(() => DASH, (x) => {
          const s = pfSummary(x);
          return s ? { html: fmtNum(s.asset_class_count, 0), value: String(s.asset_class_count) } : DASH;
        }) },
      { label: 'Currencies', cells: each(() => DASH, (x) => {
          const s = pfSummary(x);
          return s ? { html: fmtNum(s.currency_count, 0), value: String(s.currency_count) } : DASH;
        }) },
    );
  }

  const groups = [{ name: '', rows: [] }];
  let current = groups[0];
  for (const def of defs) {
    if (def.group) {
      current = { name: def.group, rows: [] };
      groups.push(current);
      continue;
    }
    const values = def.cells.map((c) => c.value);
    // A missing value (—) does not count as a difference. A portfolio column has
    // no fund data, so it must not make equal fund values look different.
    const present = values.filter((v) => v !== '—');
    const differs = present.length > 1 && present.some((v) => v !== present[0]);
    if (state.compare.onlyDiff && entries.length > 1 && !differs) continue;
    const counts = new Map();
    for (const v of present) counts.set(v, (counts.get(v) || 0) + 1);
    let mode = present[0];
    let modeCount = 0;
    for (const [v, n] of counts) {
      if (n > modeCount) { mode = v; modeCount = n; }
    }
    // When every value is different, all present cells are marked.
    // Otherwise only the cells that differ from the most common value are marked.
    const allUnique = modeCount === 1;
    const cellsHtml = def.cells.map((c) => {
      const odd = differs && c.value !== '—' && (allUnique || c.value !== mode);
      return `<div class="compare-cell${odd ? ' is-diff' : ''}">${c.html}</div>`;
    }).join('');
    current.rows.push(`<div class="compare-row${differs ? ' has-diff' : ''}">\n      <div class="compare-label-cell">${esc(def.label)}</div>\n      ${cellsHtml}\n    </div>`);
  }
  return groups
    .filter((g) => g.rows.length > 0)
    .map((g) => `${g.name ? `<div class="compare-group-row"><div class="compare-group-cell">${esc(g.name)}</div></div>` : ''}${g.rows.join('')}`)
    .join('');
}

function compareTableHtml(entries) {
  const cols = entries.length;
  const headCells = entries.map((e) => {
    const isPortfolio = compareIsPortfolio(e.item);
    const pf = isPortfolio ? e.portfolio : null;
    const inst = isPortfolio ? {} : (e.detail?.instrument || {});
    const name = isPortfolio ? e.item.name : (inst.name || e.item.name);
    const isin = isPortfolio ? e.item.isin : (inst.isin || e.item.isin);
    const type = isPortfolio ? 'Portfolio' : (inst.asset_type || e.item.asset_type);
    const wkn = isPortfolio ? '' : (inst.wkn || e.item.wkn);
    const failed = isPortfolio ? !pf : !e.detail;
    const isCustom = isPortfolio && Boolean(e.item.custom);
    const href = isPortfolio ? '#/portfolio' : `#/asset/${encodeURIComponent(isin)}`;
    const missing = e.error || (isPortfolio ? 'Could not load the portfolio' : 'Could not load this security');
    const ids = isPortfolio
      ? (pf ? `<span>${fmtNum(pf.summary.positions, 0)} positions · ${fmtMoney(pf.summary.total_value)}</span>` : '')
      : `<code>${esc(isin)}</code>${wkn ? `<span>${esc(wkn)}</span>` : ''}`;
    return `<div class="compare-head-cell">
      <div class="compare-head-top">
        ${failed ? '' : typeBadge(type)}
        <span class="compare-head-actions">
          ${isPortfolio ? `<button type="button" class="icon-btn icon-btn-sm" data-compare-rename="${esc(e.item.isin)}" aria-label="Rename ${esc(name)}" title="Rename portfolio">${icon('edit', 14)}</button>` : ''}
          <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-compare-remove="${esc(e.item.isin)}" aria-label="Remove ${esc(name)} from comparison" title="Remove">${icon('trash', 14)}</button>
        </span>
      </div>
      ${isCustom ? `<span class="compare-head-name">${esc(name)}</span>` : `<a class="compare-head-name" href="${href}">${esc(name)}</a>`}
      <div class="compare-head-ids">${failed ? `<span class="compare-missing">${esc(missing)}</span>` : ids}</div>
      ${isPortfolio ? comparePortfolioEditorHtml(e) : `<button type="button" class="btn btn-ghost btn-sm compare-add-asset" data-compare-add-asset="${esc(isin)}" data-compare-add-name="${esc(name)}" data-compare-add-wkn="${esc(wkn || '')}" data-compare-add-type="${esc(type)}" aria-label="Add an asset to make a portfolio with ${esc(name)}" title="Add asset to make a portfolio">${icon('plus', 13)} Add asset</button>`}
    </div>`;
  }).join('');
  return `<div class="card compare-card">
    <div class="compare-scroll">
      <div class="compare-table" style="--compare-cols:${cols}">
        <div class="compare-row compare-head-row">
          <div class="compare-label-cell">${cols} ${cols === 1 ? 'item' : 'items'}</div>
          ${headCells}
        </div>
        <div class="compare-chart-row">${compareChartCardHtml()}</div>
        <div id="compare-body-rows">${compareRowGroups(entries)}</div>
      </div>
    </div>
    ${cols > 1 ? '<div class="compare-diff-legend"><span class="compare-diff-swatch"></span>Highlighted cells differ from the other columns.</div>' : ''}
  </div>`;
}

const COMPARE_SERIES_COLORS = ['#8b5cf6', '#2dd4bf', '#fbbf24', '#fb7185'];
const COMPARE_MIN_DATE = '2000-01-01';
const MS_PER_DAY = 86400000;

const COMPARE_CHART_RANGES = [
  { value: '6m', label: '6M', months: 6 },
  { value: '1y', label: '1Y', months: 12 },
  { value: '3y', label: '3Y', months: 36 },
  { value: '5y', label: '5Y', months: 60 },
  { value: '10y', label: '10Y', months: 120 },
  { value: 'max', label: 'Max', months: 0 },
  { value: 'minmax', label: 'Min–Max', months: 0 },
];

function compareAddMonthsISO(iso, months) {
  const d = parseISODate(iso) || new Date();
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function compareRangeFor(cfg, end = todayISO()) {
  if (!cfg || cfg.value === 'max' || !cfg.months) return { start: COMPARE_MIN_DATE, end };
  let start = compareAddMonthsISO(end, -cfg.months);
  if (start < COMPARE_MIN_DATE) start = COMPARE_MIN_DATE;
  return { start, end };
}

function compareIsoToDay(iso) {
  const t = Date.parse(`${iso}T00:00:00Z`);
  return Number.isFinite(t) ? Math.round(t / MS_PER_DAY) : 0;
}

function compareDayToIso(day) {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}

function compareChartPeriod() {
  const c = state.compare;
  const today = todayISO();
  if (!c.chartStart || !c.chartEnd) {
    const cfg = COMPARE_CHART_RANGES.find((r) => r.value === c.chartRange) || COMPARE_CHART_RANGES[1];
    const d = compareRangeFor(cfg, today);
    c.chartStart = d.start;
    c.chartEnd = d.end;
  }
  if (c.chartStart < COMPARE_MIN_DATE) c.chartStart = COMPARE_MIN_DATE;
  if (c.chartEnd > today) c.chartEnd = today;
  if (c.chartStart >= c.chartEnd) {
    c.chartEnd = today;
    c.chartStart = compareAddMonthsISO(today, -12);
    c.chartRange = '1y';
  }
  return { start: c.chartStart, end: c.chartEnd };
}

// ---------------------------------------------------------------------------
// Custom duration slider with custom date pickers (shared by charts)
// ---------------------------------------------------------------------------

const DURATION_MIN_DATE = '2000-01-01';
const DURATION_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DURATION_MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function durationChipLabel(iso) {
  const d = parseISODate(iso);
  if (!d) return '—';
  return `${String(d.getDate()).padStart(2, '0')} ${DURATION_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function durationControlHtml(id, { start, end, min = DURATION_MIN_DATE, max = todayISO() }) {
  const minDay = compareIsoToDay(min);
  const maxDay = compareIsoToDay(max);
  const span = Math.max(1, maxDay - minDay);
  const startOff = Math.max(0, Math.min(span, compareIsoToDay(start) - minDay));
  const endOff = Math.max(0, Math.min(span, compareIsoToDay(end) - minDay));
  const leftPct = (Math.min(startOff, endOff) / span) * 100;
  const rightPct = 100 - (Math.max(startOff, endOff) / span) * 100;
  return `<div class="duration-control" id="${esc(id)}" data-duration-control>
    <button type="button" class="duration-date" data-duration-date="start" aria-haspopup="dialog" aria-expanded="false" aria-label="Choose start date" title="Choose start date">
      ${icon('calendar', 13)}<span data-duration-label="start">${esc(durationChipLabel(start))}</span>
    </button>
    <div class="duration-slider" data-duration-slider>
      <div class="range-slider-track"><span class="range-slider-fill" data-duration-fill style="left:${leftPct.toFixed(2)}%;right:${rightPct.toFixed(2)}%"></span></div>
      <input type="range" data-duration-range="start" min="0" max="${span}" step="1" value="${startOff}" aria-label="Start date">
      <input type="range" data-duration-range="end" min="0" max="${span}" step="1" value="${endOff}" aria-label="End date">
    </div>
    <button type="button" class="duration-date" data-duration-date="end" aria-haspopup="dialog" aria-expanded="false" aria-label="Choose end date" title="Choose end date">
      ${icon('calendar', 13)}<span data-duration-label="end">${esc(durationChipLabel(end))}</span>
    </button>
    <div class="duration-popover" data-duration-popover role="dialog" aria-label="Choose a date" hidden></div>
  </div>`;
}

function bindDurationControl(root, opts = {}) {
  const { start, end, min = DURATION_MIN_DATE, max = todayISO(), debounce = 350, onChange } = opts;
  if (!root) return { get: () => ({ start, end }), set: () => {} };
  const minDay = compareIsoToDay(min);
  const maxDay = Math.max(minDay + 1, compareIsoToDay(max));
  const span = maxDay - minDay;

  const clampIso = (iso, fallback) => {
    const t = Date.parse(`${iso}T00:00:00Z`);
    if (!Number.isFinite(t)) return fallback;
    const day = Math.max(minDay, Math.min(maxDay, Math.round(t / MS_PER_DAY)));
    return compareDayToIso(day);
  };
  const initStart = clampIso(start, compareDayToIso(minDay));
  const initEnd = clampIso(end, compareDayToIso(maxDay));
  let state = initStart < initEnd
    ? { start: initStart, end: initEnd }
    : { start: clampIso(compareAddMonthsISO(initEnd, -12), compareDayToIso(minDay)), end: initEnd };
  if (state.start >= state.end) state = { start: compareDayToIso(Math.max(minDay, maxDay - 1)), end: compareDayToIso(maxDay) };

  const chips = {
    start: root.querySelector('[data-duration-date="start"]'),
    end: root.querySelector('[data-duration-date="end"]'),
  };
  const labels = {
    start: root.querySelector('[data-duration-label="start"]'),
    end: root.querySelector('[data-duration-label="end"]'),
  };
  const ranges = {
    start: root.querySelector('[data-duration-range="start"]'),
    end: root.querySelector('[data-duration-range="end"]'),
  };
  const fill = root.querySelector('[data-duration-fill]');
  const popover = root.querySelector('[data-duration-popover]');
  let openWhich = null;
  let view = null;
  let timer = null;

  const sync = () => {
    if (labels.start) labels.start.textContent = durationChipLabel(state.start);
    if (labels.end) labels.end.textContent = durationChipLabel(state.end);
    const a = Math.max(0, Math.min(span, compareIsoToDay(state.start) - minDay));
    const b = Math.max(0, Math.min(span, compareIsoToDay(state.end) - minDay));
    if (ranges.start) ranges.start.value = String(a);
    if (ranges.end) ranges.end.value = String(b);
    if (fill) {
      fill.style.left = `${(Math.min(a, b) / span) * 100}%`;
      fill.style.right = `${100 - (Math.max(a, b) / span) * 100}%`;
    }
  };

  const emit = (immediate = false) => {
    clearTimeout(timer);
    const fire = () => onChange && onChange(state.start, state.end);
    if (immediate) fire();
    else timer = setTimeout(fire, debounce);
  };

  const onRangeInput = (which) => {
    let a = Number(ranges.start.value);
    let b = Number(ranges.end.value);
    if (a >= b) {
      if (which === 'start') {
        if (b > 0) a = b - 1;
        else b = Math.min(span, 1);
      } else if (a < span) {
        b = a + 1;
      } else {
        a = Math.max(0, span - 1);
      }
    }
    state = { start: compareDayToIso(minDay + a), end: compareDayToIso(minDay + b) };
    sync();
    emit(false);
  };

  const renderPopover = () => {
    if (!popover || !openWhich || !view) return;
    const minDate = new Date(minDay * MS_PER_DAY);
    const maxDate = new Date(maxDay * MS_PER_DAY);
    const minMonth = minDate.getUTCFullYear() * 12 + minDate.getUTCMonth();
    const maxMonth = maxDate.getUTCFullYear() * 12 + maxDate.getUTCMonth();
    const cur = view.y * 12 + view.m;
    const first = new Date(Date.UTC(view.y, view.m, 1));
    const lead = (first.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
    const sel = compareIsoToDay(openWhich === 'start' ? state.start : state.end);
    const other = compareIsoToDay(openWhich === 'start' ? state.end : state.start);
    const cells = [];
    for (let i = 0; i < lead; i += 1) cells.push('<span class="duration-pop-blank"></span>');
    for (let d = 1; d <= daysInMonth; d += 1) {
      const day = Math.round(Date.UTC(view.y, view.m, d) / MS_PER_DAY);
      const disabled = day < minDay || day > maxDay;
      const cls = ['duration-pop-day'];
      if (day === sel) cls.push('is-selected');
      else if (day === other) cls.push('is-other-end');
      cells.push(`<button type="button" class="${cls.join(' ')}" data-duration-day="${day}"${disabled ? ' disabled' : ''} aria-label="${d} ${DURATION_MONTHS_LONG[view.m]} ${view.y}"${day === sel ? ' aria-pressed="true"' : ''}>${d}</button>`);
    }
    const week = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    popover.innerHTML = `<div class="duration-pop-head">
        <button type="button" class="duration-pop-nav" data-duration-nav="-1" aria-label="Previous month"${cur <= minMonth ? ' disabled' : ''}>${icon('chevronLeft', 15)}</button>
        <span class="duration-pop-title">${DURATION_MONTHS_LONG[view.m]} ${view.y}</span>
        <button type="button" class="duration-pop-nav" data-duration-nav="1" aria-label="Next month"${cur >= maxMonth ? ' disabled' : ''}>${icon('chevronRight', 15)}</button>
      </div>
      <div class="duration-pop-week">${week.map((w) => `<span>${w}</span>`).join('')}</div>
      <div class="duration-pop-grid">${cells.join('')}</div>`;
  };

  const closePopover = () => {
    if (!openWhich) return;
    openWhich = null;
    if (popover) popover.hidden = true;
    chips.start?.setAttribute('aria-expanded', 'false');
    chips.end?.setAttribute('aria-expanded', 'false');
  };

  const openPopover = (which) => {
    if (!popover) return;
    if (openWhich === which) {
      closePopover();
      return;
    }
    openWhich = which;
    const base = parseISODate(which === 'start' ? state.start : state.end) || new Date();
    view = { y: base.getFullYear(), m: base.getMonth() };
    popover.classList.toggle('is-start', which === 'start');
    popover.classList.toggle('is-end', which === 'end');
    popover.hidden = false;
    chips[which]?.setAttribute('aria-expanded', 'true');
    chips[which === 'start' ? 'end' : 'start']?.setAttribute('aria-expanded', 'false');
    renderPopover();
  };

  chips.start?.addEventListener('click', (e) => {
    e.stopPropagation();
    openPopover('start');
  });
  chips.end?.addEventListener('click', (e) => {
    e.stopPropagation();
    openPopover('end');
  });

  popover?.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-duration-nav]');
    if (nav && !nav.disabled && view) {
      const minDate = new Date(minDay * MS_PER_DAY);
      const maxDate = new Date(maxDay * MS_PER_DAY);
      const minMonth = minDate.getUTCFullYear() * 12 + minDate.getUTCMonth();
      const maxMonth = maxDate.getUTCFullYear() * 12 + maxDate.getUTCMonth();
      const next = Math.max(minMonth, Math.min(maxMonth, view.y * 12 + view.m + Number(nav.dataset.durationNav)));
      view = { y: Math.floor(next / 12), m: next % 12 };
      renderPopover();
      return;
    }
    const dayBtn = e.target.closest('[data-duration-day]');
    if (dayBtn && !dayBtn.disabled && openWhich) {
      const iso = compareDayToIso(Number(dayBtn.dataset.durationDay));
      if (openWhich === 'start') {
        if (iso >= state.end) {
          toast('The start date must be before the end date.', 'info');
          return;
        }
        state.start = iso;
      } else {
        if (iso <= state.start) {
          toast('The end date must be after the start date.', 'info');
          return;
        }
        state.end = iso;
      }
      closePopover();
      sync();
      emit(true);
    }
  });

  const onDocClick = (e) => {
    if (!root.isConnected) {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKey);
      return;
    }
    if (openWhich && popover && !popover.contains(e.target)) closePopover();
  };
  const onKey = (e) => {
    if (!root.isConnected) {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKey);
      return;
    }
    if (e.key === 'Escape' && openWhich) {
      const which = openWhich;
      closePopover();
      chips[which]?.focus();
    }
  };
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKey);

  ranges.start?.addEventListener('input', () => onRangeInput('start'));
  ranges.end?.addEventListener('input', () => onRangeInput('end'));
  ranges.start?.addEventListener('change', () => emit(true));
  ranges.end?.addEventListener('change', () => emit(true));

  sync();
  return {
    get: () => ({ ...state }),
    set: (s, e) => {
      const ns = clampIso(s, state.start);
      const ne = clampIso(e, state.end);
      if (ns < ne) state = { start: ns, end: ne };
      sync();
    },
  };
}

function comparePortfolioPositions(portfolio) {
  const holdings = (portfolio?.holdings || [])
    .filter((h) => Number(h.market_value) > 0)
    .sort((a, b) => Number(b.market_value) - Number(a.market_value));
  const top = holdings.slice(0, 12);
  return {
    positions: top.map((h) => ({ key: h.isin, weight: Math.max(0.0001, Number(h.market_value) || 0) })),
    total: holdings.length,
    used: top.length,
  };
}

async function compareRunBacktests(entries, { start, end, initial = 1000, monthly = 0 }) {
  return Promise.all(entries.map(async (e, i) => {
    const isPortfolio = compareIsPortfolio(e.item);
    const isin = isPortfolio ? e.item.isin : (e.detail?.instrument?.isin || e.item.isin);
    const name = isPortfolio ? e.item.name : (e.detail?.instrument?.name || e.item.name);
    const color = COMPARE_SERIES_COLORS[i % COMPARE_SERIES_COLORS.length];
    if (isPortfolio && !e.portfolio) {
      return { isin, name, color, isPortfolio, data: null, error: e.error || 'The portfolio could not be loaded.' };
    }
    if (!isPortfolio && !e.detail) {
      return { isin, name, color, isPortfolio, data: null, error: e.error || 'This security could not be loaded.' };
    }
    let positions = [{ key: isin, weight: 100 }];
    let extraNote = '';
    if (isPortfolio) {
      const p = comparePortfolioPositions(e.portfolio);
      if (!p.positions.length) {
        return { isin, name, color, isPortfolio, data: null, error: 'The portfolio has no priced holdings.' };
      }
      positions = p.positions;
      if (p.total > p.used) extraNote = `The portfolio has ${p.total} positions; this test uses the ${p.used} largest.`;
    }
    try {
      const data = await API.post('/api/backtest', {
        positions,
        start_date: start,
        end_date: end,
        initial_amount: initial,
        monthly_contribution: monthly,
        rebalance: 'none',
        benchmark: null,
      });
      return { isin, name, color, isPortfolio, data, error: null, extraNote };
    } catch (err) {
      return { isin, name, color, isPortfolio, data: null, error: err.message || 'The backtest could not be run.', extraNote };
    }
  }));
}

function compareChartCardHtml() {
  const c = state.compare;
  const { start, end } = compareChartPeriod();
  const today = todayISO();
  const activeRange = COMPARE_CHART_RANGES.some((r) => r.value === c.chartRange) ? c.chartRange : '';
  return `<section class="card chart-card compare-chart-card">
    <div class="card-head">
      <div>
        <div class="card-kicker">Chart comparison</div>
      </div>
      <div class="range-tabs" id="compare-chart-ranges" role="tablist" aria-label="Chart range">
        ${COMPARE_CHART_RANGES.map((r) => `<button type="button" class="range-tab${activeRange === r.value ? ' active' : ''}" data-compare-range="${r.value}" role="tab" aria-selected="${activeRange === r.value}"${r.value === 'minmax' ? ' title="Longest period that all compared items share: latest start to earliest end"' : ''}>${r.label}</button>`).join('')}
      </div>
    </div>
    <div class="duration-row">${durationControlHtml('compare-duration', { start, end, min: COMPARE_MIN_DATE, max: today })}</div>
    <div class="chart-legend" id="compare-chart-legend"></div>
    <div id="compare-chart" class="chart-box">${skeletonBlock('300px', '14px')}</div>
    <p class="chart-note" id="compare-chart-note"></p>
  </section>`;
}

function bindCompareChart(entries, body, token) {
  const c = state.compare;
  const tabs = $$('#compare-chart-ranges .range-tab', body);
  let requestId = 0;
  const initialPeriod = compareChartPeriod();
  const duration = bindDurationControl($('#compare-duration', body), {
    start: initialPeriod.start,
    end: initialPeriod.end,
    min: COMPARE_MIN_DATE,
    max: todayISO(),
    onChange: (start, end) => applyPeriod(start, end, ''),
  });

  const syncControls = () => {
    const { start, end } = compareChartPeriod();
    duration.set(start, end);
    tabs.forEach((b) => {
      const on = Boolean(c.chartRange) && b.dataset.compareRange === c.chartRange;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  };

  const load = async () => {
    const id = ++requestId;
    const { start, end } = compareChartPeriod();
    const chartEl = $('#compare-chart', body);
    const legendEl = $('#compare-chart-legend', body);
    const noteEl = $('#compare-chart-note', body);
    if (chartEl) chartEl.innerHTML = skeletonBlock('300px', '14px');
    if (legendEl) legendEl.textContent = '';
    if (noteEl) noteEl.textContent = '';
    const results = await compareRunBacktests(entries, { start, end, initial: 1000, monthly: 0 });
    if (id !== requestId || token !== state.renderToken) return;
    const ok = results.filter((r) => r.data);
    const missing = results.filter((r) => !r.data);
    const extra = [...new Set(results.map((r) => r.extraNote).filter(Boolean))];
    if (legendEl) {
      legendEl.innerHTML = results.map((r) => `<span class="${r.data ? '' : 'compare-legend-missing'}"><i class="legend-line" style="background:${r.color}"></i>${esc(r.name)}</span>`).join('');
    }
    const series = ok.map((r) => ({
      name: r.name,
      color: r.color,
      area: false,
      points: (r.data.series || []).map((p) => ({ date: p.date, value: (p.strategy / 1000) * 100 })),
    }));
    if (chartEl) {
      mountLineChart(chartEl, series, {
        height: 310,
        formatValue: (v) => fmtNum(v, 0),
        formatTooltipValue: (v) => `${fmtNum(v, 1)} (${fmtPct(v - 100, 1)})`,
        emptyText: 'No price history is available for this range.',
        ariaLabel: 'Performance chart for the items in the comparison list',
      });
    }
    if (noteEl) {
      const minMaxNote = c.chartRange === 'minmax' ? ' Min–Max shows the longest period that all compared items share.' : '';
      noteEl.textContent = `Indexed to 100 at the start of the period. Adjusted closes in EUR via Yahoo Finance and ECB rates. Buy & hold, no contributions.${minMaxNote}${extra.length ? ` ${extra.join(' ')}` : ''}${missing.length ? ` Not shown: ${missing.map((r) => r.name).join(', ')}.` : ''}`;
    }
  };

  const applyPeriod = (start, end, rangeKey) => {
    if (start < COMPARE_MIN_DATE) start = COMPARE_MIN_DATE;
    if (end > todayISO()) end = todayISO();
    if (start >= end) return;
    c.chartStart = start;
    c.chartEnd = end;
    c.chartRange = rangeKey;
    syncControls();
    body.dispatchEvent(new CustomEvent('compare-period-change'));
    void load();
  };

  // Min–Max: find the longest period that every compared item has prices for.
  // Load each item from the earliest allowed date, then use the latest first
  // date and the earliest last date as the shared window.
  const runMinMax = async () => {
    const chartEl = $('#compare-chart', body);
    const legendEl = $('#compare-chart-legend', body);
    const noteEl = $('#compare-chart-note', body);
    const prevRange = c.chartRange;
    const prevStart = c.chartStart;
    const prevEnd = c.chartEnd;
    tabs.forEach((b) => {
      const on = b.dataset.compareRange === 'minmax';
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    if (chartEl) chartEl.innerHTML = skeletonBlock('300px', '14px');
    if (legendEl) legendEl.textContent = '';
    if (noteEl) noteEl.textContent = 'Finding the longest period that all compared items share…';
    const results = await compareRunBacktests(entries, {
      start: COMPARE_MIN_DATE,
      end: todayISO(),
      initial: 1000,
      monthly: 0,
    });
    if (token !== state.renderToken) return;
    const ok = results.filter((r) => r.data && Array.isArray(r.data.series) && r.data.series.length);
    const first = ok.length ? ok.map((r) => r.data.series[0].date).reduce((a, b) => (a > b ? a : b)) : '';
    const last = ok.length ? ok.map((r) => r.data.series[r.data.series.length - 1].date).reduce((a, b) => (a < b ? a : b)) : '';
    if (!first || !last || first >= last) {
      c.chartRange = prevRange;
      c.chartStart = prevStart;
      c.chartEnd = prevEnd;
      toast('The compared items do not share a common price range.', 'info');
      syncControls();
      void load();
      return;
    }
    applyPeriod(first, last, 'minmax');
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const cfg = COMPARE_CHART_RANGES.find((r) => r.value === tab.dataset.compareRange);
      if (!cfg) return;
      if (cfg.value === 'minmax') {
        void runMinMax();
        return;
      }
      const { start, end } = compareRangeFor(cfg);
      applyPeriod(start, end, cfg.value);
    });
  });

  syncControls();
  void load();
}

function compareBtDefaults() {
  return { initial: 1000, monthly: 0 };
}

function compareBacktestCardHtml() {
  const bt = (state.compare.bt = state.compare.bt || compareBtDefaults());
  return `<section class="card compare-bt-card" id="compare-bt-card">
    <div class="card-head">
      <div>
        <div class="card-kicker">${icon('backtest', 15)} Backtest</div>
        <h2 class="card-title">Backtest the compared items</h2>
      </div>
    </div>
    <p class="compare-bt-copy">Each item runs alone with the same period and cash flows as the chart above. A security uses 100% weight; the portfolio uses its live weights. Results update automatically.</p>
    <div class="bt-field-grid compare-bt-fields">
      <label class="field">
        <span>Initial investment <small>EUR</small></span>
        <input id="compare-bt-initial" type="number" step="100" min="1" value="${esc(bt.initial)}">
      </label>
      <label class="field">
        <span>Monthly contribution <small>EUR</small></span>
        <input id="compare-bt-monthly" type="number" step="25" min="0" value="${esc(bt.monthly)}">
      </label>
    </div>
    <div id="compare-bt-results" class="compare-bt-results" aria-live="polite"></div>
    <p class="bt-disclaimer">Past performance is not a reliable indicator of future returns. Backtests exclude taxes, trading fees, and fund costs.</p>
  </section>`;
}

function compareBacktestResultsHtml(results) {
  const rows = results.map((r) => {
    const meta = r.isPortfolio ? '<span>Portfolio</span>' : `<code>${esc(r.isin)}</code>`;
    const sec = `<div class="compare-bt-sec"><i class="legend-dot" style="background:${r.color}"></i><div><div class="tx-desc">${esc(r.name)}</div><div class="sec-meta">${meta}</div></div></div>`;
    if (!r.data) {
      return `<tr><td>${sec}</td><td colspan="6"><span class="compare-missing">${esc(r.error || 'Could not run this backtest.')}</span></td></tr>`;
    }
    const m = r.data.metrics;
    return `<tr>
      <td>${sec}</td>
      <td class="num">${fmtMoney(m.final_value)}</td>
      <td class="num"><strong class="${tone(m.total_return_percent)}">${fmtPct(m.total_return_percent)}</strong></td>
      <td class="num"><span class="${tone(m.annual_return_percent)}">${fmtPct(m.annual_return_percent)}</span></td>
      <td class="num">${fmtPct(m.volatility_percent, 1, false)}</td>
      <td class="num">${m.sharpe == null ? '—' : fmtNum(m.sharpe, 2)}</td>
      <td class="num"><span class="${m.max_drawdown_percent < 0 ? 'neg' : 'flat'}">${fmtPct(m.max_drawdown_percent, 1, false)}</span></td>
    </tr>`;
  }).join('');
  const notes = [...new Set(results.map((r) => r.extraNote).filter(Boolean))];
  return `<div class="table-wrap"><table class="data-table compact-table compare-bt-table">
      <thead><tr><th>Item</th><th class="num">Final value</th><th class="num">Total return</th><th class="num">Annual return</th><th class="num">Volatility</th><th class="num">Sharpe</th><th class="num">Max drawdown</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
    <p class="table-note">${icon('info', 14)} Buy &amp; hold with no rebalancing. Annual return is money-weighted (XIRR). Volatility is annualized. Max drawdown is the largest fall from a peak.${notes.length ? ` ${notes.map((n) => esc(n)).join(' ')}` : ''}</p>`;
}

function bindCompareBacktest(entries, body, token) {
  const resultsEl = $('#compare-bt-results', body);
  if (!resultsEl) return;
  const initialEl = $('#compare-bt-initial', body);
  const monthlyEl = $('#compare-bt-monthly', body);
  let runId = 0;
  let timer = null;

  const read = () => {
    const bt = (state.compare.bt = state.compare.bt || compareBtDefaults());
    const initial = Number(initialEl?.value);
    if (Number.isFinite(initial)) bt.initial = initial;
    const monthly = Number(monthlyEl?.value);
    if (Number.isFinite(monthly)) bt.monthly = monthly;
    return bt;
  };

  const fail = (msg) => {
    resultsEl.innerHTML = `<div class="form-error compare-bt-error">${icon('alert', 14)}<span>${esc(msg)}</span></div>`;
  };

  const run = async () => {
    const id = ++runId;
    const bt = read();
    if (!(bt.initial > 0)) return fail('Initial investment must be greater than zero.');
    if (!(bt.monthly >= 0)) return fail('Monthly contribution cannot be negative.');
    const { start, end } = compareChartPeriod();
    if (!start || !end || start >= end) return fail('Choose a valid period in the chart above.');
    resultsEl.innerHTML = `<div class="compare-bt-running">${icon('refresh', 14, 'spin')} Running backtest for ${entries.length} ${entries.length === 1 ? 'item' : 'items'}…</div>${skeletonBlock('130px', '14px')}`;
    try {
      const results = await compareRunBacktests(entries, { start, end, initial: bt.initial, monthly: bt.monthly });
      if (id !== runId || token !== state.renderToken) return;
      resultsEl.innerHTML = compareBacktestResultsHtml(results);
    } catch (err) {
      if (id !== runId || token !== state.renderToken) return;
      fail(err.message || 'The backtest could not be completed.');
    }
  };

  const schedule = (delay = 0) => {
    clearTimeout(timer);
    timer = setTimeout(() => { void run(); }, delay);
  };

  [initialEl, monthlyEl].forEach((el) => {
    el?.addEventListener('input', () => schedule(700));
    el?.addEventListener('change', () => schedule(0));
  });
  body.addEventListener('compare-period-change', () => schedule(0));
  void run();
}

function bindCompareAddForm(body) {
  $('#compare-add-form', body)?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = $('#compare-add-key', body);
    const raw = (input?.value || '').trim();
    if (!raw) {
      input?.focus();
      return;
    }
    if (state.compare.items.length >= COMPARE_MAX) {
      toast(`You can compare up to ${COMPARE_MAX} securities at once.`, 'info');
      return;
    }
    const btn = $('#compare-add-form button[type="submit"]', body);
    if (btn) btn.disabled = true;
    try {
      const data = await API.get(`/api/search?q=${encodeURIComponent(raw)}&limit=1`);
      const res = (data.results || [])[0];
      if (!res) {
        toast(`No security found for “${raw}”.`, 'error');
        return;
      }
      if (compareHas(res.isin)) {
        toast(`${res.name} is already in the comparison list.`, 'info');
        return;
      }
      state.compare.items.push({ isin: res.isin, name: res.name, wkn: res.wkn || '', asset_type: res.asset_type || '' });
      compareSave();
      await handleRoute();
    } catch (err) {
      toast(err.message || 'Lookup failed.', 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  });
}

async function renderComparePage(view, token) {
  view.innerHTML = `<div class="page-enter">
    <div id="compare-body">${skeletonBlock('320px', '18px')}</div>
  </div>`;

  const body = $('#compare-body');
  const items = state.compare.items;
  if (!body) return;
  const toolbarHtml = `<div class="compare-toolbar">
      <form id="compare-add-form" class="compare-add-form" autocomplete="off">
        <div class="input-with-icon">${icon('research', 15)}<input id="compare-add-key" type="text" placeholder="Add ISIN, WKN, or name…" spellcheck="false" aria-label="Add security to comparison"></div>
        <button type="submit" class="btn btn-secondary btn-sm">${icon('plus', 14)} Add</button>
      </form>
      ${items.length ? `<div class="compare-toolbar-right">
        <label class="compare-diff-toggle${items.length < 2 ? ' is-disabled' : ''}" title="${items.length < 2 ? 'Add a second security to compare' : ''}">
          <input type="checkbox" id="compare-only-diff" ${state.compare.onlyDiff ? 'checked' : ''} ${items.length < 2 ? 'disabled' : ''}>
          <span class="switch" aria-hidden="true"></span>
          <span>Only differences</span>
        </label>
        <button type="button" class="btn btn-ghost btn-sm" data-compare-clear>${icon('trash', 14)} Clear list</button>
      </div>` : ''}
    </div>`;
  if (!items.length) {
    body.innerHTML = `${toolbarHtml}<div class="card">${emptyState('Your comparison list is empty', 'Search for a security above, or select Compare on a research result or on your portfolio page.', `<div class="inline-actions"><a class="btn btn-primary" href="#/research">${icon('research', 16)} Go to research</a><a class="btn btn-secondary" href="#/portfolio">${icon('portfolio', 16)} Open portfolio</a></div>`, 'compare')}</div>`;
    bindCompareAddForm(body);
    return;
  }

  let portfolioPromise = null;
  const getPortfolio = () => {
    if (!portfolioPromise) portfolioPromise = ensurePortfolio().catch(() => null);
    return portfolioPromise;
  };
  const entries = await Promise.all(items.map(async (it) => {
    if (compareIsPortfolio(it)) {
      if (it.custom) {
        const portfolio = await buildCustomPortfolioView(it);
        if (!portfolio) return { item: it, detail: null, portfolio: null, fundamentals: null, error: 'The portfolio has no holdings.' };
        return { item: it, detail: null, portfolio, fundamentals: null, lookthrough: null, error: null };
      }
      const portfolio = await getPortfolio();
      if (!portfolio) return { item: it, detail: null, portfolio: null, fundamentals: null, error: 'The portfolio could not be loaded.' };
      if (!portfolio.summary || !Array.isArray(portfolio.holdings) || !portfolio.holdings.length) {
        return { item: it, detail: null, portfolio: null, fundamentals: null, error: 'The portfolio has no holdings.' };
      }
      return { item: it, detail: null, portfolio, fundamentals: null, lookthrough: null, error: null };
    }
    try {
      const [detail, fundamentals] = await Promise.all([
        API.get(`/api/instruments/${encodeURIComponent(it.isin)}`),
        API.get(`/api/instruments/${encodeURIComponent(it.isin)}/fundamentals`).catch(() => null),
      ]);
      return { item: it, detail, fundamentals, error: null };
    } catch (err) {
      return { item: it, detail: null, fundamentals: null, error: err.message || 'Could not load this security.' };
    }
  }));
  if (token !== state.renderToken) return;

  body.innerHTML = `${toolbarHtml}
    <div id="compare-table-wrap">${compareTableHtml(entries)}</div>
    ${compareBacktestCardHtml()}
    <p class="compare-note">${icon('info', 14)} Prices come from Yahoo Finance and are converted to EUR with ECB reference rates. Quotes may be delayed or cached. Research only — not investment advice.</p>`;
  bindCopyButtons(body);
  bindCompareChart(entries, body, token);
  bindCompareBacktest(entries, body, token);

  const portfolioEntries = entries.filter((e) => compareIsPortfolio(e.item) && e.portfolio);
  if (portfolioEntries.length) {
    void Promise.all(portfolioEntries.map(async (entry) => {
      const lt = await loadPortfolioLookthrough(entry.portfolio.holdings);
      if (lt) entry.lookthrough = lt;
    })).then(() => {
      if (token !== state.renderToken) return;
      const wrap = $('#compare-body-rows', body);
      if (wrap) {
        wrap.innerHTML = compareRowGroups(entries);
        bindCopyButtons(wrap);
      }
    });
  }

  $('#compare-only-diff', body)?.addEventListener('change', (e) => {
    state.compare.onlyDiff = Boolean(e.target.checked);
    const wrap = $('#compare-body-rows', body);
    if (wrap) {
      wrap.innerHTML = compareRowGroups(entries);
      bindCopyButtons(wrap);
    }
  });

  bindCompareAddForm(body);
}

/* ==========================================================================
   Stonx frontend — Backtest lab
   ========================================================================== */

const BT_BENCHMARKS = [
  { value: '', label: 'No benchmark' },
  { value: 'IE00B4L5Y983', label: 'iShares Core MSCI World ETF (A0RPWH)' },
  { value: 'IE00BK5BQT80', label: 'Vanguard FTSE All-World ETF (A2PKXG)' },
  { value: 'DE0007164600', label: 'SAP SE (716460)' },
  { value: 'US0378331005', label: 'Apple Inc. (865985)' },
  { value: 'DE0005933931', label: 'iShares Core DAX ETF (593393)' },
];

const BT_REBALANCE_LABELS = {
  none: 'Buy & hold',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
};

function positionsFromPortfolio(portfolio) {
  const holdings = (portfolio?.holdings || []).filter((h) => h.market_value > 0);
  if (!holdings.length) return null;
  const top = [...holdings].sort((a, b) => b.market_value - a.market_value).slice(0, 5);
  const total = top.reduce((sum, h) => sum + h.market_value, 0) || 1;
  const weights = top.map((h) => Math.max(1, Math.round((h.market_value / total) * 100)));
  let sum = weights.reduce((a, b) => a + b, 0);
  weights[0] += 100 - sum;
  if (weights[0] < 0) weights[0] = 0;
  return top.map((h, i) => ({
    key: h.isin,
    isin: h.isin,
    wkn: h.wkn,
    name: h.name,
    asset_type: h.asset_type,
    weight: weights[i],
  }));
}

function defaultBacktestState(portfolio) {
  const today = todayISO();
  let positions = positionsFromPortfolio(portfolio);
  if (!positions) {
    positions = [
      { key: 'IE00BK5BQT80', isin: 'IE00BK5BQT80', wkn: 'A2PKXG', name: 'Vanguard FTSE All-World UCITS ETF USD Acc.', asset_type: 'ETF', weight: 60 },
      { key: 'DE0007164600', isin: 'DE0007164600', wkn: '716460', name: 'SAP SE', asset_type: 'Stock', weight: 20 },
      { key: 'US0378331005', isin: 'US0378331005', wkn: '865985', name: 'Apple Inc.', asset_type: 'Stock', weight: 20 },
    ];
  }
  return {
    positions,
    addError: '',
    initial_amount: 10000,
    monthly_contribution: 0,
    start_date: addYearsISO(today, -5),
    end_date: today,
    rebalance: 'quarterly',
    benchmark: 'IE00B4L5Y983',
    running: false,
    error: null,
    result: null,
    chartMode: 'value',
    addLoading: false,
  };
}

function btWeightTotal(positions) {
  return positions.reduce((sum, p) => sum + (Number.isFinite(Number(p.weight)) ? Number(p.weight) : 0), 0);
}

function btBuilderHtml() {
  const bt = state.bt;
  const total = btWeightTotal(bt.positions);
  const totalClass = Math.abs(total - 100) < 0.01 ? 'ok' : 'warn';
  const canUsePortfolio = (state.portfolio?.holdings || []).some((h) => h.market_value > 0);
  const positionRows = bt.positions.length
    ? bt.positions.map((p, i) => `<div class="bt-position">
        <div class="bt-position-main">
          <div class="bt-position-name" title="${esc(p.name)}">${esc(p.name)}</div>
          <div class="bt-position-ids"><code>${esc(p.isin || p.key)}</code>${p.wkn ? ` · ${esc(p.wkn)}` : ''} ${typeBadge(p.asset_type)}</div>
        </div>
        <div class="bt-weight-wrap">
          <input class="bt-weight" data-index="${i}" type="number" min="0" max="100" step="1" value="${esc(p.weight)}" aria-label="Weight for ${esc(p.name)} in percent">
          <span>%</span>
        </div>
        <button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-bt-remove="${i}" aria-label="Remove ${esc(p.name)}" title="Remove position">${icon('x', 14)}</button>
      </div>`).join('')
    : `<div class="bt-no-positions">${icon('layers', 18)} <span>No positions yet. Add an ISIN or WKN below.</span></div>`;

  const dateQuick = [['5Y', 5], ['3Y', 3], ['1Y', 1]].map(([label, years]) => `<button type="button" class="mini-chip" data-bt-years="${years}">${label}</button>`).join('');

  return `<div class="card-head">
      <div>
        <div class="card-kicker">${icon('settings', 15)} Strategy builder</div>
        <h2 class="card-title">Set up the test</h2>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" id="bt-reset" title="Reset the builder">${icon('refresh', 14)} Reset</button>
    </div>

    <div class="bt-section">
      <div class="bt-section-head">
        <span class="bt-section-title">Positions</span>
        <span class="bt-count">${bt.positions.length}/12</span>
      </div>
      <div class="bt-quick-row">
        ${canUsePortfolio ? `<button type="button" class="mini-chip" id="bt-use-portfolio">${icon('portfolio', 12)} Use my portfolio</button>` : ''}
        <button type="button" class="mini-chip" id="bt-equal-weight">${icon('layers', 12)} Equal weight</button>
      </div>
      <div class="bt-positions">${positionRows}</div>
      <div class="bt-weight-total ${totalClass}" id="bt-weight-total">${icon(totalClass === 'ok' ? 'check' : 'info', 14)}<span>Weights total ${fmtNum(total, 0)}%${totalClass === 'ok' ? '' : ' — normalized to 100% on run'}</span></div>
      <form id="bt-add-form" class="bt-add-form" autocomplete="off">
        <div class="input-with-icon">${icon('research', 15)}<input id="bt-add-key" type="text" placeholder="Add ISIN, WKN, or name…" ${bt.addLoading ? 'disabled' : ''} spellcheck="false" aria-label="Add position by ISIN, WKN, or name"></div>
        <button type="submit" class="btn btn-secondary btn-sm" id="bt-add-btn" ${bt.addLoading ? 'disabled' : ''}>${bt.addLoading ? icon('refresh', 14, 'spin') : icon('plus', 14)} Add</button>
      </form>
      ${bt.addError ? `<div class="form-error bt-inline-error">${icon('alert', 14)} ${esc(bt.addError)}</div>` : ''}
    </div>

    <div class="bt-section">
      <div class="bt-section-head"><span class="bt-section-title">Money &amp; dates</span></div>
      <div class="bt-field-grid">
        <label class="field">
          <span>Initial investment <small>EUR</small></span>
          <input id="bt-initial" type="number" step="100" min="1" value="${esc(bt.initial_amount)}">
        </label>
        <label class="field">
          <span>Monthly contribution <small>EUR</small></span>
          <input id="bt-monthly" type="number" step="25" min="0" value="${esc(bt.monthly_contribution)}">
        </label>
        <label class="field">
          <span>Start date</span>
          <input id="bt-start" type="date" min="2000-01-01" max="${todayISO()}" value="${esc(bt.start_date)}">
        </label>
        <label class="field">
          <span>End date</span>
          <input id="bt-end" type="date" min="2000-01-02" max="${todayISO()}" value="${esc(bt.end_date)}">
        </label>
      </div>
      <div class="bt-date-quick"><span class="muted small">Quick range ending at end date:</span>${dateQuick}</div>
      <div class="bt-field-grid" style="margin-top:12px">
        <label class="field">
          <span>Rebalancing</span>
          <select id="bt-rebalance">
            ${Object.entries(BT_REBALANCE_LABELS).map(([v, l]) => `<option value="${v}" ${bt.rebalance === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}
          </select>
        </label>
        <label class="field">
          <span>Benchmark <small>optional</small></span>
          <select id="bt-benchmark">
            ${BT_BENCHMARKS.map((b) => `<option value="${b.value}" ${bt.benchmark === b.value ? 'selected' : ''}>${esc(b.label)}</option>`).join('')}
          </select>
        </label>
      </div>
      <div class="bt-inflation-row">
        <span class="bt-inflation-label">${icon('shieldCheck', 14)} Inflation</span>
        ${inflationControlHtml('bt')}
      </div>
      <p class="bt-helper">${icon('info', 14)} Rebalancing resets positions to the target weights. With monthly contributions, new money is added on the first trading day of each month.</p>
    </div>

    <button type="button" class="btn btn-primary btn-block bt-run-btn" id="bt-run" ${bt.running ? 'disabled' : ''}>
      ${bt.running ? `${icon('refresh', 16, 'spin')} Running backtest…` : `${icon('backtest', 16)} Run backtest`}
    </button>
    <p class="bt-disclaimer">Past performance is not a reliable indicator of future returns. Backtests exclude taxes, trading fees, and fund costs.</p>`;
}

function btMetricCard(label, value, valueClass, sub, bench, hint) {
  return `<div class="bt-metric" title="${esc(hint || '')}">
    <div class="bt-metric-label">${esc(label)}${hint ? ` <span class="bt-hint">${icon('info', 12)}</span>` : ''}</div>
    <div class="bt-metric-value ${valueClass || ''}">${value}</div>
    ${sub ? `<div class="bt-metric-sub">${sub}</div>` : ''}
    ${bench ? `<div class="bt-metric-bench">${bench}</div>` : ''}
  </div>`;
}

function btResultsHtml() {
  const bt = state.bt;
  if (bt.running) {
    return `<div class="card bt-loading-card">
      <div class="bt-loading-anim">${icon('refresh', 26, 'spin')}</div>
      <h2>Running your backtest…</h2>
      <p>Loading adjusted price history, converting currencies with ECB rates, and simulating rebalancing.</p>
      <div class="bt-loading-steps">
        <span>${icon('check', 14)} Resolve ISINs &amp; WKNs</span>
        <span>${icon('refresh', 14, 'spin')} Fetch daily prices &amp; FX</span>
        <span>${icon('backtest', 14)} Simulate cash flows</span>
      </div>
      ${skeletonBlock('110px', '16px')}
      ${skeletonBlock('280px', '16px')}
    </div>`;
  }
  if (bt.error) {
    return `<div class="card">${errorState(bt.error, { title: 'Backtest could not run', retryId: 'bt-retry' })}</div>`;
  }
  if (!bt.result) {
    return `<div class="card bt-placeholder">
      <div class="bt-placeholder-art" aria-hidden="true">
        <svg viewBox="0 0 420 170" class="bt-illus">
          <defs>
            <linearGradient id="btIllusGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#2dd4bf"/></linearGradient>
            <linearGradient id="btIllusArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b5cf6" stop-opacity=".35"/><stop offset="1" stop-color="#8b5cf6" stop-opacity="0"/></linearGradient>
          </defs>
          <g opacity=".45" stroke="rgba(148,163,184,.25)" stroke-dasharray="4 7">
            <line x1="20" y1="40" x2="400" y2="40"/><line x1="20" y1="85" x2="400" y2="85"/><line x1="20" y1="130" x2="400" y2="130"/>
          </g>
          <path d="M25 132 C70 120, 95 138, 130 108 S190 92, 220 70 S285 82, 315 48 S365 35, 398 22 L398 150 L25 150 Z" fill="url(#btIllusArea)"/>
          <path d="M25 132 C70 120, 95 138, 130 108 S190 92, 220 70 S285 82, 315 48 S365 35, 398 22" fill="none" stroke="url(#btIllusGrad)" stroke-width="3.5" stroke-linecap="round"/>
          <path d="M25 140 C80 138, 120 132, 165 124 S260 112, 315 96 S370 86, 398 80" fill="none" stroke="#fbbf24" stroke-width="2.2" stroke-dasharray="6 6" opacity=".8"/>
          <circle cx="398" cy="22" r="5" fill="#fbbf24"/>
        </svg>
      </div>
      <div class="card-kicker">${icon('sparkles', 15)} Backtest lab</div>
      <h2>See how a mix would have behaved</h2>
      <p class="bt-placeholder-copy">Pick securities by ISIN or WKN, set weights, choose a time window, and add monthly savings if you want. Stonx simulates the portfolio with historical adjusted closes in EUR.</p>
      <div class="bt-feature-grid">
        <div class="bt-feature"><span class="bt-feature-icon" style="--c:#8b5cf6">${icon('backtest', 17)}</span><div><strong>Growth &amp; drawdowns</strong><span>Compare your strategy with a benchmark over time.</span></div></div>
        <div class="bt-feature"><span class="bt-feature-icon" style="--c:#2dd4bf">${icon('target', 17)}</span><div><strong>Return &amp; risk metrics</strong><span>Annual return, volatility, Sharpe ratio, and max drawdown.</span></div></div>
        <div class="bt-feature"><span class="bt-feature-icon" style="--c:#fbbf24">${icon('calendar', 17)}</span><div><strong>Calendar-year returns</strong><span>See which years helped and which ones hurt.</span></div></div>
        <div class="bt-feature"><span class="bt-feature-icon" style="--c:#fb7185">${icon('layers', 17)}</span><div><strong>Position contribution</strong><span>Check what each holding returned over the period.</span></div></div>
      </div>
      <p class="bt-method-note">${icon('info', 14)} <span>Method: daily adjusted closes (Yahoo Finance), converted to EUR with ECB reference rates. Rebalancing and contributions are processed on the first trading day of the month. Benchmarks receive the same cash flows.</span></p>
    </div>`;
  }

  const r = bt.result;
  const m = r.metrics;
  const bm = r.benchmark_metrics;
  const inp = r.inputs;
  const hasBench = Boolean(bm);
  const rebalanceText = BT_REBALANCE_LABELS[inp.rebalance] || inp.rebalance;
  const benchLabel = inp.benchmark_name ? `${inp.benchmark_name}${inp.benchmark_isin ? ` (${inp.benchmark_isin})` : ''}` : '';
  const benchLine = (val, cls = '') => hasBench ? `<span class="muted">Benchmark</span> <span class="${cls}">${val}</span>` : '';

  const metricsHtml = `<div class="bt-metrics-grid">
    ${btMetricCard('Final value', fmtMoney(m.final_value), tone(m.profit), `Invested ${fmtMoney(m.invested)} · Profit ${fmtSignedMoney(m.profit)}`, hasBench ? benchLine(fmtMoney(bm.final_value)) : '', 'Portfolio value at the end of the period, including all contributions.')}
    ${btMetricCard('Total return', fmtPct(m.total_return_percent), tone(m.total_return_percent), `${fmtSignedMoney(m.profit)} on ${fmtMoney(m.invested)} invested`, hasBench ? benchLine(fmtPct(bm.total_return_percent), tone(bm.total_return_percent)) : '', 'Profit divided by total invested capital (initial amount plus all contributions).')}
    ${btMetricCard('Annual return', fmtPct(m.annual_return_percent), tone(m.annual_return_percent), 'Money-weighted (XIRR)', hasBench ? benchLine(fmtPct(bm.annual_return_percent), tone(bm.annual_return_percent)) : '', 'Annualized money-weighted return based on the timing of contributions and the final value.')}
    ${btMetricCard('Volatility', fmtPct(m.volatility_percent, 1, false), '', 'Annualized daily swings', hasBench ? benchLine(fmtPct(bm.volatility_percent, 1, false)) : '', 'Annualized standard deviation of daily time-weighted returns.')}
    ${btMetricCard('Sharpe ratio', m.sharpe == null ? '—' : fmtNum(m.sharpe, 2), m.sharpe != null && m.sharpe > 0 ? 'pos' : '', 'Risk-free rate 2.0%', hasBench ? benchLine(bm.sharpe == null ? '—' : fmtNum(bm.sharpe, 2)) : '', 'Return per unit of risk: annualized mean daily return minus 2%, divided by annualized volatility.')}
    ${btMetricCard('Max drawdown', fmtPct(m.max_drawdown_percent, 1, false), 'neg', 'Worst peak-to-trough fall', hasBench ? benchLine(fmtPct(bm.max_drawdown_percent, 1, false), 'neg') : '', 'Largest decline from a previous peak, based on the time-weighted index.')}
  </div>`;
  const inflationPill = inp.inflation_adjusted
    ? `<span class="meta-pill meta-pill-inflation">${icon('shieldCheck', 14)} Inflationsbereinigt · ${esc(inp.inflation_label || '')}</span>`
    : '';

  const chartCard = `<section class="card chart-card bt-chart-card">
    <div class="card-head">
      <div>
        <div class="card-kicker" id="bt-chart-kicker">${icon('backtest', 15)} <span>${bt.chartMode === 'drawdown' ? 'Drawdown' : 'Growth'}</span></div>
        <h2 class="card-title" id="bt-chart-title">${bt.chartMode === 'drawdown' ? 'Fall from previous peak' : `${esc(fmtMoney(inp.initial_amount, 0))} invested over time`}</h2>
      </div>
      <div class="range-tabs" id="bt-chart-tabs" role="tablist" aria-label="Chart mode">
        <button type="button" class="range-tab ${bt.chartMode === 'value' ? 'active' : ''}" data-bt-chart="value" role="tab" aria-selected="${bt.chartMode === 'value'}">Portfolio value</button>
        <button type="button" class="range-tab ${bt.chartMode === 'drawdown' ? 'active' : ''}" data-bt-chart="drawdown" role="tab" aria-selected="${bt.chartMode === 'drawdown'}">Drawdown</button>
      </div>
    </div>
    <div class="chart-legend">
      <span><i class="legend-line" style="background:#8b5cf6"></i> Strategy</span>
      ${hasBench ? `<span><i class="legend-line dashed" style="background:#fbbf24"></i> Benchmark</span>` : ''}
      <span><i class="legend-line dashed" style="background:#64748b"></i> Invested capital</span>
    </div>
    <div id="bt-chart" class="chart-box">${skeletonBlock('300px', '14px')}</div>
    <p class="chart-note" id="bt-chart-note"></p>
  </section>`;

  const yearlyRows = r.yearly.map((y) => `<tr>
      <td><strong>${y.year}</strong></td>
      <td class="num"><span class="${tone(y.strategy)}">${fmtPct(y.strategy)}</span></td>
      ${hasBench ? `<td class="num">${y.benchmark == null ? '—' : `<span class="${tone(y.benchmark)}">${fmtPct(y.benchmark)}</span>`}</td>` : ''}
    </tr>`).join('');

  const yearTable = `<section class="card bt-table-card">
    <div class="card-head">
      <div>
        <div class="card-kicker">${icon('calendar', 15)} Calendar years</div>
        <h2 class="card-title">Year-by-year returns</h2>
      </div>
    </div>
    ${r.yearly.length ? `<div class="table-wrap"><table class="data-table compact-table">
      <thead><tr><th>Year</th><th class="num">Strategy</th>${hasBench ? '<th class="num">Benchmark</th>' : ''}</tr></thead>
      <tbody>${yearlyRows}</tbody>
    </table></div>` : '<div class="empty-inline">The period is too short for a yearly breakdown.</div>'}
    <p class="table-note">${icon('info', 14)} Time-weighted calendar-year returns. The first and last years can be partial.</p>
  </section>`;

  const assetRows = r.assets.map((a) => `<tr>
      <td${textSortAttr(a.name)}>
        <div class="tx-desc">${esc(a.name)}</div>
        <div class="sec-meta"><code>${esc(a.isin)}</code> ${typeBadge(a.asset_type)}</div>
      </td>
      <td class="num"${numSortAttr(a.weight_percent)}>${fmtPct(a.weight_percent, 1, false)}</td>
      <td class="num"${numSortAttr(a.period_return_percent)}><strong class="${tone(a.period_return_percent)}">${fmtPct(a.period_return_percent)}</strong></td>
    </tr>`).join('');

  const assetTable = `<section class="card bt-table-card">
    <div class="card-head">
      <div>
        <div class="card-kicker">${icon('layers', 15)} Positions</div>
        <h2 class="card-title">What each holding did</h2>
      </div>
    </div>
    <div class="table-wrap"><table class="data-table compact-table" data-sort-table="bt-positions">
      <thead><tr>
        ${sortHeaderHtml('Security', 'text')}
        ${sortHeaderHtml('Target weight', 'num', 'num')}
        ${sortHeaderHtml('Period return', 'num', 'num')}
      </tr></thead>
      <tbody>${assetRows}</tbody>
    </table></div>
    <p class="table-note">${icon('info', 14)} Price return in EUR over the simulation window, before rebalancing and compounding.</p>
  </section>`;

  const notesHtml = (r.notes || []).length
    ? `<div class="bt-notes">${r.notes.map((n) => `<div class="bt-note">${icon('info', 14)}<span>${esc(n)}</span></div>`).join('')}</div>`
    : '';

  return `<div class="bt-results-inner">
    <div class="bt-result-meta">
      <span class="meta-pill">${icon('calendar', 14)} ${esc(inp.actual_start_date)} → ${esc(inp.end_date)}</span>
      <span class="meta-pill">${icon('cash', 14)} ${fmtMoney(inp.initial_amount, 0)} initial${inp.monthly_contribution > 0 ? ` + ${fmtMoney(inp.monthly_contribution, 0)}/mo` : ''}</span>
      <span class="meta-pill">${icon('refresh', 14)} ${esc(rebalanceText)}</span>
      ${benchLabel ? `<span class="meta-pill">${icon('target', 14)} vs ${esc(benchLabel)}</span>` : ''}
      ${inflationPill}
    </div>
    ${metricsHtml}
    ${chartCard}
    <div class="bt-two-col">
      ${yearTable}
      ${assetTable}
    </div>
    <div id="bt-lookthrough" class="lt-root"></div>
    ${notesHtml}
  </div>`;
}

function drawBacktestChart() {
  const bt = state.bt;
  const chartEl = $('#bt-chart');
  const noteEl = $('#bt-chart-note');
  if (!chartEl || !bt?.result) return;
  const r = bt.result;
  const hasBench = r.series.some((p) => p.benchmark != null);
  if (bt.chartMode === 'drawdown') {
    const series = [
      { name: 'Strategy drawdown', color: '#fb7185', points: r.series.map((p) => ({ date: p.date, value: p.strategy_drawdown })) },
    ];
    if (hasBench) {
      series.push({ name: 'Benchmark drawdown', color: '#fbbf24', dashed: true, area: false, points: r.series.filter((p) => p.benchmark_drawdown != null).map((p) => ({ date: p.date, value: p.benchmark_drawdown })) });
    }
    mountLineChart(chartEl, series, {
      height: 300,
      includeZero: true,
      formatValue: (v) => fmtPct(v, 0, false),
      formatTooltipValue: (v) => fmtPct(v, 2, false),
      emptyText: 'No drawdown data for this period.',
      ariaLabel: 'Drawdown chart for the backtested portfolio',
    });
    if (noteEl) noteEl.textContent = `${r.inputs.inflation_adjusted ? 'Inflation-adjusted drawdown. ' : ''}Drawdown is measured from the previous peak of the time-weighted index. Contributions do not hide losses.`;
  } else {
    const series = [
      { name: 'Strategy', color: '#8b5cf6', points: r.series.map((p) => ({ date: p.date, value: p.strategy })) },
    ];
    if (hasBench) {
      series.push({ name: 'Benchmark', color: '#fbbf24', dashed: true, area: false, points: r.series.filter((p) => p.benchmark != null).map((p) => ({ date: p.date, value: p.benchmark })) });
    }
    series.push({ name: 'Invested capital', color: '#64748b', dashed: true, area: false, lineWidth: 1.6, points: r.series.map((p) => ({ date: p.date, value: p.invested })) });
    mountLineChart(chartEl, series, {
      height: 300,
      formatValue: (v) => fmtCompactMoney(v, 1),
      formatTooltipValue: (v) => fmtMoney(v),
      emptyText: 'No chart data for this backtest.',
      ariaLabel: 'Portfolio value chart for the backtested strategy',
    });
    if (noteEl) noteEl.textContent = `Portfolio value ${r.inputs.inflation_adjusted ? 'in euros at end-date purchasing power' : 'in EUR'}. ${hasBench ? 'The benchmark receives the same initial amount and monthly contributions with no rebalancing. ' : ''}Invested capital shows the initial amount plus all monthly contributions${r.inputs.inflation_adjusted ? ' in end-date euros' : ''}.`;
  }
  const kicker = $('#bt-chart-kicker span');
  if (kicker) kicker.textContent = bt.chartMode === 'drawdown' ? 'Drawdown' : 'Growth';
  const title = $('#bt-chart-title');
  if (title) {
    title.textContent = bt.chartMode === 'drawdown'
      ? 'Fall from previous peak'
      : `${fmtMoney(r.inputs.initial_amount, 0)} invested over time`;
  }
  $$('#bt-chart-tabs .range-tab').forEach((tab) => {
    const on = tab.dataset.btChart === bt.chartMode;
    tab.classList.toggle('active', on);
    tab.setAttribute('aria-selected', on ? 'true' : 'false');
  });
}

function bindBacktestResults(view, pageToken) {
  bindTableSort(view);
  const retry = $('#bt-retry', view);
  if (retry) retry.addEventListener('click', () => runBacktest(view, pageToken));
  $$('#bt-chart-tabs .range-tab', view).forEach((tab) => {
    tab.addEventListener('click', () => {
      if (!state.bt || !state.bt.result) return;
      state.bt.chartMode = tab.dataset.btChart === 'drawdown' ? 'drawdown' : 'value';
      drawBacktestChart();
    });
  });
  if (state.bt?.result && !state.bt.running) {
    drawBacktestChart();
    const ltRoot = $('#bt-lookthrough', view);
    if (ltRoot) {
      const assets = state.bt.result.assets || [];
      mountLookthrough(
        ltRoot,
        assets.map((a) => ({ isin: a.isin, name: a.name, asset_type: a.asset_type, weight: Number(a.weight_percent) || 0 })),
        {
          title: 'What this mix really owns',
          subtitle: 'Countries, sectors, and underlying assets after looking inside this backtest’s funds and ETFs.',
          weightNote: 'Percentages are the share of this backtest’s target allocation.',
        }
      );
    }
  }
}

function refreshBtStep(view, pageToken) {
  const builder = $('#bt-builder');
  if (builder) {
    builder.innerHTML = btBuilderHtml();
  }
  bindBtBuilder(view, pageToken);
}

async function runBacktest(view, pageToken) {
  const bt = state.bt;
  if (!bt) return;
  // Read any values that are still only in the DOM.
  syncBtFromDom();
  const fail = (msg) => {
    bt.error = msg;
    bt.running = false;
    const results = $('#bt-results');
    if (results) {
      results.innerHTML = btResultsHtml();
      bindBacktestResults(view, pageToken);
    }
  };
  if (!bt.positions.length) return fail('Add at least one position to the backtest.');
  if (!(Number(bt.initial_amount) > 0)) return fail('Initial investment must be greater than zero.');
  if (!(Number(bt.monthly_contribution) >= 0)) return fail('Monthly contribution cannot be negative.');
  if (!bt.start_date || !bt.end_date) return fail('Choose a start date and an end date.');
  if (bt.start_date >= bt.end_date) return fail('The end date must be after the start date.');
  if (bt.end_date > todayISO()) return fail('The end date cannot be in the future.');
  if (btWeightTotal(bt.positions) <= 0) return fail('At least one position needs a weight greater than zero.');
  if (bt.positions.some((p) => Number(p.weight) < 0 || !Number.isFinite(Number(p.weight)))) return fail('Weights cannot be negative.');

  bt.error = null;
  bt.running = true;
  bt.chartMode = 'value';
  const results = $('#bt-results');
  const runBtn = $('#bt-run');
  if (runBtn) {
    runBtn.disabled = true;
    runBtn.innerHTML = `${icon('refresh', 16, 'spin')} Running backtest…`;
  }
  if (results) {
    results.innerHTML = btResultsHtml();
    results.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  const payload = {
    positions: bt.positions.map((p) => ({ key: p.key, weight: Number(p.weight) || 0 })),
    start_date: bt.start_date,
    end_date: bt.end_date,
    initial_amount: Number(bt.initial_amount),
    monthly_contribution: Number(bt.monthly_contribution),
    rebalance: bt.rebalance,
    benchmark: bt.benchmark || null,
    inflation_series: inflationState.toggle ? inflationState.series : null,
  };
  try {
    const data = await API.post('/api/backtest', payload);
    if (pageToken !== state.renderToken) return;
    bt.running = false;
    bt.result = data;
    bt.error = null;
    if (results) {
      results.innerHTML = btResultsHtml();
      bindBacktestResults(view, pageToken);
    }
    if (runBtn) {
      runBtn.disabled = false;
      runBtn.innerHTML = `${icon('backtest', 16)} Run backtest`;
    }
  } catch (err) {
    if (pageToken !== state.renderToken) return;
    bt.running = false;
    bt.error = err.message || 'The backtest could not be completed.';
    if (results) {
      results.innerHTML = btResultsHtml();
      bindBacktestResults(view, pageToken);
    }
    if (runBtn) {
      runBtn.disabled = false;
      runBtn.innerHTML = `${icon('backtest', 16)} Run backtest`;
    }
  }
}

function syncBtFromDom() {
  const bt = state.bt;
  if (!bt) return;
  const num = (id, fallback) => {
    const el = document.getElementById(id);
    if (!el) return fallback;
    const v = Number(el.value);
    return Number.isFinite(v) ? v : fallback;
  };
  bt.initial_amount = num('bt-initial', bt.initial_amount);
  bt.monthly_contribution = num('bt-monthly', bt.monthly_contribution);
  const start = $('#bt-start');
  const end = $('#bt-end');
  const reb = $('#bt-rebalance');
  const bench = $('#bt-benchmark');
  if (start?.value) bt.start_date = start.value;
  if (end?.value) bt.end_date = end.value;
  if (reb?.value) bt.rebalance = reb.value;
  if (bench) bt.benchmark = bench.value;
  $$('.bt-weight').forEach((input) => {
    const idx = Number(input.dataset.index);
    if (bt.positions[idx]) {
      const v = Number(input.value);
      bt.positions[idx].weight = Number.isFinite(v) ? v : 0;
    }
  });
}

function bindBtBuilder(view, pageToken) {
  const bt = state.bt;
  if (!bt) return;

  $$('.bt-weight', view).forEach((input) => {
    input.addEventListener('input', () => {
      const idx = Number(input.dataset.index);
      const v = Number(input.value);
      if (bt.positions[idx]) bt.positions[idx].weight = Number.isFinite(v) ? v : 0;
      const total = btWeightTotal(bt.positions);
      const el = $('#bt-weight-total');
      if (el) {
        const ok = Math.abs(total - 100) < 0.01;
        el.className = `bt-weight-total ${ok ? 'ok' : 'warn'}`;
        el.innerHTML = `${icon(ok ? 'check' : 'info', 14)}<span>Weights total ${fmtNum(total, 0)}%${ok ? '' : ' — normalized to 100% on run'}</span>`;
      }
    });
  });

  $$('[data-bt-remove]', view).forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.btRemove);
      bt.positions.splice(idx, 1);
      syncBtFromDom();
      refreshBtStep(view, pageToken);
    });
  });

  $('#bt-equal-weight', view)?.addEventListener('click', () => {
    const n = bt.positions.length;
    if (!n) return;
    const base = Math.floor(100 / n);
    let remainder = 100 - base * n;
    bt.positions.forEach((p, i) => { p.weight = base + (i < remainder ? 1 : 0); });
    syncBtFromDom();
    refreshBtStep(view, pageToken);
  });

  $('#bt-use-portfolio', view)?.addEventListener('click', () => {
    const positions = positionsFromPortfolio(state.portfolio);
    if (!positions) {
      toast('Your portfolio has no priced holdings yet. Add a holding first.', 'info');
      return;
    }
    bt.positions = positions;
    refreshBtStep(view, pageToken);
  });

  $('#bt-reset', view)?.addEventListener('click', () => {
    state.bt = defaultBacktestState(state.portfolio);
    refreshBtStep(view, pageToken);
    const results = $('#bt-results');
    if (results) {
      results.innerHTML = btResultsHtml();
      bindBacktestResults(view, pageToken);
    }
  });

  $$('[data-bt-years]', view).forEach((btn) => {
    btn.addEventListener('click', () => {
      const years = Number(btn.dataset.btYears) || 1;
      syncBtFromDom();
      const base = bt.end_date && bt.end_date <= todayISO() ? bt.end_date : todayISO();
      bt.end_date = base;
      bt.start_date = addYearsISO(base, -years);
      refreshBtStep(view, pageToken);
    });
  });

  const addForm = $('#bt-add-form', view);
  addForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    syncBtFromDom();
    const input = $('#bt-add-key', view);
    const raw = (input?.value || '').trim();
    bt.addError = '';
    if (!raw) {
      bt.addError = 'Enter an ISIN, WKN, or name.';
      const errEl = $('.bt-inline-error', view);
      if (errEl) {
        errEl.hidden = false;
        errEl.innerHTML = `${icon('alert', 14)} ${esc(bt.addError)}`;
      }
      return;
    }
    if (bt.positions.length >= 12) {
      bt.addError = 'You can backtest up to 12 positions at once.';
      refreshBtStep(view, pageToken);
      return;
    }
    bt.addLoading = true;
    refreshBtStep(view, pageToken);
    try {
      const data = await API.get(`/api/search?q=${encodeURIComponent(raw)}&limit=1`);
      if (pageToken !== state.renderToken) return;
      bt.addLoading = false;
      const res = (data.results || [])[0];
      if (!res) {
        bt.addError = `No security found for “${raw}”. Check the ISIN or WKN.`;
        refreshBtStep(view, pageToken);
        return;
      }
      if (bt.positions.some((p) => p.isin === res.isin)) {
        bt.addError = `${res.name} is already in this backtest.`;
        refreshBtStep(view, pageToken);
        return;
      }
      const remaining = Math.max(0, 100 - btWeightTotal(bt.positions));
      bt.positions.push({ key: res.isin, isin: res.isin, wkn: res.wkn, name: res.name, asset_type: res.asset_type, weight: remaining });
      refreshBtStep(view, pageToken);
      setTimeout(() => $('#bt-add-key', view)?.focus(), 30);
    } catch (err) {
      if (pageToken !== state.renderToken) return;
      bt.addLoading = false;
      bt.addError = err.message || 'Lookup failed.';
      refreshBtStep(view, pageToken);
    }
  });

  $('#bt-run', view)?.addEventListener('click', () => runBacktest(view, pageToken));
  bindInflationControl($('#bt-builder', view), () => {
    syncBtFromDom();
  });
}

async function renderBacktestPage(view, token) {
  view.innerHTML = `<div class="page-enter">
    ${pageHead({
      eyebrow: 'Backtest lab',
      title: 'Test a portfolio against',
      titleAccent: 'history.',
      subtitle: 'Mix up to 12 securities, add monthly savings, compare with a benchmark, and see how rebalancing changes the outcome.',
    })}
    <div class="backtest-layout">
      <aside class="card bt-builder" id="bt-builder">${skeletonBlock('520px', '16px')}</aside>
      <div class="bt-results" id="bt-results">${skeletonBlock('360px', '20px')}</div>
    </div>
  </div>`;

  const portfolio = await ensurePortfolio().catch(() => null);
  if (token !== state.renderToken) return;
  if (!state.bt) state.bt = defaultBacktestState(portfolio);

  refreshBtStep(view, token);
  const results = $('#bt-results');
  if (results) {
    results.innerHTML = btResultsHtml();
    bindBacktestResults(view, token);
  }
}
/* ==========================================================================
   Stonx frontend — PDF import: bank statements and portfolio statements
   ========================================================================== */

function allCategoriesHtml(selected) {
  const list = [...new Set([...(selected ? [selected] : []), ...ALL_CATEGORIES])];
  return list.map((c) => `<option value="${esc(c)}" ${c === selected ? 'selected' : ''}>${esc(c)}</option>`).join('');
}

function importKindLabel(kind) {
  if (kind === 'portfolio') return 'portfolio statement';
  if (kind === 'auto') return 'statement';
  return 'bank statement';
}

function importKindTabsHtml() {
  const kind = state.imp.kind;
  return `<div class="import-kind-tabs" role="tablist" aria-label="What does the file contain?">
    <button type="button" class="import-kind ${kind === 'auto' ? 'active' : ''}" data-import-kind="auto" role="tab" aria-selected="${kind === 'auto'}">
      <span class="ik-icon">${icon('sparkles', 22)}</span>
      <span class="ik-text"><strong>Detect automatically</strong><small>Stonx decides between bank and portfolio</small></span>
    </button>
    <button type="button" class="import-kind ${kind === 'bank' ? 'active' : ''}" data-import-kind="bank" role="tab" aria-selected="${kind === 'bank'}">
      <span class="ik-icon">${icon('bank', 22)}</span>
      <span class="ik-text"><strong>Bank statement</strong><small>Income, spending, and account transactions</small></span>
    </button>
    <button type="button" class="import-kind ${kind === 'portfolio' ? 'active' : ''}" data-import-kind="portfolio" role="tab" aria-selected="${kind === 'portfolio'}">
      <span class="ik-icon">${icon('portfolio', 22)}</span>
      <span class="ik-text"><strong>Portfolio statement</strong><small>Holdings, quantities, buy prices, and dates</small></span>
    </button>
  </div>`;
}

function importUploadCardHtml() {
  const imp = state.imp;
  const kind = imp.kind;
  if (imp.loading) {
    return `<div class="import-analysing">
      <span class="analysing-icon">${icon('refresh', 26, 'spin')}</span>
      <div>
        <strong>Analysing ${esc(imp.fileName || 'your file')}…</strong>
        <span>${kind === 'auto' ? 'Reading the text and detecting the file type' : kind === 'bank' ? 'Extracting transactions' : 'Matching securities by ISIN / WKN'}. Nothing is saved yet.</span>
      </div>
    </div>`;
  }
  const preview = imp.preview;
  const loaded = preview ? `<div class="import-loaded-note">${icon('check', 14)}<span>Preview ready for <strong>${esc(preview.filename)}</strong> (${preview.pages} ${preview.pages === 1 ? 'page' : 'pages'}${preview.source === 'image' ? ', read from screenshot' : ''}). Upload another file below to replace it.</span></div>` : '';
  return `<div class="dropzone" id="import-dropzone" tabindex="0" role="button" aria-label="Upload ${importKindLabel(kind)} PDF or screenshot">
      <span class="dz-icon">${icon('import', 26)}</span>
      <span class="dz-title">Drop your ${importKindLabel(kind)} PDF or screenshot here</span>
      <span class="dz-sub">or <strong>click to choose a file</strong> · or paste with <kbd>Ctrl</kbd>+<kbd>V</kbd> · PDF, PNG, JPG, WebP · max 12 MB</span>
      <span class="dz-tags"><span>${icon('lock', 12)} Processed locally</span><span>${icon('eye', 12)} Reviewed before saving</span><span>${icon('import', 12)} Screenshots read with OCR</span></span>
      <input type="file" id="import-file-input" accept="application/pdf,.pdf,image/png,image/jpeg,image/webp,image/bmp,.png,.jpg,.jpeg,.webp,.bmp" hidden>
    </div>
    ${imp.error ? `<div class="form-error import-error">${icon('alert', 14)}<span>${esc(imp.error)}</span></div>` : ''}
    ${loaded}
    <div class="import-samples">
      <span>No PDF at hand? Download a fictional sample and try the flow:</span>
      <div class="import-sample-links">
        <a href="/samples/bank-statement.pdf" download class="mini-chip">${icon('download', 13)} Bank statement sample</a>
        <a href="/samples/portfolio-statement.pdf" download class="mini-chip">${icon('download', 13)} Portfolio statement sample</a>
      </div>
    </div>`;
}

function importHowCardHtml() {
  return `<section class="card import-how-card">
    <div class="card-kicker">${icon('sparkles', 15)} How it works</div>
    <h2 class="card-title">Three steps from PDF or screenshot to data</h2>
    <div class="import-steps">
      <div class="import-step"><span class="step-num">1</span><div><strong>Upload</strong><p>Choose a bank or portfolio PDF, or a screenshot. Stonx extracts the text (OCR for images) and looks for dates, amounts, ISINs, and WKNs. The file type can be detected automatically.</p></div></div>
      <div class="import-step"><span class="step-num">2</span><div><strong>Review &amp; edit</strong><p>Check every row. Fix amounts, categories, quantities, or buy prices; untick rows you do not want; add missing rows by hand.</p></div></div>
      <div class="import-step"><span class="step-num">3</span><div><strong>Save</strong><p>Only after you confirm, Stonx writes the rows into your local workspace. Bank rows go to an account; portfolio rows merge into the portfolio you choose.</p></div></div>
    </div>
    <div class="import-format-grid">
      <div class="import-format-box">
        <div class="format-title">${icon('bank', 16)} Bank statement PDFs</div>
        <ul>
          <li>Dates as <code>2026-12-01</code>, <code>01.12.2026</code>, or <code>01/12/2026</code></li>
          <li>Amounts as <code>-42,50 EUR</code>, <code>1.234,56 €</code>, or <code>+3,450.00</code></li>
          <li>Optional labels such as <code>Salary</code>, <code>Rent</code>, <code>Groceries</code>, or payees</li>
          <li>Rows may continue on the next line; one transaction per line works best</li>
        </ul>
      </div>
      <div class="import-format-box">
        <div class="format-title">${icon('portfolio', 16)} Portfolio statements &amp; screenshots</div>
        <ul>
          <li>Each position needs an <strong>ISIN</strong> (preferred) or a labelled <strong>WKN</strong></li>
          <li>Quantity, buy price, and buy date can be labelled or appear as bare columns</li>
          <li>Supports German broker terms such as <code>Stück</code>, <code>Kaufkurs</code>, <code>Einstandskurs</code>, and <code>Kaufdatum</code></li>
          <li>Example: <code>SAP SE | DE0007164600 | 22 shares | buy price 146.80 EUR | buy date 2023-05-10</code></li>
          <li>Screenshots are read with OCR; check every row before saving</li>
        </ul>
      </div>
    </div>
    <p class="import-privacy">${icon('lock', 14)} <span>Your PDF is processed in memory on this Stonx server. Only security identifiers are sent to the market-data providers (Onvista, OpenFIGI, Yahoo Finance) for names, listings, and prices. Nothing is sent to a bank or broker.</span></p>
  </section>`;
}

function importSuccessCardHtml() {
  const c = state.imp.committed;
  if (!c) return '';
  const isBank = c.kind === 'bank';
  const label = isBank ? (c.count === 1 ? 'transaction' : 'transactions') : (c.count === 1 ? 'position' : 'positions');
  return `<section class="card import-success-card">
    <div class="success-icon">${icon('check', 28)}</div>
    <div class="success-text">
      <div class="card-kicker">${icon('sparkles', 15)} Import complete</div>
      <h2>${c.count} ${label} saved</h2>
      <p><strong>${esc(c.filename)}</strong> was added to your workspace${isBank ? ' in the selected account' : '. Existing positions were merged with a weighted average buy price'}.</p>
      <div class="inline-actions">
        <a href="${isBank ? '#/cash' : '#/portfolio'}" class="btn btn-primary">${icon(isBank ? 'cash' : 'portfolio', 16)} Go to ${isBank ? 'Cash flow' : 'Portfolio'}</a>
        <button type="button" class="btn btn-secondary" id="import-another">${icon('import', 16)} Import another PDF</button>
      </div>
    </div>
  </section>`;
}

function previewMetaHtml(preview) {
  const kindLabel = preview.kind === 'bank' ? 'Bank statement' : 'Portfolio statement';
  const warnings = (preview.warnings || []).length
    ? `<div class="warning-list">${preview.warnings.map((w) => `<div class="warning-item">${icon('alert', 14)}<span>${esc(w)}</span></div>`).join('')}</div>`
    : '';
  return `<section class="card import-file-card">
    <div class="import-file-head">
      <span class="import-file-icon">${icon('file', 22)}</span>
      <div class="import-file-info">
        <strong>${esc(preview.filename)}</strong>
        <span>${kindLabel} · ${preview.pages} ${preview.pages === 1 ? 'page' : 'pages'} · ${_nf('en-IE').format(preview.char_count)} characters extracted</span>
      </div>
      <span class="badge badge-neutral">${preview.kind === 'bank' ? `${preview.transactions.length} ${preview.transactions.length === 1 ? 'row' : 'rows'} found` : `${preview.positions.length} ${preview.positions.length === 1 ? 'position' : 'positions'} found`}</span>
    </div>
    ${warnings}
    <details class="raw-text-details">
      <summary>${icon('file', 14)} Show extracted text</summary>
      <pre>${esc(preview.text_preview || '(no text extracted)')}</pre>
    </details>
  </section>`;
}

function bankPreviewHtml(preview) {
  const accounts = state.cash?.accounts || [];
  const selectedAccount = state.imp.accountId && accounts.some((a) => String(a.id) === String(state.imp.accountId))
    ? state.imp.accountId
    : accounts[0]?.id;
  const rows = preview.transactions.map((t, i) => `<tr data-idx="${i}">
      <td class="check-cell"><input type="checkbox" data-field="include" ${t.include ? 'checked' : ''} aria-label="Include row ${i + 1}"></td>
      <td><input type="date" data-field="date" value="${esc(t.date || '')}" aria-label="Date for row ${i + 1}"></td>
      <td class="desc-cell">
        <input type="text" data-field="description" value="${esc(t.description || '')}" placeholder="Description" aria-label="Description for row ${i + 1}">
        ${t.confidence && t.confidence !== 'high' ? `<span class="conf-flag conf-${esc(t.confidence)}">${icon('alert', 11)} ${t.confidence === 'manual' ? 'Added by hand' : 'Check this row'}</span>` : ''}
      </td>
      <td><input type="text" data-field="payee" value="${esc(t.payee || '')}" placeholder="Payee" aria-label="Payee for row ${i + 1}"></td>
      <td><select data-field="category" aria-label="Category for row ${i + 1}">${allCategoriesHtml(t.category)}</select></td>
      <td><select data-field="kind" aria-label="Type for row ${i + 1}"><option value="expense" ${t.kind === 'expense' ? 'selected' : ''}>Expense</option><option value="income" ${t.kind === 'income' ? 'selected' : ''}>Income</option></select></td>
      <td class="num amount-cell"><input type="number" step="0.01" min="0" data-field="amount" value="${esc(t.amount)}" aria-label="Amount in EUR for row ${i + 1}"></td>
      <td class="actions-cell"><button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-remove-bank="${i}" aria-label="Remove row ${i + 1}" title="Remove row">${icon('trash', 14)}</button></td>
    </tr>`).join('');

  const accountControl = accounts.length
    ? `<label class="inline-field"><span>Save into account</span><select id="bank-account-select" aria-label="Account for imported transactions">
        ${accounts.map((a) => `<option value="${a.id}" ${String(a.id) === String(selectedAccount) ? 'selected' : ''}>${esc(a.name)} · ${esc(ACCOUNT_KINDS[a.kind] || a.kind)}</option>`).join('')}
      </select></label>`
    : `<div class="inline-warning">${icon('alert', 15)}<span>You need an account before saving transactions.</span><button type="button" class="btn btn-secondary btn-sm" id="import-add-account">${icon('plus', 14)} Add account</button><a href="#/cash" class="text-link">Open Cash flow</a></div>`;

  return `<section class="card import-review-card">
    <div class="card-head import-review-head">
      <div>
        <div class="card-kicker">${icon('list', 15)} Review &amp; edit</div>
        <h2 class="card-title">Parsed transactions</h2>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" id="bank-add-row">${icon('plus', 14)} Add row</button>
    </div>
    <div class="import-account-row">${accountControl}</div>
    ${preview.transactions.length === 0
      ? `<div class="empty-inline table-empty">No transactions were recognized. Add rows manually with “Add row”, or discard this preview and try another PDF.</div>`
      : `<div class="table-wrap import-table-wrap">
      <table class="data-table import-table" id="bank-preview-table">
        <thead><tr>
          <th class="check-cell"><input type="checkbox" id="bank-select-all" aria-label="Select all transactions" title="Select all"></th>
          <th>Date</th><th>Description</th><th>Payee</th><th>Category</th><th>Type</th><th class="num">Amount (EUR)</th><th class="actions-col"><span class="sr-only">Remove</span></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`}
    <div class="import-commit-bar">
      <div class="import-summary" id="bank-summary"></div>
      <div class="import-commit-actions">
        <button type="button" class="btn btn-secondary" id="bank-discard">${icon('x', 15)} Discard preview</button>
        <button type="button" class="btn btn-primary" id="bank-save-btn">${icon('check', 16)} Save transactions</button>
      </div>
    </div>
    <div class="form-error import-commit-error" id="import-commit-error" hidden></div>
    <p class="table-note">${icon('info', 14)} Rows are saved with the source “PDF”. Category, type, and amount can still be edited later in Cash flow.</p>
  </section>`;
}

function portfolioPreviewHtml(preview) {
  const rows = preview.positions.map((p, i) => {
    const identifier = p.isin || p.wkn || p.key || '';
    const flag = p.confidence && p.confidence !== 'high'
      ? `<span class="conf-flag conf-${esc(p.confidence)}">${icon('alert', 11)} ${esc(p.note || 'Check this row')}</span>`
      : `<span class="conf-flag conf-ok">${icon('check', 11)} Matched from PDF</span>`;
    return `<tr data-idx="${i}">
      <td class="check-cell"><input type="checkbox" data-field="include" ${p.include ? 'checked' : ''} aria-label="Include position ${i + 1}"></td>
      <td class="security-edit-cell">
        <div class="security-edit-name">${esc(p.name || 'Name is resolved from the identifier when you save')}</div>
        <input type="text" data-field="identifier" value="${esc(identifier)}" placeholder="ISIN or WKN" spellcheck="false" aria-label="ISIN or WKN for position ${i + 1}">
        ${flag}
      </td>
      <td><input type="number" step="any" min="0.000001" data-field="quantity" value="${esc(p.quantity)}" aria-label="Quantity for position ${i + 1}"></td>
      <td><input type="number" step="any" min="0" data-field="buy_price" value="${p.buy_price != null ? esc(p.buy_price) : ''}" placeholder="Required" aria-label="Buy price in EUR for position ${i + 1}"></td>
      <td><input type="date" data-field="buy_date" max="${todayISO()}" value="${esc(p.buy_date || '')}" aria-label="Buy date for position ${i + 1}"></td>
      <td class="actions-cell"><button type="button" class="icon-btn icon-btn-sm icon-btn-danger" data-remove-position="${i}" aria-label="Remove position ${i + 1}" title="Remove row">${icon('trash', 14)}</button></td>
    </tr>`;
  }).join('');

  const portfolios = (state.impPortfolios || state.portfolio?.portfolios || []).filter((p) => isDepotKind(p.kind));
  const selectedPortfolio = String(state.imp.portfolioId || state.portfolio?.portfolio_id || state.portfolioId || portfolios[0]?.id || '');
  const portfolioControl = portfolios.length
    ? `<label class="inline-field"><span>Save into portfolio</span><select id="portfolio-target-select" aria-label="Portfolio for imported positions">
        ${portfolios.map((p) => `<option value="${p.id}" ${String(p.id) === selectedPortfolio ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
      </select></label>`
    : '';
  return `<section class="card import-review-card">
    <div class="card-head import-review-head">
      <div>
        <div class="card-kicker">${icon('layers', 15)} Review &amp; edit</div>
        <h2 class="card-title">Parsed positions</h2>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" id="portfolio-add-row">${icon('plus', 14)} Add position</button>
    </div>
    ${portfolioControl ? `<div class="import-account-row">${portfolioControl}</div>` : ''}
    ${preview.positions.length === 0
      ? `<div class="empty-inline table-empty">No positions were recognized. Add rows manually with “Add position”, or discard this preview and try another PDF.</div>`
      : `<div class="table-wrap import-table-wrap">
      <table class="data-table import-table" id="portfolio-preview-table">
        <thead><tr>
          <th class="check-cell"><input type="checkbox" id="portfolio-select-all" aria-label="Select all positions" title="Select all"></th>
          <th>Security &amp; identifier</th><th class="num">Quantity</th><th class="num">Buy price (EUR)</th><th>Buy date</th><th class="actions-col"><span class="sr-only">Remove</span></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`}
    <div class="import-commit-bar">
      <div class="import-summary" id="portfolio-summary"></div>
      <div class="import-commit-actions">
        <button type="button" class="btn btn-secondary" id="portfolio-discard">${icon('x', 15)} Discard preview</button>
        <button type="button" class="btn btn-primary" id="portfolio-save-btn">${icon('check', 16)} Save positions</button>
      </div>
    </div>
    <div class="form-error import-commit-error" id="import-commit-error" hidden></div>
    <p class="table-note">${icon('info', 14)} Buy prices are in EUR. Identifiers are confirmed with the security database on save; positions already in your portfolio are merged using a weighted average buy price.</p>
  </section>`;
}

function importPreviewAreaHtml() {
  const imp = state.imp;
  if (imp.loading) {
    return `<div class="card import-preview-loading">
      ${skeletonBlock('64px', '12px')}
      <div class="preview-loading-text">${icon('sparkles', 16)} Reading your PDF and preparing the review table…</div>
      ${skeletonBlock('250px', '14px')}
    </div>`;
  }
  const parts = [];
  if (imp.committed) parts.push(importSuccessCardHtml());
  if (imp.preview) {
    const p = imp.preview;
    parts.push(previewMetaHtml(p));
    parts.push(p.kind === 'bank' ? bankPreviewHtml(p) : portfolioPreviewHtml(p));
  }
  if (!parts.length) return importHowCardHtml();
  return parts.join('');
}

// ---------------------------------------------------------------------------
// Bank preview editing
// ---------------------------------------------------------------------------

function collectBankDom() {
  const p = state.imp.preview;
  if (!p || p.kind !== 'bank') return;
  $$('#bank-preview-table tbody tr[data-idx]').forEach((row) => {
    const idx = Number(row.dataset.idx);
    const t = p.transactions[idx];
    if (!t) return;
    const field = (name) => row.querySelector(`[data-field="${name}"]`);
    t.include = Boolean(field('include')?.checked);
    t.date = field('date')?.value || '';
    t.description = field('description')?.value.trim() || '';
    t.payee = field('payee')?.value.trim() || '';
    t.category = field('category')?.value || 'Other Expense';
    t.kind = field('kind')?.value || 'expense';
    const raw = field('amount')?.value ?? '';
    t.amount = raw === '' ? 0 : Number(raw);
  });
}

function showImportCommitError(message) {
  const el = $('#import-commit-error');
  if (!el) return;
  el.hidden = false;
  el.innerHTML = `${icon('alert', 15)}<span>${esc(message)}</span>`;
}

function updateBankSummary() {
  collectBankDom();
  const p = state.imp.preview;
  if (!p) return;
  const rows = p.transactions.filter((t) => t.include);
  const income = rows.filter((t) => t.kind === 'income').reduce((s, t) => s + (Number.isFinite(Number(t.amount)) ? Number(t.amount) : 0), 0);
  const expense = rows.filter((t) => t.kind === 'expense').reduce((s, t) => s + (Number.isFinite(Number(t.amount)) ? Number(t.amount) : 0), 0);
  const summary = $('#bank-summary');
  if (summary) {
    summary.innerHTML = `<div class="summary-pills">
        <span class="summary-pill"><span class="muted">Selected</span> <strong>${rows.length} of ${p.transactions.length}</strong></span>
        <span class="summary-pill"><span class="pos">+${fmtMoney(income)}</span> <span class="muted">income</span></span>
        <span class="summary-pill"><span class="neg">−${fmtMoney(expense)}</span> <span class="muted">spending</span></span>
        <span class="summary-pill"><span class="muted">Net</span> <strong class="${tone(income - expense)}">${fmtSignedMoney(income - expense)}</strong></span>
      </div>`;
  }
  const accounts = state.cash?.accounts || [];
  const btn = $('#bank-save-btn');
  if (btn && !btn.dataset.loading) {
    btn.disabled = rows.length === 0 || accounts.length === 0;
    btn.innerHTML = `${icon('check', 16)} Save ${rows.length} ${rows.length === 1 ? 'transaction' : 'transactions'}`;
  }
  const selectAll = $('#bank-select-all');
  if (selectAll) {
    selectAll.checked = p.transactions.length > 0 && p.transactions.every((t) => t.include);
    selectAll.indeterminate = p.transactions.some((t) => t.include) && !selectAll.checked;
  }
}

async function commitBankImport(view, token) {
  collectBankDom();
  const preview = state.imp.preview;
  if (!preview || preview.kind !== 'bank') return;
  const errEl = $('#import-commit-error');
  if (errEl) errEl.hidden = true;
  const accounts = state.cash?.accounts || [];
  const accountId = Number($('#bank-account-select')?.value || 0);
  if (!accounts.length || !accountId) {
    showImportCommitError('Add an account and choose it before saving the transactions.');
    return;
  }
  const selected = preview.transactions.map((t, idx) => ({ t, idx })).filter(({ t }) => t.include);
  if (!selected.length) {
    showImportCommitError('Select at least one transaction to import.');
    return;
  }
  for (const { t, idx } of selected) {
    const rowNo = idx + 1;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(t.date)) return showImportCommitError(`Row ${rowNo}: enter a valid date.`);
    if (!t.description) return showImportCommitError(`Row ${rowNo}: enter a description.`);
    if (!Number.isFinite(Number(t.amount)) || Number(t.amount) <= 0) return showImportCommitError(`Row ${rowNo}: amount must be greater than zero.`);
    if (!['income', 'expense'].includes(t.kind)) return showImportCommitError(`Row ${rowNo}: choose Income or Expense.`);
    if (!ALL_CATEGORIES.includes(t.category)) return showImportCommitError(`Row ${rowNo}: choose a category from the list.`);
  }
  const btn = $('#bank-save-btn');
  if (btn) {
    btn.dataset.loading = '1';
    setButtonLoading(btn, true, `Saving ${selected.length}…`);
  }
  const payload = {
    filename: preview.filename,
    account_id: accountId,
    transactions: selected.map(({ t }) => ({
      date: t.date,
      description: t.description,
      payee: t.payee || '',
      category: t.category,
      kind: t.kind,
      amount: Number(t.amount),
      confidence: t.confidence || 'manual',
      include: true,
    })),
  };
  try {
    const res = await API.post('/api/import/bank/commit', payload);
    state.imp.committed = { kind: 'bank', count: res.imported ?? selected.length, filename: preview.filename };
    state.imp.preview = null;
    state.imp.file = null;
    state.imp.fileName = '';
    state.imp.error = null;
    state.imp.loading = false;
    invalidateData();
    toast(`${state.imp.committed.count} ${state.imp.committed.count === 1 ? 'transaction' : 'transactions'} imported.`, 'success');
    if (token === state.renderToken) refreshCurrentPage();
  } catch (err) {
    if (btn) {
      delete btn.dataset.loading;
      setButtonLoading(btn, false);
      updateBankSummary();
      const el = $('#import-commit-error');
      if (el) {
        el.hidden = false;
        el.innerHTML = `${icon('alert', 15)}<span>${esc(err.message || 'The import failed.')}</span>`;
      }
    } else {
      toast(err.message || 'The import failed.', 'error');
    }
  }
}

// ---------------------------------------------------------------------------
// Portfolio preview editing
// ---------------------------------------------------------------------------

function collectPortfolioDom() {
  const p = state.imp.preview;
  if (!p || p.kind !== 'portfolio') return;
  $$('#portfolio-preview-table tbody tr[data-idx]').forEach((row) => {
    const idx = Number(row.dataset.idx);
    const pos = p.positions[idx];
    if (!pos) return;
    const field = (name) => row.querySelector(`[data-field="${name}"]`);
    pos.include = Boolean(field('include')?.checked);
    const rawId = (field('identifier')?.value || '').trim().toUpperCase();
    const looksIsin = /^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(rawId);
    if (looksIsin) {
      pos.isin = rawId;
      pos.key = rawId;
    } else {
      pos.isin = null;
      pos.wkn = rawId || null;
      pos.key = rawId;
    }
    const qtyRaw = field('quantity')?.value ?? '';
    pos.quantity = qtyRaw === '' ? 0 : Number(qtyRaw);
    const priceRaw = field('buy_price')?.value ?? '';
    pos.buy_price = priceRaw === '' ? null : Number(priceRaw);
    pos.buy_date = field('buy_date')?.value || null;
  });
}

function updatePortfolioSummary() {
  collectPortfolioDom();
  const p = state.imp.preview;
  if (!p) return;
  const rows = p.positions.filter((x) => x.include);
  const summary = $('#portfolio-summary');
  if (summary) {
    summary.innerHTML = `<div class="summary-pills">
      <span class="summary-pill"><span class="muted">Selected</span> <strong>${rows.length} of ${p.positions.length}</strong></span>
      <span class="summary-pill"><span class="muted">New or merged</span> <strong>${rows.length} ${rows.length === 1 ? 'position' : 'positions'}</strong></span>
    </div>`;
  }
  const btn = $('#portfolio-save-btn');
  if (btn && !btn.dataset.loading) {
    btn.disabled = rows.length === 0;
    btn.innerHTML = `${icon('check', 16)} Save ${rows.length} ${rows.length === 1 ? 'position' : 'positions'}`;
  }
  const selectAll = $('#portfolio-select-all');
  if (selectAll) {
    selectAll.checked = p.positions.length > 0 && p.positions.every((x) => x.include);
    selectAll.indeterminate = p.positions.some((x) => x.include) && !selectAll.checked;
  }
}

async function commitPortfolioImport(token) {
  collectPortfolioDom();
  const preview = state.imp.preview;
  if (!preview || preview.kind !== 'portfolio') return;
  const errEl = $('#import-commit-error');
  if (errEl) errEl.hidden = true;
  const selected = preview.positions.map((p, idx) => ({ p, idx })).filter(({ p }) => p.include);
  if (!selected.length) {
    showImportCommitError('Select at least one position to import.');
    return;
  }
  for (const { p, idx } of selected) {
    const rowNo = idx + 1;
    const id = (p.isin || p.wkn || p.key || '').trim();
    if (!id) return showImportCommitError(`Row ${rowNo}: enter an ISIN or WKN.`);
    if (!Number.isFinite(Number(p.quantity)) || Number(p.quantity) <= 0) return showImportCommitError(`Row ${rowNo}: quantity must be greater than zero.`);
    if (p.buy_price == null || !Number.isFinite(Number(p.buy_price)) || Number(p.buy_price) < 0) return showImportCommitError(`Row ${rowNo}: enter a buy price of zero or more.`);
    if (p.buy_date && !/^\d{4}-\d{2}-\d{2}$/.test(p.buy_date)) return showImportCommitError(`Row ${rowNo}: enter a valid buy date or leave it empty.`);
  }
  const btn = $('#portfolio-save-btn');
  if (btn) {
    btn.dataset.loading = '1';
    setButtonLoading(btn, true, `Saving ${selected.length}…`);
  }
  const payload = {
    filename: preview.filename,
    portfolio_id: Number($('#portfolio-target-select')?.value || state.imp.portfolioId || state.portfolioId || 0) || undefined,
    positions: selected.map(({ p }) => ({
      key: (p.isin || p.wkn || p.key || '').trim(),
      isin: p.isin || null,
      wkn: p.wkn || null,
      name: p.name || '',
      quantity: Number(p.quantity),
      buy_price: Number(p.buy_price),
      buy_date: p.buy_date || null,
      confidence: p.confidence || 'manual',
      include: true,
      note: p.note || null,
    })),
  };
  try {
    const res = await API.post('/api/import/portfolio/commit', payload);
    state.imp.committed = { kind: 'portfolio', count: res.imported ?? selected.length, filename: preview.filename };
    state.imp.preview = null;
    state.imp.file = null;
    state.imp.fileName = '';
    state.imp.error = null;
    state.imp.loading = false;
    invalidateData();
    toast(`${state.imp.committed.count} ${state.imp.committed.count === 1 ? 'position' : 'positions'} imported.`, 'success');
    if (token === state.renderToken) refreshCurrentPage();
  } catch (err) {
    if (btn) {
      delete btn.dataset.loading;
      setButtonLoading(btn, false);
      updatePortfolioSummary();
      const el = $('#import-commit-error');
      if (el) {
        el.hidden = false;
        el.innerHTML = `${icon('alert', 15)}<span>${esc(err.message || 'The import failed.')}</span>`;
      }
    } else {
      toast(err.message || 'The import failed.', 'error');
    }
  }
}

// ---------------------------------------------------------------------------
// Import page
// ---------------------------------------------------------------------------

function mountImportPage(view, token) {
  const renderUpload = () => {
    if (token !== state.renderToken) return;
    const card = $('#import-upload-card', view);
    if (card) card.innerHTML = importUploadCardHtml();
    bindUpload();
  };

  const renderPreview = () => {
    if (token !== state.renderToken) return;
    const area = $('#import-preview-area', view);
    if (!area) return;
    area.innerHTML = importPreviewAreaHtml();
    bindPreview();
  };

  const handleFile = async (file) => {
    if (!file) return;
    const imp = state.imp;
    const isPdf = /\.pdf$/i.test(file.name) || file.type === 'application/pdf';
    const isImage = /\.(png|jpe?g|webp|bmp)$/i.test(file.name) || /^image\/(png|jpeg|webp|bmp)$/i.test(file.type || '');
    if (!isPdf && !isImage) {
      imp.error = 'Only PDF files and screenshots (PNG, JPG, WebP, BMP) are supported.';
      state.imp.preview = null;
      state.imp.committed = null;
      renderUpload();
      renderPreview();
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      imp.error = 'This file is larger than 12 MB. Split the statement into smaller files.';
      state.imp.preview = null;
      state.imp.committed = null;
      renderUpload();
      renderPreview();
      return;
    }
    state.imp.loading = true;
    state.imp.preview = null;
    state.imp.error = null;
    state.imp.committed = null;
    state.imp.file = file;
    state.imp.fileName = file.name;
    renderUpload();
    renderPreview();
    const form = new FormData();
    form.append('kind', state.imp.kind);
    form.append('file', file, file.name);
    try {
      const data = await API.upload('/api/import/pdf', form);
      state.imp.preview = data;
      state.imp.loading = false;
      state.imp.error = null;
      state.imp.file = null;
      state.imp.fileName = data.filename || file.name;
      state.imp.accountId = state.imp.accountId || state.cash?.accounts?.[0]?.id || null;
      if (data.kind === 'portfolio') state.imp.portfolioId = state.imp.portfolioId || state.portfolio?.portfolio_id || state.portfolioId || state.impPortfolios?.[0]?.id || null;
    } catch (err) {
      state.imp.loading = false;
      state.imp.preview = null;
      state.imp.file = null;
      state.imp.error = err.message || 'The PDF could not be analysed.';
    }
    renderUpload();
    renderPreview();
  };

  function bindUpload() {
    const dz = $('#import-dropzone', view);
    const input = $('#import-file-input', view);
    if (!dz || !input) return;
    dz.addEventListener('click', (e) => {
      // Ignore the synthetic click that bubbles back from the hidden input.
      if (e.target === input) return;
      input.click();
    });
    dz.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        input.click();
      }
    });
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      input.value = '';
      if (file) void handleFile(file);
    });
    ['dragenter', 'dragover'].forEach((evt) => {
      dz.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dz.classList.add('dragging');
      });
    });
    ['dragleave', 'drop'].forEach((evt) => {
      dz.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dz.classList.remove('dragging');
      });
    });
    dz.addEventListener('drop', (e) => {
      const file = e.dataTransfer?.files?.[0];
      if (file) void handleFile(file);
    });
  }

  // Paste a screenshot from the clipboard (Ctrl+V).
  const onPaste = (e) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imageItem = items.find((it) => it.kind === 'file' && it.type.startsWith('image/'));
    if (!imageItem) return;
    const blob = imageItem.getAsFile();
    if (!blob) return;
    e.preventDefault();
    const ext = (blob.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
    const named = new File([blob], `screenshot-${Date.now()}.${ext}`, { type: blob.type });
    void handleFile(named);
  };
  if (view._stonxImportPaste) view.removeEventListener('paste', view._stonxImportPaste);
  view._stonxImportPaste = onPaste;
  view.addEventListener('paste', onPaste);

  function discardPreview() {
    confirmDialog({
      title: 'Discard preview?',
      message: 'Your edits in the preview table will be lost. Nothing has been saved to your workspace yet.',
      confirmLabel: 'Discard preview',
      danger: true,
      onConfirm: async () => {
        state.imp.preview = null;
        state.imp.file = null;
        state.imp.fileName = '';
        state.imp.error = null;
        state.imp.committed = null;
        state.imp.loading = false;
        renderUpload();
        renderPreview();
      },
    });
  }

  function bindBankPreview() {
    const table = $('#bank-preview-table', view);
    table?.addEventListener('input', (e) => {
      if (e.target.matches('[data-field]')) updateBankSummary();
    });
    table?.addEventListener('change', (e) => {
      if (e.target.matches('[data-field]')) updateBankSummary();
    });
    $('#bank-select-all', view)?.addEventListener('change', (e) => {
      const checked = e.target.checked;
      $$('#bank-preview-table tbody input[data-field="include"]', view).forEach((box) => { box.checked = checked; });
      updateBankSummary();
    });
    $('#bank-add-row', view)?.addEventListener('click', () => {
      collectBankDom();
      state.imp.preview.transactions.push({
        date: todayISO(),
        description: '',
        payee: '',
        category: 'Other Expense',
        kind: 'expense',
        amount: 0,
        confidence: 'manual',
        include: true,
      });
      renderPreview();
    });
    $('#bank-preview-table', view)?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove-bank]');
      if (!btn) return;
      collectBankDom();
      state.imp.preview.transactions.splice(Number(btn.dataset.removeBank), 1);
      renderPreview();
    });
    $('#bank-account-select', view)?.addEventListener('change', (e) => {
      state.imp.accountId = Number(e.target.value);
      updateBankSummary();
    });
    $('#import-add-account', view)?.addEventListener('click', () => {
      openAccountModal({
        onSaved: () => {
          invalidateData();
          refreshCurrentPage();
        },
      });
    });
    $('#bank-discard', view)?.addEventListener('click', discardPreview);
    $('#bank-save-btn', view)?.addEventListener('click', () => void commitBankImport(view, token));
    updateBankSummary();
  }

  function bindPortfolioPreview() {
    const table = $('#portfolio-preview-table', view);
    table?.addEventListener('input', (e) => {
      if (e.target.matches('[data-field]')) updatePortfolioSummary();
    });
    table?.addEventListener('change', (e) => {
      if (e.target.matches('[data-field]')) updatePortfolioSummary();
    });
    $('#portfolio-select-all', view)?.addEventListener('change', (e) => {
      const checked = e.target.checked;
      $$('#portfolio-preview-table tbody input[data-field="include"]', view).forEach((box) => { box.checked = checked; });
      updatePortfolioSummary();
    });
    $('#portfolio-add-row', view)?.addEventListener('click', () => {
      collectPortfolioDom();
      state.imp.preview.positions.push({
        key: '',
        isin: null,
        wkn: null,
        name: '',
        quantity: 1,
        buy_price: null,
        buy_date: null,
        confidence: 'manual',
        include: true,
        note: 'Added by hand — enter ISIN or WKN and buy price',
      });
      renderPreview();
    });
    table?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove-position]');
      if (!btn) return;
      collectPortfolioDom();
      state.imp.preview.positions.splice(Number(btn.dataset.removePosition), 1);
      renderPreview();
    });
    $('#portfolio-discard', view)?.addEventListener('click', discardPreview);
    $('#portfolio-save-btn', view)?.addEventListener('click', () => void commitPortfolioImport(token));
    updatePortfolioSummary();
  }

  function bindPreview() {
    const another = $('#import-another', view);
    if (another) {
      another.addEventListener('click', () => {
        const dz = $('#import-dropzone', view);
        if (dz) dz.click();
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
    if (state.imp.preview?.kind === 'bank') bindBankPreview();
    if (state.imp.preview?.kind === 'portfolio') bindPortfolioPreview();
  }

  $$('[data-import-kind]', view).forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.importKind;
      if (kind === state.imp.kind) return;
      state.imp = { kind, file: null, loading: false, preview: null, error: null, committed: null, fileName: '' };
      const q = state.route.query?.kind;
      if ((q === 'bank' || q === 'portfolio') && q !== kind) {
        window.location.hash = `#/import?kind=${kind}`;
      } else {
        refreshCurrentPage();
      }
    });
  });

  renderUpload();
  renderPreview();
}

async function renderImportPage(view, query, token) {
  const qKind = query?.kind;
  if ((qKind === 'bank' || qKind === 'portfolio') && qKind !== state.imp.kind) {
    state.imp = { kind: qKind, file: null, loading: false, preview: null, error: null, committed: null, fileName: '' };
  }
  view.innerHTML = `<div class="page-enter">
    ${pageHead({
      eyebrow: 'Import',
      title: 'Turn statements into',
      titleAccent: 'live data.',
      subtitle: 'Upload a bank or portfolio PDF, or a screenshot. Stonx reads the text (OCR for images), suggests transactions or positions, and waits for your review before saving anything.',
    })}
    ${importKindTabsHtml()}
    <div class="card import-upload-card" id="import-upload-card">${importUploadCardHtml()}</div>
    <div id="import-preview-area">${importPreviewAreaHtml()}</div>
  </div>`;

  if (state.imp.kind === 'bank') {
    // Accounts are needed for the "Save into account" selector.
    await ensureCash().catch(() => null);
    if (token !== state.renderToken) return;
  }
  // Portfolios are needed for the "Save into portfolio" selector.
  await API.get('/api/portfolios').then((list) => { state.impPortfolios = Array.isArray(list) ? list : []; }).catch(() => null);
  if (token !== state.renderToken) return;
  mountImportPage(view, token);
}
/* ==========================================================================
   Stonx frontend — Raspberry Pi guide and Settings page
   ========================================================================== */

function codeBlock(code, label = 'Terminal') {
  return `<div class="code-block">
    <div class="code-head">
      <span class="code-lang">${icon('server', 13)} ${esc(label)}</span>
      <button type="button" class="copy-btn" data-copy="${esc(code)}" aria-label="Copy code">${icon('copy', 13)}<span>Copy</span></button>
    </div>
    <pre><code>${esc(code)}</code></pre>
  </div>`;
}

function guideStep(id, num, kicker, title, bodyHtml) {
  return `<section class="card guide-step" id="${id}">
    <div class="guide-step-head">
      <span class="guide-num">${num}</span>
      <div>
        <div class="card-kicker">${esc(kicker)}</div>
        <h2>${title}</h2>
      </div>
    </div>
    ${bodyHtml}
  </section>`;
}

function renderGuide(view) {
  const CMD_UPDATE_PI = `sudo apt update && sudo apt full-upgrade -y\nsudo apt install -y curl git`;
  const CMD_DOCKER = `curl -fsSL https://get.docker.com | sh\nsudo usermod -aG docker $USER`;
  const CMD_DOCKER_CHECK = `newgrp docker\ndocker --version\ndocker compose version\nsudo systemctl enable --now docker`;
  const CMD_TAILSCALE = `curl -fsSL https://tailscale.com/install.sh | sh\nsudo tailscale up`;
  const CMD_TAILSCALE_CHECK = `tailscale status\ntailscale ip -4`;
  const CMD_SCP = `# Run this on your computer, from the Stonx project folder:\nscp -r . pi@raspberrypi.local:~/stonx`;
  const CMD_CLONE = `# Alternative: clone your Git repository directly on the Pi\ncd ~\ngit clone <your-repo-url> stonx\ncd ~/stonx`;
  const CMD_ENV = `cd ~/stonx\ncp .env.example .env\nnano .env`;
  const ENV_FILE = `STONX_BIND_IP=100.64.0.10\nSTONX_PORT=2119\nTZ=Europe/Berlin`;
  const CMD_UP = `cd ~/stonx\ndocker compose up -d --build\ndocker compose ps\ndocker compose logs --tail=50`;
  const CMD_HEALTH = `curl http://$(tailscale ip -4):2119/api/health`;
  const CMD_OPERATE = `cd ~/stonx\ndocker compose ps\ndocker compose logs -f --tail=100\ndocker compose restart\ndocker compose down`;
  const CMD_BACKUP = `cd ~/stonx\ndocker run --rm -v stonx-data:/data -v "$PWD":/backup alpine sh -c 'tar czf /backup/stonx-backup.tar.gz -C /data .'`;
  const CMD_RESTORE = `cd ~/stonx\ndocker compose down\ndocker run --rm -v stonx-data:/data -v "$PWD":/backup alpine sh -c 'rm -rf /data/* && tar xzf /backup/stonx-backup.tar.gz -C /data'\ndocker compose up -d`;
  const CMD_QUICK = `# On the Raspberry Pi (Raspberry Pi OS 64-bit)\nsudo apt update && sudo apt install -y curl git\ncurl -fsSL https://get.docker.com | sh\nsudo usermod -aG docker $USER\ncurl -fsSL https://tailscale.com/install.sh | sh\nsudo tailscale up\n# Copy the Stonx folder to ~/stonx, then:\ncd ~/stonx && cp .env.example .env\nnano .env    # set STONX_BIND_IP to the output of: tailscale ip -4\ndocker compose up -d --build`;

  view.innerHTML = `<div class="page-enter guide-page">
    ${pageHead({
      eyebrow: 'Setup guide',
      title: 'Host Stonx on a',
      titleAccent: 'Raspberry Pi.',
      subtitle: 'A complete tutorial: Docker, Tailscale, and port 2119 — reachable privately from your phone or laptop, wherever you are.',
      actions: `<a class="btn btn-secondary" href="#/import">${icon('import', 16)} Import</a><a class="btn btn-secondary" href="#/settings">${icon('settings', 16)} Settings</a>`,
    })}

    <div class="guide-hero-badges">
      <span class="meta-pill">${icon('server', 14)} Raspberry Pi 4 / 5 (64-bit)</span>
      <span class="meta-pill">${icon('container', 14)} Docker Engine + Compose</span>
      <span class="meta-pill">${icon('wifi', 14)} Tailscale tailnet</span>
      <span class="meta-pill">${icon('lock', 14)} Private on port 2119</span>
    </div>

    <div class="guide-layout">
      <div class="guide-main">
        <section class="card guide-intro-card">
          <div class="guide-arch" aria-label="Architecture">
            <div class="arch-node"><span class="arch-icon" style="--c:#60a5fa">${icon('wifi', 18)}</span><div><strong>Phone / laptop</strong><small>Tailscale app connected</small></div></div>
            <span class="arch-arrow">${icon('arrowRight', 18)}</span>
            <div class="arch-node"><span class="arch-icon" style="--c:#2dd4bf">${icon('lock', 18)}</span><div><strong>Encrypted tailnet</strong><small>WireGuard tunnel</small></div></div>
            <span class="arch-arrow">${icon('arrowRight', 18)}</span>
            <div class="arch-node"><span class="arch-icon" style="--c:#8b5cf6">${icon('server', 18)}</span><div><strong>Raspberry Pi :2119</strong><small>Docker container · SQLite volume</small></div></div>
          </div>
          <p class="guide-intro-text">The Docker container listens on port <code>2119</code> inside the Pi. Compose publishes that port <strong>only on the Pi’s Tailscale IP</strong>, so Stonx is not reachable from your local network or the internet. Install Tailscale on every device you want to use, sign in to the same tailnet, and open <code>http://&lt;tailscale-ip&gt;:2119</code>. No domain, TLS certificate, or port forwarding is needed.</p>
          <div class="guide-callout">${icon('info', 15)} <span>Stonx has no login screen. Treat the tailnet as your authentication layer and never forward port 2119 on your router.</span></div>
        </section>

        ${guideStep('guide-step-1', 1, 'Prepare the Pi', 'Install Raspberry Pi OS (64-bit)', `
          <p>Use a Raspberry Pi 4 or 5 with at least 2 GB RAM (4 GB or more makes the first Rust build faster). A 16 GB microSD card or USB SSD is enough. Install <strong>Raspberry Pi OS Lite (64-bit)</strong> with Raspberry Pi Imager and set your hostname, user, Wi-Fi, and SSH in Imager’s settings before writing the card.</p>
          <ul class="guide-list">
            <li>Boot the Pi, wait a minute, then connect from your computer: <code>ssh pi@raspberrypi.local</code></li>
            <li>Update the system and install two small tools:</li>
          </ul>
          ${codeBlock(CMD_UPDATE_PI, 'On the Raspberry Pi')}
          <p class="guide-note">${icon('info', 14)} If <code>raspberrypi.local</code> does not resolve, use the Pi’s LAN IP address from your router’s device list.</p>
        `)}

        ${guideStep('guide-step-2', 2, 'Containers', 'Install Docker Engine and the Compose plugin', `
          <p>The official Docker convenience script installs Docker Engine, the <code>docker compose</code> plugin, and the systemd service on Raspberry Pi OS (64-bit).</p>
          ${codeBlock(CMD_DOCKER, 'On the Raspberry Pi')}
          <p>Log out and back in (or run <code>newgrp docker</code>) so your user can talk to the Docker daemon without <code>sudo</code>. Then verify:</p>
          ${codeBlock(CMD_DOCKER_CHECK, 'Verify Docker')}
          <p class="guide-note">${icon('info', 14)} Use <code>docker compose</code> (with a space), not the older <code>docker-compose</code>.</p>
        `)}

        ${guideStep('guide-step-3', 3, 'Private network', 'Install and join Tailscale', `
          <p>Tailscale gives your Pi and your devices a private encrypted network (a “tailnet”) with stable <code>100.x.y.z</code> addresses and MagicDNS names.</p>
          ${codeBlock(CMD_TAILSCALE, 'On the Raspberry Pi')}
          <p><code>sudo tailscale up</code> prints a sign-in URL. Open it in a browser on any device, sign in, and approve the Pi. Then install the Tailscale app on your phone and laptop and sign in with the same account. Back on the Pi:</p>
          ${codeBlock(CMD_TAILSCALE_CHECK, 'Note the Pi’s tailnet address')}
          <ul class="guide-list">
            <li><code>tailscale ip -4</code> prints something like <code>100.64.0.10</code> — use it in the next step.</li>
            <li>Optionally enable <strong>MagicDNS</strong> in the Tailscale admin console. Then <code>http://raspberrypi:2119</code> (or <code>http://raspberrypi.&lt;your-tailnet&gt;.ts.net:2119</code>) works too.</li>
            <li>Tailscale IPs are normally stable. If you ever re-register the Pi, update <code>STONX_BIND_IP</code> in <code>.env</code> and recreate the container.</li>
          </ul>
        `)}

        ${guideStep('guide-step-4', 4, 'Get the app', 'Copy the Stonx project to the Pi', `
          <p>From your computer, open a terminal in the Stonx project folder (the one that contains <code>Dockerfile</code> and <code>docker-compose.yml</code>) and copy the folder to the Pi:</p>
          ${codeBlock(CMD_SCP, 'On your computer')}
          ${codeBlock(CMD_CLONE, 'Or with Git')}
          <p>On the Pi, confirm the files are there:</p>
          ${codeBlock(`cd ~/stonx\nls -1`, 'On the Raspberry Pi')}
          <p>You should see <code>Dockerfile</code>, <code>docker-compose.yml</code>, <code>.env.example</code>, <code>src/</code>, and <code>static/</code>.</p>
        `)}

        ${guideStep('guide-step-5', 5, 'Configuration', 'Set the Tailscale IP and port in .env', `
          <p>Create your environment file and open it in the nano editor:</p>
          ${codeBlock(CMD_ENV, 'On the Raspberry Pi')}
          <p>Set <code>STONX_BIND_IP</code> to the address from <code>tailscale ip -4</code>. It must look like this:</p>
          ${codeBlock(ENV_FILE, '.env')}
          <ul class="guide-list">
            <li><code>STONX_BIND_IP</code> — the host interface Docker publishes port 2119 on. Setting the Tailscale IP keeps Stonx private to your tailnet.</li>
            <li><code>STONX_PORT</code> — the host port. Keep <code>2119</code> so the address is exactly <code>http://&lt;tailscale-ip&gt;:2119</code>.</li>
            <li><code>TZ</code> — timezone for “this month” summaries and demo dates. The default is <code>Europe/Berlin</code>; use your own IANA timezone if needed.</li>
            <li>In nano: save with <code>Ctrl+O</code>, press <code>Enter</code>, then exit with <code>Ctrl+X</code>.</li>
          </ul>
          <div class="guide-callout warn">${icon('alert', 15)} <span>Setting <code>STONX_BIND_IP=0.0.0.0</code> exposes Stonx on every network interface, including your LAN. Only do that on a network you trust, since there is no password.</span></div>
        `)}

        ${guideStep('guide-step-6', 6, 'Launch', 'Build and start the container', `
          <p>Run Compose from <code>~/stonx</code>. The first build compiles the Rust backend inside the container and can take 10–25 minutes on a Raspberry Pi 4/5; later builds reuse cached layers.</p>
          ${codeBlock(CMD_UP, 'On the Raspberry Pi')}
          <ul class="guide-list">
            <li><code>docker compose ps</code> should show the <code>stonx</code> service as <code>running</code>.</li>
            <li>When the log prints <code>Stonx … is running at http://0.0.0.0:2119</code>, the app is ready.</li>
            <li>Quit the live log view with <code>Ctrl+C</code>; the container keeps running in the background.</li>
          </ul>
          <p>Check the API from the Pi itself:</p>
          ${codeBlock(CMD_HEALTH, 'Health check')}
          <p>Expected output: <code>{"status":"ok","app":"Stonx",…}</code>.</p>
        `)}

        ${guideStep('guide-step-7', 7, 'Open Stonx', 'Open the site from your phone or laptop', `
          <p>Make sure Tailscale is connected on the device you are using, then open:</p>
          <div class="guide-url-box"><span class="guide-url-label">Browser URL</span><code>http://&lt;tailscale-ip&gt;:2119</code><span class="muted">e.g. http://100.64.0.10:2119</span></div>
          <ul class="guide-list">
            <li>The first launch seeds a demo portfolio, watchlist, bank accounts, and four months of cash flow so every page has data.</li>
            <li>Go to <a href="#/settings" class="text-link">Settings</a> → <strong>Clear all data</strong> when you want an empty workspace for your own portfolio and accounts.</li>
            <li>On a phone, use the browser menu “Add to Home Screen” for an app-like shortcut. Plain <code>http://</code> is fine because Tailscale encrypts the connection end to end.</li>
            <li>Only devices signed in to your tailnet can reach port 2119 when <code>STONX_BIND_IP</code> is the Tailscale IP.</li>
          </ul>
        `)}

        ${guideStep('guide-step-8', 8, 'Operations', 'Updates, backups, and restarts', `
          <div class="guide-subhead">${icon('refresh', 15)} Everyday commands</div>
          ${codeBlock(CMD_OPERATE, 'On the Raspberry Pi')}
          <div class="guide-subhead">${icon('download', 15)} Back up your data</div>
          <p>Your workspace lives in the Docker volume <code>stonx-data</code> at <code>/data/stonx.db</code> (SQLite). Rebuilding or recreating the container keeps the volume. To make a portable backup archive in <code>~/stonx</code>:</p>
          ${codeBlock(CMD_BACKUP, 'Backup')}
          <div class="guide-subhead">${icon('import', 15)} Restore a backup</div>
          ${codeBlock(CMD_RESTORE, 'Restore')}
          <div class="guide-subhead">${icon('server', 15)} Update Stonx</div>
          <ul class="guide-list">
            <li>Copy the new project files over <code>~/stonx</code> (or run <code>git pull</code> on the Pi).</li>
            <li>Rebuild and restart: <code>docker compose up -d --build</code>. Your data stays in the <code>stonx-data</code> volume.</li>
            <li>After a reboot, both Docker and Tailscale start automatically; <code>restart: unless-stopped</code> brings Stonx back up. Allow about 30 seconds, then reload the page.</li>
          </ul>
        `)}

        <section class="card guide-step" id="guide-troubleshooting">
          <div class="guide-step-head">
            <span class="guide-num warn">${icon('alert', 18)}</span>
            <div>
              <div class="card-kicker">Troubleshooting</div>
              <h2>If something does not work</h2>
            </div>
          </div>
          <div class="trouble-list">
            <details class="trouble-item">
              <summary>${icon('lock', 14)} “permission denied while trying to connect to the Docker daemon socket”</summary>
              <p>Your user is not in the <code>docker</code> group yet. Run <code>newgrp docker</code>, or log out of SSH and back in. As a quick test you can also prefix commands with <code>sudo</code>.</p>
            </details>
            <details class="trouble-item">
              <summary>${icon('wifi', 14)} The page will not open on my phone or laptop</summary>
              <ul>
                <li>Check that the Tailscale app is connected on that device and signed in to the same tailnet as the Pi (<code>tailscale status</code> on the Pi should list it).</li>
                <li>On the Pi, run <code>docker compose ps</code> and <code>curl http://$(tailscale ip -4):2119/api/health</code>.</li>
                <li>Make sure <code>STONX_BIND_IP</code> in <code>.env</code> exactly matches <code>tailscale ip -4</code>, then run <code>docker compose up -d</code> to apply it.</li>
                <li>If you enabled UFW, allow the tailnet interface: <code>sudo ufw allow in on tailscale0 to any port 2119 proto tcp</code>.</li>
                <li>Use <code>http://</code>, not <code>https://</code>, unless you configured your own TLS proxy.</li>
              </ul>
            </details>
            <details class="trouble-item">
              <summary>${icon('server', 14)} “address already in use” on port 2119</summary>
              <p>Another process is using the port. Find it with <code>sudo ss -ltnp | grep :2119</code>. Stop that service, or change <code>STONX_PORT</code> in <code>.env</code> (for example to <code>2120</code>), run <code>docker compose up -d</code>, and use <code>http://&lt;tailscale-ip&gt;:2120</code>.</p>
            </details>
            <details class="trouble-item">
              <summary>${icon('alert', 14)} The Docker build is very slow or gets killed</summary>
              <p>Compiling Rust on a Pi needs RAM. Close other services, use a Pi 4/5 with 4 GB or more, and add swap space (for example via <code>sudo raspi-config</code> → Performance → Advanced Options → Swap Size). Then run <code>docker compose up -d --build</code> again; Docker resumes from cached layers. Later starts do not rebuild.</p>
            </details>
            <details class="trouble-item">
              <summary>${icon('backtest', 14)} Prices or searches fail, or a holding shows “Unavailable”</summary>
              <p>Stonx combines free public sources: Onvista for search, OpenFIGI for listings, Yahoo Finance for quotes, history, and shareholder data, justETF for ETF holdings and country/sector weights, extraETF for fund asset mix, bond stats, and yearly returns, and Frankfurter for ECB FX rates. Those services can rate-limit or briefly be unreachable. Quotes are cached for 5 minutes, history for 30 minutes, and fund/shareholder data for 24 hours; cached prices show a <strong>cached</strong> badge. Check <code>docker compose logs --tail=100</code> and try again later. Make sure the Pi has internet access.</p>
            </details>
            <details class="trouble-item">
              <summary>${icon('file', 14)} Import says no text was found</summary>
              <p>Stonx reads selectable text from PDFs and uses OCR for screenshots (PNG, JPG, WebP). Scanned image PDFs are not converted automatically: upload a screenshot of the PDF page instead. Remove any password protection first. You can download the sample PDFs on the <a href="#/import" class="text-link">import page</a> to verify the flow.</p>
            </details>
          </div>
        </section>

        <section class="card guide-security-card">
          <div class="card-kicker">${icon('shieldCheck', 15)} Security notes</div>
          <h2>Keep it private</h2>
          <ul class="guide-list">
            <li><strong>No login by design.</strong> Stonx is a single-user local app. Its protection is the tailnet, not a password.</li>
            <li><strong>Never port-forward 2119</strong> on your router and do not expose it through a public reverse proxy.</li>
            <li><strong>Bind to the Tailscale IP</strong> with <code>STONX_BIND_IP</code> so the container is not listening on your LAN.</li>
            <li><strong>Tailscale ACLs</strong> can limit which users or devices in your tailnet may reach <code>tag:stonx:2119</code>.</li>
            <li><strong>Back up the database</strong> before updates. Statements and portfolio data in <code>stonx.db</code> are sensitive.</li>
          </ul>
        </section>
      </div>

      <aside class="guide-aside">
        <div class="card guide-cheatsheet">
          <div class="card-kicker">${icon('sparkles', 15)} Quick start</div>
          <h2>Whole setup on one screen</h2>
          <p class="muted small">For a fresh Raspberry Pi already running Raspberry Pi OS Lite (64-bit). Replace <code>&lt;your-repo-url&gt;</code> if you clone with Git.</p>
          ${codeBlock(CMD_QUICK, 'Quick start script')}
          <div class="cheat-rows">
            <div class="cheat-row"><span>Host port</span><strong>2119</strong></div>
            <div class="cheat-row"><span>Container port</span><strong>2119</strong></div>
            <div class="cheat-row"><span>Database path</span><strong><code>/data/stonx.db</code></strong></div>
            <div class="cheat-row"><span>Docker volume</span><strong><code>stonx-data</code></strong></div>
            <div class="cheat-row"><span>App URL</span><strong><code>http://&lt;tailscale-ip&gt;:2119</code></strong></div>
            <div class="cheat-row"><span>Restart policy</span><strong><code>unless-stopped</code></strong></div>
          </div>
          <div class="guide-callout">${icon('lock', 15)} <span>Stonx binds to <code>0.0.0.0:2119</code> inside the container. Compose maps it to <code>${'${STONX_BIND_IP:-0.0.0.0}'}:${'${STONX_PORT:-2119}'}</code> on the host.</span></div>
        </div>
      </aside>
    </div>
  </div>`;

  bindCopyButtons(view);
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

function providerIcon(name) {
  const n = String(name).toLowerCase();
  if (n.includes('onvista')) return 'research';
  if (n.includes('openfigi')) return 'layers';
  if (n.includes('yahoo')) return 'backtest';
  if (n.includes('justetf') || n.includes('extraetf')) return 'pie';
  if (n.includes('frankfurter') || n.includes('ecb')) return 'cash';
  return 'server';
}

async function renderSettings(view, token) {
  view.innerHTML = `<div class="page-enter">
    ${pageHead({
      eyebrow: 'Settings',
      title: 'Your workspace,',
      titleAccent: 'your rules.',
      subtitle: 'Storage, data providers, import history, and workspace reset.',
    })}
    <div class="settings-grid">
      <div class="settings-main">${skeletonBlock('220px', '20px')}<div style="height:18px"></div>${skeletonBlock('320px', '20px')}</div>
      <aside class="settings-side">${skeletonBlock('260px', '20px')}</aside>
    </div>
  </div>`;

  let settings;
  try {
    settings = await ensureSettings(true);
  } catch (err) {
    if (token !== state.renderToken) return;
    view.innerHTML = `<div class="page-enter">${errorState(err.message, { retryId: 'settings-retry' })}</div>`;
    $('#settings-retry')?.addEventListener('click', refreshCurrentPage);
    return;
  }
  if (token !== state.renderToken) return;

  const counts = settings.counts || {};
  const providers = settings.providers || [];
  const imports = settings.imports || [];

  view.innerHTML = `<div class="page-enter">
    ${pageHead({
      eyebrow: 'Settings',
      title: 'Your workspace,',
      titleAccent: 'your rules.',
      subtitle: 'Storage, data providers, import history, and workspace reset.',
      actions: `<a class="btn btn-secondary" href="#/guide">${icon('guide', 16)} Raspberry Pi guide</a>`,
    })}
    <div class="settings-grid">
      <div class="settings-main">
        <section class="card settings-card">
          <div class="card-head">
            <div>
              <div class="card-kicker">${icon('container', 15)} Workspace</div>
              <h2 class="card-title">Local data at a glance</h2>
            </div>
            ${settings.demo_loaded ? `<span class="badge badge-demo">${icon('sparkles', 12)} Demo workspace loaded</span>` : `<span class="badge badge-neutral">${icon('lock', 12)} Private workspace</span>`}
          </div>
          <div class="settings-counts">
            <div class="settings-count" style="--c:#8b5cf6"><span>Holdings</span><strong>${counts.holdings ?? 0}</strong></div>
            <div class="settings-count" style="--c:#2dd4bf"><span>Watchlist</span><strong>${counts.watchlist ?? 0}</strong></div>
            <div class="settings-count" style="--c:#fbbf24"><span>Accounts</span><strong>${counts.accounts ?? 0}</strong></div>
            <div class="settings-count" style="--c:#fb7185"><span>Transactions</span><strong>${counts.transactions ?? 0}</strong></div>
          </div>
          <div class="settings-info-rows">
            <div class="fact-row"><span class="fact-label">Base currency</span><span class="fact-value">${esc(settings.base_currency || 'EUR')}</span></div>
            <div class="fact-row">
              <span class="fact-label">SQLite database</span>
              <span class="fact-value settings-storage">
                <code>${esc(settings.storage || 'data/stonx.db')}</code>
                <button type="button" class="copy-btn copy-btn-sm" data-copy="${esc(settings.storage || 'data/stonx.db')}" aria-label="Copy database path">${icon('copy', 13)}<span>Copy</span></button>
              </span>
            </div>
            <div class="fact-row"><span class="fact-label">Data location</span><span class="fact-value">Stored on this server · nothing sent to third parties except security lookups and quotes</span></div>
          </div>
          <p class="table-note">${icon('info', 14)} In Docker the database lives in the <code>stonx-data</code> volume at <code>/data/stonx.db</code>. See the <a href="#/guide" class="text-link">Raspberry Pi guide</a> for backups.</p>
        </section>

        <section class="card settings-card">
          <div class="card-head">
            <div>
              <div class="card-kicker">${icon('layers', 15)} Data providers</div>
              <h2 class="card-title">How Stonx builds its data</h2>
            </div>
            <span class="badge badge-neutral">5 services combined</span>
          </div>
          <div class="pipeline-flow">
            <span class="pipe-step">${icon('research', 14)} Onvista search</span>
            <span class="pipe-arrow">${icon('arrowRight', 14)}</span>
            <span class="pipe-step">${icon('layers', 14)} OpenFIGI listings</span>
            <span class="pipe-arrow">${icon('arrowRight', 14)}</span>
            <span class="pipe-step">${icon('backtest', 14)} Yahoo Finance prices</span>
            <span class="pipe-arrow">${icon('arrowRight', 14)}</span>
            <span class="pipe-step">${icon('pie', 14)} justETF &amp; extraETF fund data</span>
            <span class="pipe-arrow">${icon('arrowRight', 14)}</span>
            <span class="pipe-step">${icon('cash', 14)} ECB FX rates</span>
          </div>
          <div class="provider-list">
            ${providers.map((p) => `<div class="provider-row">
              <span class="provider-icon" style="--c:${p.name === 'Onvista' ? '#8b5cf6' : p.name === 'OpenFIGI' ? '#60a5fa' : p.name === 'Yahoo Finance' ? '#2dd4bf' : p.name === 'justETF' ? '#fb7185' : p.name === 'extraETF' ? '#a3e635' : '#fbbf24'}">${icon(providerIcon(p.name), 18)}</span>
              <div class="provider-body">
                <div class="provider-head"><strong>${esc(p.name)}</strong><span class="badge badge-neutral">${esc(p.auth || 'Free')}</span></div>
                <div class="provider-role">${esc(p.role)}</div>
                <p>${esc(p.note)}</p>
              </div>
            </div>`).join('')}
          </div>
          <p class="table-note">${icon('info', 14)} Results are cached in SQLite so repeated lookups are fast and gentle on the free APIs. No API keys are required.</p>
        </section>

        <section class="card settings-card">
          <div class="card-head">
            <div>
              <div class="card-kicker">${icon('file', 15)} Import history</div>
              <h2 class="card-title">Recent imports</h2>
            </div>
            <a href="#/import" class="btn btn-secondary btn-sm">${icon('import', 14)} Import</a>
          </div>
          ${imports.length === 0
            ? `<div class="empty-inline">No PDF imports yet. Upload a bank or portfolio statement on the <a href="#/import" class="text-link">PDF import page</a>.</div>`
            : `<div class="import-hist-list">${imports.map((imp) => `<div class="import-hist-row">
                <span class="ih-icon">${icon(imp.kind === 'bank' ? 'bank' : 'portfolio', 16)}</span>
                <div class="ih-main">
                  <strong>${esc(imp.filename)}</strong>
                  <span>${imp.kind === 'bank' ? 'Bank statement' : 'Portfolio statement'} · ${imp.item_count} ${imp.item_count === 1 ? 'item' : 'items'} · ${esc(timeAgo(imp.created_at))}</span>
                </div>
                <span class="badge ${imp.kind === 'bank' ? 'badge-income' : 'badge-etf'}">${imp.kind === 'bank' ? 'Bank' : 'Portfolio'}</span>
              </div>`).join('')}</div>`}
          <p class="table-note">${icon('info', 14)} Shows the 10 most recent imports. Imported rows are stored like manual entries and can be edited or deleted in Portfolio and Cash flow.</p>
        </section>
      </div>

      <aside class="settings-side">
        <section class="card settings-card danger-zone">
          <div class="card-kicker">${icon('alert', 15)} Workspace controls</div>
          <h2 class="card-title">Reset or replace data</h2>
          <p class="settings-side-text">These actions change your workspace immediately and cannot be undone. Export or back up <code>stonx.db</code> first if you need a copy.</p>
          <a class="btn btn-secondary btn-block" id="settings-export" href="/api/export" download>${icon('download', 16)} Export all data</a>
          <p class="settings-action-hint">Downloads holdings, holding history, watchlist, accounts, transactions, and import records as one JSON file.</p>
          <button type="button" class="btn btn-secondary btn-block" id="settings-seed">${icon('sparkles', 16)} ${settings.demo_loaded ? 'Reload demo workspace' : 'Load demo workspace'}</button>
          <p class="settings-action-hint">Replaces all holdings, watchlist items, accounts, transactions, and import history with the demo data set.</p>
          <button type="button" class="btn btn-danger btn-block" id="settings-clear">${icon('trash', 16)} Clear all data</button>
          <p class="settings-action-hint">Deletes everything and gives you an empty workspace. Your settings and provider caches are kept.</p>
          <div class="danger-note">${icon('shieldCheck', 14)} <span>Prefer to keep everything private? Keep Stonx on Tailscale and see the <a href="#/guide" class="text-link">hosting guide</a>.</span></div>
        </section>

        <section class="card settings-card about-card">
          <div class="card-kicker">${icon('sparkles', 15)} About Stonx</div>
          <h2 class="card-title">Built local-first</h2>
          <div class="fact-row"><span class="fact-label">Version</span><span class="fact-value">v0.1.0</span></div>
          <div class="fact-row"><span class="fact-label">Backend</span><span class="fact-value">Rust · Axum · SQLite</span></div>
          <div class="fact-row"><span class="fact-label">Frontend</span><span class="fact-value">Vanilla JS · Geist · SVG charts</span></div>
          <div class="fact-row"><span class="fact-label">Identifiers</span><span class="fact-value">ISIN &amp; WKN first</span></div>
          <div class="fact-row"><span class="fact-label">Base currency</span><span class="fact-value">EUR</span></div>
          <p class="table-note">${icon('info', 14)} Quotes may be delayed and come from public sources. Stonx is a research and tracking tool, not investment advice.</p>
        </section>
      </aside>
    </div>
  </div>`;

  bindCopyButtons(view);

  $('#settings-seed')?.addEventListener('click', () => {
    confirmDialog({
      title: 'Load demo workspace?',
      message: 'This replaces every holding, watchlist item, account, transaction, and import record in your workspace with the built-in demo data. This cannot be undone.',
      confirmLabel: 'Load demo',
      danger: true,
      onConfirm: async () => {
        await API.post('/api/demo/seed', {});
        invalidateData();
        toast('Demo workspace loaded.', 'success');
        refreshCurrentPage();
      },
    });
  });

  $('#settings-clear')?.addEventListener('click', () => {
    confirmDialog({
      title: 'Clear all workspace data?',
      message: 'This deletes all holdings, watchlist items, accounts, transactions, and import history. Your workspace will be empty and this cannot be undone.',
      confirmLabel: 'Clear everything',
      danger: true,
      onConfirm: async () => {
        await API.delete('/api/data');
        invalidateData();
        toast('Workspace cleared. You can start fresh now.', 'success');
        refreshCurrentPage();
      },
    });
  });
}
/* ==========================================================================
   Stonx frontend — boot
   ========================================================================== */

async function initApp() {
  const app = document.getElementById('app');
  if (!app) return;
  app.innerHTML = shellHtml();
  bindShellEvents();
  window.addEventListener('hashchange', handleRoute);
  if (!window.location.hash) {
    try {
      history.replaceState(null, '', '#/overview');
    } catch (e) {
      window.location.hash = '#/overview';
    }
  }
  await handleRoute();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => { void initApp(); });
} else {
  void initApp();
}
