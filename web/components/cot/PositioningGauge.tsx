import { cn } from "@/lib/utils";
import { formatPercent } from "@/lib/formatters";

/**
 * Bullish-ratio gauge centred on the 50 % threshold. Sober: a single marker,
 * a 50 % anchor, no green/red fills.
 */
export function PositioningGauge({
  bullishRatio,
  className,
}: {
  bullishRatio: number;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(1, bullishRatio)) * 100;
  const buyers = bullishRatio > 0.55;
  const sellers = bullishRatio < 0.45;
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
        <span>Vendeurs</span>
        <span className="font-medium text-foreground">Seuil 50 %</span>
        <span>Acheteurs</span>
      </div>
      <div className="relative h-2 rounded-full bg-gradient-to-r from-slate-200 via-zinc-100 to-indigo-100">
        <div className="absolute inset-y-[-3px] left-1/2 w-px bg-slate-400" />
        <div
          className={cn(
            "absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface shadow-sm",
            buyers ? "bg-indigo-600" : sellers ? "bg-slate-600" : "bg-zinc-500",
          )}
          style={{ left: `${pct}%` }}
        />
      </div>
      <p className="mt-1.5 text-center text-sm tnum font-semibold">
        {formatPercent(bullishRatio)} acheteur
      </p>
    </div>
  );
}
