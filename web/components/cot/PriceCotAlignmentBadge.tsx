import { Badge } from "@/components/ui/badge";
import { ALIGNMENT_LABELS, ALIGNMENT_TONE } from "@/lib/cot/flow";
import type { PriceCotAlignment } from "@/lib/cot/types";

export function PriceCotAlignmentBadge({
  alignment,
  showDot = true,
}: {
  alignment: PriceCotAlignment;
  showDot?: boolean;
}) {
  return (
    <Badge tone={ALIGNMENT_TONE[alignment]} dot={showDot}>
      {ALIGNMENT_LABELS[alignment]}
    </Badge>
  );
}
