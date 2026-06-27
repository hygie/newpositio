/**
 * GET /api/assets — Liste des actifs surveillés (sans le détail des biais).
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rankingInfo } from "@/lib/api/bias-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const assets = await prisma.asset.findMany({
      where: { isActive: true },
      orderBy: { marketCapRank: "asc" },
    });

    const data = assets.map((a) => ({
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
    }));

    const source = assets[0]?.rankingSource ?? "coingecko_market_cap";
    return NextResponse.json({ assets: data, ranking: rankingInfo(source) });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message, assets: [] }, { status: 500 });
  }
}
