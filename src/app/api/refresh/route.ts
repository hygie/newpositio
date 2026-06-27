/**
 * POST /api/refresh — Déclenche un refresh manuel côté serveur.
 *
 * Body JSON optionnel :
 *   { "scope": "all" | "universe" | "candles" | "bias", "timeframes": ["1h"] }
 *
 * Sécurité : si REFRESH_TOKEN est défini, l'en-tête `x-refresh-token` (ou
 * `Authorization: Bearer <token>`) doit correspondre.
 *
 * Le refresh complet peut être long (récupération OHLCV) : on l'exécute et on
 * renvoie un résumé. Un verrou interne empêche les exécutions concurrentes.
 */
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import {
  refreshAll,
  refreshUniverseJob,
  refreshCandlesJob,
  computeBiasJob,
  isRefreshRunning,
} from "@/lib/jobs";
import { TIMEFRAMES, isTimeframe } from "@/lib/timeframes";
import type { Timeframe } from "@/lib/bias/ifvg-engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function authorized(req: Request): boolean {
  if (!env.refreshToken) return true;
  const header =
    req.headers.get("x-refresh-token") ??
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    "";
  return header === env.refreshToken;
}

export async function POST(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  let scope = "all";
  let timeframes: Timeframe[] = [...TIMEFRAMES];
  try {
    const body = (await req.json().catch(() => ({}))) as {
      scope?: string;
      timeframes?: string[];
    };
    if (body.scope) scope = body.scope;
    if (Array.isArray(body.timeframes)) {
      const tfs = body.timeframes.filter(isTimeframe);
      if (tfs.length > 0) timeframes = tfs;
    }
  } catch {
    /* body vide -> defaults */
  }

  if (isRefreshRunning() && scope === "all") {
    return NextResponse.json(
      { ok: false, skipped: true, message: "Refresh déjà en cours" },
      { status: 202 }
    );
  }

  try {
    const started = Date.now();
    let result: unknown;
    switch (scope) {
      case "universe":
        result = await refreshUniverseJob();
        break;
      case "candles":
        result = await refreshCandlesJob({ timeframes });
        break;
      case "bias":
        result = await computeBiasJob();
        break;
      case "all":
      default:
        result = await refreshAll({ timeframes });
        break;
    }
    return NextResponse.json({
      ok: true,
      scope,
      durationMs: Date.now() - started,
      result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
