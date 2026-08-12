/**
 * Interval Consumption Data — parsing & validation for the Industrial/C&I
 * BESS Feasibility Engine.
 *
 * Investment-grade analysis requires ~12 months of ACTUAL interval
 * consumption data. 15-minute resolution is preferred; hourly data is
 * permitted only as a lower-resolution preliminary input (it hides
 * sub-hourly coincidence peaks, so peak-shaving results carry extra
 * uncertainty).
 *
 * Validation covers: coverage period, interval resolution, missing and
 * duplicate timestamps, meter gaps, timezone/DST anomalies, and implausible
 * values. All checks are deterministic and reported transparently — nothing
 * is silently repaired.
 */

export type IntervalResolution = "15min" | "hourly" | "unknown";

export interface IntervalPoint {
  /** Epoch milliseconds (parsed as local Finnish time when no offset given). */
  ts: number;
  /** Average power over the interval, kW. */
  kw: number;
}

export interface IntervalIssue {
  severity: "error" | "warning" | "info";
  code:
    | "no_timestamps"
    | "unparseable_rows"
    | "coverage_short"
    | "resolution_unknown"
    | "resolution_hourly"
    | "duplicate_timestamps"
    | "missing_intervals"
    | "meter_gap"
    | "dst_anomaly"
    | "negative_values"
    | "implausible_spike"
    | "flatline"
    | "irregular_spacing";
  message: string;
}

export interface IntervalValidationReport {
  ok: boolean;                       // true = investment-grade eligible
  resolution: IntervalResolution;
  points: number;
  coverageDays: number;
  coverageMonths: number;
  completenessPct: number;           // present intervals / expected intervals in span
  duplicateCount: number;
  missingCount: number;
  gapCount: number;                  // distinct gaps > 2 intervals
  longestGapHours: number;
  dstAnomalies: number;
  negativeCount: number;
  spikeCount: number;
  flatlineRuns: number;
  peakKw: number;
  averageKw: number;
  totalMWh: number;
  loadFactorPct: number;
  issues: IntervalIssue[];
}

export interface ParsedIntervalData {
  points: IntervalPoint[];
  report: IntervalValidationReport;
}

// ─── Thresholds (documented, versioned with the engine assumptions) ──────────
const MIN_COVERAGE_DAYS_INVESTMENT_GRADE = 350;   // ~12 months of actual data
const MIN_COMPLETENESS_PCT = 97;                  // ≤3% missing intervals
const MAX_LONGEST_GAP_HOURS = 72;                 // one 3-day outage tolerated as warning; longer fails
const SPIKE_MULTIPLIER = 8;                       // > 8× the 99th percentile → implausible
const FLATLINE_RUN_HOURS = 48;                    // identical nonzero value for 2+ days → meter fault suspect

/**
 * Parse a timestamped CSV export (two+ columns: timestamp + kW consumption).
 * Accepts ISO 8601, `dd.mm.yyyy hh:mm`, and epoch seconds/millis.
 * Rows without a parseable timestamp are counted, not guessed.
 *
 * Column selection strategy (multi-column files):
 *   1. If a header row is present, pick the leftmost column whose name
 *      matches a load/consumption/power keyword (see LOAD_KEYWORDS) and does
 *      NOT match an exclusion keyword (see EXCLUDE_KEYWORDS). This handles
 *      multi-column exports from SCADA systems, BMS tools, and simulation
 *      outputs that include additional telemetry (SOC, spot price, etc.).
 *   2. If no matching header column is found, fall back to scanning each
 *      data row right-to-left for the last parseable numeric cell. This
 *      preserves backwards-compatibility for headerless two-column Finnish
 *      meter exports (timestamp;kWh).
 */

/**
 * Header keywords that indicate the column contains site load/consumption.
 * Applied to a normalised header string where `_` and `-` are replaced with
 * spaces, so snake_case and kebab-case column names match correctly (e.g.
 * `synthetic_site_load_kw` → `synthetic site load kw` → matches `\bload\b`).
 */
const LOAD_KEYWORDS =
  /\b(kw|kva|load|consumption|kulutus|verbrauch|demand|power|import|energy|watt)\b/i;

