/**
 * persistence.ts — Pont entre le moteur pur (ifvg-engine) et la base Prisma.
 *
 * Pour un actif et une timeframe :
 *   - charge les bougies CLÔTURÉES depuis la DB ;
 *   - calcule FVG / IFVG / biais via le moteur ;
 *   - persiste FVG, IFVG et BiasState de façon idempotente.
 *
 * Pour un actif complet :
 *   - agrège les 4 timeframes en un BiasSnapshot multi-timeframe.
 *
 * Idempotence : chaque calcul reconstruit l'état FVG/IFVG depuis l'historique
 * (déterministe), donc on remplace l'état persistant de la (asset, timeframe)
 * concernée à chaque exécution.
 */
import { prisma } from "@/lib/db";
import {
  computeBiasDetailed,
  filterClosedCandles,
  alignmentScore,
  alignmentLabel,
  type CandleInput,
  type Timeframe,
  type BiasResult,
} from "@/lib/bias/ifvg-engine";
import { TIMEFRAMES, TF_MIN_CANDLES, TF_SNAPSHOT_KEY } from "@/lib/timeframes";

function pid(assetId: string, tf: Timeframe, engineId: string): string {
  return `${assetId}:${tf}:${engineId}`;
}

async function loadClosedCandles(
  assetId: string,
  timeframe: Timeframe,
  now: number
): Promise<CandleInput[]> {
  const rows = await prisma.candle.findMany({
    where: { assetId, timeframe },
    orderBy: { openTime: "asc" },
  });
  const candles: CandleInput[] = rows.map((r) => ({
    openTime: Number(r.openTime),
    closeTime: Number(r.closeTime),
    open: r.open,
    high: r.high,
    low: r.low,
    close: r.close,
    volume: r.volume,
    isClosed: r.isClosed,
  }));
  return filterClosedCandles(candles, timeframe, now);
}

export interface TfComputeResult {
  timeframe: Timeframe;
  bias: BiasResult;
  closedCount: number;
  limitedHistory: boolean;
}

/**
 * Calcule et persiste FVG / IFVG / BiasState pour une (asset, timeframe).
 */
export async function computeAndPersistTimeframe(
  assetId: string,
  timeframe: Timeframe,
  now: number = Date.now()
): Promise<TfComputeResult> {
  const candles = await loadClosedCandles(assetId, timeframe, now);
  const detail = computeBiasDetailed(candles);
  const minRequired = TF_MIN_CANDLES[timeframe];
  const limitedHistory = candles.length < minRequired;

  const determiningPersistId = detail.determiningIfvg
    ? pid(assetId, timeframe, detail.determiningIfvg.id)
    : null;

  await prisma.$transaction(async (tx) => {
    // Remplace l'état FVG/IFVG de cette (asset, timeframe).
    await tx.ifvg.deleteMany({ where: { assetId, timeframe } });
    await tx.fvg.deleteMany({ where: { assetId, timeframe } });

    if (detail.fvgs.length > 0) {
      await tx.fvg.createMany({
        data: detail.fvgs.map((f) => ({
          id: pid(assetId, timeframe, f.id),
          assetId,
          timeframe,
          type: f.type,
          bottom: f.bottom,
          top: f.top,
          createdAtCandleTime: BigInt(f.createdAtCandleTime),
          status: f.status,
          convertedAtCandleTime:
            f.convertedAtCandleTime != null
              ? BigInt(f.convertedAtCandleTime)
              : null,
          convertedToIfvgType: f.convertedToIfvgType ?? null,
        })),
      });
    }

    if (detail.ifvgs.length > 0) {
      await tx.ifvg.createMany({
        data: detail.ifvgs.map((i) => ({
          id: pid(assetId, timeframe, i.id),
          assetId,
          timeframe,
          type: i.type,
          originalFvgType: i.originalFvgType,
          originalFvgId: pid(assetId, timeframe, i.originalFvgId),
          bottom: i.bottom,
          top: i.top,
          confirmationTime: BigInt(i.confirmationTime),
          status: i.status,
          invalidatedAtCandleTime:
            i.invalidatedAtCandleTime != null
              ? BigInt(i.invalidatedAtCandleTime)
              : null,
        })),
      });
    }

    const r = detail.result;
    await tx.biasState.upsert({
      where: { assetId_timeframe: { assetId, timeframe } },
      create: {
        assetId,
        timeframe,
        bias: r.bias,
        lastIfvgId: determiningPersistId,
        lastIfvgType: r.lastIfvgType,
        lastIfvgTime: r.lastIfvgTime != null ? BigInt(r.lastIfvgTime) : null,
        lastIfvgBottom: r.lastIfvgBottom,
        lastIfvgTop: r.lastIfvgTop,
        lastIfvgStatus: r.lastIfvgStatus,
        lastClose: r.lastClose,
      },
      update: {
        bias: r.bias,
        lastIfvgId: determiningPersistId,
        lastIfvgType: r.lastIfvgType,
        lastIfvgTime: r.lastIfvgTime != null ? BigInt(r.lastIfvgTime) : null,
        lastIfvgBottom: r.lastIfvgBottom,
        lastIfvgTop: r.lastIfvgTop,
        lastIfvgStatus: r.lastIfvgStatus,
        lastClose: r.lastClose,
      },
    });
  });

  return {
    timeframe,
    bias: detail.result,
    closedCount: candles.length,
    limitedHistory,
  };
}

