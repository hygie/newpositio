import { Badge } from "@/components/ui/badge";
import { getRegime } from "@/lib/cot/regimes";
import type { RegimeKey } from "@/lib/cot/types";

export function RegimeBadge({ regime }: { regime: RegimeKey }) {
  const def = getRegime(regime);
  return (
    <Badge tone={def.tone} dot title={def.description}>
      {def.label}
    </Badge>
  );
}
