use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::LazyLock;

use axum::extract::{Multipart, State};
use axum::Json;
use chrono::{NaiveDate, Utc};
use regex::Regex;
use rusqlite::params;
use serde_json::{json, Value};

use crate::db::record_holding_event;
use crate::error::{AppError, AppResult};
use crate::handlers::{validate_date, validate_price, validate_quantity, validate_transaction_input};
use crate::models::*;
use crate::providers::{is_isin, is_wkn, wkn_from_de_isin};
use crate::AppState;

const MAX_PDF_BYTES: usize = 12 * 1024 * 1024;

static RE_ISO_DATE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\b(\d{4})-(\d{2})-(\d{2})\b").unwrap());
static RE_DOT_DATE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\b(\d{1,2})[./](\d{1,2})[./](\d{2,4})\b").unwrap());
static RE_AMOUNT: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)(?P<pre>[+-])?(?P<num>(?:\d{1,3}(?:[.,]\d{3})+|\d+)(?:[.,]\d{1,2})?)\s*(?P<post>[+-])?\s*(?P<cur>€|EUR)?").unwrap()
});
/// Loose candidate token, including common OCR confusions in the check digit.
static RE_ISIN_CANDIDATE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"\b[A-Z]{2}[A-Z0-9]{9}[A-Z0-9]\b").unwrap());
static RE_WKN_LABEL: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)\bWKN\b\s*[:\-]?\s*([A-Z0-9]{6})\b").unwrap());
static RE_QTY_LABEL: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(?:(?:quantity|qty|shares|units|bestand|menge|anzahl|nominale?|positionsgröße|positionsgroesse)\s*[:=]?\s*|(?:stück|stueck|stck|stk\.?)\s*[:=]\s*)([0-9][0-9.,]*)").unwrap()
});
static RE_QTY_UNIT: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b([0-9][0-9.,]*)\s*(?:shares|units|stück|stueck|stck|stk\.?|x|anteile?)\b").unwrap()
});
static RE_BUY_PRICE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(?:(?:avg\.?|average)\s*(?:buy\s*)?price|(?:avg\.?|average)\s*cost|(?:buy|purchase|entry)\s*price|cost\s*basis|einstandskurs|einstandspreis|einstand|kaufkurs|kaufpreis|anschaffungskurs|ankaufskurs|durchschnittskurs|durchschnittl\.?\s*kurs|bought\s+at|buy\s+at)\s*[:=]?\s*(?:EUR|€)?\s*([0-9][0-9.,]*)").unwrap()
});
static RE_AT_PRICE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?i)@\s*(?:EUR|€)?\s*([0-9][0-9.,]*)").unwrap());
static RE_BUY_DATE_LABEL: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(?:buy\s*date|purchase\s*date|bought\s+on|kaufdatum|gekauft\s+am|erwerbsdatum|anschaffungsdatum)\s*[:=]?\s*").unwrap()
});
static RE_NAME_CUT: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(?:quantity|qty|shares|units|stück|stueck|stck|stk\.?|bestand|menge|anzahl|nominale?|buy\s*price|purchase\s*price|avg\.?\s*(?:buy\s*)?price|average\s*(?:buy\s*)?price|avg\.?\s*cost|average\s*cost|entry\s*price|einstandskurs|einstandspreis|kaufkurs|kaufpreis|anschaffungskurs|durchschnittskurs|bought\s+at|buy\s+at)\b").unwrap()
});

const OCR_DETECTION_MODEL: &str = "text-detection.onnx";
const OCR_RECOGNITION_MODEL: &str = "text-recognition.onnx";
const OCR_DETECTION_URL: &str =
    "https://ocrs-models.s3-accelerate.amazonaws.com/text-detection.onnx";
const OCR_RECOGNITION_URL: &str =
    "https://ocrs-models.s3-accelerate.amazonaws.com/text-recognition.onnx";

// ---------------------------------------------------------------------------
// PDF upload and preview
// ---------------------------------------------------------------------------

pub async fn import_pdf(
    State(state): State<AppState>,
    mut multipart: Multipart,
) -> AppResult<Json<PdfPreview>> {
    let mut kind = String::new();
    let mut filename = String::new();
    let mut bytes: Option<Vec<u8>> = None;

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| AppError::bad_request(format!("Could not read upload: {e}")))?
    {
        match field.name().unwrap_or("") {
            "kind" => {
                kind = field.text().await.unwrap_or_default();
            }
            "file" => {
                filename = field.file_name().unwrap_or("statement.pdf").to_string();
                let data = field
                    .bytes()
                    .await
                    .map_err(|e| AppError::bad_request(format!("Could not read PDF upload: {e}")))?;
                bytes = Some(data.to_vec());
            }
            _ => {}
        }
    }

    let requested_kind = kind.trim().to_lowercase();
    if !matches!(requested_kind.as_str(), "bank" | "portfolio" | "auto") {
        return Err(AppError::bad_request(
            "Choose what the file contains: bank statement, portfolio statement, or automatic detection.",
        ));
    }
    let bytes = bytes.ok_or_else(|| AppError::bad_request("Choose a PDF or image file to upload."))?;
    if bytes.is_empty() {
        return Err(AppError::bad_request("The uploaded file is empty."));
    }
    if bytes.len() > MAX_PDF_BYTES {
        return Err(AppError::bad_request(
            "The file is larger than 12 MB. Split it into smaller files.",
        ));
    }

    let image_kind = detect_image_kind(&bytes);
    let mut warnings: Vec<String> = Vec::new();
    let (raw_text, pages, source) = if let Some(image_label) = image_kind {
        let _ = image_label;
        let (text, ocr_warnings) = ocr_image_text(&state, &bytes).await?;
        warnings.extend(ocr_warnings);
        (text, 1usize, "image".to_string())
    } else {
        // Some PDFs have a UTF-8 BOM or leading whitespace before %PDF.
        let head_ok = bytes.windows(4).take(64).any(|w| w == b"%PDF");
        if !head_ok {
            return Err(AppError::bad_request(
                "This file is not a PDF or a supported image (PNG, JPG, WebP, BMP). Export your statement as PDF or upload a screenshot.",
            ));
        }
        if !filename.to_lowercase().ends_with(".pdf")
            && !filename.is_empty()
            && !filename.to_lowercase().ends_with(".txt")
        {
            // Keep accepting PDFs with unusual names; the magic bytes already matched.
        }
        let extracted =
            tokio::task::spawn_blocking(move || pdf_extract::extract_text_from_mem(&bytes))
                .await
                .map_err(|e| AppError::internal(format!("PDF extraction task failed: {e}")))?;
        let raw_text = extracted.map_err(|_| {
            AppError::bad_request(
                "Could not read this PDF. It may be password-protected or damaged. Remove the password and try again.",
            )
        })?;
        let pages = raw_text.matches('\x0c').count().max(1);
        (raw_text, pages, "pdf".to_string())
    };
    let text = if source == "image" {
        normalize_ocr_text(&raw_text)
    } else {
        normalize_pdf_text(&raw_text)
    };
    let char_count = text.chars().count();
    let kind = if requested_kind == "auto" {
        detect_import_kind(&text).to_string()
    } else {
        requested_kind
    };

    let mut transactions: Vec<ParsedTransaction> = Vec::new();
    let mut positions: Vec<ParsedPosition> = Vec::new();

    if char_count < 20 {
        if source == "image" {
            warnings.push(
                "Almost no text could be read from this image. Use a sharp screenshot without tiny text and try again."
                    .to_string(),
            );
        } else {
            warnings.push(
                "This PDF contains almost no selectable text. Scanned image PDFs are not supported; upload a screenshot or export a text-based PDF from your bank or broker."
                    .to_string(),
            );
        }
    } else if kind == "bank" {
        let (mut txs, mut warns) = parse_bank_text(&text);
        if txs.is_empty() {
            warns.push(
                "No transactions were recognized automatically. Check the statement excerpt below; some layouts need manual entry."
                    .to_string(),
            );
        }
        transactions.append(&mut txs);
        warnings.append(&mut warns);
    } else {
        let (mut pos, mut warns) = parse_portfolio_text(&text);
        if pos.is_empty() {
            warns.push(
                "No positions were recognized automatically. Make sure each row contains an ISIN or a labelled WKN, a quantity, and a buy price."
                    .to_string(),
            );
        }
        // Enrich every row with Onvista / OpenFIGI master data when possible.
        for p in pos.iter_mut() {
            let key = p
                .isin
                .clone()
                .or_else(|| p.wkn.clone())
                .unwrap_or_else(|| p.key.clone());
            if key.trim().is_empty() {
                continue;
            }
            match state.providers.resolve_instrument(&key).await {
                Ok(inst) => {
                    p.isin = Some(inst.isin.clone());
                    if p.wkn.is_none() {
                        p.wkn = inst.wkn.clone();
                    }
                    p.key = inst.isin.clone();
                    p.name = inst.name.clone();
                }
                Err(e) => {
                    let label = if p.name.trim().is_empty() {
                        key.clone()
                    } else {
                        format!("{} ({})", p.name, key)
                    };
                    warns.push(format!(
                        "Could not confirm {label} with the security database: {}. You can still edit or remove this row.",
                        e.message
                    ));
                }
            }
        }
        positions.append(&mut pos);
        warnings.append(&mut warns);
    }

    let text_preview: String = text.chars().take(1400).collect();
    if char_count > 1400 {
        warnings.push(
            "The text preview is shortened to the first 1,400 characters. Parsing uses the full document."
                .to_string(),
        );
    }

    Ok(Json(PdfPreview {
        kind,
        filename,
        source,
        pages,
        char_count,
        text_preview,
        transactions,
        positions,
        warnings,
    }))
}

