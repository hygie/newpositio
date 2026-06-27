"use client";

import { useMemo, useState } from "react";
import { LayoutGrid, Table2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MarketCard } from "@/components/market-card/MarketCard";
import { RadarTable } from "@/components/radar/RadarTable";
import { FAMILY_LABELS } from "@/lib/constants/markets";
import type { MarketFamily } from "@/lib/cot/types";
import type { RadarItem } from "@/lib/db/views";

export function RadarView({ items }: { items: RadarItem[] }) {
  const [family, setFamily] = useState<MarketFamily | "all">("all");
  const [view, setView] = useState<"grid" | "table">("grid");

  const families = useMemo(
    () => Array.from(new Set(items.map((i) => i.family))),
    [items],
  );
  const filtered = useMemo(
    () => (family === "all" ? items : items.filter((i) => i.family === family)),
    [items, family],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <FilterChip active={family === "all"} onClick={() => setFamily("all")}>
            Tous
          </FilterChip>
          {families.map((f) => (
            <FilterChip key={f} active={family === f} onClick={() => setFamily(f)}>
              {FAMILY_LABELS[f]}
            </FilterChip>
          ))}
        </div>
        <div className="flex items-center gap-1 rounded-md border bg-surface p-0.5">
          <ViewToggle active={view === "grid"} onClick={() => setView("grid")} label="Cartes">
            <LayoutGrid className="h-4 w-4" />
          </ViewToggle>
          <ViewToggle active={view === "table"} onClick={() => setView("table")} label="Table">
            <Table2 className="h-4 w-4" />
          </ViewToggle>
        </div>
      </div>

      {view === "grid" ? (
        <div className="card-grid">
          {filtered.map((item) => (
            <MarketCard key={item.slug} item={item} />
          ))}
        </div>
      ) : (
        <RadarTable items={filtered} />
      )}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button type="button" onClick={onClick} className="focus:outline-none">
      <Badge tone={active ? "indigo" : "zinc"} dot={active}>
        {children}
      </Badge>
    </button>
  );
}

function ViewToggle({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`flex h-7 w-8 items-center justify-center rounded ${
        active ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
