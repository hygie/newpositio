import type { DominantFlowType } from "@/lib/cot/types";

// ===========================================================================
// Market-specific reads: USD inversion, DXY validation, Gold deleveraging.
// Mirrors pipeline/positio_pipeline/special_reads.py.
// ===========================================================================

export interface UsdRead {
  usdBias: "bullish_usd" | "bearish_usd" | "neutral_usd";
  text: string;
}

/**
 * Reads an EUR/USD-style position from the USD's point of view (inverted).
 * net EUR/USD up = dollar under pressure; institutionals long EUR/USD = bearish USD.
 */
export function invertFxReadForUsd(
  netPosition: number,
  netChange1w: number,
  flowType: DominantFlowType,
): UsdRead {
  let usdBias: UsdRead["usdBias"];
  if (netChange1w > 0) usdBias = "bearish_usd";
  else if (netChange1w < 0) usdBias = "bullish_usd";
  else usdBias = "neutral_usd";

  const directionWord =
    netPosition > 0 ? "majoritairement long EUR/USD" : "majoritairement short EUR/USD";
  const usdWord = netPosition > 0 ? "donc bearish dollar" : "donc bullish dollar";

  let qualifier = "";
  if (flowType === "short_covering") {
    qualifier =
      " La hausse vient surtout d'un short covering EUR/USD : la pression baissière sur le dollar est moins franche qu'une vraie accumulation.";
  } else if (flowType === "deleveraging") {
    qualifier =
      " La baisse vient surtout d'une réduction des longs EUR/USD : soutien du dollar par défaut plus que vraie demande.";
  }

  return {
    usdBias,
    text: `Positionnement institutionnel ${directionWord} (${usdWord}). Sur une semaine, la variation est ${
      netChange1w > 0 ? "favorable à l'euro / défavorable au dollar" : netChange1w < 0 ? "favorable au dollar" : "stable"
    }.${qualifier}`,
  };
}

export type ChecklistStatus = "confirms" | "contradicts" | "neutral";

export interface ChecklistItem {
  label: string;
  status: ChecklistStatus;
  note: string;
}

export interface DxyValidationChecklist {
  items: ChecklistItem[];
  verdict: "credible_bullish_usd" | "credible_bearish_usd" | "suspect" | "mixed";
  warning: string;
}

export interface DxyInputs {
  eurusdBreaksDown: boolean;
  usdjpyBreaksUp: boolean;
  gbpusdBreaksDown: boolean;
  /** EUR/USD COT degrades via REAL shorts (true) or only via long reduction (false). */
  eurusdRealShorts: boolean;
  dxyBreaksResistance: boolean;
}

/**
 * Reads the dollar as a basket, not via EUR/USD alone. A credible bullish-USD
 * read requires several legs to confirm AND EUR/USD weakness via real shorts,
 * not just long reduction.
 */
export function buildDxyValidationChecklist(
  inputs: DxyInputs,
): DxyValidationChecklist {
  const items: ChecklistItem[] = [
    {
      label: "DXY casse une résistance ?",
      status: inputs.dxyBreaksResistance ? "confirms" : "neutral",
      note: inputs.dxyBreaksResistance
        ? "Le panier dollar valide techniquement."
        : "Le panier dollar n'a pas encore cassé.",
    },
    {
      label: "EUR/USD casse un support ?",
      status: inputs.eurusdBreaksDown ? "confirms" : "contradicts",
      note: inputs.eurusdBreaksDown
        ? "L'euro cède, cohérent avec un dollar fort."
        : "L'euro tient : lecture dollar fragile.",
    },
    {
      label: "USD/JPY casse une résistance ?",
      status: inputs.usdjpyBreaksUp ? "confirms" : "neutral",
      note: inputs.usdjpyBreaksUp
        ? "Le yen confirme la force du dollar."
        : "Le yen ne confirme pas encore.",
    },
    {
      label: "GBP/USD casse un support ?",
      status: inputs.gbpusdBreaksDown ? "confirms" : "neutral",
      note: inputs.gbpusdBreaksDown
        ? "La livre confirme la lecture."
        : "La livre ne confirme pas.",
    },
    {
      label: "COT EUR/USD se dégrade par de vrais shorts ?",
      status: inputs.eurusdRealShorts ? "confirms" : "contradicts",
      note: inputs.eurusdRealShorts
        ? "Vraie pression vendeuse EUR/USD : lecture dollar plus crédible."
        : "Dégradation surtout par réduction de longs : lecture dollar suspecte.",
    },
  ];

  const confirms = items.filter((i) => i.status === "confirms").length;
  const contradicts = items.filter((i) => i.status === "contradicts").length;

  let verdict: DxyValidationChecklist["verdict"];
  if (confirms >= 4 && contradicts === 0) verdict = "credible_bullish_usd";
  else if (contradicts >= 2) verdict = "suspect";
  else verdict = "mixed";

  return {
    items,
    verdict,
    warning:
      "Le DXY ne capture pas toute la dynamique du dollar mondial, notamment face au yuan et aux devises asiatiques.",
  };
}

export type GoldRead =
  | "speculative_accumulation"
  | "deleveraging"
  | "regime_change"
  | "structural_support_bad_timing";

export interface GoldReadResult {
  read: GoldRead;
  label: string;
  text: string;
}

export interface GoldInputs {
  longChange: number;
  shortChange: number;
  priceBreaksSupport: boolean;
  priceContinuesUp: boolean;
  realRatesContradict: boolean;
  centralBankDemand: boolean;
}

/**
 * Gold-specific priority read: distinguish speculative accumulation,
 * deleveraging, regime change, and structural-support-but-bad-timing.
 */
export function buildGoldDeleveragingRead(inputs: GoldInputs): GoldReadResult {
  const {
    longChange,
    shortChange,
    priceBreaksSupport,
    priceContinuesUp,
    realRatesContradict,
    centralBankDemand,
  } = inputs;

  if (longChange > 0 && priceContinuesUp && !realRatesContradict) {
    return {
      read: "speculative_accumulation",
      label: "Accumulation spéculative",
      text: "Les longs managed money progressent, le prix continue, et taux réels / dollar ne contredisent pas : participation acheteuse de qualité.",
    };
  }

  if (longChange < 0 && shortChange > Math.abs(longChange) && priceBreaksSupport) {
    return {
      read: "regime_change",
      label: "Changement de régime",
      text: "Les longs reculent, les shorts augmentent et le prix casse un support important : le débouclage tactique est confirmé par le prix.",
    };
  }

  if (centralBankDemand && longChange < 0) {
    return {
      read: "structural_support_bad_timing",
      label: "Soutien structurel, timing défavorable",
      text: "Le soutien structurel (banques centrales) reste présent, mais les positions futures se réduisent : il ne suffit pas à fournir un timing haussier si le prix casse.",
    };
  }

  return {
    read: "deleveraging",
    label: "Deleveraging",
    text: "Les longs diminuent progressivement, les shorts n'augmentent pas fortement, le net baisse : le mouvement ressemble davantage à une prise de profit qu'à une vente agressive contre l'or.",
  };
}
