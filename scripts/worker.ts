/**
 * worker.ts — Worker de fond dédié (scheduler). À lancer séparément du serveur
 * Next.js sur un VPS (process distinct ou service docker-compose `worker`).
 *
 *   npm run worker
 */
import "./load-env";
import { startScheduler, stopScheduler } from "@/lib/jobs/scheduler";

// eslint-disable-next-line no-console
console.log("▶ Worker iFVG démarré (scheduler interne).");
const stop = startScheduler();

function shutdown() {
  // eslint-disable-next-line no-console
  console.log("■ Arrêt du worker…");
  stop();
  stopScheduler();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
