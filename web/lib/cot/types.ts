// ===========================================================================
// Positio — COT domain types (shared between data layer, logic and UI).
// ===========================================================================

export type MarketFamily = "fx" | "index" | "metal" | "energy" | "rates";

export type CotReportType = "TFF" | "Disaggregated" | "Legacy";

/** Interpretation direction: does a higher futures price favour the base asset? */
export type InterpretationSense = "direct" | "inverse";

export interface Market {
  id: string;
  slug: string;
  name: string;
  family: MarketFamily;
  futuresSymbol: string;
  cotReportType: CotReportType;
  cftcMarketCode: string;
  description: string;
  unit: string;
  /** "direct": price up = base asset strong. "inverse": e.g. read USD via EUR/USD. */
  interpretationSense: InterpretationSense;
  macroSensitivity: string[];
  methodologyNotes: string;
  active: boolean;
}

/** Trader group, normalised across report types. */
export type GroupName =
  // TFF (FX / indices)
  | "asset_manager"
  | "leveraged_fund"
  | "dealer"
  | "other_reportable"
  // Disaggregated (commodities)
  | "managed_money"
  | "producer_merchant"
  | "swap_dealer"
  // Composite, computed by Positio
  | "institutional_composite"
  | "speculative_composite";

export interface CotObservation {
  marketId: string;
  reportDate: string; // ISO date
  reportType: CotReportType;
  groupName: GroupName;
  longPositions: number;
  shortPositions: number;
  spreadPositions: number;
  netPosition: number;
  openInterest: number;
  source: DataSourceMode;
}

export type DataSourceMode = "mock" | "cftc" | "cftc+prices";

export type PriceDataStatus =
  | "available"
  | "partial"
  | "unavailable"
  | "not_configured";

export interface CotIndicators {
  marketId: string;
  reportDate: string;
  netPosition: number;
  netPositionChange: number;
  percentile52w: number;
  percentile156w: number;
  percentile260w: number;
  zscore: number;
  weeksInRegime: number;
  priceChange4w: number | null;
  priceChange12w: number | null;
  divergenceFlag: boolean;
  crowdingScore: number; // 0..100
  dataQualityScore: number; // 0..100
  priceDataStatus: PriceDataStatus;
  // Price First additions
  institutionalBullishRatio: number; // 0..1
  institutionalBullishRatioChange: number;
  zeroLineCross: ZeroLineStatus;
  fiftyPercentCross: BullishRatioStatus;
  dominantFlowType: DominantFlowType;
  priceCotAlignment: PriceCotAlignment;
}

// --- Regimes ---------------------------------------------------------------

export type RegimeKey =
  | "crowded_longs"
  | "crowded_shorts"
  | "long_buildup"
  | "short_buildup"
  | "long_unwind"
  | "short_covering"
  | "balanced"
  | "divergent"
  | "transition";

export type Confidence = "low" | "medium" | "high";
export type RiskLevel = "low" | "moderate" | "elevated" | "high";
export type TrappedSide = "longs" | "shorts" | "none" | "unclear";

export interface CotRegime {
  marketId: string;
  reportDate: string;
  regime: RegimeKey;
  confidence: Confidence;
  trappedSide: TrappedSide;
  dominantRisk: string;
  summary: string;
  analystNote: string;
  dataWarnings: string[];
}

// --- Price First / Flow analysis ------------------------------------------

export type ZeroLineStatus =
  | "net_positive"
  | "net_negative"
  | "crossing_above_zero"
  | "crossing_below_zero"
  | "near_zero";

export type BullishRatioStatus =
  | "sellers_dominant"
  | "transition"
  | "buyers_dominant"
  | "cross_above_50"
  | "cross_below_50";

export type DominantFlowType =
  | "true_buying"
  | "short_covering"
  | "true_selling"
  | "deleveraging"
  | "divided_market"
  | "reduced_participation";

export type PriceCotAlignment =
  | "breakout_confirmed"
  | "breakout_without_participation"
  | "cot_strong_price_blocked"
  | "bearish_cot_price_holds"
  | "bullish_cot_price_fails"
  | "profit_taking"
  | "aggressive_short_build"
  | "aggressive_long_build"
  | "incomplete";

/** Raw price-action context fed into the alignment classifier. */
export interface PriceContext {
  keyLevelLabel: string; // e.g. "Résistance weekly 1.1200"
  /** "breakout_up" | "breakout_down" | "blocked_resistance" | "holding_support" | "range" */
  state:
    | "breakout_up"
    | "breakout_down"
    | "blocked_resistance"
    | "holding_support"
    | "range";
  priceChange4w: number | null;
  priceChange12w: number | null;
  status: PriceDataStatus;
}

export interface FlowDecomposition {
  longPositions: number;
  shortPositions: number;
  netPosition: number;
  longChange1w: number;
  shortChange1w: number;
  netChange1w: number;
  longChange4w: number;
  shortChange4w: number;
  netChange4w: number;
  bullishRatio: number;
  bullishRatioChange1w: number;
  distanceTo50: number;
}

export interface CotFlowAnalysis {
  marketId: string;
  reportDate: string;
  groupName: GroupName;
  decomposition: FlowDecomposition;
  zeroLineStatus: ZeroLineStatus;
  bullishRatioStatus: BullishRatioStatus;
  dominantFlowType: DominantFlowType;
  priceCotAlignment: PriceCotAlignment;
  trueBuyingScore: number; // 0..100
  trueSellingScore: number;
  shortCoveringScore: number;
  deleveragingScore: number;
  participationScore: number;
  interpretation: string;
}

// --- Narrative -------------------------------------------------------------

export interface MarketNarrative {
  marketId: string;
  reportDate: string;
  summary: string;
  positioningRead: string;
  pricePositioningRead: string;
  trappedRead: string;
  dominantRisk: string;
  whatToWatchNext: string;
  cautionNote: string;
}

/** The "Lecture institutionnelle prioritaire" block (Price First). */
export interface PriorityInstitutionalRead {
  keyPriceLevel: string;
  institutionalParticipation: string;
  flowDecomposition: string;
  regimeThresholds: string;
  priceCotAlignment: string;
  macroConfirmation: string;
  conclusion: string;
  confidence: Confidence;
  dominantRisk: string;
  invalidation: string;
  whatToWatchNext: string;
}

// --- Aggregates served to the UI ------------------------------------------

export interface MarketSnapshot {
  market: Market;
  reportDate: string;
  indicators: CotIndicators;
  regime: CotRegime;
  narrative: MarketNarrative;
  priorityRead: PriorityInstitutionalRead;
  /** Flow analysis per priority group (institutional / speculative composite first). */
  flows: CotFlowAnalysis[];
  priceContext: PriceContext;
  observations: CotObservation[];
  history: CotHistoryPoint[];
}

export interface CotHistoryPoint {
  reportDate: string;
  net: number;
  longs: number;
  shorts: number;
  price: number | null;
}

export interface IngestionRun {
  id: string;
  jobName: string;
  startedAt: string;
  finishedAt: string | null;
  status: "running" | "success" | "error";
  mode: DataSourceMode;
  source: string;
  sourceReportDate: string | null;
  rowsFetched: number;
  rowsInserted: number;
  rowsUpdated: number;
  errorMessage: string | null;
}
