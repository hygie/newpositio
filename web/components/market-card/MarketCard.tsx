import Link from "next/link";
import { ArrowUpRight, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PriceCotAlignmentBadge } from "@/components/cot/PriceCotAlignmentBadge";
import { RegimeBadge } from "@/components/cot/RegimeBadge";
import { FLOW_TYPE_LABELS } from "@/lib/cot/flow";
import { FAMILY_LABELS } from "@/lib/constants/markets";
import type { RadarItem } from "@/lib/db/views";
import { formatSigned } from "@/lib/formatters";

/**
 * Radar market card. Shows the Price First read first (alignment, flow, zero
 * line, 50 %), then the secondary regime + confidence + data warning.
 */
export function MarketCard({ item }: { item: RadarItem }) {
  return (
    <Link href={`/fr/cot/${item.slug}`} className="group block">
      <Card className="h-full p-4 transition-shadow hover:shadow-card-hover">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground">{FAMILY_LABELS[item.family]}</p>
            <h3 className="font-semibold tracking-tight">{item.name}</h3>
          </div>
          <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>

        <div className="mt-3">
          <PriceCotAlignmentBadge alignment={item.priceCotAlignment} />
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Flux dominant</dt>
            <dd className="font-medium">{FLOW_TYPE_LABELS[item.dominantFlowType]}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Net (pct 260s)</dt>
            <dd className="tnum font-medium">
              {formatSigned(item.netPosition)}{" "}
              <span className="text-xs text-muted-foreground">· {item.percentile260w.toFixed(0)}e</span>
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">% bullish</dt>
            <dd className="tnum font-medium">{(item.bullishRatio * 100).toFixed(0)} %</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Crowding</dt>
            <dd className="tnum font-medium">{item.crowdingScore}/100</dd>
          </div>
        </dl>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t pt-3">
          <RegimeBadge regime={item.regime} />
          {item.divergenceFlag && (
            <Badge tone="rose" dot>
              Divergence
            </Badge>
          )}
          {item.hasDataWarning && (
            <span title="Alerte de données">
              <TriangleAlert className="h-3.5 w-3.5 text-amber-500" />
            </span>
          )}
        </div>
      </Card>
    </Link>
  );
}
