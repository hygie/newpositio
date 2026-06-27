import { clamp, round } from "@/lib/utils";

// ===========================================================================
// Pure indicator math. Mirrors pipeline/positio_pipeline/indicators.py.
// ===========================================================================

/** Percentile rank (0..100) of `value` within `series` (inclusive). */
export function percentileRank(value: number, series: number[]): number {
  if (series.length === 0) return 50;
  const below = series.filter((v) => v <= value).length;
  return round((below / series.length) * 100, 1);
}

export function mean(series: number[]): number {
  if (series.length === 0) return 0;
  return series.reduce((a, b) => a + b, 0) / series.length;
}

export function stddev(series: number[]): number {
  if (series.length < 2) return 0;
  const m = mean(series);
  const variance =
    series.reduce((acc, v) => acc + (v - m) ** 2, 0) / (series.length - 1);
  return Math.sqrt(variance);
}

export function zscore(value: number, series: number[]): number {
  const sd = stddev(series);
  if (sd === 0) return 0;
  return round((value - mean(series)) / sd, 2);
}

/**
 * Crowding score 0..100 — how stretched the positioning is, blending the
 * long-window percentile distance from the middle with the |z-score|.
 */
export function crowdingScore(percentile260w: number, z: number): number {
  const fromMiddle = Math.abs(percentile260w - 50) / 50; // 0..1
  const zComponent = clamp(Math.abs(z) / 2.5, 0, 1);
  return Math.round(clamp(fromMiddle * 60 + zComponent * 40, 0, 100));
}

/**
 * Divergence flag — price and net positioning point in opposite directions
 * over the same window. Returns false when price is unavailable.
 */
export function detectDivergence(
  netChange: number,
  priceChange: number | null,
): boolean {
  if (priceChange === null) return false;
  if (Math.abs(priceChange) < 0.5) return false;
  return Math.sign(netChange) !== 0 && Math.sign(netChange) !== Math.sign(priceChange);
}
