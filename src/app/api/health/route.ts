/**
 * GET /api/health — Santé du système.
 *   - statut DB
 *   - statut Hyperliquid
 *   - statut CoinGecko
 *   - dernier refresh (universe / candles / bias)
 *   - erreurs récentes
 *   - état des données : fresh / stale / error
 */
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hyperliquidHealth } from "@/lib/hyperliquid";
import { coingeckoHealth } from "@/lib/coingecko";
import { computeFreshness } from "@/lib/api/bias-data";
import type { HealthResponse } from "@/lib/api/dto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function lastSuccess(job: string): Promise<number | null> {
  const run = await prisma.jobRun.findFirst({
    where: { job, status: "success" },
    orderBy: { startedAt: "desc" },
  });
  return run?.finishedAt?.getTime() ?? null;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  // ?probe=external interroge réellement Hyperliquid/CoinGecko (plus lent).
  const probe = url.searchParams.get("probe") === "external";

  // DB
  let db = { ok: true } as HealthResponse["db"];
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (err) {
    db = { ok: false, error: err instanceof Error ? err.message : String(err) };
  }

  const [hl, cg] = probe
    ? await Promise.all([hyperliquidHealth(), coingeckoHealth()])
    : [
        { ok: db.ok, marketCount: 0 },
        { ok: true, configured: true },
      ];

  const [universe, candles, bias] = await Promise.all([
    lastSuccess("universe"),
    lastSuccess("candles"),
    lastSuccess("bias"),
  ]);

  const errs = await prisma.jobRun.findMany({
    where: { status: "error" },
    orderBy: { startedAt: "desc" },
    take: 5,
  });

  const { freshness } = await computeFreshness();

  const body: HealthResponse = {
    db,
    hyperliquid: { ok: hl.ok, error: "error" in hl ? hl.error : undefined },
    coingecko: {
      ok: cg.ok,
      configured: "configured" in cg ? cg.configured : true,
      error: "error" in cg ? cg.error : undefined,
    },
    lastRefresh: { universe, candles, bias },
    recentErrors: errs.map((e) => ({
      job: e.job,
      message: e.message ?? "",
      at: (e.finishedAt ?? e.startedAt).getTime(),
    })),
    freshness,
  };

  return NextResponse.json(body, { status: db.ok ? 200 : 503 });
}
