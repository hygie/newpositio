import {
  ALIGNMENT_READS,
  BULLISH_RATIO_LABELS,
  FLOW_TYPE_READS,
  ZERO_LINE_LABELS,
} from "@/lib/cot/flow";
import { getRegime } from "@/lib/cot/regimes";
import type {
  CotFlowAnalysis,
  CotIndicators,
  CotRegime,
  Confidence,
  Market,
  MarketNarrative,
  PriceContext,
  PriorityInstitutionalRead,
} from "@/lib/cot/types";

// ===========================================================================
// Deterministic narrative engine. Sober, macro, pedagogical.
// NEVER says buy/sell/signal. Mirrors pipeline/positio_pipeline/narratives.py.
//
// Editorial rules enforced here:
//  - never over-interpret the net position in isolation,
//  - always explain WHY the net moved (true buying vs short covering, etc.),
//  - a strong read must mention what would invalidate it,
//  - a weak read is owned as weak; missing data stays visible.
// ===========================================================================

const CONFIDENCE_LABELS: Record<Confidence, string> = {
  low: "faible",
  medium: "modérée",
  high: "élevée",
};

function percentileWord(p: number): string {
  if (p >= 85) return "un extrême haut";
  if (p >= 65) return "une zone haute";
  if (p <= 15) return "un extrême bas";
  if (p <= 35) return "une zone basse";
  return "une zone médiane";
}

function macroWord(market: Market): string {
  return market.macroSensitivity.slice(0, 3).join(", ");
}

export interface NarrativeInput {
  market: Market;
  indicators: CotIndicators;
  regime: CotRegime;
  priceContext: PriceContext;
  institutionalFlow: CotFlowAnalysis;
}

export function generateMarketNarrative(input: NarrativeInput): MarketNarrative {
  const { market, indicators, regime, priceContext, institutionalFlow } = input;
  const regimeDef = getRegime(regime.regime);
  const flowRead = FLOW_TYPE_READS[institutionalFlow.dominantFlowType];
  const alignmentRead = ALIGNMENT_READS[indicators.priceCotAlignment];

  const summary = `Sur ${market.name}, le positionnement se situe dans ${percentileWord(
    indicators.percentile260w,
  )} (${regimeDef.label.toLowerCase()}). ${regimeDef.pedagogy}`;

  const positioningRead = `${flowRead} Le net est ${
    indicators.netPosition >= 0 ? "positif" : "négatif"
  } (${ZERO_LINE_LABELS[indicators.zeroLineCross].toLowerCase()}), avec un ratio acheteur de ${(
    indicators.institutionalBullishRatio * 100
  ).toFixed(0)} % (${BULLISH_RATIO_LABELS[indicators.fiftyPercentCross].toLowerCase()}).`;

  const pricePositioningRead =
    priceContext.status === "unavailable" || priceContext.status === "not_configured"
      ? `Le prix n'est pas encore branché pour ${market.name} : la lecture reste incomplète tant que la confirmation prix n'est pas disponible. ${alignmentRead}`
      : `Niveau clé : ${priceContext.keyLevelLabel}. ${alignmentRead}`;

  const trappedRead = buildTrappedRead(regime, indicators);

  const dominantRisk = regime.dominantRisk;

  const whatToWatchNext = `${regimeDef.vigilance} Contexte macro à surveiller : ${macroWord(
    market,
  )}.`;

  const cautionNote = buildCautionNote(indicators, market);

  return {
    marketId: market.id,
    reportDate: indicators.reportDate,
    summary,
    positioningRead,
    pricePositioningRead,
    trappedRead,
    dominantRisk,
    whatToWatchNext,
    cautionNote,
  };
}

function buildTrappedRead(regime: CotRegime, indicators: CotIndicators): string {
  switch (regime.trappedSide) {
    case "longs":
      return `Les longs sont les plus exposés : un positionnement tendu (crowding ${indicators.crowdingScore}/100) sans progression du prix alimente le risque de débouclage.`;
    case "shorts":
      return `Les shorts sont les plus exposés : si le prix refuse de casser le support, un short covering peut se déclencher (crowding ${indicators.crowdingScore}/100).`;
    case "unclear":
      return "Aucun camp n'est clairement piégé : le positionnement n'est pas assez tendu pour identifier un déséquilibre exploitable.";
    case "none":
    default:
      return "Pas de camp manifestement piégé à ce stade : le positionnement reste dans une zone gérable.";
  }
}

