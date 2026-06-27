/**
 * bias-data.ts — Accès aux données pour les routes API. Convertit les rows
 * Prisma (BigInt, enums string) en DTO JSON propres, calcule la fraîcheur des
 * données, l'info de ranking, et les indicateurs "limited history" /
 * "recently changed".
 */
import { prisma } from "@/lib/db";
import {
  TIMEFRAMES,
  TF_MIN_CANDLES,
  TF_DURATION_MS,
} from "@/lib/timeframes";
import type { Bias, Direction, Timeframe } from "@/lib/bias/ifvg-engine";
import type {
  AssetBiasRowDTO,
  AssetDetailDTO,
  BiasChangeDTO,
  DataFreshness,
  IfvgZoneDTO,
  RankingInfoDTO,
  TimeframeBiasDTO,
} from "./dto";

const RECENT_PERIODS = 3; // un biais est "récent" si confirmé < 3 périodes

function asBias(v: string): Bias {
  return v === "bullish" || v === "bearish" ? v : "neutral";
}
function asDir(v: string | null): Direction | null {
  return v === "bullish" || v === "bearish" ? v : null;
}
function asStatus(v: string | null): "active" | "invalidated" | null {
  return v === "active" || v === "invalidated" ? v : null;
}

/** Compte des bougies clôturées par (assetId, timeframe). */
async function closedCountsByAsset(): Promise<
  Map<string, Record<Timeframe, number>>
> {
  const groups = await prisma.candle.groupBy({
    by: ["assetId", "timeframe"],
    where: { isClosed: true },
    _count: { _all: true },
  });
  const map = new Map<string, Record<Timeframe, number>>();
  for (const g of groups) {
    const rec =
      map.get(g.assetId) ??
      ({ "1w": 0, "1d": 0, "4h": 0, "1h": 0 } as Record<Timeframe, number>);
    if ((TIMEFRAMES as string[]).includes(g.timeframe)) {
      rec[g.timeframe as Timeframe] = g._count._all;
    }
    map.set(g.assetId, rec);
  }
  return map;
}

function buildTimeframeDTO(
  tf: Timeframe,
  state:
    | {
        bias: string;
        lastIfvgType: string | null;
        lastIfvgTime: bigint | null;
        lastIfvgBottom: number | null;
        lastIfvgTop: number | null;
        lastIfvgStatus: string | null;
        lastClose: number | null;
      }
    | undefined,
  closedCount: number,
  now: number
): TimeframeBiasDTO {
  const lastIfvgTime =
    state?.lastIfvgTime != null ? Number(state.lastIfvgTime) : null;
  const recentlyChanged =
    lastIfvgTime != null &&
    now - lastIfvgTime <= RECENT_PERIODS * TF_DURATION_MS[tf];

  return {
    timeframe: tf,
    bias: asBias(state?.bias ?? "neutral"),
    lastIfvgType: asDir(state?.lastIfvgType ?? null),
    lastIfvgTime,
    lastIfvgBottom: state?.lastIfvgBottom ?? null,
    lastIfvgTop: state?.lastIfvgTop ?? null,
    lastIfvgStatus: asStatus(state?.lastIfvgStatus ?? null),
    lastClose: state?.lastClose ?? null,
    closedCount,
    limitedHistory: closedCount < TF_MIN_CANDLES[tf],
    recentlyChanged,
  };
}

/** Construit toutes les lignes de biais (table + matrice). */
export async function getBiasRows(
  now: number = Date.now()
): Promise<AssetBiasRowDTO[]> {
  const assets = await prisma.asset.findMany({
    where: { isActive: true },
    orderBy: { marketCapRank: "asc" },
    include: { biasStates: true, biasSnapshot: true },
  });
  const counts = await closedCountsByAsset();

  return assets.map((a) => {
    const stateByTf = new Map(a.biasStates.map((s) => [s.timeframe, s]));
    const closed =
      counts.get(a.id) ??
      ({ "1w": 0, "1d": 0, "4h": 0, "1h": 0 } as Record<Timeframe, number>);

    const biases = {} as Record<Timeframe, TimeframeBiasDTO>;
    for (const tf of TIMEFRAMES) {
      biases[tf] = buildTimeframeDTO(
        tf,
        stateByTf.get(tf),
        closed[tf],
        now
      );
    }

    const limitedHistory = TIMEFRAMES.some((tf) => biases[tf].limitedHistory);
    const recentlyChanged = TIMEFRAMES.some((tf) => biases[tf].recentlyChanged);

    return {
      id: a.id,
      symbol: a.symbol,
      name: a.name,
      hyperliquidCoin: a.hyperliquidCoin,
      coingeckoId: a.coingeckoId,
      marketType: a.marketType,
      marketCap: a.marketCap,
      marketCapRank: a.marketCapRank,
      price: a.price,
      volume24h: a.volume24h,
      openInterest: a.openInterest,
      rankingSource: a.rankingSource,
      isActive: a.isActive,
      updatedAt: a.updatedAt.getTime(),
      biases,
      alignmentScore: a.biasSnapshot?.alignmentScore ?? 0,
      alignmentLabel: a.biasSnapshot?.alignmentLabel ?? "Mixed / neutral",
      limitedHistory,
      recentlyChanged,
    } satisfies AssetBiasRowDTO;
  });
}

