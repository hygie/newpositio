/**
 * GET /api/bias — Tous les biais multi-timeframes (table + matrice).
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import {
  getBiasRows,
  rankingInfo,
  computeFreshness,
} from "@/lib/api/bias-data";
import type { BiasListResponse } from "@/lib/api/dto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const now = Date.now();
    const rows = await getBiasRows(now);
    const { freshness, lastBias } = await computeFreshness(now);

    // Source de ranking = celle des actifs (homogène après un refresh).
    const source = rows[0]?.rankingSource ?? "coingecko_market_cap";
    const ranking = rankingInfo(source);

    const warnings: string[] = [];
    if (ranking.usedFallback) {
      warnings.push(
        "Fallback ranking by Hyperliquid volume/OI, not market cap."
      );
    }
    if (rows.some((r) => r.limitedHistory)) {
      warnings.push(
        "Limited history : certains actifs ont moins de bougies que le minimum requis."
      );
    }
    if (rows.length === 0) {
      warnings.push(
        "Aucun actif en base — lancez un refresh (POST /api/refresh) ou le seed."
      );
    }

    const body: BiasListResponse = {
      assets: rows,
      ranking,
      lastUpdate: lastBias,
      freshness,
      warnings,
    };
    return NextResponse.json(body);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: message, assets: [], freshness: "error" },
      { status: 500 }
    );
  } finally {
    void prisma; // garde la connexion partagée
  }
}