// ---------------------------------------------------------------------------
// Image OCR for screenshots
// ---------------------------------------------------------------------------

fn detect_image_kind(bytes: &[u8]) -> Option<&'static str> {
    if bytes.starts_with(&[0x89, b'P', b'N', b'G']) {
        Some("PNG")
    } else if bytes.starts_with(&[0xFF, 0xD8, 0xFF]) {
        Some("JPEG")
    } else if bytes.len() > 12 && &bytes[0..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        Some("WebP")
    } else if bytes.starts_with(b"BM") {
        Some("BMP")
    } else {
        None
    }
}

fn ocr_cache_dir(db_path: &str) -> PathBuf {
    if let Ok(dir) = std::env::var("STONX_OCR_DIR") {
        if !dir.trim().is_empty() {
            return PathBuf::from(dir);
        }
    }
    let parent = Path::new(db_path)
        .parent()
        .filter(|p| !p.as_os_str().is_empty())
        .map(|p| p.to_path_buf())
        .unwrap_or_else(|| PathBuf::from("data"));
    parent.join("ocr")
}

async fn ensure_ocr_model(
    client: &reqwest::Client,
    dir: &Path,
    filename: &str,
    url: &str,
) -> AppResult<PathBuf> {
    let path = dir.join(filename);
    if std::fs::metadata(&path)
        .map(|m| m.len() > 100_000)
        .unwrap_or(false)
    {
        return Ok(path);
    }
    std::fs::create_dir_all(dir).map_err(|e| {
        AppError::internal(format!("Could not create the OCR model folder: {e}"))
    })?;
    let resp = client.get(url).send().await.map_err(|e| {
        AppError::provider(format!(
            "Could not download the OCR model {filename}: {e}. Screenshot reading needs this model once."
        ))
    })?;
    if !resp.status().is_success() {
        return Err(AppError::provider(format!(
            "Could not download the OCR model {filename} (HTTP {}).",
            resp.status().as_u16()
        )));
    }
    let data = resp
        .bytes()
        .await
        .map_err(|e| AppError::provider(format!("Could not save the OCR model {filename}: {e}")))?;
    let tmp = path.with_extension("part");
    std::fs::write(&tmp, &data)
        .map_err(|e| AppError::internal(format!("Could not write the OCR model: {e}")))?;
    std::fs::rename(&tmp, &path)
        .map_err(|e| AppError::internal(format!("Could not store the OCR model: {e}")))?;
    Ok(path)
}

async fn ocr_image_text(state: &AppState, bytes: &[u8]) -> AppResult<(String, Vec<String>)> {
    let dir = ocr_cache_dir(&state.db_path);
    let detection = ensure_ocr_model(
        &state.providers.client,
        &dir,
        OCR_DETECTION_MODEL,
        OCR_DETECTION_URL,
    )
    .await?;
    let recognition = ensure_ocr_model(
        &state.providers.client,
        &dir,
        OCR_RECOGNITION_MODEL,
        OCR_RECOGNITION_URL,
    )
    .await?;
    let img_bytes = bytes.to_vec();
    let result = tokio::task::spawn_blocking(move || run_ocr(&img_bytes, &detection, &recognition))
        .await
        .map_err(|e| AppError::internal(format!("OCR task failed: {e}")))?;
    match result {
        Ok(text) => {
            let mut warnings = vec![
                "Text was read from the screenshot with OCR. Check numbers, dates, and identifiers before saving."
                    .to_string(),
            ];
            if text.trim().chars().filter(|c| c.is_ascii_alphanumeric()).count() < 20 {
                warnings.push(
                    "The screenshot seems to contain little text. Try a larger or sharper image."
                        .to_string(),
                );
            }
            Ok((text, warnings))
        }
        Err(message) => Err(AppError::bad_request(message)),
    }
}

fn run_ocr(bytes: &[u8], detection: &Path, recognition: &Path) -> Result<String, String> {
    let img = image::load_from_memory(bytes)
        .map_err(|e| format!("Could not read this image: {e}"))?
        .to_rgb8();
    // Small screenshots read better after upscaling; giant ones are slowed down.
    let (w, h) = image::GenericImageView::dimensions(&img);
    let img = if w.max(h) < 1000 {
        let nw = (w * 2).max(1);
        let nh = (h * 2).max(1);
        image::imageops::resize(&img, nw, nh, image::imageops::FilterType::Lanczos3)
    } else if w.max(h) > 2800 {
        let scale = 2800.0 / w.max(h) as f32;
        let nw = ((w as f32) * scale).round().max(1.0) as u32;
        let nh = ((h as f32) * scale).round().max(1.0) as u32;
        image::imageops::resize(&img, nw, nh, image::imageops::FilterType::Lanczos3)
    } else {
        img
    };
    let detection_model = rten::Model::load_file(detection)
        .map_err(|e| format!("Could not load the OCR text detection model: {e}"))?;
    let recognition_model = rten::Model::load_file(recognition)
        .map_err(|e| format!("Could not load the OCR text recognition model: {e}"))?;
    let mut params = ocrs::OcrEngineParams::default();
    params.detection_model = Some(detection_model);
    params.recognition_model = Some(recognition_model);
    let engine = ocrs::OcrEngine::new(params)
        .map_err(|e| format!("Could not start the OCR engine: {e}"))?;
    let dims = image::GenericImageView::dimensions(&img);
    let source = ocrs::ImageSource::from_bytes(img.as_raw(), dims)
        .map_err(|e| format!("Could not prepare the image for OCR: {e}"))?;
    let input = engine
        .prepare_input(source)
        .map_err(|e| format!("Could not prepare the screenshot for OCR: {e}"))?;
    engine
        .get_text(&input)
        .map_err(|e| format!("OCR failed: {e}"))
}