/**
 * Header keywords that indicate the column is NOT site load even if it
 * contains numeric kW-range values. Evaluated on the same normalised string.
 * When any exclusion keyword matches, the column is skipped regardless of
 * whether a load keyword also matched.
 *
 * Examples of excluded columns:
 *   battery_soc_kwh            → "battery soc kwh"   → soc + battery
 *   synthetic_spot_price_eur   → "synthetic spot price eur" → spot + price
 *   battery_power_kw_positive_discharge → "battery … discharge" → battery + discharge
 *   grid_export_kw             → "grid export kw"    → export
 *   pv_generation_kw           → "pv generation kw"  → pv + generation
 */
const EXCLUDE_KEYWORDS =
  /\b(soc|state of charge|battery|bess|spot|price|export|residual|reactive|apparent|cos|pf|frequency|voltage|current|eur|generation|pv|solar|wind|grid out|discharge|forecast|setpoint|target|limit)\b/i;

/**
 * Normalise a CSV header cell for keyword matching: convert underscores and
 * hyphens to spaces so that snake_case / kebab-case names receive correct
 * word-boundary treatment by LOAD_KEYWORDS and EXCLUDE_KEYWORDS.
 */
function normaliseHeader(cell: string): string {
  return cell.replace(/[_\-]/g, " ").trim();
}

/**
 * Inspect the header row (first line if at least one cell is non-numeric) and
 * return the 1-based column index that best represents site load consumption,
 * or null if no confident match is found (caller falls back to right-to-left
 * numeric scan for headerless or simple two-column files).
 *
 * Selection rule: leftmost column whose normalised header matches LOAD_KEYWORDS
 * AND does not match EXCLUDE_KEYWORDS.
 */
function detectLoadColumnFromHeader(headerCells: string[]): number | null {
  // A "header row" is one where the first cell looks like text (not a number
  // or epoch timestamp). Pure-numeric first cells are data rows.
  const firstCell = headerCells[0];
  const looksLikeHeader =
    isNaN(Number(firstCell)) && !/^\d{10,13}$/.test(firstCell);
  if (!looksLikeHeader) return null;

  for (let c = 1; c < headerCells.length; c++) {
    const h = normaliseHeader(headerCells[c]);
    if (LOAD_KEYWORDS.test(h) && !EXCLUDE_KEYWORDS.test(h)) return c;
  }
  return null;
}

export function parseIntervalCsv(text: string): ParsedIntervalData {
  const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
  const points: IntervalPoint[] = [];
  let unparseable = 0;

  // ── Delimiter detection (whole-file, from the first data-looking line) ──
  // Finnish exports commonly use `;` as the cell delimiter with `,` as the
  // decimal separator (`timestamp;12,5`). Splitting on `,` there would
  // silently corrupt every value, so the comma is a delimiter ONLY when
  // neither `;` nor a tab is present.
  const sample = lines.slice(0, 5).join("\n");
  const delimiter = sample.includes(";") ? ";" : sample.includes("\t") ? "\t" : ",";
  const decimalCommaAllowed = delimiter !== ",";

  // ── Column selection ──
  // Inspect the first line to detect a header and the preferred load column.
  const firstCells = lines[0]
    .split(delimiter)
    .map(c => c.trim().replace(/^"|"$/g, ""));
  const preferredCol: number | null = detectLoadColumnFromHeader(firstCells);

  for (let i = 0; i < lines.length; i++) {
    const cells = lines[i].split(delimiter).map(c => c.trim().replace(/^"|"$/g, ""));
    if (cells.length < 2) { unparseable++; continue; }
    const ts = parseTimestamp(cells[0]);

    let kw: number | null = null;

    if (preferredCol !== null && preferredCol < cells.length) {
      // ── Header-guided column selection ──
      // A specific load column was identified from the header; use it directly.
      const cell = decimalCommaAllowed && /^-?\d+(?:,\d+)?$/.test(cells[preferredCol])
        ? cells[preferredCol].replace(",", ".")
        : cells[preferredCol];
      if (/^-?\d*\.?\d+(?:[eE][+-]?\d+)?$/.test(cell)) {
        const v = parseFloat(cell);
        if (isFinite(v)) kw = v;
      }
    } else {
      // ── Fallback: last parseable numeric cell ──
      // Used for headerless files or files where no header column matched.
      // Preserves existing behaviour for standard two-column Finnish exports.
      for (let c = cells.length - 1; c >= 1; c--) {
        const cell = decimalCommaAllowed && /^-?\d+(?:,\d+)?$/.test(cells[c])
          ? cells[c].replace(",", ".")
          : cells[c];
        if (!/^-?\d*\.?\d+(?:[eE][+-]?\d+)?$/.test(cell)) continue;
        const v = parseFloat(cell);
        if (isFinite(v)) { kw = v; break; }
      }
    }

    if (ts === null || kw === null) {
      // allow one header row silently
      if (i === 0) continue;
      unparseable++;
      continue;
    }
    points.push({ ts, kw });
  }

  points.sort((a, b) => a.ts - b.ts);
  const report = validateIntervalPoints(points, unparseable);
  return { points, report };
}

