"use client";

import { useUi } from "@/store/ui";
import { biasCellClasses, biasShort, alignmentScoreClasses } from "@/lib/bias-ui";
import { TIMEFRAMES, TF_LABEL } from "@/lib/timeframes";
import { cn } from "@/lib/utils";
import type { AssetBiasRowDTO } from "@/lib/api/dto";

export function MatrixView({ rows }: { rows: AssetBiasRowDTO[] }) {
  const { selectSymbol } = useUi();

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full border-collapse text-sm">
        <thead className="bg-muted/30">
          <tr>
            <th className="px-3 py-2 text-left text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Actif
            </th>
            {TIMEFRAMES.map((tf) => (
              <th
                key={tf}
                className="px-3 py-2 text-center text-[11px] font-medium uppercase tracking-wide text-muted-foreground"
              >
                {TF_LABEL[tf]}
              </th>
            ))}
            <th className="px-3 py-2 text-center text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Score
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-border/60">
              <td className="px-3 py-1.5">
                <button
                  onClick={() => selectSymbol(row.symbol)}
                  className="flex items-center gap-2 text-left hover:underline"
                >
                  <span className="w-6 text-right text-xs tabular text-muted-foreground">
                    {row.marketCapRank ?? "—"}
                  </span>
                  <span className="font-medium">{row.symbol}</span>
                </button>
              </td>
              {TIMEFRAMES.map((tf) => {
                const b = row.biases[tf];
                return (
                  <td key={tf} className="p-1">
                    <button
                      onClick={() => selectSymbol(row.symbol)}
                      title={`${row.symbol} ${TF_LABEL[tf]} : ${b.bias}${
                        b.lastIfvgStatus === "invalidated"
                          ? " (zone invalidée)"
                          : b.lastIfvgStatus === "active"
                            ? " (zone active)"
                            : ""
                      }`}
                      className={cn(
                        "flex h-9 w-full items-center justify-center rounded-md text-xs font-semibold transition-colors",
                        biasCellClasses(b.bias),
                        b.lastIfvgStatus === "invalidated" &&
                          "ring-1 ring-inset ring-border opacity-80"
                      )}
                    >
                      {biasShort(b.bias)}
                      {b.lastIfvgStatus === "invalidated" ? (
                        <span className="ml-0.5 opacity-60">ⓘ</span>
                      ) : null}
                    </button>
                  </td>
                );
              })}
              <td
                className={cn(
                  "px-3 py-1.5 text-center tabular font-semibold",
                  alignmentScoreClasses(row.alignmentScore)
                )}
              >
                {row.alignmentScore > 0 ? "+" : ""}
                {row.alignmentScore}
              </td>
            </tr>
          ))}
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={TIMEFRAMES.length + 2}
                className="px-3 py-10 text-center text-sm text-muted-foreground"
              >
                Aucun actif ne correspond aux filtres.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center gap-4 border-t border-border px-3 py-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-bull/40" /> Bullish (bleu)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-bear/40" /> Bearish (orange)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-neutralz/30" /> Neutre / non défini
        </span>
        <span className="flex items-center gap-1.5">
          ⓘ Zone IFVG invalidée (biais conservé)
        </span>
      </div>
    </div>
  );
}