/// Fix spaces and common OCR artefacts in text read from images.
pub fn normalize_ocr_text(raw: &str) -> String {
    let cleaned = normalize_pdf_text(raw)
        .replace('|', " ")
        .replace('ﬁ', "fi")
        .replace('ﬂ', "fl");
    let mut out = Vec::new();
    for line in cleaned.lines() {
        let fixed = line
            .replace("€", " EUR ")
            .replace("Stk", "Stk.")
            .split_whitespace()
            .collect::<Vec<_>>()
            .join(" ");
        out.push(fixed);
    }
    out.join("\n")
}

/// Score keywords to guess whether extracted text is a bank or portfolio statement.
pub fn detect_import_kind(text: &str) -> &'static str {
    let lower = text.to_lowercase();
    let has_isin = !find_valid_isins(text).is_empty();
    let portfolio_words = [
        "depot", "portfolio", "wertpapier", "isin", "wkn", "kaufkurs", "einstandskurs",
        "einstandspreis", "stück", "stueck", "stk", "anteile", "positionen", "wertpapierkonto",
        "bestand", "einkaufskurs", "durchschnittskurs",
    ];
    let bank_words = [
        "buchungstag", "wertstellung", "auftraggeber", "empfänger", "empfaenger",
        "verwendungszweck", "lastschrift", "überweisung", "ueberweisung", "iban", "kontostand",
        "saldo", "kontoauszug", "abrechnung", "buchung", "gutschrift",
    ];
    let portfolio_score = portfolio_words.iter().filter(|w| lower.contains(**w)).count()
        + if has_isin { 2 } else { 0 };
    let bank_score = bank_words.iter().filter(|w| lower.contains(**w)).count();
    if portfolio_score > bank_score {
        "portfolio"
    } else if bank_score > portfolio_score {
        "bank"
    } else if has_isin {
        "portfolio"
    } else {
        "bank"
    }
}

/// Find valid ISINs, correcting typical OCR confusions such as O/0 or I/1.
pub fn find_valid_isins(text: &str) -> Vec<String> {
    let upper = text.to_uppercase();
    let mut out = Vec::new();
    for m in RE_ISIN_CANDIDATE.find_iter(&upper) {
        let raw = m.as_str();
        if let Some(fixed) = fix_isin(raw) {
            if !out.contains(&fixed) {
                out.push(fixed);
            }
        }
    }
    out
}

pub fn fix_isin(raw: &str) -> Option<String> {
    let s: String = raw
        .chars()
        .filter(|c| c.is_ascii_alphanumeric())
        .map(|c| c.to_ascii_uppercase())
        .collect();
    if s.len() != 12 || !s.chars().take(2).all(|c| c.is_ascii_alphabetic()) {
        return None;
    }
    if is_isin(&s) {
        return Some(s);
    }
    // Try small per-character substitutions in the country prefix and the
    // identifier part (typical OCR confusions).
    let mut variants = vec![s.clone()];
    for (i, ch) in s.chars().enumerate() {
        let options: Option<&[char]> = if i < 2 {
            match ch {
                'F' => Some(&['E']),
                'E' => Some(&['F']),
                'D' => Some(&['O']),
                'O' => Some(&['D']),
                'I' => Some(&['L']),
                'L' => Some(&['I']),
                'Q' => Some(&['O']),
                _ => None,
            }
        } else {
            match ch {
                'O' => Some(&['0']),
                'Q' => Some(&['0']),
                'I' | 'L' => Some(&['1']),
                'S' => Some(&['5']),
                'B' => Some(&['8']),
                'G' => Some(&['6']),
                'Z' => Some(&['2']),
                _ => None,
            }
        };
        if let Some(opts) = options {
            let mut next = Vec::with_capacity(variants.len() * (opts.len() + 1));
            for v in &variants {
                next.push(v.clone());
                for alt in opts {
                    let mut chars: Vec<char> = v.chars().collect();
                    chars[i] = *alt;
                    next.push(chars.into_iter().collect());
                }
            }
            next.truncate(64);
            variants = next;
        }
    }
    variants.into_iter().find(|v| is_isin(v))
}

// ---------------------------------------------------------------------------
// Bank import commit
// ---------------------------------------------------------------------------

pub async fn commit_bank_import(
    State(state): State<AppState>,
    Json(req): Json<BankImportCommit>,
) -> AppResult<Json<Value>> {
    if req.transactions.is_empty() {
        return Err(AppError::bad_request("Select at least one transaction to import."));
    }
    if req.transactions.len() > 500 {
        return Err(AppError::bad_request("Import at most 500 transactions at once."));
    }
    let filename = clean_filename(&req.filename);
    let mut conn = {
        let guard = state
            .db
            .lock()
            .map_err(|_| AppError::internal("Database lock failed."))?;
        guard
    };
    // Validate everything first so a bad row does not leave a partial import.
    let mut prepared = Vec::new();
    for (i, t) in req.transactions.iter().enumerate() {
        let input = TransactionInput {
            account_id: req.account_id,
            date: t.date.clone(),
            description: t.description.clone(),
            payee: if t.payee.trim().is_empty() {
                None
            } else {
                Some(t.payee.clone())
            },
            category: t.category.clone(),
            kind: t.kind.clone(),
            amount: t.amount,
            source: Some("pdf".to_string()),
        };
        validate_transaction_input(&conn, &input)
            .map_err(|e| AppError::bad_request(format!("Row {}: {}", i + 1, e.message)))?;
        prepared.push(input);
    }

    let tx = conn.transaction()?;
    let now = Utc::now().to_rfc3339();
    let mut count = 0usize;
    for input in &prepared {
        let (account_id, date, description, payee, category, kind, amount, source) =
            validate_transaction_input(&tx, input)?;
        tx.execute(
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
                now
            ],
        )?;
        count += 1;
    }
    tx.execute(
        "INSERT INTO imports(filename, kind, item_count, created_at) VALUES(?1, 'bank', ?2, ?3)",
        params![filename, count as i64, now],
    )?;
    let import_id = tx.last_insert_rowid();
    tx.commit()?;
    Ok(Json(json!({ "imported": count, "import_id": import_id })))
}

// ---------------------------------------------------------------------------
// Portfolio import commit
// ---------------------------------------------------------------------------

