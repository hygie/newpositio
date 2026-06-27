import { Badge } from "@/components/ui/badge";
import { biasBadgeClasses, biasLabel } from "@/lib/bias-ui";
import { cn } from "@/lib/utils";
import type { Bias } from "@/lib/bias/ifvg-engine";

export function BiasBadge({
  bias,
  status,
  className,
}: {
  bias: Bias;
  /** Statut de la zone IFVG associée (active/invalidated). */
  status?: "active" | "invalidated" | null;
  className?: string;
}) {
  return (
    <Badge
      className={cn(biasBadgeClasses(bias), className)}
      title={
        status === "invalidated"
          ? "Zone IFVG invalidée (le biais persiste jusqu'au prochain IFVG opposé)"
          : status === "active"
            ? "Zone IFVG active"
            : undefined
      }
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          bias === "bullish" && "bg-bull",
          bias === "bearish" && "bg-bear",
          bias === "neutral" && "bg-neutralz"
        )}
      />
      {biasLabel(bias)}
      {status === "invalidated" ? (
        <span className="opacity-60" title="Zone invalidée">
          ⓘ
        </span>
      ) : null}
    </Badge>
  );
}
