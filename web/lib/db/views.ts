import type {
  BullishRatioStatus,
  Confidence,
  DominantFlowType,
  MarketFamily,
  MarketSnapshot,
  PriceCotAlignment,
  PriceDataStatus,
  RegimeKey,
  ZeroLineStatus,
} from "@/lib/cot/types";

// ===========================================================================
// Compact view-models served to the radar and screener (trimmed payloads).
// ===========================================================================

export interface RadarItem {
  slug: string;
  name: string;
  family: MarketFamily;
  reportDate: string;
  priceCotAlignment: PriceCotAlignment;
  dominantFlowType: DominantFlowType;
  zeroLineStatus: ZeroLineStatus;
  bullishRatioStatus: BullishRatioStatus;
  bullishRatio: number;
  regime: RegimeKey;
  confidence: Confidence;
  netPosition: number;
  netChange1w: number;
  percentile260w: number;
  crowdingScore: number;
  priceDataStatus: PriceDataStatus;
  divergenceFlag: boolean;
  hasDataWarning: boolean;
}

export interface ScreenerRow extends RadarItem {
  percentile52w: number;
  percentile156w: number;
  zscore: number;
  weeksInRegime: number;
  dataQualityScore: number;
  trueBuying: boolean;
  trueSelling: boolean;
  shortCovering: boolean;
  deleveraging: boolean;
  priceConfirmed: boolean;
}

function priceConfirmed(alignment: PriceCotAlignment): boolean {
  return (
    alignment === "breakout_confirmed" ||
    alignment === "aggressive_long_build" ||
    alignment === "aggressive_short_build"
  );
}

export function toRadarItem(s: MarketSnapshot): RadarItem {
  const f = s.flows[0]!;
  return {
    slug: s.market.slug,
    name: s.market.name,
    family: s.market.family,
    reportDate: s.reportDate,
    priceCotAlignment: s.indicators.priceCotAlignment,
    dominantFlowType: s.indicators.dominantFlowType,
    zeroLineStatus: s.indicators.zeroLineCross,
    bullishRatioStatus: s.indicators.fiftyPercentCross,
    bullishRatio: s.indicators.institutionalBullishRatio,
    regime: s.regime.regime,
    confidence: s.regime.confidence,
    netPosition: s.indicators.netPosition,
    netChange1w: f.decomposition.netChange1w,
    percentile260w: s.indicators.percentile260w,
    crowdingScore: s.indicators.crowdingScore,
    priceDataStatus: s.indicators.priceDataStatus,
    divergenceFlag: s.indicators.divergenceFlag,
    hasDataWarning: s.regime.dataWarnings.length > 0,
  };
}

export function toScreenerRow(s: MarketSnapshot): ScreenerRow {
  const base = toRadarItem(s);
  const f = s.flows[0]!;
  const flow = s.indicators.dominantFlowType;
  return {
    ...base,
    percentile52w: s.indicators.percentile52w,
    percentile156w: s.indicators.percentile156w,
    zscore: s.indicators.zscore,
    weeksInRegime: s.indicators.weeksInRegime,
    dataQualityScore: s.indicators.dataQualityScore,
    trueBuying: flow === "true_buying",
    trueSelling: flow === "true_selling",
    shortCovering: flow === "short_covering",
    deleveraging: flow === "deleveraging",
    priceConfirmed: priceConfirmed(s.indicators.priceCotAlignment),
    netChange1w: f.decomposition.netChange1w,
  };
}
