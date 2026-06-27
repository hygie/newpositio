import { cn } from "@/lib/utils";

/** Horizontal percentile bar with a marker; extremes are toned, mid is calm. */
export function PercentileBar({
  label,
  value,
  className,
}: {
  label: string;
  value: number;
  className?: string;
}) {
  const extreme = value >= 85 || value <= 15;
  const marker = cn(
    "absolute top-1/2 h-3 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full",
    extreme ? "bg-amber-500" : "bg-slate-700",
  );
  return (
    <div className={className}>
      <div className="mb-1 flex items-baseline justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className={cn("tnum font-medium", extreme && "text-amber-700")}>
          {value.toFixed(0)}e pct
        </span>
      </div>
      <div className="relative h-1.5 rounded-full bg-muted">
        <div className="absolute inset-y-0 left-[15%] w-px bg-border" />
        <div className="absolute inset-y-0 left-[85%] w-px bg-border" />
        <div className={marker} style={{ left: `${value}%` }} />
      </div>
    </div>
  );
}