pub async fn commit_portfolio_import(
    State(state): State<AppState>,
    Json(req): Json<PortfolioImportCommit>,
) -> AppResult<Json<Value>> {
    if req.positions.is_empty() {
        return Err(AppError::bad_request("Select at least one position to import."));
    }
    if req.positions.len() > 100 {
        return Err(AppError::bad_request("Import at most 100 positions at once."));
    }
    let filename = clean_filename(&req.filename);

    let mut prepared = Vec::new();
    for (i, p) in req.positions.iter().enumerate() {
        let row = i + 1;
        let key = p
            .isin
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .or_else(|| p.wkn.as_deref().map(str::trim).filter(|s| !s.is_empty()))
            .or_else(|| {
                let k = p.key.trim();
                if k.is_empty() {
                    None
                } else {
                    Some(k)
                }
            })
            .ok_or_else(|| AppError::bad_request(format!("Row {row}: missing ISIN or WKN.")))?;
        validate_quantity(p.quantity)
            .map_err(|e| AppError::bad_request(format!("Row {row}: {}", e.message)))?;
        let buy_price = p.buy_price.ok_or_else(|| {
            AppError::bad_request(format!(
                "Row {row}: buy price is missing. Add it in the preview before importing."
            ))
        })?;
        validate_price(buy_price, "Buy price")
            .map_err(|e| AppError::bad_request(format!("Row {row}: {}", e.message)))?;
        let buy_date = validate_date(p.buy_date.as_deref(), "Buy date", false)
            .map_err(|e| AppError::bad_request(format!("Row {row}: {}", e.message)))?;

        let inst = state.providers.resolve_instrument(key).await.map_err(|e| {
            AppError::bad_request(format!("Row {row}: could not resolve {key}: {}", e.message))
        })?;
        let symbol = inst.symbol.clone().ok_or_else(|| {
            AppError::bad_request(format!("Row {row}: no price source is available for {}.", inst.name))
        })?;
        prepared.push((
            inst.isin,
            inst.wkn,
            inst.name,
            inst.asset_type,
            symbol,
            inst.currency.unwrap_or_else(|| "EUR".to_string()),
            p.quantity,
            buy_price,
            buy_date,
        ));
    }

    let mut conn = {
        let guard = state
            .db
            .lock()
            .map_err(|_| AppError::internal("Database lock failed."))?;
        guard
    };
    let portfolio_id: i64 = match req.portfolio_id {
        Some(pid) => {
            let exists: bool = conn.query_row(
                "SELECT EXISTS(SELECT 1 FROM portfolios WHERE id = ?1 AND kind = 'depot')",
                [pid],
                |r| r.get(0),
            )?;
            if !exists {
                return Err(AppError::bad_request(
                    "Choose an existing Depot account for the import.",
                ));
            }
            pid
        }
        None => conn.query_row(
            "SELECT id FROM portfolios WHERE kind = 'depot' ORDER BY id LIMIT 1",
            [],
            |r| r.get(0),
        )?,
    };
    let tx = conn.transaction()?;
    let now = Utc::now().to_rfc3339();
    let mut count = 0usize;
    for (isin, wkn, name, asset_type, symbol, currency, quantity, buy_price, buy_date) in prepared {
        let existing: Option<(i64, f64, f64, Option<String>)> = tx
            .query_row(
                "SELECT id, quantity, buy_price, buy_date FROM holdings
                 WHERE isin = ?1 AND portfolio_id = ?2",
                params![&isin, portfolio_id],
                |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?)),
            )
            .ok();
        if let Some((id, old_qty, old_price, old_date)) = existing {
            let new_qty = old_qty + quantity;
            let new_price = (old_qty * old_price + quantity * buy_price) / new_qty;
            let new_date = match (&old_date, &buy_date) {
                (Some(a), Some(b)) if b < a => Some(b.clone()),
                (Some(a), _) => Some(a.clone()),
                (None, b) => b.clone(),
            };
            tx.execute(
                "UPDATE holdings SET quantity = ?1, buy_price = ?2, buy_date = ?3, wkn = ?4, name = ?5,
                        asset_type = ?6, yahoo_symbol = ?7, currency = ?8 WHERE id = ?9",
                params![new_qty, new_price, new_date, wkn, name, asset_type, symbol, currency, id],
            )?;
            let detail = format!(
                "Imported from {filename}. Added to the existing position. New quantity {}, average buy price {:.2} EUR per share.",
                new_qty, new_price
            );
            record_holding_event(
                &tx,
                Some(id),
                portfolio_id,
                &isin,
                &name,
                "merged",
                Some(quantity),
                Some(buy_price),
                Some(0.0),
                buy_date.as_deref(),
                None,
                Some(&detail),
                &now,
            )?;
        } else {
            tx.execute(
                "INSERT INTO holdings(portfolio_id, isin, wkn, name, asset_type, yahoo_symbol, currency, quantity, buy_price, buy_date, created_at)
                 VALUES(?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
                params![portfolio_id, isin, wkn, name, asset_type, symbol, currency, quantity, buy_price, buy_date, now],
            )?;
            let holding_id = tx.last_insert_rowid();
            let detail = format!("Imported from {filename}.");
            record_holding_event(
                &tx,
                Some(holding_id),
                portfolio_id,
                &isin,
                &name,
                "imported",
                Some(quantity),
                Some(buy_price),
                Some(0.0),
                buy_date.as_deref(),
                None,
                Some(&detail),
                &now,
            )?;
        }
        count += 1;
    }
    tx.execute(
        "INSERT INTO imports(filename, kind, item_count, created_at) VALUES(?1, 'portfolio', ?2, ?3)",
        params![filename, count as i64, now],
    )?;
    let import_id = tx.last_insert_rowid();
    tx.commit()?;
    Ok(Json(json!({ "imported": count, "import_id": import_id })))
}

fn clean_filename(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .filter(|c| !c.is_control())
        .collect::<String>()
        .trim()
        .chars()
        .take(160)
        .collect();
    if cleaned.is_empty() {
        "statement.pdf".to_string()
    } else {
        cleaned
    }
}

// ---------------------------------------------------------------------------
// Text normalization and number/date helpers
// ---------------------------------------------------------------------------

pub fn normalize_pdf_text(raw: &str) -> String {
    let text = raw
        .replace("\r\n", "\n")
        .replace('\r', "\n")
        .replace('\u{0c}', "\n")
        .replace('\u{00a0}', " ");
    let mut out = Vec::new();
    for line in text.lines() {
        let cleaned: String = line
            .chars()
            .filter(|c| *c == '\t' || !c.is_control())
            .collect();
        let trimmed = cleaned.split_whitespace().collect::<Vec<_>>().join(" ");
        out.push(trimmed);
    }
    out.join("\n")
}