export function rankingInfo(rankingSource: string): RankingInfoDTO {
  const usedFallback = rankingSource !== "coingecko_market_cap";
  const label =
    rankingSource === "coingecko_market_cap"
      ? "CoinGecko market cap"
      : rankingSource === "hyperliquid_volume"
        ? "Fallback ranking : volume 24h Hyperliquid"
        : "Fallback ranking : open interest Hyperliquid";
  return { source: rankingSource, usedFallback, label };
}

/** Détermine la fraîcheur globale à partir du dernier job de biais réussi. */
export async function computeFreshness(
  now: number = Date.now()
): Promise<{ freshness: DataFreshness; lastBias: number | null }> {
  const lastBiasOk = await prisma.jobRun.findFirst({
    where: { job: "bias", status: "success" },
    orderBy: { startedAt: "desc" },
  });
  const lastErr = await prisma.jobRun.findFirst({
    where: { status: "error" },
    orderBy: { startedAt: "desc" },
  });

  const lastBias = lastBiasOk?.finishedAt?.getTime() ?? null;
  if (!lastBias) {
    return { freshness: lastErr ? "error" : "stale", lastBias: null };
  }
  // Fenêtre de fraîcheur : 2x la cadence H1 (la plus rapide) = 30 min.
  const staleAfter = 30 * 60 * 1000;
  let freshness: DataFreshness = now - lastBias <= staleAfter ? "fresh" : "stale";
  // Une erreur survenue après le dernier succès dégrade le statut.
  if (lastErr?.finishedAt && lastErr.finishedAt.getTime() > lastBias) {
    freshness = "error";
  }
  return { freshness, lastBias };
}

/** Détail complet d'un actif (panneau latéral). */
export async function getAssetDetail(
  symbol: string,
  now: number = Date.now()
): Promise<AssetDetailDTO | null> {
  const asset = await prisma.asset.findUnique({
    where: { symbol },
    include: { biasStates: true, biasSnapshot: true },
  });
  if (!asset) return null;

  const counts = await closedCountsByAsset();
  const closed =
    counts.get(asset.id) ??
    ({ "1w": 0, "1d": 0, "4h": 0, "1h": 0 } as Record<Timeframe, number>);
  const stateByTf = new Map(asset.biasStates.map((s) => [s.timeframe, s]));

  const biases = {} as Record<Timeframe, TimeframeBiasDTO>;
  for (const tf of TIMEFRAMES) {
    biases[tf] = buildTimeframeDTO(tf, stateByTf.get(tf), closed[tf], now);
  }
  const limitedHistory = TIMEFRAMES.some((tf) => biases[tf].limitedHistory);
  const recentlyChanged = TIMEFRAMES.some((tf) => biases[tf].recentlyChanged);

  // Dernier IFVG confirmé (déterminant) par timeframe.
  const lastIfvgByTimeframe = {} as Record<Timeframe, IfvgZoneDTO | null>;
  for (const tf of TIMEFRAMES) {
    const st = stateByTf.get(tf);
    if (st?.lastIfvgId) {
      const ifvg = await prisma.ifvg.findUnique({
        where: { id: st.lastIfvgId },
      });
      lastIfvgByTimeframe[tf] = ifvg
        ? {
            id: ifvg.id,
            type: asDir(ifvg.type) ?? "bullish",
            originalFvgType: asDir(ifvg.originalFvgType) ?? "bullish",
            bottom: ifvg.bottom,
            top: ifvg.top,
            confirmationTime: Number(ifvg.confirmationTime),
            status: asStatus(ifvg.status) ?? "active",
            invalidatedAtCandleTime:
              ifvg.invalidatedAtCandleTime != null
                ? Number(ifvg.invalidatedAtCandleTime)
                : null,
          }
        : null;
    } else {
      lastIfvgByTimeframe[tf] = null;
    }
  }

  // Historique des changements de biais : derniers IFVG confirmés (tous TF),
  // triés du plus récent au plus ancien.
  const recentIfvgs = await prisma.ifvg.findMany({
    where: { assetId: asset.id },
    orderBy: { confirmationTime: "desc" },
    take: 12,
  });
  const recentChanges: BiasChangeDTO[] = recentIfvgs.map((i) => ({
    timeframe: i.timeframe as Timeframe,
    type: asDir(i.type) ?? "bullish",
    bottom: i.bottom,
    top: i.top,
    confirmationTime: Number(i.confirmationTime),
    status: asStatus(i.status) ?? "active",
  }));

  // Mini-série de prix H1 (200 dernières bougies clôturées).
  const priceRows = await prisma.candle.findMany({
    where: { assetId: asset.id, timeframe: "1h", isClosed: true },
    orderBy: { openTime: "desc" },
    take: 200,
  });
  const priceSeries = priceRows
    .reverse()
    .map((c) => ({
      openTime: Number(c.openTime),
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));

  return {
    id: asset.id,
    symbol: asset.symbol,
    name: asset.name,
    hyperliquidCoin: asset.hyperliquidCoin,
    coingeckoId: asset.coingeckoId,
    marketType: asset.marketType,
    marketCap: asset.marketCap,
    marketCapRank: asset.marketCapRank,
    price: asset.price,
    volume24h: asset.volume24h,
    openInterest: asset.openInterest,
    rankingSource: asset.rankingSource,
    isActive: asset.isActive,
    updatedAt: asset.updatedAt.getTime(),
    biases,
    alignmentScore: asset.biasSnapshot?.alignmentScore ?? 0,
    alignmentLabel: asset.biasSnapshot?.alignmentLabel ?? "Mixed / neutral",
    limitedHistory,
    recentlyChanged,
    lastIfvgByTimeframe,
    recentChanges,
    priceSeries,
  };
}
