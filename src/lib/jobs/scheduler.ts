/**
 * scheduler.ts — Scheduler interne (optionnel) pour le worker / serveur.
 *
 * Cadence recommandée (cf. cahier des charges) :
 *   - Univers / market caps : 6h
 *   - Weekly candles        : 6h
 *   - Daily candles         : 1h
 *   - H4 candles            : 30 min
 *   - H1 candles            : 15 min
 *
 * Les bougies en cours ne confirment jamais un changement de biais : le calcul
 * du biais ne consomme que des bougies clôturées (cf. filterClosedCandles).
 *
 * Idempotent : chaque tick relance des jobs déterministes. Un verrou
 * (refreshAll) empêche les chevauchements de refresh complet.
 */
import { refreshUniverseJob } from "./refreshUniverse";
import { refreshCandlesJob } from "./refreshCandles";
import { computeBiasJob } from "./computeBias";
import { log } from "./logger";
import {
  TF_REFRESH_MINUTES,
  UNIVERSE_REFRESH_MINUTES,
} from "@/lib/timeframes";
import type { Timeframe } from "@/lib/bias/ifvg-engine";

const MIN = 60 * 1000;

type Tickable = {
  name: string;
  everyMs: number;
  last: number;
  run: () => Promise<void>;
};

let timer: ReturnType<typeof setInterval> | null = null;
let busy = false;

/** Tâche de refresh de candles pour un sous-ensemble de timeframes + bias. */
function candlesThenBias(timeframes: Timeframe[]) {
  return async () => {
    await refreshCandlesJob({ timeframes });
    await computeBiasJob();
  };
}

export function startScheduler(): () => void {
  if (timer) return stopScheduler;

  const now = Date.now();
  const tasks: Tickable[] = [
    {
      name: "universe",
      everyMs: UNIVERSE_REFRESH_MINUTES * MIN,
      last: 0,
      run: async () => {
        await refreshUniverseJob();
      },
    },
    {
      name: "weekly",
      everyMs: TF_REFRESH_MINUTES["1w"] * MIN,
      last: 0,
      run: candlesThenBias(["1w"]),
    },
    {
      name: "daily",
      everyMs: TF_REFRESH_MINUTES["1d"] * MIN,
      last: 0,
      run: candlesThenBias(["1d"]),
    },
    {
      name: "h4",
      everyMs: TF_REFRESH_MINUTES["4h"] * MIN,
      last: 0,
      run: candlesThenBias(["4h"]),
    },
    {
      name: "h1",
      everyMs: TF_REFRESH_MINUTES["1h"] * MIN,
      last: 0,
      run: candlesThenBias(["1h"]),
    },
  ];

  // Première salve séquentielle au démarrage (univers puis tout le reste).
  const bootstrap = async () => {
    try {
      await refreshUniverseJob();
      await refreshCandlesJob();
      await computeBiasJob();
      const t = Date.now();
      for (const task of tasks) task.last = t;
      log("scheduler", "bootstrap terminé");
    } catch (err) {
      log("scheduler", "bootstrap erreur:", err);
    }
  };

  void bootstrap();
  void now;

  timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      const t = Date.now();
      for (const task of tasks) {
        if (t - task.last >= task.everyMs) {
          task.last = t;
          try {
            log("scheduler", `tick ${task.name}`);
            await task.run();
          } catch (err) {
            log("scheduler", `erreur ${task.name}:`, err);
          }
        }
      }
    } finally {
      busy = false;
    }
  }, MIN); // évaluation chaque minute

  log("scheduler", "démarré");
  return stopScheduler;
}

export function stopScheduler(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
    log("scheduler", "arrêté");
  }
}