export interface AssetBiasResult {
  assetId: string;
  perTimeframe: Record<Timeframe, TfComputeResult>;
  alignmentScore: number;
  alignmentLabel: string;
  limitedHistory: boolean;
}

/**
 * Calcule les 4 timeframes d'un actif, persiste BiasState, puis construit le
 * BiasSnapshot multi-timeframe. Chaque timeframe est calculée INDÉPENDAMMENT.
 */
export async function computeAndPersistAsset(
  assetId: string,
  now: number = Date.now()
): Promise<AssetBiasResult> {
  const perTimeframe = {} as Record<Timeframe, TfComputeResult>;
  for (const tf of TIMEFRAMES) {
    perTimeframe[tf] = await computeAndPersistTimeframe(assetId, tf, now);
  }

  const weekly = perTimeframe["1w"].bias;
  const daily = perTimeframe["1d"].bias;
  const h4 = perTimeframe["4h"].bias;
  const h1 = perTimeframe["1h"].bias;

  const score = alignmentScore(
    weekly.bias,
    daily.bias,
    h4.bias,
    h1.bias
  );
  const label = alignmentLabel(score);

  await prisma.biasSnapshot.upsert({
    where: { assetId },
    create: {
      assetId,
      weeklyBias: weekly.bias,
      dailyBias: daily.bias,
      h4Bias: h4.bias,
      h1Bias: h1.bias,
      weeklyLastIfvgStatus: weekly.lastIfvgStatus,
      dailyLastIfvgStatus: daily.lastIfvgStatus,
      h4LastIfvgStatus: h4.lastIfvgStatus,
      h1LastIfvgStatus: h1.lastIfvgStatus,
      alignmentScore: score,
      alignmentLabel: label,
      timestamp: new Date(),
    },
    update: {
      weeklyBias: weekly.bias,
      dailyBias: daily.bias,
      h4Bias: h4.bias,
      h1Bias: h1.bias,
      weeklyLastIfvgStatus: weekly.lastIfvgStatus,
      dailyLastIfvgStatus: daily.lastIfvgStatus,
      h4LastIfvgStatus: h4.lastIfvgStatus,
      h1LastIfvgStatus: h1.lastIfvgStatus,
      alignmentScore: score,
      alignmentLabel: label,
      timestamp: new Date(),
    },
  });

  const limitedHistory = TIMEFRAMES.some(
    (tf) => perTimeframe[tf].limitedHistory
  );

  // (TF_SNAPSHOT_KEY est conservé pour mapping côté API/UI.)
  void TF_SNAPSHOT_KEY;

  return {
    assetId,
    perTimeframe,
    alignmentScore: score,
    alignmentLabel: label,
    limitedHistory,
  };
}