/// Parse a number written in German (1.234,56) or English (1,234.56) style.
pub fn parse_number(raw: &str) -> Option<f64> {
    let mut s = raw.trim().to_string();
    let mut negative = false;
    if s.starts_with('-') {
        negative = true;
        s.remove(0);
    } else if s.starts_with('+') {
        s.remove(0);
    }
    if s.ends_with('-') {
        negative = true;
        s.pop();
    } else if s.ends_with('+') {
        s.pop();
    }
    let cleaned: String = s
        .chars()
        .filter(|c| c.is_ascii_digit() || *c == '.' || *c == ',')
        .collect();
    if cleaned.is_empty() || !cleaned.chars().any(|c| c.is_ascii_digit()) {
        return None;
    }

    let last_dot = cleaned.rfind('.');
    let last_comma = cleaned.rfind(',');
    let count_dots = cleaned.matches('.').count();
    let count_commas = cleaned.matches(',').count();

    let mut decimal_sep: Option<char> = None;
    let mut thousand_sep: Option<char> = None;

    match (last_dot, last_comma) {
        (Some(d), Some(c)) => {
            if d > c {
                decimal_sep = Some('.');
                thousand_sep = Some(',');
            } else {
                decimal_sep = Some(',');
                thousand_sep = Some('.');
            }
        }
        (Some(d), None) => {
            let digits_after = cleaned.len() - d - 1;
            if count_dots == 1 && digits_after == 3 && d > 0 {
                thousand_sep = Some('.');
            } else {
                decimal_sep = Some('.');
                if count_dots > 1 {
                    thousand_sep = Some('.');
                }
            }
        }
        (None, Some(c)) => {
            let digits_after = cleaned.len() - c - 1;
            if count_commas == 1 && digits_after == 3 && c > 0 {
                thousand_sep = Some(',');
            } else {
                decimal_sep = Some(',');
                if count_commas > 1 {
                    thousand_sep = Some(',');
                }
            }
        }
        _ => {}
    }

    let mut normalized = String::new();
    for (i, c) in cleaned.chars().enumerate() {
        if Some(c) == thousand_sep {
            // When both separators exist, the thousand separator is removed.
            // When only one separator type exists and it is both decimal and
            // thousand, only the final occurrence is treated as decimal.
            if decimal_sep == thousand_sep {
                let is_last = cleaned[i + 1..].find(c).is_none();
                if !is_last {
                    continue;
                }
                normalized.push('.');
            }
            continue;
        }
        if Some(c) == decimal_sep {
            normalized.push('.');
        } else {
            normalized.push(c);
        }
    }
    let value: f64 = normalized.parse().ok()?;
    if !value.is_finite() {
        return None;
    }
    Some(if negative { -value } else { value })
}

fn find_date(text: &str) -> Option<(String, usize, usize)> {
    if let Some(caps) = RE_ISO_DATE.captures(text) {
        let m = caps.get(0)?;
        let y: i32 = caps.get(1)?.as_str().parse().ok()?;
        let mo: u32 = caps.get(2)?.as_str().parse().ok()?;
        let d: u32 = caps.get(3)?.as_str().parse().ok()?;
        if let Some(date) = NaiveDate::from_ymd_opt(y, mo, d) {
            return Some((date.format("%Y-%m-%d").to_string(), m.start(), m.end()));
        }
    }
    let caps = RE_DOT_DATE.captures(text)?;
    let m = caps.get(0)?;
    let d: u32 = caps.get(1)?.as_str().parse().ok()?;
    let mo: u32 = caps.get(2)?.as_str().parse().ok()?;
    let mut y: i32 = caps.get(3)?.as_str().parse().ok()?;
    if y < 100 {
        y += if y < 70 { 2000 } else { 1900 };
    }
    let date = NaiveDate::from_ymd_opt(y, mo, d)?;
    Some((date.format("%Y-%m-%d").to_string(), m.start(), m.end()))
}

fn strip_date(text: &str) -> String {
    let mut s = text.to_string();
    for _ in 0..3 {
        // Remove all date-looking tokens (e.g. value date and booking date).
        let mut changed = false;
        for re in [&*RE_ISO_DATE, &*RE_DOT_DATE] {
            if let Some(m) = re.find(&s) {
                s.replace_range(m.start()..m.end(), " ");
                changed = true;
            }
        }
        if !changed {
            break;
        }
    }
    s
}

#[derive(Debug, Clone)]
struct AmountToken {
    value: f64,
    signed: Option<bool>,
    has_currency: bool,
    start: usize,
    end: usize,
}

fn amount_tokens(line: &str) -> Vec<AmountToken> {
    let chars: Vec<char> = line.chars().collect();
    // Map byte offsets to char indices for boundary checks.
    let mut byte_to_char = vec![0usize; line.len() + 1];
    let mut ci = 0usize;
    for (bi, _) in line.char_indices() {
        byte_to_char[bi] = ci;
        ci += 1;
    }
    byte_to_char[line.len()] = ci;

    let mut out = Vec::new();
    for caps in RE_AMOUNT.captures_iter(line) {
        let Some(m) = caps.get(0) else { continue };
        let Some(num_m) = caps.name("num") else { continue };
        let raw_pre = caps.name("pre").map(|m| m.as_str()).unwrap_or("");
        let raw_post = caps.name("post").map(|m| m.as_str()).unwrap_or("");
        let has_currency = caps.name("cur").is_some();
        let Some(value) = parse_number(num_m.as_str()) else {
            continue;
        };
        if value < 0.0 || value > 1e12 {
            continue;
        }
        // Reject numbers embedded in words or other codes.
        let start_char = byte_to_char.get(m.start()).copied().unwrap_or(0);
        let end_char = byte_to_char.get(m.end()).copied().unwrap_or(chars.len());
        let prev = if start_char > 0 { Some(chars[start_char - 1]) } else { None };
        let next = chars.get(end_char).copied();
        let bad_prev = prev
            .map(|c| c.is_ascii_alphanumeric() || c == '-' || c == '/' || c == ':')
            .unwrap_or(false);
        let bad_next = next
            .map(|c| c.is_ascii_alphanumeric() || c == '/' || c == ':')
            .unwrap_or(false);
        if bad_prev || bad_next {
            continue;
        }
        let signed = if raw_pre == "-" || raw_post == "-" {
            Some(false)
        } else if raw_pre == "+" || raw_post == "+" {
            Some(true)
        } else {
            None
        };
        out.push(AmountToken {
            value,
            signed,
            has_currency,
            start: m.start(),
            end: m.end(),
        });
    }
    out
}

fn remove_ranges(line: &str, ranges: &[(usize, usize)]) -> String {
    let mut sorted: Vec<(usize, usize)> = ranges.to_vec();
    sorted.sort_by_key(|r| r.0);
    let mut out = String::new();
    let mut pos = 0usize;
    for (s, e) in sorted {
        if s < pos || e > line.len() || s > e {
            continue;
        }
        out.push_str(&line[pos..s]);
        out.push(' ');
        pos = e;
    }
    if pos <= line.len() {
        out.push_str(&line[pos..]);
    }
    out
}

// ---------------------------------------------------------------------------
// Bank statement parser
// ---------------------------------------------------------------------------

