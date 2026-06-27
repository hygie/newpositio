import {
  buildDxyValidationChecklist,
  buildGoldDeleveragingRead,
  invertFxReadForUsd,
  type DxyValidationChecklist,
  type GoldReadResult,
  type UsdRead,
} from "@/lib/cot/special-reads";
import type { MarketSnapshot } from "@/lib/cot/types";

// ===========================================================================
// Builds the market-specific special reads from generated snapshots. Keeps
// the special-read math (special-reads.ts) pure and UI-agnostic.
// ===========================================================================

export function buildUsdRead(eurusd: MarketSnapshot): UsdRead {
  const f = eurusd.flows[0]!;
  return invertFxReadForUsd(
    f.decomposition.netPosition,
    f.decomposition.netChange1w,
    f.dominantFlowType,
  );
}

export function buildDxyChecklist(
  eurusd: MarketSnapshot,
  jpy: MarketSnapshot | undefined,
  gbp: MarketSnapshot | undefined,
): DxyValidationChecklist {
  const eurusdBreaksDown = eurusd.priceContext.state === "breakout_down";
  const gbpusdBreaksDown = gbp?.priceContext.state === "breakout_down";
  // USD/JPY up corresponds to a Japanese Yen futures breakdown.
  const usdjpyBreaksUp = jpy?.priceContext.state === "breakout_down";
  const eurusdRealShorts = eurusd.flows[0]!.dominantFlowType === "true_selling";

  return buildDxyValidationChecklist({
    eurusdBreaksDown,
    usdjpyBreaksUp: Boolean(usdjpyBreaksUp),
    gbpusdBreaksDown: Boolean(gbpusdBreaksDown),
    eurusdRealShorts,
    dxyBreaksResistance: eurusdBreaksDown || Boolean(gbpusdBreaksDown),
  });
}

export function buildGoldRead(gold: MarketSnapshot): GoldReadResult {
  const f = gold.flows[0]!;
  return buildGoldDeleveragingRead({
    longChange: f.decomposition.longChange1w,
    shortChange: f.decomposition.shortChange1w,
    priceBreaksSupport: gold.priceContext.state === "breakout_down",
    priceContinuesUp: gold.priceContext.state === "breakout_up",
    realRatesContradict: gold.indicators.divergenceFlag,
    centralBankDemand: true,
  });
}
