import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatSigned } from "@/lib/formatters";

/** Neutral-toned change pill. Direction shown by arrow, not by red/green. */
export function WeeklyChangePill({
  value,
  label,
  className,
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  const Icon = value > 0 ? ArrowUpRight : value < 0 ? ArrowDownRight : ArrowRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium tnum text-foreground",
        className,
      )}
    >
      <Icon className="h-3 w-3 text-muted-foreground" />
      {formatSigned(value)}
      {label && <span className="text-muted-foreground">{label}</span>}
    </span>
  );
}