pub fn parse_bank_text(text: &str) -> (Vec<ParsedTransaction>, Vec<String>) {
    let mut warnings = Vec::new();
    let raw_lines: Vec<String> = text
        .lines()
        .map(|l| l.trim().to_string())
        .filter(|l| !l.is_empty())
        .collect();

    // Join obvious multi-line records: date line, description line, amount line.
    let mut lines: Vec<String> = Vec::new();
    let mut i = 0usize;
    while i < raw_lines.len() {
        let line = &raw_lines[i];
        let has_date = find_date(line).is_some();
        if has_date && amount_tokens(&strip_date(line)).is_empty() {
            let mut combined = line.clone();
            let mut j = i + 1;
            let mut added = 0usize;
            while j < raw_lines.len()
                && added < 2
                && find_date(&raw_lines[j]).is_none()
                && amount_tokens(&strip_date(&raw_lines[j])).len() <= 2
            {
                combined.push(' ');
                combined.push_str(&raw_lines[j]);
                added += 1;
                j += 1;
                if !amount_tokens(&strip_date(&combined)).is_empty() {
                    break;
                }
            }
            if !amount_tokens(&strip_date(&combined)).is_empty() {
                lines.push(combined);
                i = j;
                continue;
            }
        }
        lines.push(line.clone());
        i += 1;
    }

    let mut out = Vec::new();
    for line in lines {
        let Some((date, d_start, d_end)) = find_date(&line) else {
            continue;
        };
        // Work on a copy without the date so the date is not read as an amount.
        let without_date = remove_ranges(&line, &[(d_start, d_end)]);
        let tokens = amount_tokens(&without_date);
        if tokens.is_empty() {
            continue;
        }
        // Prefer the rightmost amount that has a sign or a currency marker;
        // otherwise use the rightmost number on the line.
        let chosen = tokens
            .iter()
            .rev()
            .find(|t| t.signed.is_some() || t.has_currency)
            .or_else(|| tokens.last());
        let Some(chosen) = chosen else { continue };
        if chosen.value <= 0.0 {
            continue;
        }

        let raw_desc = remove_ranges(&without_date, &[(chosen.start, chosen.end)]);
        let desc = raw_desc
            .split('|')
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .collect::<Vec<_>>()
            .join(" | ");
        let desc = desc
            .trim_matches(|c: char| matches!(c, '-' | '–' | ';' | ',' | ':' | '|' | ' '))
            .to_string();
        if desc.is_empty() {
            continue;
        }
        let lower = desc.to_lowercase();
        let kind = match chosen.signed {
            Some(true) => "income",
            Some(false) => "expense",
            None => {
                if is_income_text(&lower) {
                    "income"
                } else {
                    "expense"
                }
            }
        };
        let category = suggest_category(&lower, kind);
        let confidence = if chosen.signed.is_some() || chosen.has_currency {
            "high"
        } else {
            "medium"
        };
        let payee = desc
            .split('|')
            .next()
            .unwrap_or(&desc)
            .trim()
            .chars()
            .take(80)
            .collect::<String>();
        out.push(ParsedTransaction {
            date: date.clone(),
            description: desc.chars().take(200).collect(),
            payee,
            category,
            kind: kind.to_string(),
            amount: round2(chosen.value),
            confidence: confidence.to_string(),
            include: true,
        });
    }

    if out.len() > 300 {
        warnings.push("Only the first 300 recognized transactions are shown.".to_string());
        out.truncate(300);
    }
    (out, warnings)
}

fn is_income_text(lower: &str) -> bool {
    const WORDS: [&str; 16] = [
        "salary", "gehalt", "lohn", "payroll", "wage", "interest", "zinsen", "dividend",
        "refund", "erstattung", "credit", "gutschrift", "freelance", "invoice paid", "payment received",
        "income",
    ];
    WORDS.iter().any(|w| lower.contains(w))
}

pub fn suggest_category(lower: &str, kind: &str) -> String {
    if kind == "income" {
        if ["salary", "gehalt", "lohn", "payroll", "wage"].iter().any(|w| lower.contains(w)) {
            return "Salary".into();
        }
        if ["freelance", "invoice", "studio", "client", "honorar"].iter().any(|w| lower.contains(w)) {
            return "Freelance".into();
        }
        if ["interest", "zins", "dividend", "invest", "etf", "savings"].iter().any(|w| lower.contains(w)) {
            return "Investments".into();
        }
        return "Other Income".into();
    }
    let rules: [(&[&str], &str); 14] = [
        (&["rent", "miete", "hausverwaltung", "lease"], "Rent"),
        (&["grocer", "supermarket", "rewe", "edeka", "aldi", "lidl", "frischemarkt", "farmers market", "markt", "bakery", "brot"], "Groceries"),
        (&["transport", "ticket", "deutsche bahn", "rail", "bus", "taxi", "fuel", "tanken", "parking", "verkehr"], "Transport"),
        (&["restaurant", "ristorante", "cafe", "café", "coffee", "dining", "dinner", "pizza", "burger", "lieferservice"], "Dining"),
        (&["subscription", "stream", "netflix", "spotify", "cloud", "software", "abo"], "Subscriptions"),
        (&["electricity", "strom", "stadtwerk", "utility", "bill", "internet", "phone", "mobile", "wasser"], "Bills"),
        (&["pharmacy", "apotheke", "doctor", "arzt", "health", "klinik", "dental"], "Health"),
        (&["insurance", "versicherung", "haftpflicht", "hausrat"], "Insurance"),
        (&["cinema", "kino", "leisure", "museum", "concert", "gym", "fitness", "game"], "Leisure"),
        (&["flight", "hotel", "travel", "reise", "bahn ticket", "urlaub"], "Travel"),
        (&["course", "book", "tuition", "education", "seminar", "university"], "Education"),
        (&["jacket", "clothes", "shopping", "amazon", "zara", "urban out", "shoe", "furniture", "ikea"], "Shopping"),
        (&["family", "child", "kids", "daycare", "kita"], "Family"),
        (&["transfer", "savings", "deposit", "etf", "stock", "broker", "invest"], "Investments"),
    ];
    for (words, category) in rules {
        if words.iter().any(|w| lower.contains(w)) {
            return category.to_string();
        }
    }
    "Other Expense".into()
}

// ---------------------------------------------------------------------------
// Portfolio statement parser
// ---------------------------------------------------------------------------

fn block_has_identifier(line: &str) -> bool {
    let has_isin = !find_valid_isins(line).is_empty();
    let has_wkn = RE_WKN_LABEL.is_match(line);
    has_isin || has_wkn
}