function buildCautionNote(indicators: CotIndicators, market: Market): string {
  const notes: string[] = [];
  if (indicators.priceDataStatus !== "available") {
    notes.push(
      "Le prix n'est pas branché : toute lecture prix / positionnement reste provisoire.",
    );
  }
  if (indicators.dataQualityScore < 70) {
    notes.push("La qualité des données est partielle : interpréter avec prudence.");
  }
  if (market.family === "rates") {
    notes.push(
      "Sur les taux, le positionnement leveraged est en partie lié au basis trade : à ne pas lire comme un pari directionnel pur.",
    );
  }
  if (notes.length === 0) {
    notes.push(
      "Le COT accompagne le mouvement mais ne fournit pas le timing : attendre la confirmation prix.",
    );
  }
  return notes.join(" ");
}

// --- Priority institutional read (Price First, the headline block) ---------

export function buildPriorityInstitutionalRead(
  input: NarrativeInput,
): PriorityInstitutionalRead {
  const { market, indicators, regime, priceContext, institutionalFlow } = input;
  const decomp = institutionalFlow.decomposition;

  const groupLabel =
    market.family === "metal" || market.family === "energy"
      ? "Managed Money + Other Reportables (composite spéculatif)"
      : "Asset Managers + Leveraged Funds (composite institutionnel)";

  return {
    keyPriceLevel:
      priceContext.status === "available"
        ? priceContext.keyLevelLabel
        : `Niveau technique à confirmer (prix non branché) — ${priceContext.keyLevelLabel}`,
    institutionalParticipation: `${groupLabel} : net ${decomp.netPosition >= 0 ? "+" : ""}${Math.round(
      decomp.netPosition,
    ).toLocaleString("fr-FR")} contrats, ratio acheteur ${(decomp.bullishRatio * 100).toFixed(0)} %.`,
    flowDecomposition: FLOW_TYPE_READS[institutionalFlow.dominantFlowType],
    regimeThresholds: `${ZERO_LINE_LABELS[indicators.zeroLineCross]} · ${
      BULLISH_RATIO_LABELS[indicators.fiftyPercentCross]
    } (distance au seuil 50 % : ${(decomp.distanceTo50 * 100).toFixed(1)} pts).`,
    priceCotAlignment: ALIGNMENT_READS[indicators.priceCotAlignment],
    macroConfirmation: buildMacroConfirmation(market, indicators),
    conclusion: buildConclusion(regime, indicators),
    confidence: regime.confidence,
    dominantRisk: regime.dominantRisk,
    invalidation: buildInvalidation(regime, priceContext),
    whatToWatchNext: getRegime(regime.regime).vigilance,
  };
}

function buildMacroConfirmation(market: Market, indicators: CotIndicators): string {
  const macro = macroWord(market);
  if (indicators.divergenceFlag) {
    return `Contexte macro à surveiller (${macro}) : une divergence prix / positionnement est détectée, la lecture macro doit arbitrer.`;
  }
  return `Contexte macro principal : ${macro}. À ce stade, pas de contradiction macro flagrante, mais la confirmation reste à valider.`;
}

function buildConclusion(regime: CotRegime, indicators: CotIndicators): string {
  const biais =
    indicators.netPosition >= 0
      ? "contexte plutôt haussier en positionnement"
      : "contexte plutôt baissier en positionnement";
  const confidence = CONFIDENCE_LABELS[regime.confidence];
  return `${regime.summary} En synthèse : ${biais}, confiance ${confidence}. Cette lecture est un contexte, pas un signal d'entrée.`;
}

function buildInvalidation(regime: CotRegime, priceContext: PriceContext): string {
  if (priceContext.status !== "available") {
    return "La lecture serait invalidée par un comportement de prix contraire au positionnement, une fois le prix branché.";
  }
  switch (regime.trappedSide) {
    case "longs":
      return "Lecture invalidée si le prix casse à la hausse avec participation acheteuse réelle plutôt que short covering.";
    case "shorts":
      return "Lecture invalidée si le prix casse le support avec de vrais shorts plutôt qu'une simple réduction de longs.";
    default:
      return "Lecture invalidée si le prix franchit le niveau clé dans le sens opposé au positionnement dominant.";
  }
}

/** One-line regime synthesis for cards. */
export function summarizeRegime(regime: CotRegime): string {
  return getRegime(regime.regime).description;
}
