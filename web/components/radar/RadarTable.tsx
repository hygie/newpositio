import Link from "next/link";
import { Card } from "@/components/ui/card";
import { PriceCotAlignmentBadge } from "@/components/cot/PriceCotAlignmentBadge";
import { RegimeBadge } from "@/components/cot/RegimeBadge";
import { FLOW_TYPE_LABELS } from "@/lib/cot/flow";
import { FAMILY_LABELS } from "@/lib/constants/markets";
import type { RadarItem } from "@/lib/db/views";
import { formatSigned } from "@/lib/formatters";

/** Compact, scannable radar table (desktop-first, scrolls on mobile). */
export function RadarTable({ items }: { items: RadarItem[] }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 text-left font-medium">Marché</th>
              <th className="px-3 py-2.5 text-left font-medium">Alignement prix / COT</th>
              <th className="px-3 py-2.5 text-left font-medium">Flux dominant</th>
              <th className="px-3 py-2.5 text-right font-medium">Net</th>
              <th className="px-3 py-2.5 text-right font-medium">% bull.</th>
              <th className="px-3 py-2.5 text-right font-medium">Crowd.</th>
              <th className="px-3 py-2.5 text-left font-medium">Régime</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.slug} className="border-t transition-colors hover:bg-muted/40">
                <td className="px-4 py-2.5">
                  <Link href={`/fr/cot/${item.slug}`} className="font-medium hover:underline">
                    {item.name}
                  </Link>
                  <div className="text-xs text-muted-foreground">
                    {FAMILY_LABELS[item.family]}
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <PriceCotAlignmentBadge alignment={item.priceCotAlignment} showDot={false} />
                </td>
                <td className="px-3 py-2.5">{FLOW_TYPE_LABELS[item.dominantFlowType]}</td>
                <td className="px-3 py-2.5 text-right tnum">{formatSigned(item.netPosition)}</td>
                <td className="px-3 py-2.5 text-right tnum">
                  {(item.bullishRatio * 100).toFixed(0)} %
                </td>
                <td className="px-3 py-2.5 text-right tnum">{item.crowdingScore}</td>
                <td className="px-3 py-2.5">
                  <RegimeBadge regime={item.regime} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
