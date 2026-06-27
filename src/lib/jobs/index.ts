/**
 * index.ts — Orchestration des jobs + verrou anti-concurrence.
 *
 * refreshAll : universe -> candles -> bias (enchaînement complet).
 * Un verrou en mémoire empêche deux refresh complets simultanés (idempotence
 * et économie d'appels API).
 */
import { refreshUniverseJob } from "./refreshUniverse";
import { refreshCandlesJob } from "./refreshCandles";
import { computeBiasJob } from "./computeBias";
import { withJobRun, log } from "./logger";
import type { Timeframe } from "@/lib/bias/ifvg-engine";

export { refreshUniverseJob, refreshCandlesJob, computeBiasJob };

let running = false;

export interface RefreshAllOptions {
  /** Sauter le refresh d'univers (utile pour les refresh de candles fréquents). */
  skipUniverse?: boolean;
  timeframes?: Timeframe[];
}

export interface RefreshAllResult {
  skipped: boolean;
  universe?: Awaited<ReturnType<typeof refreshUniverseJob>>;
  candles?: Awaited<ReturnType<typeof refreshCandlesJob>>;
  bias?: Awaited<ReturnType<typeof computeBiasJob>>;
}

export async function refreshAll(
  options: RefreshAllOptions = {}
): Promise<RefreshAllResult> {
  if (running) {
    log("refresh-all", "déjà en cours — ignoré");
    return { skipped: true };
  }
  running = true;
  try {
    return await withJobRun("refresh-all", async () => {
      const universe = options.skipUniverse
        ? undefined
        : await refreshUniverseJob();
      const candles = await refreshCandlesJob({
        timeframes: options.timeframes,
      });
      const bias = await computeBiasJob();
      return {
        result: { skipped: false, universe, candles, bias },
        message: `universe=${universe ? "ok" : "skip"} candles=${candles.assets} bias=${bias.assets}`,
      };
    });
  } finally {
    running = false;
  }
}

export function isRefreshRunning(): boolean {
  return running;
}
