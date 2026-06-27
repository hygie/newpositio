"use client";

import { BiasBadge } from "@/components/BiasBadge";
import { Badge } from "@/components/ui/badge";
import { useUi } from "@/store/ui";
import {
  formatPrice,
  formatUsd,
  formatRelative,
  formatZone,
} from "@/lib/format";
import { alignmentScoreClasses } from "@/lib/bias-ui";
import { TIMEFRAMES, TF_LABEL, TF_FULL_LABEL } from "@/lib/timeframes";
import { cn } from "@/lib/utils";
import type { AssetBiasRowDTO } from "@/lib/api/dto";
import type { Timeframe } from "@/lib/bias/ifvg-engine";

/** Sélectionne l'IFVG confirmé le plus récent (tous timeframes) d'une ligne. */
function headlineIfvg(row: AssetBiasRowDTO): {
  tf: Timeframe;
  bias: "bullish" | "bearish";
  bottom: number | null;
  top: number | null;
  status: "active" | "invalidated" | null;
} | null {
  let best: { tf: Timeframe; time: number } | null = null;
  for (const tf of TIMEFRAMES) {
    const b = row.biases[tf];
    if (b.lastIfvgTime != null && (!best || b.lastIfvgTime > best.time)) {
      best = { tf, time: b.lastIfvgTime };
    }
  }
  if (!best) return null;
  const b = row.biases[best.tf];
  if (b.lastIfvgType == null) return null;
  return {
    tf: best.tf,
    bias: b.lastIfvgType,
    bottom: b.lastIfvgBottom,
    top: b.lastIfvgTop,
    status: b.lastIfvgStatus,
  };
}

function Th({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={cn(
        "whitespace-nowrap px-3 py-2 text-left text-[11px] font-medium uppercase tracking-wide text-muted-foreground",
        className
      )}
    >
      {children}
    </th>
  );
}

export function BiasTable({ rows }: { rows: AssetBiasRowDTO[] }) {
  const { selectSymbol, focusTimeframe } = useUi();

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full border-collapse text-sm">
        <thead className="bg-muted/30">
          <tr>
            <Th className="text-right">#</Th>
            <Th>Actif</Th>
            <Th className="text-right">Prix</Th>
            <Th className="text-right">Market Cap</Th>
            <Th className="text-right">Vol. 24h</Th>
            <Th className="text-right">Open Interest</Th>
            {TIMEFRAMES.map((tf) => (
              <Th
                key={tf}
                className={cn(
                  "text-center",
                  focusTimeframe === tf && "text-foreground"
                )}
              >
                {TF_LABEL[tf]}
              </Th>
            ))}
            <Th className="text-center">Score</Th>
            <Th>Dernier IFVG</Th>
            <Th>Statut</Th>
            <Th className="text-right">Maj</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const head = headlineIfvg(row);
            return (
              <tr
                key={row.id}
                onClick={() => selectSymbol(row.symbol)}
                className="cursor-pointer border-t border-border/60 transition-colors hover:bg-muted/30"
              >
                <td className="px-3 py-2 text-right tabular text-muted-foreground">
                  {row.marketCapRank ?? "—"}
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{row.symbol}</span>
                    {row.recentlyChanged ? (
                      <span
                        title="Biais récemment confirmé"
                        className="h-1.5 w-1.5 rounded-full bg-bull/70"
                      />
                    ) : null}
                    {row.limitedHistory ? (
                      <Badge
                        title="Historique insuffisant pour cet actif"
                        className="border-bear/25 bg-bear/5 px-1 py-0 text-[10px] text-bear-fg"
                      >
                        hist.
                      </Badge>
                    ) : null}
                  </div>
                  <div className="text-xs text-muted-foreground">{row.name}</div>
                </td>
                <td className="px-3 py-2 text-right tabular">
                  {formatPrice(row.price)}
                </td>
                <td className="px-3 py-2 text-right tabular text-muted-foreground">
                  {formatUsd(row.marketCap)}
                </td>
                <td className="px-3 py-2 text-right tabular text-muted-foreground">
                  {formatUsd(row.volume24h)}
                </td>
                <td className="px-3 py-2 text-right tabular text-muted-foreground">
                  {formatUsd(row.openInterest)}
                </td>
                {TIMEFRAMES.map((tf) => (
                  <td
                    key={tf}
                    className={cn(
                      "px-2 py-2 text-center",
                      focusTimeframe && focusTimeframe !== tf && "opacity-40"
                    )}
                  >
                    <BiasBadge
                      bias={row.biases[tf].bias}
                      status={row.biases[tf].lastIfvgStatus}
                    />
                  </td>
                ))}
                <td
                  className={cn(
                    "px-3 py-2 text-center tabular font-semibold",
                    alignmentScoreClasses(row.alignmentScore)
                  )}
                  title={row.alignmentLabel}
                >
                  {row.alignmentScore > 0 ? "+" : ""}
                  {row.alignmentScore}
                </td>
                <td className="px-3 py-2 text-xs">
                  {head ? (
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">
                        {TF_FULL_LABEL[head.tf]}
                      </span>
                      <BiasBadge bias={head.bias} />
                      <span className="tabular text-muted-foreground">
                        {formatZone(head.bottom, head.top)}
                      </span>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">Aucun</span>
                  )}
                </td>
                <td className="px-3 py-2 text-xs">
                  {head ? (
                    head.status === "active" ? (
                      <span className="text-bull-fg">Zone active</span>
                    ) : (
                      <span className="text-muted-foreground">
                        Zone invalidée
                      </span>
                    )
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-3 py-2 text-right text-xs text-muted-foreground">
                  {formatRelative(row.updatedAt)}
                </td>
              </tr>
            );
          })}
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={14}
                className="px-3 py-10 text-center text-sm text-muted-foreground"
              >
                Aucun actif ne correspond aux filtres.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
