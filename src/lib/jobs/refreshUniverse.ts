/**
 * refreshUniverse.ts — Job d'univers de marchés.
 *
 * Étapes :
 *   1. Récupérer les actifs perp tradables Hyperliquid (metaAndAssetCtxs).
 *   2. Récupérer les market caps CoinGecko (/coins/markets).
 *   3. Mapper CoinGecko <-> Hyperliquid (manuel puis auto par symbole).
 *   4. Garder le top MAX_ASSETS par market cap.
 *   5. Upsert en DB (idempotent).
 *   6. Journaliser les symboles exclus / non mappés.
 *   7. Si CoinGecko échoue ou est indisponible -> fallback ranking par
 *      volume notionnel 24h (puis open interest) Hyperliquid + warning.
 */
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { fetchPerpMarkets, type HlMarket } from "@/lib/hyperliquid";
import { fetchTopMarkets, type CoinGeckoMarket } from "@/lib/coingecko";
import {
  indexMarketsBySymbol,
  resolveCoingeckoId,
} from "@/lib/symbol-map";
import { withJobRun, log } from "./logger";

export type RankingSource =
  | "coingecko_market_cap"
  | "hyperliquid_volume"
  | "hyperliquid_open_interest";

export interface UniverseAssetPlan {
  symbol: string;
  name: string;
  hyperliquidCoin: string;
  coingeckoId: string | null;
  marketCap: number | null;
  marketCapRank: number | null;
  price: number | null;
  volume24h: number | null;
  openInterest: number | null;
  rankingSource: RankingSource;
}

export interface RefreshUniverseResult {
  rankingSource: RankingSource;
  usedFallback: boolean;
  coingeckoError?: string;
  kept: UniverseAssetPlan[];
  unmapped: string[];
  excluded: number;
}

/** Construit le plan d'univers via CoinGecko (ranking market cap). */
function buildCoingeckoPlan(
  hlMarkets: HlMarket[],
  cgMarkets: CoinGeckoMarket[]
): { plan: UniverseAssetPlan[]; unmapped: string[] } {
  const bySymbol = indexMarketsBySymbol(cgMarkets);
  const byId = new Map(cgMarkets.map((m) => [m.id, m]));
  const hlByCoin = new Map(hlMarkets.map((m) => [m.coin, m]));

  const plan: UniverseAssetPlan[] = [];
  const seenCoins = new Set<string>();
  const unmapped: string[] = [];

  // On parcourt les coins Hyperliquid et on récupère leur market cap CoinGecko.
  for (const hl of hlMarkets) {
    const { coingeckoId } = resolveCoingeckoId(hl.coin, bySymbol);
    if (!coingeckoId) {
      unmapped.push(hl.coin);
      continue;
    }
    const cg = byId.get(coingeckoId);
    if (!cg || cg.market_cap == null) {
      unmapped.push(hl.coin);
      continue;
    }
    // Évite les doublons (deux coins HL pointant le même id CoinGecko : on
    // garde le premier rencontré, généralement le marché de base).
    if (seenCoins.has(coingeckoId)) continue;
    seenCoins.add(coingeckoId);

    plan.push({
      symbol: hl.coin,
      name: cg.name,
      hyperliquidCoin: hl.coin,
      coingeckoId,
      marketCap: cg.market_cap,
      marketCapRank: cg.market_cap_rank ?? null,
      price: hl.markPx ?? cg.current_price ?? null,
      volume24h: hl.dayNtlVolume ?? cg.total_volume ?? null,
      openInterest: hl.openInterestUsd ?? null,
      rankingSource: "coingecko_market_cap",
    });
    void hlByCoin;
  }

  // Tri par market cap décroissante, puis on (re)numérote le rang local.
  plan.sort((a, b) => (b.marketCap ?? 0) - (a.marketCap ?? 0));
  return { plan, unmapped };
}

