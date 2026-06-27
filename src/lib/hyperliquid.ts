/**
 * hyperliquid.ts — Client de l'API publique Hyperliquid Info.
 *   POST https://api.hyperliquid.xyz/info
 *
 * Deux usages :
 *   1. metaAndAssetCtxs  -> univers perp tradable + mark/mid/OI/volume.
 *   2. candleSnapshot    -> OHLCV par coin/intervalle (pagination temporelle).
 *
 * On ne suppose JAMAIS un historique illimité : la récupération des bougies
 * se fait par fenêtres temporelles successives, avec retry/backoff via
 * fetchJson, jusqu'à couvrir l'historique minimum requis.
 */
import { env } from "./env";
import { fetchJson } from "./http";
import { TF_DURATION_MS } from "./timeframes";
import type { Timeframe } from "./bias/ifvg-engine";

// --- Types de réponse Hyperliquid -----------------------------------------

export interface HlUniverseAsset {
  name: string; // ex: "BTC"
  szDecimals: number;
  maxLeverage?: number;
  onlyIsolated?: boolean;
  isDelisted?: boolean;
}

export interface HlAssetCtx {
  funding?: string;
  openInterest?: string; // en unités de l'actif
  prevDayPx?: string;
  dayNtlVlm?: string; // volume notionnel 24h (USD)
  premium?: string;
  oraclePx?: string;
  markPx?: string;
  midPx?: string;
  impactPxs?: string[];
}

/** [ { universe: HlUniverseAsset[] }, HlAssetCtx[] ] */
type MetaAndAssetCtxs = [{ universe: HlUniverseAsset[] }, HlAssetCtx[]];

export interface HlMarket {
  coin: string; // "BTC"
  name: string;
  markPx: number | null;
  midPx: number | null;
  openInterest: number | null; // en unités
  openInterestUsd: number | null; // OI * markPx
  dayNtlVolume: number | null; // volume notionnel 24h en USD
  isDelisted: boolean;
}

export interface HlCandle {
  t: number; // openTime (ms)
  T: number; // closeTime (ms)
  s: string; // symbol
  i: string; // interval
  o: string;
  c: string;
  h: string;
  l: string;
  v: string; // volume
  n: number; // number of trades
}

function toNum(v: string | undefined | null): number | null {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

async function infoRequest<T>(body: unknown): Promise<T> {
  return fetchJson<T>(env.hyperliquidApiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    timeoutMs: 20_000,
    retries: 4,
    backoffMs: 1000,
  });
}

/**
 * Récupère l'univers perp tradable + contextes (mark, mid, OI, volume 24h).
 * Les actifs délistés sont exclus.
 */
export async function fetchPerpMarkets(): Promise<HlMarket[]> {
  const data = await infoRequest<MetaAndAssetCtxs>({ type: "metaAndAssetCtxs" });
  const universe = data?.[0]?.universe ?? [];
  const ctxs = data?.[1] ?? [];

  const markets: HlMarket[] = [];
  for (let i = 0; i < universe.length; i++) {
    const u = universe[i];
    const ctx = ctxs[i];
    if (!u) continue;
    if (u.isDelisted) continue;

    const markPx = toNum(ctx?.markPx);
    const oi = toNum(ctx?.openInterest);
    markets.push({
      coin: u.name,
      name: u.name,
      markPx,
      midPx: toNum(ctx?.midPx),
      openInterest: oi,
      openInterestUsd: oi !== null && markPx !== null ? oi * markPx : null,
      dayNtlVolume: toNum(ctx?.dayNtlVlm),
      isDelisted: Boolean(u.isDelisted),
    });
  }
  return markets;
}

/**
 * Récupère un lot de bougies pour [startTime, endTime].
 * Hyperliquid limite le nombre de bougies par requête : on pagine côté appelant.
 */
async function fetchCandleBatch(
  coin: string,
  interval: Timeframe,
  startTime: number,
  endTime: number
): Promise<HlCandle[]> {
  const data = await infoRequest<HlCandle[]>({
    type: "candleSnapshot",
    req: { coin, interval, startTime, endTime },
  });
  return Array.isArray(data) ? data : [];
}

export interface NormalizedCandle {
  openTime: number;
  closeTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

function normalize(c: HlCandle): NormalizedCandle | null {
  const open = Number(c.o);
  const high = Number(c.h);
  const low = Number(c.l);
  const close = Number(c.c);
  const volume = Number(c.v);
  if (![open, high, low, close].every(Number.isFinite)) return null;
  return {
    openTime: c.t,
    closeTime: c.T,
    open,
    high,
    low,
    close,
    volume: Number.isFinite(volume) ? volume : 0,
  };
}

/**
 * Récupère AU MOINS `minCandles` bougies clôturées pour (coin, interval), en
 * paginant en arrière par fenêtres temporelles. Déduplique par openTime et
 * renvoie la série triée chronologiquement.
 *
 * Note : l'historique réellement disponible peut être inférieur au minimum —
 * dans ce cas on renvoie ce qui existe (le moteur affichera "Limited history").
 */
export async function fetchCandles(
  coin: string,
  interval: Timeframe,
  minCandles: number,
  now: number = Date.now()
): Promise<NormalizedCandle[]> {
  const tfMs = TF_DURATION_MS[interval];
  // Marge x1.4 pour absorber d'éventuels trous, plafonnée pour rester raisonnable.
  const target = Math.ceil(minCandles * 1.4);
  // Fenêtre par requête : ~1000 bougies (limite usuelle Hyperliquid).
  const batchSpan = 1000 * tfMs;

  const byOpenTime = new Map<number, NormalizedCandle>();
  let endTime = now;
  let guard = 0;
  const maxBatches = Math.ceil(target / 900) + 4;

  while (byOpenTime.size < target && guard < maxBatches) {
    guard++;
    const startTime = endTime - batchSpan;
    const batch = await fetchCandleBatch(coin, interval, startTime, endTime);
    if (batch.length === 0) break;

    let oldest = endTime;
    for (const raw of batch) {
      const n = normalize(raw);
      if (!n) continue;
      byOpenTime.set(n.openTime, n);
      if (n.openTime < oldest) oldest = n.openTime;
    }
    // Avance la fenêtre vers le passé. Si on ne progresse plus, on arrête.
    if (oldest >= endTime) break;
    endTime = oldest - 1;
  }

  return Array.from(byOpenTime.values()).sort(
    (a, b) => a.openTime - b.openTime
  );
}

/** Ping léger de santé : récupère l'univers et compte les marchés. */
export async function hyperliquidHealth(): Promise<{
  ok: boolean;
  marketCount: number;
  error?: string;
}> {
  try {
    const markets = await fetchPerpMarkets();
    return { ok: true, marketCount: markets.length };
  } catch (err) {
    return {
      ok: false,
      marketCount: 0,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
