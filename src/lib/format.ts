/**
 * format.ts — Formatage de nombres, prix, market cap, dates (FR).
 */

export function formatPrice(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  let digits = 2;
  if (abs < 0.0001) digits = 8;
  else if (abs < 0.01) digits = 6;
  else if (abs < 1) digits = 4;
  else if (abs < 100) digits = 2;
  else digits = 2;
  return value.toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: digits,
  });
}

export function formatCompact(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  if (value === 0) return "0";
  const units = [
    { v: 1e12, s: " T" },
    { v: 1e9, s: " Md" },
    { v: 1e6, s: " M" },
    { v: 1e3, s: " k" },
  ];
  for (const u of units) {
    if (Math.abs(value) >= u.v) {
      return (value / u.v).toLocaleString("fr-FR", {
        maximumFractionDigits: 2,
      }) + u.s;
    }
  }
  return value.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
}

export function formatUsd(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return "$" + formatCompact(value);
}

export function formatZone(
  bottom: number | null | undefined,
  top: number | null | undefined
): string {
  if (bottom == null || top == null) return "—";
  return `${formatPrice(bottom)} → ${formatPrice(top)}`;
}

const dtf = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatDateTime(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) return "—";
  return dtf.format(new Date(ms));
}

export function formatRelative(ms: number | null | undefined): string {
  if (ms == null || !Number.isFinite(ms)) return "—";
  const diff = Date.now() - ms;
  const sec = Math.round(diff / 1000);
  if (sec < 60) return `il y a ${sec}s`;
  const min = Math.round(sec / 60);
  if (min < 60) return `il y a ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.round(h / 24);
  return `il y a ${d} j`;
}
