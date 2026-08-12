// ── Calculator snapshot normalization ────────────────────────────────────────
// The snapshot arrives from a public endpoint, so every field is coerced to a
// bounded, known-type shape. Malformed fields are dropped; a snapshot with no
// usable data is discarded entirely (stored as NULL).
const num = (v: unknown): number | undefined =>
  typeof v === "number" && Number.isFinite(v) ? v : undefined;
const bool = (v: unknown): boolean | undefined =>
  typeof v === "boolean" ? v : undefined;
const str = (v: unknown, max = 40): string | undefined =>
  typeof v === "string" && v.length <= max ? v : undefined;

export function normalizeCalculatorSnapshot(raw: unknown): Record<string, unknown> | undefined {
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const o = raw as Record<string, unknown>;
  const scenarios = Array.isArray(o.scenarios)
    ? o.scenarios
        .slice(0, 5)
        .filter((s): s is Record<string, unknown> => s != null && typeof s === "object" && !Array.isArray(s))
        .map(s => ({
          label: str(s.label, 60),
          annualBenefit: num(s.annualBenefit),
          paybackYears: num(s.paybackYears),
          tenYearReturn: num(s.tenYearReturn),
          roi10Pct: num(s.roi10Pct),
        }))
    : undefined;
  const snap = {
    batteryKwh: num(o.batteryKwh),
    batteryKw: num(o.batteryKw),
    annualConsumption: num(o.annualConsumption),
    solarKwp: num(o.solarKwp),
    vpp: bool(o.vpp),
    tariff: str(o.tariff),
    location: str(o.location),
    scenarios,
  };
  const hasData =
    Object.values(snap).some(v => v !== undefined) &&
    (snap.batteryKwh !== undefined || (scenarios && scenarios.length > 0));
  return hasData ? snap : undefined;
}