pub fn parse_portfolio_text(text: &str) -> (Vec<ParsedPosition>, Vec<String>) {
    let mut warnings = Vec::new();
    let lines: Vec<String> = text
        .lines()
        .map(|l| l.trim().to_string())
        .filter(|l| !l.is_empty())
        .collect();

    // Build blocks: an identifier line plus up to two following lines, which
    // covers PDF tables that extract each cell on its own line.
    let mut blocks: Vec<String> = Vec::new();
    let mut i = 0usize;
    while i < lines.len() {
        if block_has_identifier(&lines[i]) {
            let mut block = String::new();
            // Some tables put the security name on the line above an
            // identifier-only cell such as "ISIN IE00B4L5Y983". Pick that up.
            let id_line = lines[i].trim_start();
            let id_upper = id_line.to_uppercase();
            let starts_with_identifier = id_upper.starts_with("ISIN")
                || id_upper.starts_with("WKN")
                || find_valid_isins(id_line)
                    .iter()
                    .any(|isin| id_upper.starts_with(isin.as_str()));
            if starts_with_identifier && i > 0 {
                let prev = &lines[i - 1];
                let prev_upper = prev.to_uppercase();
                let looks_like_header = prev_upper.contains("ISIN")
                    || prev_upper.contains("WKN")
                    || prev_upper.contains("PORTFOLIO")
                    || prev_upper.contains("STATEMENT")
                    || prev_upper.starts_with("NAME")
                    || prev_upper.starts_with("POSITION")
                    || prev_upper.starts_with("SECURITY")
                    || prev_upper.starts_with("TOTAL");
                if !looks_like_header
                    && !block_has_identifier(prev)
                    && prev.chars().filter(|c| c.is_alphabetic()).count() >= 3
                {
                    block.push_str(prev);
                    block.push_str(" | ");
                }
            }
            block.push_str(&lines[i]);
            let mut j = i + 1;
            let mut extra = 0usize;
            while j < lines.len() && extra < 2 && !block_has_identifier(&lines[j]) {
                let upper = lines[j].to_uppercase();
                if upper.starts_with("TOTAL") || upper.starts_with("SUBTOTAL") || upper.starts_with("GRAND TOTAL") {
                    break;
                }
                block.push_str(" | ");
                block.push_str(&lines[j]);
                extra += 1;
                j += 1;
            }
            blocks.push(block);
            i = j;
        } else {
            i += 1;
        }
    }

    let mut out: Vec<ParsedPosition> = Vec::new();
    let mut seen: HashSet<String> = HashSet::new();

    for block in blocks {
        let isin = find_valid_isins(&block).into_iter().next();
        let wkn_label = RE_WKN_LABEL
            .captures(&block)
            .and_then(|c| c.get(1))
            .map(|m| m.as_str().to_uppercase())
            .filter(|s| is_wkn(s));
        let wkn = wkn_label.or_else(|| isin.as_deref().and_then(wkn_from_de_isin));

        let key = match (&isin, &wkn) {
            (Some(i), _) => i.clone(),
            (None, Some(w)) => w.clone(),
            _ => continue,
        };
        if !seen.insert(key.clone()) {
            warnings.push(format!(
                "Duplicate row for {key} was skipped. Merge the lots or add the second row manually."
            ));
            continue;
        }

        // Quantity: prefer a labelled field, then "<number> shares/units",
        // then bare numeric cells for PDFs that put each column on its own line.
        let bare = bare_numeric_cells(&block);
        let quantity_from_label = RE_QTY_LABEL
            .captures(&block)
            .and_then(|c| c.get(1))
            .and_then(|m| parse_number(m.as_str()))
            .or_else(|| {
                RE_QTY_UNIT
                    .captures(&block)
                    .and_then(|c| c.get(1))
                    .and_then(|m| parse_number(m.as_str()))
            })
            .map(|v| v.abs())
            .filter(|v| *v > 0.0);
        let quantity = quantity_from_label
            .or_else(|| bare.first().copied())
            .filter(|v| *v > 0.0);

        let Some(quantity) = quantity else {
            warnings.push(format!(
                "Skipped {key}: no quantity found. Use a row like “{key} | 10 shares | 100.00 | 2024-01-15”."
            ));
            continue;
        };

        let labelled_price = RE_BUY_PRICE
            .captures(&block)
            .and_then(|c| c.get(1))
            .and_then(|m| parse_number(m.as_str()))
            .or_else(|| {
                RE_AT_PRICE
                    .captures(&block)
                    .and_then(|c| c.get(1))
                    .and_then(|m| parse_number(m.as_str()))
            })
            .map(|v| v.abs())
            .filter(|v| *v >= 0.0);
        let column_price = if quantity_from_label.is_some() {
            bare.first().copied()
        } else {
            bare.get(1).copied()
        };
        let buy_price = labelled_price
            .or(column_price)
            .or_else(|| unlabeled_price(&block, quantity, &key));

        let buy_date = RE_BUY_DATE_LABEL
            .find(&block)
            .and_then(|m| find_date(&block[m.end()..]).map(|(d, _, _)| d))
            .or_else(|| find_date(&strip_identifiers(&block)).map(|(d, _, _)| d));

        let name = extract_position_name(&block, &key);
        let confidence = match (buy_price.is_some(), &buy_date) {
            (true, Some(_)) => "high",
            (true, None) => "medium",
            _ => "low",
        };
        let note = if buy_price.is_none() {
            Some("No buy price found. Enter it before importing.".to_string())
        } else {
            None
        };

        out.push(ParsedPosition {
            key: key.clone(),
            isin,
            wkn,
            name,
            quantity: round6(quantity),
            buy_price: buy_price.map(round6),
            buy_date,
            confidence: confidence.to_string(),
            include: true,
            note,
        });
        if out.len() >= 60 {
            warnings.push("Only the first 60 recognized positions are shown.".to_string());
            break;
        }
    }
    (out, warnings)
}

/// Numbers in bare cells such as "48" or "101.60 EUR".
fn bare_numeric_cells(block: &str) -> Vec<f64> {
    let re = Regex::new(r"(?i)^\s*(?:EUR|€|\$)?\s*([0-9][0-9.,]*)\s*(?:EUR|€|\$)?\s*$").unwrap();
    let mut out = Vec::new();
    for seg in block.split(['|', ';']) {
        if let Some(caps) = re.captures(seg) {
            if let Some(n) = caps.get(1).and_then(|m| parse_number(m.as_str())) {
                if n.is_finite() && n >= 0.0 {
                    out.push(n);
                }
            }
        }
    }
    out
}

fn strip_identifiers(block: &str) -> String {
    let mut s = RE_ISIN_CANDIDATE.replace_all(block, " ").to_string();
    s = RE_WKN_LABEL.replace_all(&s, " ").to_string();
    s
}

/// Pick a likely per-share buy price from unlabeled text such as a broker
/// screenshot row. Uses the pair of amounts where price * quantity ≈ total.
fn unlabeled_price(block: &str, quantity: f64, key: &str) -> Option<f64> {
    let mut work = strip_identifiers(block);
    work = RE_QTY_LABEL.replace_all(&work, " ").to_string();
    work = RE_QTY_UNIT.replace_all(&work, " ").to_string();
    work = RE_BUY_DATE_LABEL.replace_all(&work, " ").to_string();
    // Drop dates so day/month numbers are not seen as prices.
    let mut cleaned = work.clone();
    for _ in 0..4 {
        let mut changed = false;
        for re in [&*RE_ISO_DATE, &*RE_DOT_DATE] {
            if let Some(m) = re.find(&cleaned) {
                cleaned.replace_range(m.start()..m.end(), " ");
                changed = true;
            }
        }
        if !changed {
            break;
        }
    }
    let tokens = amount_tokens(&cleaned);
    let mut candidates: Vec<(f64, bool)> = tokens
        .iter()
        .filter(|t| t.value > 0.0 && (t.value - quantity).abs() > 1e-9)
        .map(|t| (t.value, t.has_currency))
        .collect();
    candidates.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
    // Price * quantity should match another amount on the row (total value).
    for (price, _) in &candidates {
        let expected = price * quantity;
        if candidates.iter().any(|(other, _)| {
            (*other - expected).abs() / expected.max(1.0) < 0.03 && (*other - price).abs() > 1e-9
        }) {
            return Some(*price);
        }
    }
    let _ = key;
    let with_currency: Vec<f64> = candidates
        .iter()
        .filter(|(_, cur)| *cur)
        .map(|(v, _)| *v)
        .collect();
    let pool = if with_currency.is_empty() {
        candidates.iter().map(|(v, _)| *v).collect::<Vec<_>>()
    } else {
        with_currency
    };
    // A price per share is normally a small decimal number.
    pool.into_iter()
        .filter(|v| *v < 100_000.0)
        .min_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal))
}

fn extract_position_name(block: &str, key: &str) -> String {
    let mut work = strip_identifiers(block);
    if let Some(m) = RE_NAME_CUT.find(&work) {
        work.truncate(m.start());
    }
    // Cut at the first strong column separator if one exists before the labels.
    let cut_pos = work
        .char_indices()
        .find(|(_, c)| *c == '|' || *c == ';' || *c == '\t')
        .map(|(i, _)| i);
    let candidate = if let Some(i) = cut_pos {
        // Only cut early if the part before the separator has real text.
        let head = work[..i].trim();
        if head.chars().filter(|c| c.is_alphabetic()).count() >= 3 {
            head.to_string()
        } else {
            work.clone()
        }
    } else {
        work.clone()
    };
    let cleaned = candidate
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .trim_matches(|c: char| {
            matches!(c, '-' | '–' | ':' | ',' | '.' | '|' | ';' | ' ' | '#' | '*')
        })
        .to_string();
    // Drop dangling numeric columns (e.g. "22" from "22 shares").
    let cleaned = cleaned
        .trim_end_matches(|c: char| c.is_ascii_digit() || c == '.' || c == ',' || c == ' ')
        .trim()
        .trim_matches(|c: char| matches!(c, '-' | ':' | ',' | '|' | ';' | ' '))
        .to_string();
    if cleaned.chars().filter(|c| c.is_alphabetic()).count() < 2 || cleaned.len() > 140 {
        key.to_string()
    } else {
        cleaned
    }
}

