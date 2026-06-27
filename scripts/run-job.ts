/**
 * run-job.ts — Lance un job ponctuellement depuis la CLI.
 *
 *   npm run job:refresh   -> all (universe + candles + bias)
 *   npm run job:universe  -> univers seulement
 *   npm run job:candles   -> candles seulement
 *   npm run job:bias      -> calcul de biais seulement
 *
 * Ou directement : tsx scripts/run-job.ts <all|universe|candles|bias>
 */
import "./load-env";
import { prisma } from "@/lib/db";
import {
  refreshUniverseJob,
  refreshCandlesJob,
  computeBiasJob,
  refreshAll,
} from "@/lib/jobs";

async function main() {
  const target = process.argv[2] ?? "all";
  // eslint-disable-next-line no-console
  console.log(`▶ Job: ${target}`);
  const start = Date.now();

  switch (target) {
    case "universe":
      await refreshUniverseJob();
      break;
    case "candles":
      await refreshCandlesJob();
      break;
    case "bias":
      await computeBiasJob();
      break;
    case "all":
    default:
      await refreshAll();
      break;
  }

  // eslint-disable-next-line no-console
  console.log(`✓ Terminé en ${((Date.now() - start) / 1000).toFixed(1)}s`);
}

main()
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error("✗ Échec du job:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
