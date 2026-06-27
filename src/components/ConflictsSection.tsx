"use client";

import { AlertTriangle } from "lucide-react";
import { Card, SectionTitle } from "@/components/ui/primitives";
import { Badge } from "@/components/ui/badge";
import { BiasBadge } from "@/components/BiasBadge";
import { detectConflicts } from "@/lib/conflicts";
import { useUi } from "@/store/ui";
import { TIMEFRAMES, TF_LABEL } from "@/lib/timeframes";
import type { AssetBiasRowDTO } from "@/lib/api/dto";

export function ConflictsSection({ rows }: { rows: AssetBiasRowDTO[] }) {
  const { selectSymbol } = useUi();
  const items = rows
    .map((row) => ({ row, tags: detectConflicts(row) }))
    .filter((x) => x.tags.length > 0);

  if (items.length === 0) return null;

  return (
    <Card className="p-4">
      <SectionTitle
        hint="Situations à surveiller — ce ne sont pas des signaux."
      >
        <span className="flex items-center gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 text-bear-fg" />
          Conflits de timeframes
        </span>
      </SectionTitle>

      <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(({ row, tags }) => (
          <button
            key={row.id}
            onClick={() => selectSymbol(row.symbol)}
            className="flex flex-col gap-2 rounded-md border border-border bg-muted/20 p-3 text-left transition-colors hover:bg-muted/40"
          >
            <div className="flex items-center justify-between">
              <span className="font-medium">{row.symbol}</span>
              <div className="flex flex-wrap gap-1">
                {tags.map((t) => (
                  <Badge
                    key={t.kind}
                    className="border-bear/25 bg-bear/5 text-bear-fg"
                  >
                    {t.label}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {TIMEFRAMES.map((tf) => (
                <div key={tf} className="flex items-center gap-1">
                  <span className="text-[10px] text-muted-foreground">
                    {TF_LABEL[tf]}
                  </span>
                  <BiasBadge
                    bias={row.biases[tf].bias}
                    status={row.biases[tf].lastIfvgStatus}
                  />
                </div>
              ))}
            </div>
          </button>
        ))}
      </div>
    </Card>
  );
}