/** Plan de secours : ranking par volume notionnel 24h (puis OI) Hyperliquid. */
function buildFallbackPlan(hlMarkets: HlMarket[]): {
  plan: UniverseAssetPlan[];
  source: RankingSource;
} {
  const hasVolume = hlMarkets.some((m) => (m.dayNtlVolume ?? 0) > 0);
  const source: RankingSource = hasVolume
    ? "hyperliquid_volume"
    : "hyperliquid_open_interest";

  const sorted = [...hlMarkets].sort((a, b) => {
    if (source === "hyperliquid_volume") {
      return (b.dayNtlVolume ?? 0) - (a.dayNtlVolume ?? 0);
    }
    return (b.openInterestUsd ?? 0) - (a.openInterestUsd ?? 0);
  });

  const plan: UniverseAssetPlan[] = sorted.map((hl) => ({
    symbol: hl.coin,
    name: hl.name,
    hyperliquidCoin: hl.coin,
    coingeckoId: null,
    marketCap: null,
    marketCapRank: null,
    price: hl.markPx ?? null,
    volume24h: hl.dayNtlVolume ?? null,
    openInterest: hl.openInterestUsd ?? null,
    rankingSource: source,
  }));

  return { plan, source };
}

async function persistUniverse(kept: UniverseAssetPlan[]): Promise<void> {
  const keptSymbols = kept.map((k) => k.symbol);

  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < kept.length; i++) {
      const p = kept[i]!;
      const rank =
        p.rankingSource === "coingecko_market_cap"
          ? p.marketCapRank ?? i + 1
          : i + 1;
      await tx.asset.upsert({
        where: { symbol: p.symbol },
        create: {
          symbol: p.symbol,
          name: p.name,
          hyperliquidCoin: p.hyperliquidCoin,
          coingeckoId: p.coingeckoId,
          marketType: "perp",
          marketCap: p.marketCap,
          marketCapRank: rank,
          price: p.price,
          volume24h: p.volume24h,
          openInterest: p.openInterest,
          rankingSource: p.rankingSource,
          isActive: true,
        },
        update: {
          name: p.name,
          hyperliquidCoin: p.hyperliquidCoin,
          coingeckoId: p.coingeckoId,
          marketCap: p.marketCap,
          marketCapRank: rank,
          price: p.price,
          volume24h: p.volume24h,
          openInterest: p.openInterest,
          rankingSource: p.rankingSource,
          isActive: true,
        },
      });
    }
    // Désactive les actifs qui ne font plus partie du top.
    await tx.asset.updateMany({
      where: { symbol: { notIn: keptSymbols } },
      data: { isActive: false },
    });
  });
}

export async function refreshUniverseJob(): Promise<RefreshUniverseResult> {
  return withJobRun("universe", async () => {
    const hlMarkets = await fetchPerpMarkets();
    log("universe", `Hyperliquid markets: ${hlMarkets.length}`);

    let usedFallback = false;
    let coingeckoError: string | undefined;
    let plan: UniverseAssetPlan[] = [];
    let unmapped: string[] = [];
    let rankingSource: RankingSource = "coingecko_market_cap";

    if (env.marketCapSource === "coingecko") {
      try {
        const cgMarkets = await fetchTopMarkets(300);
        log("universe", `CoinGecko markets: ${cgMarkets.length}`);
        const built = buildCoingeckoPlan(hlMarkets, cgMarkets);
        plan = built.plan;
        unmapped = built.unmapped;
        rankingSource = "coingecko_market_cap";
        if (plan.length === 0) {
          throw new Error("Aucun actif Hyperliquid mappé à une market cap CoinGecko");
        }
      } catch (err) {
        coingeckoError = err instanceof Error ? err.message : String(err);
        log("universe", `CoinGecko failed -> fallback: ${coingeckoError}`);
        usedFallback = true;
      }
    } else {
      usedFallback = true;
    }

    if (usedFallback) {
      const fb = buildFallbackPlan(hlMarkets);
      plan = fb.plan;
      rankingSource = fb.source;
      unmapped = [];
    }

    const kept = plan.slice(0, env.maxAssets);
    const excluded = plan.length - kept.length;

    await persistUniverse(kept);

    if (unmapped.length > 0) {
      log("universe", `Non mappés (exclus): ${unmapped.join(", ")}`);
    }
    log(
      "universe",
      `Gardés: ${kept.length} (source=${rankingSource}, fallback=${usedFallback})`
    );

    const result: RefreshUniverseResult = {
      rankingSource,
      usedFallback,
      coingeckoError,
      kept,
      unmapped,
      excluded,
    };

    return {
      result,
      message: `top ${kept.length} via ${rankingSource}${usedFallback ? " (fallback)" : ""}`,
      meta: {
        rankingSource,
        usedFallback,
        coingeckoError,
        keptCount: kept.length,
        unmappedCount: unmapped.length,
        unmapped: unmapped.slice(0, 50),
      },
    };
  });
}
