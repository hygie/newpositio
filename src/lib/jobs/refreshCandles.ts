/**
 * refreshCandles.ts — Job de récupération OHLCV.
 *
 * Pour chaque actif actif (top N) et chaque timeframe (W, D, H4, H1) :
 *   1. Récupère les bougies Hyperliquid (candleSnapshot, pagination temporelle).
 *   2. Upsert en DB (idempotent : insertion des nouvelles + rafraîchissement
 *      des plus récentes).
 *   3. Marque isClosed UNIQUEMENT pour les bougies dont la clôture est passée
 *      (openTime + durée <= now). La bougie en cours n'est jamais marquée
 *      clôturée et ne sera donc jamais utilisée pour confirmer FVG/IFVG/biais.
 */
import { prisma } from "@/lib/db";
import { fetchCandles } from "@/lib/hyperliquid";
import {
  TIMEFRAMES,
  TF_MIN_CANDLES,
  TF_DURATION_MS,
} from "@/lib/timeframes";
import type { Timeframe } from "@/lib/bias/ifvg-engine";
import { withJobRun, log } from "./logger";

const REFRESH_TAIL = 5; // nb de bougies récentes rafraîchies (valeurs + isClosed)

export interface RefreshCandlesOptions {
  /** Limiter aux timeframes données (par défaut : toutes). */
  timeframes?: Timeframe[];
  /** Limiter à certains symboles (par défaut : tous les actifs actifs). */
  symbols?: string[];
}

async function refreshAssetTimeframe(
  assetId: string,
  coin: string,
  timeframe: Timeframe,
  now: number
): Promise<{ fetched: number; closed: number }> {
  const min = TF_MIN_CANDLES[timeframe];
  const duration = TF_DURATION_MS[timeframe];
  const candles = await fetchCandles(coin, timeframe, min, now);
  if (candles.length === 0) return { fetched: 0, closed: 0 };

  const isClosed = (openTime: number) => openTime + duration <= now;
  let closedCount = 0;

  // Insertion en masse des nouvelles bougies (les historiques ne changent pas).
  await prisma.candle.createMany({
    data: candles.map((c) => {
      const closed = isClosed(c.openTime);
      if (closed) closedCount++;
      return {
        assetId,
        timeframe,
        openTime: BigInt(c.openTime),
        closeTime: BigInt(c.closeTime),
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
        isClosed: closed,
      };
    }),
  });

  // Rafraîchit les dernières bougies (valeurs susceptibles d'évoluer +
  // bascule isClosed quand la bougie vient de se clôturer).
  const tail = candles.slice(-REFRESH_TAIL);
  for (const c of tail) {
    const closed = isClosed(c.openTime);
    await prisma.candle.update({
      where: {
        assetId_timeframe_openTime: {
          assetId,
          timeframe,
          openTime: BigInt(c.openTime),
        },
      },
      data: {
        closeTime: BigInt(c.closeTime),
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
        volume: c.volume,
        isClosed: closed,
      },
    });
  }

  return { fetched: candles.length, closed: closedCount };
}

export interface RefreshCandlesResult {
  assets: number;
  timeframes: Timeframe[];
  totalFetched: number;
  errors: { symbol: string; timeframe: Timeframe; error: string }[];
}

export async function refreshCandlesJob(
  options: RefreshCandlesOptions = {}
): Promise<RefreshCandlesResult> {
  return withJobRun("candles", async () => {
    const timeframes = options.timeframes ?? TIMEFRAMES;
    const now = Date.now();

    const assets = await prisma.asset.findMany({
      where: {
        isActive: true,
        ...(options.symbols ? { symbol: { in: options.symbols } } : {}),
      },
      orderBy: { marketCapRank: "asc" },
    });

    let totalFetched = 0;
    const errors: RefreshCandlesResult["errors"] = [];

    for (const asset of assets) {
      for (const tf of timeframes) {
        try {
          const { fetched } = await refreshAssetTimeframe(
            asset.id,
            asset.hyperliquidCoin,
            tf,
            now
          );
          totalFetched += fetched;
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          errors.push({ symbol: asset.symbol, timeframe: tf, error: msg });
          log("candles", `ERR ${asset.symbol} ${tf}: ${msg}`);
        }
      }
    }

    log(
      "candles",
      `assets=${assets.length} tf=${timeframes.join(",")} fetched=${totalFetched} errors=${errors.length}`
    );

    const result: RefreshCandlesResult = {
      assets: assets.length,
      timeframes,
      totalFetched,
      errors,
    };

    return {
      result,
      message: `${assets.length} actifs, ${totalFetched} bougies, ${errors.length} erreurs`,
      meta: { ...result, errors: errors.slice(0, 30) },
    };
  });
}
