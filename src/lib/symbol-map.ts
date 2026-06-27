/**
 * symbol-map.ts — Résolution symbole Hyperliquid -> id CoinGecko.
 *
 * Priorité :
 *   1. mapping manuel config/symbol-map.json (lève les ambiguïtés) ;
 *   2. matching automatique par symbole (ticker) contre la liste CoinGecko,
 *      en privilégiant la plus grosse market cap (la liste est ordonnée
 *      market_cap_desc, donc le premier match est le plus probable).
 *
 * Gère le préfixe "k" d'Hyperliquid (kPEPE, kSHIB, kBONK = 1000x) en repliant
 * vers le ticker de base pour le matching automatique.
 */
import fs from "fs";
import path from "path";
import type { CoinGeckoMarket } from "./coingecko";

let cachedMap: Record<string, string> | null = null;

/** Charge config/symbol-map.json (mémoïsé). Ignore les clés "_*". */
export function loadSymbolMap(): Record<string, string> {
  if (cachedMap) return cachedMap;
  try {
    const file = path.join(process.cwd(), "config", "symbol-map.json");
    const raw = fs.readFileSync(file, "utf-8");
    const parsed = JSON.parse(raw) as Record<string, string>;
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (k.startsWith("_")) continue;
      if (typeof v === "string" && v.length > 0) clean[k] = v;
    }
    cachedMap = clean;
  } catch {
    cachedMap = {};
  }
  return cachedMap;
}

/** Replie un coin Hyperliquid k-préfixé (kPEPE) vers son ticker de base (PEPE). */
export function baseTicker(coin: string): string {
  if (/^k[A-Z0-9]/.test(coin)) return coin.slice(1);
  return coin;
}

export interface ResolvedMapping {
  coingeckoId: string | null;
  source: "manual" | "auto" | "unmapped";
}

/**
 * Résout l'id CoinGecko d'un coin Hyperliquid.
 * @param coin        coin Hyperliquid (ex: "BTC", "kPEPE")
 * @param marketsBySymbol index symbole(lowercase) -> meilleur CoinGeckoMarket
 */
export function resolveCoingeckoId(
  coin: string,
  marketsBySymbol: Map<string, CoinGeckoMarket>
): ResolvedMapping {
  const manual = loadSymbolMap();

  // 1. mapping manuel exact (coin tel quel, puis ticker de base)
  if (manual[coin]) return { coingeckoId: manual[coin], source: "manual" };
  const base = baseTicker(coin);
  if (manual[base]) return { coingeckoId: manual[base], source: "manual" };

  // 2. matching automatique par symbole
  const bySym =
    marketsBySymbol.get(coin.toLowerCase()) ??
    marketsBySymbol.get(base.toLowerCase());
  if (bySym) return { coingeckoId: bySym.id, source: "auto" };

  return { coingeckoId: null, source: "unmapped" };
}

/**
 * Construit un index symbole(lowercase) -> CoinGeckoMarket en gardant, pour
 * chaque symbole, le marché à la plus grosse capitalisation.
 */
export function indexMarketsBySymbol(
  markets: CoinGeckoMarket[]
): Map<string, CoinGeckoMarket> {
  const map = new Map<string, CoinGeckoMarket>();
  for (const m of markets) {
    const key = m.symbol.toLowerCase();
    const existing = map.get(key);
    if (!existing) {
      map.set(key, m);
      continue;
    }
    const a = existing.market_cap ?? 0;
    const b = m.market_cap ?? 0;
    if (b > a) map.set(key, m);
  }
  return map;
}

/** Index id CoinGecko -> CoinGeckoMarket. */
export function indexMarketsById(
  markets: CoinGeckoMarket[]
): Map<string, CoinGeckoMarket> {
  const map = new Map<string, CoinGeckoMarket>();
  for (const m of markets) map.set(m.id, m);
  return map;
}
