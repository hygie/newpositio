/**
 * env.ts — Lecture centralisée et typée des variables d'environnement.
 * Aucune valeur secrète n'est exposée côté client : ce module n'est importé
 * que par du code serveur (API routes, jobs, scripts).
 */

function str(name: string, fallback = ""): string {
  const v = process.env[name];
  return v === undefined || v === "" ? fallback : v;
}

function num(name: string, fallback: number): number {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function bool(name: string, fallback: boolean): boolean {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  return v === "true" || v === "1" || v.toLowerCase() === "yes";
}

export type MarketCapSource = "coingecko" | "hyperliquid";

export const env = {
  hyperliquidApiUrl: str(
    "HYPERLIQUID_API_URL",
    "https://api.hyperliquid.xyz/info"
  ),
  coingeckoApiKey: str("COINGECKO_API_KEY"),
  coingeckoApiTier: str("COINGECKO_API_TIER", "demo") as "demo" | "pro",
  coingeckoVsCurrency: str("COINGECKO_VS_CURRENCY", "usd"),
  coingeckoOrder: str("COINGECKO_ORDER", "market_cap_desc"),
  databaseUrl: str("DATABASE_URL", "file:./dev.db"),
  marketCapSource: str("MARKET_CAP_SOURCE", "coingecko") as MarketCapSource,
  enableSpot: bool("ENABLE_SPOT", false),
  enablePerps: bool("ENABLE_PERPS", true),
  maxAssets: num("MAX_ASSETS", 20),
  refreshIntervalMinutes: num("REFRESH_INTERVAL_MINUTES", 15),
  enableInternalScheduler: bool("ENABLE_INTERNAL_SCHEDULER", false),
  refreshToken: str("REFRESH_TOKEN"),
} as const;

/** True si CoinGecko est utilisable (clé présente OU mode public toléré). */
export function coingeckoConfigured(): boolean {
  // L'API publique CoinGecko fonctionne sans clé (mais rate-limitée). On
  // considère CoinGecko "configuré" tant que MARKET_CAP_SOURCE=coingecko ;
  // l'absence de clé déclenchera le fallback en cas d'échec/rate-limit.
  return env.marketCapSource === "coingecko";
}
