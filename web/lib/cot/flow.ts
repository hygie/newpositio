import { clamp, round } from "@/lib/utils";
import type {
  BullishRatioStatus,
  DominantFlowType,
  PriceContext,
  PriceCotAlignment,
  ZeroLineStatus,
} from "@/lib/cot/types";

// ===========================================================================
// Price First / COT Confirmation — pure, deterministic classifiers.
// Mirrors pipeline/positio_pipeline/flow.py. Fully unit-tested.
//
// The COT is never read in isolation. It answers one question: when price
// reaches an important level, do institutionals accompany, contradict or
// trap the move? Net position alone can mislead — always decompose it.
// ===========================================================================

/** % bullish = longs / (longs + shorts). Returns 0.5 when no positions. */
export function calculateBullishRatio(longs: number, shorts: number): number {
  const denom = longs + shorts;
  if (denom <= 0) return 0.5;
  return clamp(longs / denom, 0, 1);
}

/** Status of the net position relative to the zero line. */
export function classifyZeroLineStatus(
  net: number,
  previousNet: number,
  scale = 0,
): ZeroLineStatus {
  const band = scale > 0 ? scale * 0.03 : 0;
  const crossedUp = previousNet < 0 && net >= 0;
  const crossedDown = previousNet > 0 && net <= 0;
  if (crossedUp) return "crossing_above_zero";
  if (crossedDown) return "crossing_below_zero";
  if (band > 0 && Math.abs(net) <= band) return "near_zero";
  return net >= 0 ? "net_positive" : "net_negative";
}

/** Status of the bullish ratio relative to the 50 % threshold. */
export function classifyBullishRatioStatus(
  ratio: number,
  previousRatio: number,
): BullishRatioStatus {
  const crossUp = previousRatio < 0.5 && ratio >= 0.5;
  const crossDown = previousRatio > 0.5 && ratio <= 0.5;
  if (crossUp) return "cross_above_50";
  if (crossDown) return "cross_below_50";
  if (ratio < 0.45) return "sellers_dominant";
  if (ratio > 0.55) return "buyers_dominant";
  return "transition";
}

export interface NetDecomposition {
  longChange: number;
  shortChange: number;
  netChange: number;
  /** Share of the net change attributable to the long leg (0..1). */
  longDriver: number;
  /** Share of the net change attributable to the short leg (0..1). */
  shortDriver: number;
  flowType: DominantFlowType;
}

type Dir = "up" | "flat" | "down";

function direction(change: number, base: number): Dir {
  const threshold = Math.max(Math.abs(base) * 0.015, 1);
  if (change > threshold) return "up";
  if (change < -threshold) return "down";
  return "flat";
}

/**
 * Decompose WHY the net position moved. The same net change can mean very
 * different things (real buying vs short covering, real selling vs
 * deleveraging) — that distinction is the whole point of Positio.
 */
export function decomposeNetPositionChange(
  currentLongs: number,
  currentShorts: number,
  previousLongs: number,
  previousShorts: number,
): NetDecomposition {
  const longChange = currentLongs - previousLongs;
  const shortChange = currentShorts - previousShorts;
  const netChange = longChange - shortChange;

  const base = (currentLongs + currentShorts + previousLongs + previousShorts) / 2;
  const longDir = direction(longChange, base);
  const shortDir = direction(shortChange, base);

  const flowType = classifyDominantFlowType(longDir, shortDir);

  // Contribution of each leg to the net move (a falling short raises net).
  const longContrib = Math.abs(longChange);
  const shortContrib = Math.abs(shortChange);
  const total = longContrib + shortContrib || 1;

  return {
    longChange,
    shortChange,
    netChange,
    longDriver: round(longContrib / total, 3),
    shortDriver: round(shortContrib / total, 3),
    flowType,
  };
}

