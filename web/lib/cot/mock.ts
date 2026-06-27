import { MARKETS, MARKETS_BY_SLUG } from "@/lib/constants/markets";
import {
  calculateBullishRatio,
  classifyBullishRatioStatus,
  classifyPriceCotAlignment,
  classifyZeroLineStatus,
  computeFlowScores,
  decomposeNetPositionChange,
  FLOW_TYPE_READS,
} from "@/lib/cot/flow";
import {
  crowdingScore,
  detectDivergence,
  percentileRank,
  zscore,
} from "@/lib/cot/indicators";
import {
  buildPriorityInstitutionalRead,
  generateMarketNarrative,
} from "@/lib/cot/narrative";
import type {
  CotFlowAnalysis,
  CotHistoryPoint,
  CotIndicators,
  CotObservation,
  CotRegime,
  Confidence,
  DominantFlowType,
  GroupName,
  Market,
  MarketSnapshot,
  PriceContext,
  PriceDataStatus,
  RegimeKey,
  TrappedSide,
} from "@/lib/cot/types";
import { hashString, round, seededRandom } from "@/lib/utils";

// ===========================================================================
// Deterministic mock data engine (Phase 1). Produces credible, reproducible
// COT snapshots so the web app runs with NO database and NO API key.
// The same logic is implemented for real data in pipeline/.
// ===========================================================================

const HISTORY_WEEKS = 260;
const LATEST_REPORT_DATE = "2026-06-23"; // most recent Tuesday

