/**
 * timeframes.ts — Constantes partagées sur les timeframes : durées, libellés,
 * historique minimum à charger, et cadence de rafraîchissement recommandée.
 */
import type { Timeframe } from "./bias/ifvg-engine";

export const TIMEFRAMES: Timeframe[] = ["1w", "1d", "4h", "1h"];

export const TF_LABEL: Record<Timeframe, string> = {
  "1w": "W",
  "1d": "D",
  "4h": "H4",
  "1h": "H1",
};

export const TF_FULL_LABEL: Record<Timeframe, string> = {
  "1w": "Weekly",
  "1d": "Daily",
  "4h": "H4",
  "1h": "H1",
};

export const TF_DURATION_MS: Record<Timeframe, number> = {
  "1w": 7 * 24 * 60 * 60 * 1000,
  "1d": 24 * 60 * 60 * 1000,
  "4h": 4 * 60 * 60 * 1000,
  "1h": 60 * 60 * 1000,
};

/**
 * Historique MINIMUM de bougies clôturées à charger pour calculer
 * correctement les FVG / IFVG. En dessous, on affiche un warning
 * "Limited history" et on ne fabrique pas de biais.
 */
export const TF_MIN_CANDLES: Record<Timeframe, number> = {
  "1w": 120,
  "1d": 250,
  "4h": 500,
  "1h": 1000,
};

/** Cadence de refresh recommandée par timeframe (en minutes). */
export const TF_REFRESH_MINUTES: Record<Timeframe, number> = {
  "1w": 360, // 6h
  "1d": 60, // 1h
  "4h": 30,
  "1h": 15,
};

/** Univers / market caps : toutes les 6h. */
export const UNIVERSE_REFRESH_MINUTES = 360;

export function isTimeframe(value: string): value is Timeframe {
  return (TIMEFRAMES as string[]).includes(value);
}

/** Mappe une timeframe vers la clé de colonne BiasSnapshot. */
export const TF_SNAPSHOT_KEY: Record<
  Timeframe,
  "weekly" | "daily" | "h4" | "h1"
> = {
  "1w": "weekly",
  "1d": "daily",
  "4h": "h4",
  "1h": "h1",
};