fn round2(v: f64) -> f64 {
    (v * 100.0).round() / 100.0
}

fn round6(v: f64) -> f64 {
    (v * 1_000_000.0).round() / 1_000_000.0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_german_and_english_numbers() {
        assert_eq!(parse_number("1.234,56"), Some(1234.56));
        assert_eq!(parse_number("1,234.56"), Some(1234.56));
        assert_eq!(parse_number("42,50"), Some(42.50));
        assert_eq!(parse_number("42.50"), Some(42.50));
        assert_eq!(parse_number("1.234"), Some(1234.0));
        assert_eq!(parse_number("12,5"), Some(12.5));
        assert_eq!(parse_number("-42,50"), Some(-42.50));
        assert_eq!(parse_number("42,50-"), Some(-42.50));
        assert_eq!(parse_number("abc"), None);
    }

    #[test]
    fn parses_dates_in_common_formats() {
        let (d, _, _) = find_date("15.12.2026 REWE -42,50 EUR").unwrap();
        assert_eq!(d, "2026-12-15");
        let (d, _, _) = find_date("2026-12-15 Salary 3,200.00").unwrap();
        assert_eq!(d, "2026-12-15");
        assert!(find_date("no date here").is_none());
        assert!(find_date("31.02.2026 invalid").is_none());
    }

    #[test]
    fn parses_bank_statement_rows() {
        let text = "Date | Description | Amount\n\
                    2026-12-01 | Monthly salary | +3,450.00 EUR\n\
                    15.12.2026 REWE Markt GmbH -42,50 EUR\n\
                    2026-12-03 Apartment rent 1.180,00 EUR\n\
                    2026-12-07 Streaming subscription -17,99 EUR\n";
        let (txs, _) = parse_bank_text(text);
        assert_eq!(txs.len(), 4);
        assert_eq!(txs[0].date, "2026-12-01");
        assert_eq!(txs[0].kind, "income");
        assert_eq!(txs[0].category, "Salary");
        assert_eq!(txs[0].amount, 3450.0);
        assert_eq!(txs[1].kind, "expense");
        assert_eq!(txs[1].amount, 42.50);
        assert_eq!(txs[1].category, "Groceries");
        assert!(txs[1].description.to_lowercase().contains("rewe"));
        assert_eq!(txs[2].category, "Rent");
        assert_eq!(txs[2].amount, 1180.0);
        assert_eq!(txs[3].category, "Subscriptions");
    }

    #[test]
    fn parses_multiline_bank_rows() {
        let text = "15.12.2026\nREWE Markt GmbH\n-42,50 EUR\n16.12.2026\nMonthly salary\n+3,200.00 EUR\n";
        let (txs, _) = parse_bank_text(text);
        assert_eq!(txs.len(), 2);
        assert_eq!(txs[0].amount, 42.50);
        assert_eq!(txs[0].kind, "expense");
        assert_eq!(txs[1].kind, "income");
        assert_eq!(txs[1].category, "Salary");
    }

    #[test]
    fn parses_portfolio_rows() {
        let text = "Portfolio statement\n\
                    SAP SE | DE0007164600 | 22 shares | buy price 146.80 EUR | buy date 2023-05-10\n\
                    Apple Inc. | ISIN US0378331005 | qty: 14 | avg price: 172.40 | 2023-11-02\n\
                    Vanguard FTSE All-World UCITS ETF | IE00BK5BQT80 | 70 units @ 118.20 EUR\n\
                    WKN A2PKXG | 5 shares | purchase price 120.00\n\
                    Broken row DE0005933931 no quantity\n";
        let (pos, warnings) = parse_portfolio_text(text);
        assert_eq!(pos.len(), 4, "warnings: {warnings:?}");
        assert_eq!(pos[0].isin.as_deref(), Some("DE0007164600"));
        assert_eq!(pos[0].wkn.as_deref(), Some("716460"));
        assert_eq!(pos[0].quantity, 22.0);
        assert_eq!(pos[0].buy_price, Some(146.80));
        assert_eq!(pos[0].buy_date.as_deref(), Some("2023-05-10"));
        assert!(pos[0].name.to_lowercase().contains("sap"));
        assert_eq!(pos[1].quantity, 14.0);
        assert_eq!(pos[1].buy_price, Some(172.40));
        assert_eq!(pos[2].quantity, 70.0);
        assert_eq!(pos[2].buy_price, Some(118.20));
        assert_eq!(pos[3].isin, None);
        assert_eq!(pos[3].wkn.as_deref(), Some("A2PKXG"));
        assert_eq!(pos[3].confidence, "medium");
        assert!(warnings.iter().any(|w| w.contains("DE0005933931")));
    }

    #[test]
    fn parses_multiline_portfolio_blocks() {
        let text = "iShares Core MSCI World UCITS ETF\n\
                    ISIN IE00B4L5Y983\n\
                    48\n\
                    101.60\n\
                    Next position\n\
                    Microsoft Corp. | US5949181045 | 8 shares | buy price 328.50\n";
        let (pos, _) = parse_portfolio_text(text);
        assert_eq!(pos.len(), 2);
        assert_eq!(pos[0].isin.as_deref(), Some("IE00B4L5Y983"));
        assert_eq!(pos[0].quantity, 48.0);
        assert_eq!(pos[0].buy_price, Some(101.60));
        assert_eq!(pos[1].quantity, 8.0);
    }

    #[test]
    fn corrects_ocr_identifier_confusions_and_reads_broker_rows() {
        assert_eq!(fix_isin("DE00071646OO").as_deref(), Some("DE0007164600"));
        assert_eq!(fix_isin("DF0007164600").as_deref(), Some("DE0007164600"));
        assert_eq!(fix_isin("IE00BK5BQT8O").as_deref(), Some("IE00BK5BQT80"));
        assert_eq!(fix_isin("DE0007164601"), None);
        let text = "Depot\nSAP SE DE00071646OO 22 Stk. 146,80 EUR 3.229,60 EUR 10.05.2023\n";
        let (pos, warnings) = parse_portfolio_text(text);
        assert_eq!(pos.len(), 1, "warnings: {warnings:?}");
        assert_eq!(pos[0].isin.as_deref(), Some("DE0007164600"));
        assert_eq!(pos[0].quantity, 22.0);
        assert_eq!(pos[0].buy_price, Some(146.80));
        assert_eq!(pos[0].buy_date.as_deref(), Some("2023-05-10"));
    }

    #[test]
    fn detects_bank_and_portfolio_text() {
        let portfolio = "Depotbestand\nSAP SE DE0007164600 22 Stk. Kaufkurs 146,80 EUR\n";
        assert_eq!(detect_import_kind(portfolio), "portfolio");
        let bank = "Kontoauszug\nBuchungstag 01.12.2026\nLastschrift REWE Markt -42,50 EUR\nKontostand 1.234,56 EUR\n";
        assert_eq!(detect_import_kind(bank), "bank");
    }
}