function weeklyDates(count: number): string[] {
  const dates: string[] = [];
  const end = new Date(Date.UTC(2026, 5, 23));
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(end.getTime() - i * 7 * 24 * 3600 * 1000);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

const DATES = weeklyDates(HISTORY_WEEKS);

function componentGroups(market: Market): GroupName[] {
  if (market.family === "metal" || market.family === "energy") {
    return ["managed_money", "producer_merchant", "swap_dealer", "other_reportable"];
  }
  return ["asset_manager", "leveraged_fund", "dealer", "other_reportable"];
}

function compositeMembers(market: Market): GroupName[] {
  if (market.family === "metal" || market.family === "energy") {
    return ["managed_money", "other_reportable"];
  }
  return ["asset_manager", "leveraged_fund"];
}

function compositeGroup(market: Market): GroupName {
  return market.family === "metal" || market.family === "energy"
    ? "speculative_composite"
    : "institutional_composite";
}

interface Series {
  longs: number[];
  shorts: number[];
  oi: number[];
}

function genSeries(rng: () => number, scale: number): Series {
  const longs: number[] = [];
  const shorts: number[] = [];
  const oi: number[] = [];
  let l = scale * (0.4 + rng() * 0.4);
  let s = scale * (0.4 + rng() * 0.4);
  // Slow regime drift plus weekly noise.
  let driftL = (rng() - 0.5) * scale * 0.01;
  let driftS = (rng() - 0.5) * scale * 0.01;
  for (let i = 0; i < HISTORY_WEEKS; i++) {
    if (i % 26 === 0) {
      driftL = (rng() - 0.5) * scale * 0.012;
      driftS = (rng() - 0.5) * scale * 0.012;
    }
    l = Math.max(scale * 0.05, l + driftL + (rng() - 0.5) * scale * 0.04);
    s = Math.max(scale * 0.05, s + driftS + (rng() - 0.5) * scale * 0.04);
    longs.push(Math.round(l));
    shorts.push(Math.round(s));
    oi.push(Math.round((l + s) * (1.3 + rng() * 0.4)));
  }
  return { longs, shorts, oi };
}

function sumSeries(parts: Series[]): Series {
  const n = parts[0]?.longs.length ?? 0;
  const longs = new Array<number>(n).fill(0);
  const shorts = new Array<number>(n).fill(0);
  const oi = new Array<number>(n).fill(0);
  for (const p of parts) {
    for (let i = 0; i < n; i++) {
      longs[i] = (longs[i] ?? 0) + (p.longs[i] ?? 0);
      shorts[i] = (shorts[i] ?? 0) + (p.shorts[i] ?? 0);
      oi[i] = (oi[i] ?? 0) + (p.oi[i] ?? 0);
    }
  }
  return { longs, shorts, oi };
}

function priceStatusFor(market: Market): PriceDataStatus {
  // Phase 1: prices are mocked for most families; rates intentionally left
  // unconfigured to demonstrate data-hygiene handling.
  if (market.family === "rates") return "not_configured";
  return "available";
}

function buildPriceContext(
  market: Market,
  rng: () => number,
  priceChange4w: number | null,
): PriceContext {
  const status = priceStatusFor(market);
  let state: PriceContext["state"];
  if (status !== "available" || priceChange4w === null) {
    state = "range";
  } else if (priceChange4w > 3) state = "breakout_up";
  else if (priceChange4w < -3) state = "breakout_down";
  else {
    const r = rng();
    state = r < 0.34 ? "blocked_resistance" : r < 0.67 ? "holding_support" : "range";
  }

  const labelMap: Record<PriceContext["state"], string> = {
    breakout_up: "Cassure d'une résistance weekly",
    breakout_down: "Cassure d'un support weekly",
    blocked_resistance: "Test d'une résistance weekly majeure",
    holding_support: "Tenue d'un support weekly",
    range: "Range weekly en cours",
  };

  return {
    keyLevelLabel: labelMap[state],
    state,
    priceChange4w,
    priceChange12w: priceChange4w === null ? null : round(priceChange4w * (1.5 + rng()), 1),
    status,
  };
}

function buildFlowAnalysis(
  market: Market,
  groupName: GroupName,
  series: Series,
  priceContext: PriceContext,
  divergence: boolean,
  crossedThreshold: boolean,
): CotFlowAnalysis {
  const n = series.longs.length;
  const curL = series.longs[n - 1] ?? 0;
  const curS = series.shorts[n - 1] ?? 0;
  const prevL = series.longs[n - 2] ?? curL;
  const prevS = series.shorts[n - 2] ?? curS;
  const l4 = series.longs[n - 5] ?? curL;
  const s4 = series.shorts[n - 5] ?? curS;

  const decomp = decomposeNetPositionChange(curL, curS, prevL, prevS);
  const net = curL - curS;
  const prevNet = prevL - prevS;
  const bullishRatio = calculateBullishRatio(curL, curS);
  const prevRatio = calculateBullishRatio(prevL, prevS);
  const base = (curL + curS) / 2;

  const scores = computeFlowScores(decomp, base);
  const zeroLineStatus = classifyZeroLineStatus(net, prevNet, curL + curS);
  const bullishRatioStatus = classifyBullishRatioStatus(bullishRatio, prevRatio);
  const alignment = classifyPriceCotAlignment({
    priceState: priceContext.state,
    flowType: decomp.flowType,
    crossedThreshold,
    macroContradicts: divergence,
    priceAvailable: priceContext.status === "available",
  });

  return {
    marketId: market.id,
    reportDate: LATEST_REPORT_DATE,
    groupName,
    decomposition: {
      longPositions: curL,
      shortPositions: curS,
      netPosition: net,
      longChange1w: decomp.longChange,
      shortChange1w: decomp.shortChange,
      netChange1w: decomp.netChange,
      longChange4w: curL - l4,
      shortChange4w: curS - s4,
      netChange4w: net - (l4 - s4),
      bullishRatio: round(bullishRatio, 4),
      bullishRatioChange1w: round(bullishRatio - prevRatio, 4),
      distanceTo50: round(bullishRatio - 0.5, 4),
    },
    zeroLineStatus,
    bullishRatioStatus,
    dominantFlowType: decomp.flowType,
    priceCotAlignment: alignment,
    trueBuyingScore: scores.trueBuyingScore,
    trueSellingScore: scores.trueSellingScore,
    shortCoveringScore: scores.shortCoveringScore,
    deleveragingScore: scores.deleveragingScore,
    participationScore: scores.participationScore,
    interpretation: FLOW_TYPE_READS[decomp.flowType],
  };
}

function classifyRegime(
  percentile260: number,
  z: number,
  flowType: DominantFlowType,
  divergence: boolean,
): RegimeKey {
  if (divergence) return "divergent";
  if (percentile260 >= 85 || z >= 1.8) return "crowded_longs";
  if (percentile260 <= 15 || z <= -1.8) return "crowded_shorts";
  switch (flowType) {
    case "true_buying":
      return "long_buildup";
    case "true_selling":
      return "short_buildup";
    case "short_covering":
      return "short_covering";
    case "deleveraging":
      return "long_unwind";
    case "divided_market":
      return "transition";
    case "reduced_participation":
    default:
      return "balanced";
  }
}

function trappedSideFor(regime: RegimeKey, net: number): TrappedSide {
  if (regime === "crowded_longs") return "longs";
  if (regime === "crowded_shorts") return "shorts";
  if (regime === "divergent") return net >= 0 ? "longs" : "shorts";
  if (regime === "transition") return "unclear";
  return "none";
}

function confidenceFor(
  z: number,
  dataQuality: number,
  priceAvailable: boolean,
): Confidence {
  if (dataQuality < 70 || !priceAvailable || Math.abs(z) < 0.5) return "low";
  if (Math.abs(z) > 1.5 && dataQuality >= 80) return "high";
  return "medium";
}

const RISK_BY_REGIME: Record<RegimeKey, string> = {
  crowded_longs: "Risque de squeeze baissier si le prix cesse de progresser.",
  crowded_shorts: "Risque de short covering si le support tient.",
  long_buildup: "Risque que la construction longue échoue sans cassure prix.",
  short_buildup: "Risque que la pression vendeuse se retourne en short covering.",
  long_unwind: "Risque de confondre prise de profit et vrai retournement.",
  short_covering: "Risque d'un rebond porté par le rachat plutôt que par l'achat.",
  balanced: "Risque faible : peu de contexte directionnel exploitable.",
  divergent: "Risque d'ajustement brutal lorsque prix et positionnement convergeront.",
  transition: "Risque de surinterpréter une lecture encore incomplète.",
};

function buildRegime(
  market: Market,
  regimeKey: RegimeKey,
  confidence: Confidence,
  trappedSide: TrappedSide,
  dataWarnings: string[],
): CotRegime {
  return {
    marketId: market.id,
    reportDate: LATEST_REPORT_DATE,
    regime: regimeKey,
    confidence,
    trappedSide,
    dominantRisk: RISK_BY_REGIME[regimeKey],
    summary: `${market.name} : régime de positionnement « ${regimeKey.replace(/_/g, " ")} ».`,
    analystNote: "",
    dataWarnings,
  };
}

function latestObservations(
  market: Market,
  groups: { group: GroupName; series: Series }[],
): CotObservation[] {
  return groups.map(({ group, series }) => {
    const n = series.longs.length;
    const longs = series.longs[n - 1] ?? 0;
    const shorts = series.shorts[n - 1] ?? 0;
    return {
      marketId: market.id,
      reportDate: LATEST_REPORT_DATE,
      reportType: market.cotReportType,
      groupName: group,
      longPositions: longs,
      shortPositions: shorts,
      spreadPositions: Math.round(Math.min(longs, shorts) * 0.05),
      netPosition: longs - shorts,
      openInterest: series.oi[n - 1] ?? 0,
      source: "mock",
    };
  });
}

function generateSnapshot(market: Market): MarketSnapshot {
  const rng = seededRandom(hashString(market.id));
  const scale = 40000 + Math.floor(rng() * 160000);

  const components = componentGroups(market);
  const compSeries = new Map<GroupName, Series>();
  for (const g of components) {
    compSeries.set(g, genSeries(rng, scale * (0.4 + rng() * 0.8)));
  }

  const members = compositeMembers(market);
  const composite = sumSeries(members.map((g) => compSeries.get(g)!));

  // Composite net series for percentiles / z-score.
  const netSeries = composite.longs.map((l, i) => l - (composite.shorts[i] ?? 0));
  const n = netSeries.length;
  const currentNet = netSeries[n - 1] ?? 0;
  const net4wAgo = netSeries[n - 5] ?? currentNet;
  const last52 = netSeries.slice(-52);
  const last156 = netSeries.slice(-156);
  const last260 = netSeries;

  const percentile52w = percentileRank(currentNet, last52);
  const percentile156w = percentileRank(currentNet, last156);
  const percentile260w = percentileRank(currentNet, last260);
  const z = zscore(currentNet, last260);

  // Mock price change, occasionally engineered to diverge from positioning.
  const priceAvailable = priceStatusFor(market) === "available";
  const netChange4w = currentNet - net4wAgo;
  let priceChange4w: number | null = null;
  if (priceAvailable) {
    const forceDivergence = rng() < 0.25;
    const sign = forceDivergence ? -Math.sign(netChange4w || 1) : Math.sign(netChange4w || 1);
    priceChange4w = round((sign || 1) * (0.5 + rng() * 7), 1);
  }
  const divergence = detectDivergence(netChange4w, priceChange4w);

  const priceContext = buildPriceContext(market, rng, priceChange4w);

  const compositeFlow = buildFlowAnalysis(
    market,
    compositeGroup(market),
    composite,
    priceContext,
    divergence,
    Math.abs(z) > 1.2,
  );

  const dataQuality = Math.round(72 + rng() * 28);
  const regimeKey = classifyRegime(percentile260w, z, compositeFlow.dominantFlowType, divergence);
  const trappedSide = trappedSideFor(regimeKey, currentNet);
  const confidence = confidenceFor(z, dataQuality, priceAvailable);

  const dataWarnings: string[] = [];
  if (!priceAvailable) {
    dataWarnings.push(
      "Prix non branché pour ce marché : la lecture prix / positionnement reste incomplète.",
    );
  }
  if (dataQuality < 80) {
    dataWarnings.push("Qualité de données partielle sur la fenêtre récente.");
  }

  const regime = buildRegime(market, regimeKey, confidence, trappedSide, dataWarnings);

  const indicators: CotIndicators = {
    marketId: market.id,
    reportDate: LATEST_REPORT_DATE,
    netPosition: currentNet,
    netPositionChange: currentNet - (netSeries[n - 2] ?? currentNet),
    percentile52w,
    percentile156w,
    percentile260w,
    zscore: z,
    weeksInRegime: 1 + Math.floor(rng() * 18),
    priceChange4w,
    priceChange12w: priceContext.priceChange12w,
    divergenceFlag: divergence,
    crowdingScore: crowdingScore(percentile260w, z),
    dataQualityScore: dataQuality,
    priceDataStatus: priceContext.status,
    institutionalBullishRatio: compositeFlow.decomposition.bullishRatio,
    institutionalBullishRatioChange: compositeFlow.decomposition.bullishRatioChange1w,
    zeroLineCross: compositeFlow.zeroLineStatus,
    fiftyPercentCross: compositeFlow.bullishRatioStatus,
    dominantFlowType: compositeFlow.dominantFlowType,
    priceCotAlignment: compositeFlow.priceCotAlignment,
  };

  const narrativeInput = {
    market,
    indicators,
    regime,
    priceContext,
    institutionalFlow: compositeFlow,
  };
  const narrative = generateMarketNarrative(narrativeInput);
  const priorityRead = buildPriorityInstitutionalRead(narrativeInput);
  regime.analystNote = priorityRead.conclusion;

  // Member flows shown in the FlowDecompositionCard.
  const memberFlows = members.map((g) =>
    buildFlowAnalysis(market, g, compSeries.get(g)!, priceContext, divergence, Math.abs(z) > 1.2),
  );
  const flows = [compositeFlow, ...memberFlows];

  // History (last 52 weeks) for charts.
  const history: CotHistoryPoint[] = [];
  const start = Math.max(0, n - 52);
  let priceLevel = 100;
  for (let i = start; i < n; i++) {
    if (priceChange4w !== null) {
      priceLevel += (priceChange4w / 8) * (0.6 + ((i % 5) - 2) * 0.1);
    }
    history.push({
      reportDate: DATES[i] ?? LATEST_REPORT_DATE,
      net: netSeries[i] ?? 0,
      longs: composite.longs[i] ?? 0,
      shorts: composite.shorts[i] ?? 0,
      price: priceAvailable ? round(priceLevel, 2) : null,
    });
  }

  const observations = latestObservations(
    market,
    components.map((g) => ({ group: g, series: compSeries.get(g)! })),
  );

  return {
    market,
    reportDate: LATEST_REPORT_DATE,
    indicators,
    regime,
    narrative,
    priorityRead,
    flows,
    priceContext,
    observations,
    history,
  };
}

// --- Memoised registry -----------------------------------------------------

let cache: Map<string, MarketSnapshot> | null = null;

function buildAll(): Map<string, MarketSnapshot> {
  if (cache) return cache;
  cache = new Map();
  for (const market of MARKETS) {
    if (!market.active) continue;
    cache.set(market.slug, generateSnapshot(market));
  }
  return cache;
}

export function getAllSnapshots(): MarketSnapshot[] {
  return Array.from(buildAll().values());
}

export function getSnapshotBySlug(slug: string): MarketSnapshot | undefined {
  if (!MARKETS_BY_SLUG[slug]) return undefined;
  return buildAll().get(slug);
}

export const MOCK_LATEST_REPORT_DATE = LATEST_REPORT_DATE;
