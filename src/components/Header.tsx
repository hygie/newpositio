"use client";

import { RefreshCw, Database, Activity } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { formatRelative } from "@/lib/format";
import type { BiasListResponse, DataFreshness } from "@/lib/api/dto";

function FreshnessBadge({ state }: { state: DataFreshness }) {
  const map: Record<DataFreshness, { label: string; cls: string; dot: string }> =
    {
      fresh: {
        label: "Données fraîches",
        cls: "border-bull/30 bg-bull/10 text-bull-fg",
        dot: "bg-bull animate-softpulse",
      },
      stale: {
        label: "Données obsolètes",
        cls: "border-bear/30 bg-bear/10 text-bear-fg",
        dot: "bg-bear",
      },
      error: {
        label: "Erreur de données",
        cls: "border-bear/40 bg-bear/15 text-bear-fg",
        dot: "bg-bear",
      },
    };
  const c = map[state];
  return (
    <Badge className={c.cls}>
      <span className={cn("h-1.5 w-1.5 rounded-full", c.dot)} />
      {c.label}
    </Badge>
  );
}

export function Header({
  data,
  onRefresh,
  refreshing,
}: {
  data?: BiasListResponse;
  onRefresh: () => void;
  refreshing: boolean;
}) {
  const ranking = data?.ranking;
  return (
    <header className="border-b border-border">
      <div className="container flex flex-col gap-3 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-lg font-semibold tracking-tight">
              Hyperliquid HTF iFVG Bias Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Top 20 market caps tradables on Hyperliquid — confirmed iFVG bias
              by timeframe (W, D, H4, H1).
            </p>
          </div>
          <Button
            variant="outline"
            onClick={onRefresh}
            disabled={refreshing}
            className="h-9 px-3"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
            />
            {refreshing ? "Rafraîchissement…" : "Rafraîchir"}
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <FreshnessBadge state={data?.freshness ?? "stale"} />
          <Badge className="border-border bg-muted/40 text-muted-foreground">
            <Activity className="h-3 w-3" />
            Maj : {formatRelative(data?.lastUpdate)}
          </Badge>
          <Badge
            className={cn(
              "border-border bg-muted/40 text-muted-foreground",
              ranking?.usedFallback && "border-bear/30 bg-bear/10 text-bear-fg"
            )}
            title={
              ranking?.usedFallback
                ? "Fallback ranking by Hyperliquid volume/OI, not market cap."
                : "Classement par capitalisation CoinGecko."
            }
          >
            <Database className="h-3 w-3" />
            {ranking?.label ?? "—"}
          </Badge>
        </div>

        {data?.warnings && data.warnings.length > 0 ? (
          <div className="flex flex-col gap-1">
            {data.warnings.map((w, i) => (
              <p
                key={i}
                className="rounded-md border border-bear/25 bg-bear/5 px-3 py-1.5 text-xs text-bear-fg"
              >
                {w}
              </p>
            ))}
          </div>
        ) : null}
      </div>
    </header>
  );
}
