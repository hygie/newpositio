// ===========================================================================
// Locale-aware formatters (fr-FR). Tabular numerals are applied via CSS.
// ===========================================================================

const NF = new Intl.NumberFormat("fr-FR");
const NF_SIGNED = new Intl.NumberFormat("fr-FR", { signDisplay: "exceptZero" });

export function formatNumber(value: number): string {
  return NF.format(Math.round(value));
}

export function formatSigned(value: number): string {
  return NF_SIGNED.format(Math.round(value));
}

export function formatPercent(value: number, decimals = 0): string {
  return `${(value * 100).toFixed(decimals)} %`;
}

export function formatPct1(value: number): string {
  return `${value.toFixed(1)} %`;
}

export function formatChangePct(value: number | null): string {
  if (value === null) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)} %`;
}

export function formatDate(iso: string): string {
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
