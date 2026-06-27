/**
 * seed.ts — Données de démonstration DÉTERMINISTES (aucun appel réseau).
 *
 * Génère un univers fictif + des bougies OHLCV synthétiques (marche aléatoire
 * à graine fixe, avec dérive par actif/timeframe) couvrant l'historique
 * minimum requis, puis calcule les biais via le moteur réel. Permet de tester
 * l'UI hors-ligne (utile en environnement sans accès aux API publiques).
 *
 *   npm run db:seed
 */
import "./load-env";
import { prisma } from "@/lib/db";
import { computeBiasJob } from "@/lib/jobs/computeBias";
import {
  TIMEFRAMES,
  TF_MIN_CANDLES,
  TF_DURATION_MS,
} from "@/lib/timeframes";
import type { Timeframe } from "@/lib/bias/ifvg-engine";

// PRNG déterministe (mulberry32).
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface DemoAsset {
  symbol: string;
  name: string;
  coingeckoId: string;
  basePrice: number;
  marketCap: number;
  drift: number; // dérive globale (>0 haussier, <0 baissier)
}

const DEMO_ASSETS: DemoAsset[] = [
  { symbol: "BTC", name: "Bitcoin", coingeckoId: "bitcoin", basePrice: 68000, marketCap: 1.35e12, drift: 0.0009 },
  { symbol: "ETH", name: "Ethereum", coingeckoId: "ethereum", basePrice: 3500, marketCap: 4.2e11, drift: 0.0006 },
  { symbol: "SOL", name: "Solana", coingeckoId: "solana", basePrice: 165, marketCap: 7.6e10, drift: 0.0012 },
  { symbol: "BNB", name: "BNB", coingeckoId: "binancecoin", basePrice: 600, marketCap: 8.8e10, drift: 0.0002 },
  { symbol: "XRP", name: "XRP", coingeckoId: "ripple", basePrice: 0.62, marketCap: 3.4e10, drift: -0.0008 },
  { symbol: "DOGE", name: "Dogecoin", coingeckoId: "dogecoin", basePrice: 0.16, marketCap: 2.3e10, drift: -0.0011 },
  { symbol: "AVAX", name: "Avalanche", coingeckoId: "avalanche-2", basePrice: 36, marketCap: 1.4e10, drift: 0.0003 },
  { symbol: "LINK", name: "Chainlink", coingeckoId: "chainlink", basePrice: 18, marketCap: 1.1e10, drift: -0.0004 },
  { symbol: "HYPE", name: "Hyperliquid", coingeckoId: "hyperliquid", basePrice: 28, marketCap: 9.5e9, drift: 0.0015 },
  { symbol: "SUI", name: "Sui", coingeckoId: "sui", basePrice: 1.1, marketCap: 3.1e9, drift: 0.0001 },
];

interface Gen {
  openTime: number;
  closeTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  isClosed: boolean;
}

function genSeries(
  seed: number,
  basePrice: number,
  drift: number,
  tf: Timeframe,
  now: number
): Gen[] {
  const rng = mulberry32(seed);
  const count = TF_MIN_CANDLES[tf];
  const dur = TF_DURATION_MS[tf];
  // La dernière bougie générée est la dernière CLÔTURÉE avant `now`.
  const lastClosedOpen = Math.floor(now / dur) * dur - dur;
  const startOpen = lastClosedOpen - (count - 1) * dur;

  const out: Gen[] = [];
  let price = basePrice;
  // Amplitude de volatilité dépendante de la timeframe.
  const vol = basePrice * (tf === "1w" ? 0.05 : tf === "1d" ? 0.03 : tf === "4h" ? 0.018 : 0.01);

  for (let i = 0; i < count; i++) {
    const openTime = startOpen + i * dur;
    const open = price;
    // Mouvement : dérive + bruit, avec quelques chocs occasionnels pour
    // produire de vrais gaps (FVG) et donc des IFVG.
    const shock = rng() < 0.06 ? (rng() - 0.5) * vol * 6 : 0;
    const step = drift * basePrice * (tf === "1w" ? 7 : tf === "1d" ? 3 : 1) + (rng() - 0.5) * vol + shock;
    const close = Math.max(open + step, basePrice * 0.02);
    const wickUp = rng() * vol * 0.6;
    const wickDown = rng() * vol * 0.6;
    const high = Math.max(open, close) + wickUp;
    const low = Math.max(Math.min(open, close) - wickDown, basePrice * 0.01);
    out.push({
      openTime,
      closeTime: openTime + dur - 1,
      open: round(open),
      high: round(high),
      low: round(low),
      close: round(close),
      volume: round(1000 + rng() * 5000),
      isClosed: openTime + dur <= now,
    });
    price = close;
  }
  return out;
}

function round(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

async function main() {
  const now = Date.now();
  // eslint-disable-next-line no-console
  console.log("▶ Seed : nettoyage…");
  await prisma.biasSnapshot.deleteMany();
  await prisma.biasState.deleteMany();
  await prisma.ifvg.deleteMany();
  await prisma.fvg.deleteMany();
  await prisma.candle.deleteMany();
  await prisma.asset.deleteMany();
  await prisma.jobRun.deleteMany();

  for (let a = 0; a < DEMO_ASSETS.length; a++) {
    const d = DEMO_ASSETS[a]!;
    const asset = await prisma.asset.create({
      data: {
        symbol: d.symbol,
        name: d.name,
        hyperliquidCoin: d.symbol,
        coingeckoId: d.coingeckoId,
        marketType: "perp",
        marketCap: d.marketCap,
        marketCapRank: a + 1,
        price: d.basePrice,
        volume24h: d.marketCap * 0.05,
        openInterest: d.marketCap * 0.02,
        rankingSource: "coingecko_market_cap",
        isActive: true,
      },
    });

    for (const tf of TIMEFRAMES) {
      const series = genSeries(
        (a + 1) * 1000 + tf.length * 7 + tf.charCodeAt(0),
        d.basePrice,
        d.drift,
        tf,
        now
      );
      // Insertion par lots.
      const batchSize = 500;
      for (let i = 0; i < series.length; i += batchSize) {
        const chunk = series.slice(i, i + batchSize);
        await prisma.candle.createMany({
          data: chunk.map((c) => ({
            assetId: asset.id,
            timeframe: tf,
            openTime: BigInt(c.openTime),
            closeTime: BigInt(c.closeTime),
            open: c.open,
            high: c.high,
            low: c.low,
            close: c.close,
            volume: c.volume,
            isClosed: c.isClosed,
          })),
        });
      }
    }
    // eslint-disable-next-line no-console
    console.log(`  • ${d.symbol} : candles générées`);
  }

  // eslint-disable-next-line no-console
  console.log("▶ Seed : calcul des biais…");
  await computeBiasJob();

  // eslint-disable-next-line no-console
  console.log("✓ Seed terminé.");
}

main()
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error("✗ Seed échec:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
