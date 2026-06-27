/**
 * coingecko.ts — Client CoinGecko pour le classement par market cap.
 *   GET /coins/markets?vs_currency=usd&order=market_cap_desc
 *
 * Fonctionne avec :
 *   - l'API publique (sans clé, rate-limitée) ;
 *   - une clé Demo (header x-cg-demo-api-key, base api.coingecko.com) ;
 *   - une clé Pro  (header x-cg-pro-api-key, base pro-api.coingecko.com).
 *
 * En cas d'échec / rate-limit, l'appelant (refreshUniverseJob) bascule sur le
 * fallback Hyperliquid volume/OI.
 */
import { env } from "./env";
import { fetchJson } from "./http";

export interface CoinGeckoMarket {
  id: string; // "bitcoin"
  symbol: string; // "btc"
  name: string; // "Bitcoin"
  current_price: number | null;
  market_cap: number | null;
  market_cap_rank: number | null;
  total_volume: number | null;
}

function baseUrl(): string {
  return env.coingeckoApiTier === "pro"
    ? "https://pro-api.coingecko.com/api/v3"
    : "https://api.coingecko.com/api/v3";
}

function headers(): Record<string, string> {
  const h: Record<string, string> = { accept: "application/json" };
  if (env.coingeckoApiKey) {
    if (env.coingeckoApiTier === "pro") {
      h["x-cg-pro-api-key"] = env.coingeckoApiKey;
    } else {
      h["x-cg-demo-api-key"] = env.coingeckoApiKey;
    }
  }
  return h;
}

/**
 * Récupère les `count` plus grosses market caps (paginé par 250).
 * vs_currency et order proviennent de la configuration.
 */
export async function fetchTopMarkets(
  count: number
): Promise<CoinGeckoMarket[]> {
  const perPage = Math.min(250, Math.max(1, count));
  const pages = Math.ceil(count / perPage);
  const out: CoinGeckoMarket[] = [];

  for (let page = 1; page <= pages; page++) {
    const params = new URLSearchParams({
      vs_currency: env.coingeckoVsCurrency,
      order: env.coingeckoOrder,
      per_page: String(perPage),
      page: String(page),
      sparkline: "false",
    });
    const url = `${baseUrl()}/coins/markets?${params.toString()}`;
    const batch = await fetchJson<CoinGeckoMarket[]>(url, {
      headers: headers(),
      timeoutMs: 20_000,
      retries: 4,
      backoffMs: 1500,
    });
    out.push(...batch);
    if (batch.length < perPage) break;
  }
  return out;
}

/** Ping santé : /ping. */
export async function coingeckoHealth(): Promise<{
  ok: boolean;
  configured: boolean;
  error?: string;
}> {
  const configured = env.marketCapSource === "coingecko";
  try {
    await fetchJson<{ gecko_says?: string }>(`${baseUrl()}/ping`, {
      headers: headers(),
      timeoutMs: 12_000,
      retries: 2,
      backoffMs: 1000,
    });
    return { ok: true, configured };
  } catch (err) {
    return {
      ok: false,
      configured,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