/** Decision table over (longs direction, shorts direction). */
export function classifyDominantFlowType(
  longDir: Dir,
  shortDir: Dir,
): DominantFlowType {
  const table: Record<Dir, Record<Dir, DominantFlowType>> = {
    up: {
      up: "divided_market",
      flat: "true_buying",
      down: "true_buying",
    },
    flat: {
      up: "true_selling",
      flat: "reduced_participation",
      down: "short_covering",
    },
    down: {
      up: "true_selling",
      flat: "deleveraging",
      down: "reduced_participation",
    },
  };
  return table[longDir][shortDir];
}

export interface FlowScores {
  trueBuyingScore: number;
  trueSellingScore: number;
  shortCoveringScore: number;
  deleveragingScore: number;
  participationScore: number;
}

/** 0..100 intensity scores derived from the decomposition. */
export function computeFlowScores(
  decomp: NetDecomposition,
  base: number,
): FlowScores {
  const scale = Math.max(base, 1);
  const longUp = Math.max(decomp.longChange, 0) / scale;
  const longDown = Math.max(-decomp.longChange, 0) / scale;
  const shortUp = Math.max(decomp.shortChange, 0) / scale;
  const shortDown = Math.max(-decomp.shortChange, 0) / scale;
  const norm = (x: number) => clamp(Math.round(x * 600), 0, 100);

  return {
    trueBuyingScore: norm(longUp + shortDown * 0.5),
    trueSellingScore: norm(shortUp + longDown * 0.5),
    shortCoveringScore: norm(shortDown - longUp * 0.5),
    deleveragingScore: norm(longDown - shortUp * 0.5),
    participationScore: norm(Math.abs(decomp.longChange) + Math.abs(decomp.shortChange)),
  };
}

export interface AlignmentInput {
  priceState: PriceContext["state"];
  flowType: DominantFlowType;
  crossedThreshold: boolean;
  macroContradicts: boolean;
  priceAvailable: boolean;
}

const BULLISH_FLOWS: DominantFlowType[] = ["true_buying", "short_covering"];
const BEARISH_FLOWS: DominantFlowType[] = ["true_selling", "deleveraging"];

/**
 * Classify how price action and COT participation line up. Price is read
 * FIRST: the COT only confirms, contradicts or qualifies the move.
 */
export function classifyPriceCotAlignment(
  input: AlignmentInput,
): PriceCotAlignment {
  const { priceState, flowType, crossedThreshold, macroContradicts, priceAvailable } =
    input;

  if (!priceAvailable) return "incomplete";

  switch (priceState) {
    case "breakout_up":
      if (flowType === "true_buying") {
        if (macroContradicts) return "breakout_without_participation";
        return crossedThreshold ? "breakout_confirmed" : "aggressive_long_build";
      }
      return "breakout_without_participation";

    case "breakout_down":
      if (flowType === "true_selling") {
        if (macroContradicts) return "breakout_without_participation";
        return crossedThreshold ? "breakout_confirmed" : "aggressive_short_build";
      }
      return "breakout_without_participation";

    case "blocked_resistance":
      if (flowType === "true_buying") return "cot_strong_price_blocked";
      if (BULLISH_FLOWS.includes(flowType)) return "bullish_cot_price_fails";
      return "incomplete";

    case "holding_support":
      if (BEARISH_FLOWS.includes(flowType)) return "bearish_cot_price_holds";
      return "incomplete";

    case "range":
    default:
      if (flowType === "deleveraging") return "profit_taking";
      if (flowType === "reduced_participation") return "profit_taking";
      return "incomplete";
  }
}

// --- French UI labels ------------------------------------------------------

export const ZERO_LINE_LABELS: Record<ZeroLineStatus, string> = {
  net_positive: "Net positif",
  net_negative: "Net négatif",
  crossing_above_zero: "Franchissement au-dessus de zéro",
  crossing_below_zero: "Franchissement sous zéro",
  near_zero: "Proche de zéro / transition",
};

