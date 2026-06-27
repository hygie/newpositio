"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { useUi } from "@/store/ui";
import { useAssetDetail } from "@/lib/hooks";
import { BiasBadge } from "@/components/BiasBadge";
import { MiniChart } from "@/components/MiniChart";
import { Badge } from "@/components/ui/badge";
import {
  formatPrice,
  formatUsd,
  formatZone,
  formatDateTime,
} from "@/lib/format";
import { alignmentScoreClasses } from "@/lib/bias-ui";
import { TIMEFRAMES, TF_FULL_LABEL, TF_LABEL } from "@/lib/timeframes";
import { cn } from "@/lib/utils";
import type { Timeframe } from "@/lib/bias/ifvg-engine";

function Stat({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="space-y-0.5">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="tabular text-sm">{value}</div>
    </div>
  );
}

export function AssetDetail() {
  const { selectedSymbol, selectSymbol } = useUi();
  const { data, isLoading } = useAssetDetail(selectedSymbol);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") selectSymbol(null);
    }
    if (selectedSymbol) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedSymbol, selectSymbol]);

  if (!selectedSymbol) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => selectSymbol(null)}
      />
      <aside className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-border bg-card shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-border bg-card/95 px-5 py-3 backdrop-blur">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold">{selectedSymbol}</h2>
              {data ? (
                <span className="text-sm text-muted-foreground">
                  {data.name}
                </span>
              ) : null}
            </div>
            <p className="text-xs text-muted-foreground">
              Biais HTF multi-timeframe — dernier IFVG confirmé par timeframe.
            </p>
          </div>
          <button
            onClick={() => selectSymbol(null)}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isLoading || !data ? (
          <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
            Chargement…
          </div>
        ) : (
          <div className="flex flex-col gap-5 p-5">
            {/* Stats marché */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Prix" value={formatPrice(data.price)} />
              <Stat label="Market Cap" value={formatUsd(data.marketCap)} />
              <Stat label="Open Interest" value={formatUsd(data.openInterest)} />
              <Stat label="Vol. 24h" value={formatUsd(data.volume24h)} />
            </div>

            {/* Résumé alignement */}
            <div className="flex items-center justify-between rounded-md border border-border bg-muted/20 px-4 py-3">
              <div>
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  Alignement multi-timeframe
                </div>
                <div className="text-sm">{data.alignmentLabel}</div>
              </div>
              <div
                className={cn(
                  "tabular text-2xl font-semibold",
                  alignmentScoreClasses(data.alignmentScore)
                )}
              >
                {data.alignmentScore > 0 ? "+" : ""}
                {data.alignmentScore}
              </div>
            </div>

            {/* Mini-chart prix */}
            <div className="rounded-md border border-border p-3">
              <div className="mb-1 text-[11px] uppercase tracking-wide text-muted-foreground">
                Prix (clôtures H1)
              </div>
              <MiniChart data={data.priceSeries} />
            </div>

            {/* Détail par timeframe */}
            <div className="space-y-2">
              <div className="text-sm font-medium">Biais HTF par timeframe</div>
              {TIMEFRAMES.map((tf) => {
                const b = data.biases[tf as Timeframe];
                const ifvg = data.lastIfvgByTimeframe[tf as Timeframe];
                return (
                  <div
                    key={tf}
                    className="rounded-md border border-border bg-muted/10 p-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-12 text-xs font-medium text-muted-foreground">
                          {TF_FULL_LABEL[tf as Timeframe]}
                        </span>
                        <BiasBadge bias={b.bias} status={b.lastIfvgStatus} />
                        {b.limitedHistory ? (
                          <Badge className="border-bear/25 bg-bear/5 text-[10px] text-bear-fg">
                            Limited history ({b.closedCount})
                          </Badge>
                        ) : null}
                      </div>
                      {b.recentlyChanged ? (
                        <span className="text-[10px] text-bull-fg">
                          récemment confirmé
                        </span>
                      ) : null}
                    </div>

                    {ifvg ? (
                      <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                        <div>
                          <div className="text-muted-foreground">
                            Dernier IFVG
                          </div>
                          <div className="capitalize">
                            {ifvg.type === "bullish" ? "Bullish" : "Bearish"}
                          </div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Zone</div>
                          <div className="tabular">
                            {formatZone(ifvg.bottom, ifvg.top)}
                          </div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Statut</div>
                          <div
                            className={
                              ifvg.status === "active"
                                ? "text-bull-fg"
                                : "text-muted-foreground"
                            }
                          >
                            {ifvg.status === "active"
                              ? "Zone active"
                              : "Zone invalidée"}
                          </div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">
                            Confirmation
                          </div>
                          <div className="tabular">
                            {formatDateTime(ifvg.confirmationTime)}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 text-xs text-muted-foreground">
                        Aucun IFVG confirmé — biais neutre / non défini.
                        {b.lastClose != null ? (
                          <span className="tabular">
                            {" "}
                            Dernière clôture : {formatPrice(b.lastClose)}.
                          </span>
                        ) : null}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Historique des changements de biais */}
            <div className="space-y-2">
              <div className="text-sm font-medium">
                Historique des derniers IFVG confirmés
              </div>
              {data.recentChanges.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Aucun IFVG confirmé pour le moment.
                </p>
              ) : (
                <div className="overflow-hidden rounded-md border border-border">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/30 text-muted-foreground">
                      <tr>
                        <th className="px-2 py-1.5 text-left">TF</th>
                        <th className="px-2 py-1.5 text-left">Biais</th>
                        <th className="px-2 py-1.5 text-left">Zone</th>
                        <th className="px-2 py-1.5 text-left">Statut</th>
                        <th className="px-2 py-1.5 text-right">Confirmé</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recentChanges.map((c, i) => (
                        <tr key={i} className="border-t border-border/60">
                          <td className="px-2 py-1.5">{TF_LABEL[c.timeframe]}</td>
                          <td className="px-2 py-1.5">
                            <BiasBadge bias={c.type} />
                          </td>
                          <td className="px-2 py-1.5 tabular">
                            {formatZone(c.bottom, c.top)}
                          </td>
                          <td className="px-2 py-1.5">
                            {c.status === "active" ? (
                              <span className="text-bull-fg">active</span>
                            ) : (
                              <span className="text-muted-foreground">
                                invalidée
                              </span>
                            )}
                          </td>
                          <td className="px-2 py-1.5 text-right tabular text-muted-foreground">
                            {formatDateTime(c.confirmationTime)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <p className="rounded-md border border-border bg-muted/10 px-3 py-2 text-[11px] text-muted-foreground">
              Outil de lecture du biais HTF uniquement. Aucun signal d&apos;achat
              ou de vente, aucun niveau d&apos;entrée / stop / take-profit.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