/**
 * Parse a timestamp cell to epoch milliseconds.
 * Timestamps WITHOUT an explicit offset (Finnish `dd.mm.yyyy hh:mm` and naive
 * ISO strings) are interpreted as UTC — deterministically, independent of the
 * browser's timezone. This keeps spacing/DST validation reproducible; absolute
 * wall-clock alignment is irrelevant to the statistics computed here.
 */
function parseTimestamp(raw: string): number | null {
  if (!raw) return null;
  // epoch seconds / millis
  if (/^\d{10}$/.test(raw)) return parseInt(raw, 10) * 1000;
  if (/^\d{13}$/.test(raw)) return parseInt(raw, 10);
  // dd.mm.yyyy hh:mm(:ss) — interpreted as UTC for determinism
  const fi = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (fi) {
    const t = Date.UTC(
      parseInt(fi[3]), parseInt(fi[2]) - 1, parseInt(fi[1]),
      parseInt(fi[4]), parseInt(fi[5]), fi[6] ? parseInt(fi[6]) : 0,
    );
    return isNaN(t) ? null : t;
  }
  // ISO 8601 without offset — append Z so the browser TZ never leaks in
  const isoNaive = raw.match(/^(\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?)$/);
  if (isoNaive) {
    const t = Date.parse(isoNaive[1].replace(" ", "T") + "Z");
    return isNaN(t) ? null : t;
  }
  // ISO / RFC with explicit offset or Z
  const t = Date.parse(raw);
  return isNaN(t) ? null : t;
}