export const BULLISH_RATIO_LABELS: Record<BullishRatioStatus, string> = {
  sellers_dominant: "Vendeurs dominants (<45 %)",
  transition: "Zone de bascule (45–55 %)",
  buyers_dominant: "Acheteurs dominants (>55 %)",
  cross_above_50: "Passage au-dessus de 50 %",
  cross_below_50: "Passage sous 50 %",
};

export const FLOW_TYPE_LABELS: Record<DominantFlowType, string> = {
  true_buying: "Vraie accumulation acheteuse",
  short_covering: "Short covering",
  true_selling: "Vraie pression vendeuse",
  deleveraging: "Deleveraging / prise de profit",
  divided_market: "Marché divisé",
  reduced_participation: "Réduction de participation",
};

export const FLOW_TYPE_READS: Record<DominantFlowType, string> = {
  true_buying:
    "Les longs progressent réellement pendant que les shorts reculent ou stagnent : participation acheteuse de qualité, sous réserve de confirmation prix.",
  short_covering:
    "La hausse du net vient surtout d'une réduction des shorts. Soutien possible, mais moins puissant qu'une vraie accumulation acheteuse.",
  true_selling:
    "Les shorts progressent fortement pendant que les longs reculent ou stagnent : pression vendeuse active, à confirmer par le prix.",
  deleveraging:
    "La baisse du net vient surtout d'une réduction des longs. Cela ressemble davantage à une prise de profit qu'à une vente directionnelle forte.",
  divided_market:
    "Longs et shorts augmentent simultanément : désaccord institutionnel et volatilité possible. Le signal COT est moins clair.",
  reduced_participation:
    "Longs et shorts diminuent : baisse du levier et marché moins engagé. Prudence sur les conclusions directionnelles.",
};

export const ALIGNMENT_LABELS: Record<PriceCotAlignment, string> = {
  breakout_confirmed: "Cassure confirmée par le COT",
  breakout_without_participation: "Cassure sans participation",
  cot_strong_price_blocked: "COT fort mais prix bloqué",
  bearish_cot_price_holds: "COT baissier mais prix tient",
  bullish_cot_price_fails: "COT haussier mais prix échoue",
  profit_taking: "Prise de profit / deleveraging",
  aggressive_short_build: "Construction short agressive",
  aggressive_long_build: "Construction longue agressive",
  incomplete: "Lecture incomplète",
};

export const ALIGNMENT_READS: Record<PriceCotAlignment, string> = {
  breakout_confirmed:
    "Le mouvement de prix est accompagné par une participation institutionnelle cohérente.",
  breakout_without_participation:
    "La cassure est techniquement visible mais la participation institutionnelle reste insuffisante.",
  cot_strong_price_blocked:
    "Le consensus existe mais le prix ne le valide pas encore. Risque de piège ou de crowded trade.",
  bearish_cot_price_holds:
    "Malgré la pression de positionnement, le prix refuse de casser. Divergence à surveiller.",
  bullish_cot_price_fails:
    "La participation acheteuse ne suffit pas encore à produire une cassure valide.",
  profit_taking:
    "La baisse du net ressemble davantage à une réduction d'exposition qu'à une vente agressive.",
  aggressive_short_build:
    "La pression vendeuse est active et confirmée par le prix.",
  aggressive_long_build:
    "La pression acheteuse est active et confirmée par le prix.",
  incomplete:
    "La lecture reste incomplète tant que le seuil technique n'est pas franchi ou que le prix manque.",
};

/** Sober tone token per alignment, for PriceCotAlignmentBadge. */
export const ALIGNMENT_TONE: Record<
  PriceCotAlignment,
  "indigo" | "graphite" | "amber" | "rose" | "emerald" | "zinc"
> = {
  breakout_confirmed: "emerald",
  aggressive_long_build: "indigo",
  aggressive_short_build: "graphite",
  breakout_without_participation: "amber",
  cot_strong_price_blocked: "amber",
  bullish_cot_price_fails: "amber",
  bearish_cot_price_holds: "rose",
  profit_taking: "zinc",
  incomplete: "zinc",
};
