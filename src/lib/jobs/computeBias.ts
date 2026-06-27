/**
 * computeBias.ts — Job de calcul du biais.
 *
 * Pour chaque actif actif :
 *   1. Charge les bougies clôturées (par la couche de persistance).
 *   2. Calcule FVG.
 *   3. Calcule IFVG (conversion à la clôture).
 *   4. Calcule l'invalidation des IFVG actifs.
 *   5. Calcule le biais (dernier IFVG confirmé) par timeframe.
 *   6. Persiste BiasState (par timeframe).
 *   7. Calcule et persiste le BiasSnapshot multi-timeframe.
 */
import { prisma } from "@/lib/db";
import { computeAndPersistAsset } from "@/lib/bias/persistence";
import { withJobRun, log } from "./logger";

export interface ComputeBiasResult {
  assets: number;
  limitedHistoryCount: number;
  errors: { symbol: string; error: string }[];
}

export async function computeBiasJob(options: {
  symbols?: string[];
} = {}): Promise<ComputeBiasResult> {
  return withJobRun("bias", async () => {
    const now = Date.now();
    const assets = await prisma.asset.findMany({
      where: {
        isActive: true,
        ...(options.symbols ? { symbol: { in: options.symbols } } : {}),
      },
      orderBy: { marketCapRank: "asc" },
    });

    let limitedHistoryCount = 0;
    const errors: ComputeBiasResult["errors"] = [];

    for (const asset of assets) {
      try {
        const res = await computeAndPersistAsset(asset.id, now);
        if (res.limitedHistory) limitedHistoryCount++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push({ symbol: asset.symbol, error: msg });
        log("bias", `ERR ${asset.symbol}: ${msg}`);
      }
    }

    log(
      "bias",
      `assets=${assets.length} limitedHistory=${limitedHistoryCount} errors=${errors.length}`
    );

    const result: ComputeBiasResult = {
      assets: assets.length,
      limitedHistoryCount,
      errors,
    };

    return {
      result,
      message: `${assets.length} actifs calculés, ${errors.length} erreurs`,
      meta: { ...result, errors: errors.slice(0, 30) },
    };
  });
}