export function validateIntervalPoints(
  points: IntervalPoint[],
  unparseableRows = 0,
): IntervalValidationReport {
  const issues: IntervalIssue[] = [];

  if (unparseableRows > 0) {
    issues.push({
      severity: unparseableRows > points.length * 0.02 ? "error" : "warning",
      code: "unparseable_rows",
      message: `${unparseableRows} row(s) could not be parsed (timestamp or value unreadable).`,
    });
  }

  if (points.length < 2) {
    issues.push({
      severity: "error",
      code: "no_timestamps",
      message: "No parseable timestamped interval data found. Export must contain a timestamp column and a kW value column.",
    });
    return emptyReport(issues);
  }

  // ── Resolution: modal spacing ──
  const spacings = new Map<number, number>();
  for (let i = 1; i < points.length; i++) {
    const d = points[i].ts - points[i - 1].ts;
    if (d > 0) spacings.set(d, (spacings.get(d) ?? 0) + 1);
  }
  let modalSpacing = 0, modalCount = 0;
  for (const [d, n] of spacings) if (n > modalCount) { modalSpacing = d; modalCount = n; }

  const MIN15 = 15 * 60 * 1000, H1 = 60 * 60 * 1000;
  let resolution: IntervalResolution = "unknown";
  if (Math.abs(modalSpacing - MIN15) < 60_000) resolution = "15min";
  else if (Math.abs(modalSpacing - H1) < 5 * 60_000) resolution = "hourly";

  if (resolution === "unknown") {
    issues.push({
      severity: "error",
      code: "resolution_unknown",
      message: `Dominant interval spacing (${Math.round(modalSpacing / 60000)} min) is neither 15-minute nor hourly. Provide a standard meter export.`,
    });
  } else if (resolution === "hourly") {
    issues.push({
      severity: "warning",
      code: "resolution_hourly",
      message:
        "Hourly data accepted as a lower-resolution preliminary input. 15-minute data is preferred: hourly averages hide sub-hourly coincidence peaks, so peak-shaving values carry extra uncertainty.",
    });
  }
  const step = resolution === "15min" ? MIN15 : H1;

  // ── Duplicates, missing intervals, gaps, irregular spacing ──
  let duplicateCount = 0, missingCount = 0, gapCount = 0, longestGapMs = 0, irregular = 0;
  for (let i = 1; i < points.length; i++) {
    const d = points[i].ts - points[i - 1].ts;
    if (d === 0) duplicateCount++;
    else if (d < step * 0.5) irregular++;
    else if (d > step * 1.5) {
      const missed = Math.round(d / step) - 1;
      missingCount += missed;
      if (missed > 2) gapCount++;
      if (d > longestGapMs) longestGapMs = d;
    }
  }
  if (duplicateCount > 0) {
    issues.push({
      // A handful of duplicates is the classic autumn DST fold (1-2 per year);
      // anything more indicates an export fault and blocks investment grade.
      severity: duplicateCount > 4 ? "error" : "warning",
      code: "duplicate_timestamps",
      message: `${duplicateCount} duplicate timestamp(s) found. Duplicates usually indicate an export fault or a DST fold handled twice.`,
    });
  }
  if (irregular > 2) {
    issues.push({
      severity: "warning",
      code: "irregular_spacing",
      message: `${irregular} interval(s) shorter than the dominant resolution — mixed-resolution export suspected.`,
    });
  }

  // ── Coverage & completeness ──
  const spanMs = points[points.length - 1].ts - points[0].ts;
  const coverageDays = spanMs / 86_400_000;
  const coverageMonths = coverageDays / 30.44;
  const expected = Math.round(spanMs / step) + 1;
  const completenessPct = Math.min(100, (points.length - duplicateCount) / Math.max(1, expected) * 100);

  if (coverageDays < MIN_COVERAGE_DAYS_INVESTMENT_GRADE) {
    issues.push({
      severity: "error",
      code: "coverage_short",
      message: `Data covers ${coverageDays.toFixed(0)} days (~${coverageMonths.toFixed(1)} months). Investment-grade analysis requires ~12 months (≥${MIN_COVERAGE_DAYS_INVESTMENT_GRADE} days) of actual data to capture seasonality.`,
    });
  }
  if (completenessPct < MIN_COMPLETENESS_PCT) {
    issues.push({
      severity: "error",
      code: "missing_intervals",
      message: `${missingCount} interval(s) missing — completeness ${completenessPct.toFixed(1)}% (minimum ${MIN_COMPLETENESS_PCT}%). Request a re-export or a gap-filled dataset from the metering operator.`,
    });
  } else if (missingCount > 0) {
    issues.push({
      severity: "warning",
      code: "missing_intervals",
      message: `${missingCount} interval(s) missing (completeness ${completenessPct.toFixed(1)}%).`,
    });
  }
  const longestGapHours = longestGapMs / 3_600_000;
  if (longestGapHours > MAX_LONGEST_GAP_HOURS) {
    issues.push({
      severity: "error",
      code: "meter_gap",
      message: `Longest meter gap is ${longestGapHours.toFixed(0)} hours (> ${MAX_LONGEST_GAP_HOURS}h). A gap this long makes peak and seasonal statistics unreliable.`,
    });
  } else if (gapCount > 0) {
    issues.push({
      severity: "warning",
      code: "meter_gap",
      message: `${gapCount} meter gap(s) longer than 2 intervals; longest ${longestGapHours.toFixed(1)}h.`,
    });
  }

  // ── DST anomalies: spring-forward missing hour / autumn-back duplicate hour ──
  // Detect days where the local-time hour sequence skips or repeats around
  // late March / late October transitions.
  let dstAnomalies = 0;
  for (let i = 1; i < points.length; i++) {
    const d = points[i].ts - points[i - 1].ts;
    if (d !== step) {
      const dt = new Date(points[i].ts);
      const m = dt.getMonth(); // 2 = March, 9 = October
      if ((m === 2 || m === 9) && Math.abs(d - step) === H1) dstAnomalies++;
    }
  }
  if (dstAnomalies > 2) {
    issues.push({
      severity: "warning",
      code: "dst_anomaly",
      message: `${dstAnomalies} spacing anomalies coincide with DST transition windows (March/October). Verify the export's timezone handling — mixed local/UTC exports double or drop the transition hour.`,
    });
  }

  // ── Implausible values ──
  const kws = points.map(p => p.kw);
  const negativeCount = kws.filter(v => v < 0).length;
  if (negativeCount > 0) {
    issues.push({
      severity: "error",
      code: "negative_values",
      message: `${negativeCount} negative consumption value(s). If the meter nets on-site generation, provide gross consumption and generation separately.`,
    });
  }
  const sorted = [...kws].sort((a, b) => a - b);
  const p99 = sorted[Math.floor(sorted.length * 0.99)] ?? 0;
  const spikeCount = p99 > 0 ? kws.filter(v => v > p99 * SPIKE_MULTIPLIER).length : 0;
  if (spikeCount > 0) {
    issues.push({
      severity: "error",
      code: "implausible_spike",
      message: `${spikeCount} value(s) exceed ${SPIKE_MULTIPLIER}× the 99th-percentile load — implausible for a metered site; likely unit mix-up (kWh vs kW vs W) or meter fault.`,
    });
  }
  // Flatline: identical nonzero value repeated for ≥ FLATLINE_RUN_HOURS
  const runLen = Math.round(FLATLINE_RUN_HOURS * 3_600_000 / step);
  let flatlineRuns = 0, run = 1;
  for (let i = 1; i < points.length; i++) {
    if (points[i].kw === points[i - 1].kw && points[i].kw > 0) {
      run++;
      if (run === runLen) flatlineRuns++;
    } else run = 1;
  }
  if (flatlineRuns > 0) {
    issues.push({
      severity: "error",
      code: "flatline",
      message: `${flatlineRuns} period(s) of ≥${FLATLINE_RUN_HOURS}h with an identical nonzero reading — possible stuck meter or estimated (not actual) values. Investment-grade analysis requires actual measured data; obtain a corrected export or document why this pattern is genuine.`,
    });
  }

  // ── Statistics ──
  const averageKw = kws.reduce((a, b) => a + b, 0) / kws.length;
  const peakKw = Math.max(...kws);
  const hoursPerPoint = step / 3_600_000;
  const totalMWh = kws.reduce((a, b) => a + Math.max(0, b), 0) * hoursPerPoint / 1000;
  const loadFactorPct = peakKw > 0 ? (averageKw / peakKw) * 100 : 0;

  const ok = !issues.some(i => i.severity === "error");

  return {
    ok,
    resolution,
    points: points.length,
    coverageDays,
    coverageMonths,
    completenessPct,
    duplicateCount,
    missingCount,
    gapCount,
    longestGapHours,
    dstAnomalies,
    negativeCount,
    spikeCount,
    flatlineRuns,
    peakKw,
    averageKw,
    totalMWh,
    loadFactorPct,
    issues,
  };
}

function emptyReport(issues: IntervalIssue[]): IntervalValidationReport {
  return {
    ok: false, resolution: "unknown", points: 0, coverageDays: 0, coverageMonths: 0,
    completenessPct: 0, duplicateCount: 0, missingCount: 0, gapCount: 0,
    longestGapHours: 0, dstAnomalies: 0, negativeCount: 0, spikeCount: 0,
    flatlineRuns: 0, peakKw: 0, averageKw: 0, totalMWh: 0, loadFactorPct: 0, issues,
  };
}
