"use client";

import { Search, LayoutGrid, Table2 } from "lucide-react";
import { Input, Select, Toggle, Button } from "@/components/ui/primitives";
import { ALIGNMENT_FILTERS } from "@/lib/bias-ui";
import { useUi } from "@/store/ui";
import { TIMEFRAMES, TF_LABEL } from "@/lib/timeframes";
import { cn } from "@/lib/utils";
import type { AlignmentBucket } from "@/lib/bias-ui";
import type { Timeframe } from "@/lib/bias/ifvg-engine";

export function FilterBar({ count }: { count: number }) {
  const ui = useUi();

  return (
    <div className="flex flex-col gap-3 py-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-48">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={ui.search}
            onChange={(e) => ui.setSearch(e.target.value)}
            placeholder="Rechercher un symbole…"
            className="pl-8"
          />
        </div>

        <Select
          value={ui.biasFilter}
          onChange={(e) =>
            ui.setBiasFilter(e.target.value as AlignmentBucket | "all")
          }
          aria-label="Filtre biais"
        >
          {ALIGNMENT_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </Select>

        {/* Filtre timeframe (mise en avant) */}
        <div className="flex items-center gap-1 rounded-md border border-border p-0.5">
          <button
            onClick={() => ui.setFocusTimeframe(null)}
            className={cn(
              "rounded px-2 py-1 text-xs font-medium",
              ui.focusTimeframe === null
                ? "bg-border text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Toutes
          </button>
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf}
              onClick={() => ui.setFocusTimeframe(tf as Timeframe)}
              className={cn(
                "rounded px-2 py-1 text-xs font-medium",
                ui.focusTimeframe === tf
                  ? "bg-border text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {TF_LABEL[tf as Timeframe]}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-1 rounded-md border border-border p-0.5">
          <Button
            variant="ghost"
            active={ui.view === "table"}
            onClick={() => ui.setView("table")}
            className="h-7"
          >
            <Table2 className="h-3.5 w-3.5" />
            Tableau
          </Button>
          <Button
            variant="ghost"
            active={ui.view === "matrix"}
            onClick={() => ui.setView("matrix")}
            className="h-7"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Matrice
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Toggle
          pressed={ui.onlyStrong}
          onClick={ui.toggleOnlyStrong}
          title="Afficher uniquement les alignements forts (|score| ≥ 8)"
        >
          Alignements forts
        </Toggle>
        <Toggle
          pressed={ui.onlyConflicts}
          onClick={ui.toggleOnlyConflicts}
          title="Afficher uniquement les conflits W/D vs H4/H1"
        >
          Conflits W/D vs H4/H1
        </Toggle>
        <Toggle
          pressed={ui.onlyRecentlyChanged}
          onClick={ui.toggleOnlyRecentlyChanged}
          title="Afficher uniquement les biais récemment confirmés"
        >
          Biais récemment changés
        </Toggle>
        <span className="ml-auto text-xs text-muted-foreground">
          {count} actif{count > 1 ? "s" : ""}
        </span>
      </div>
    </div>
  );
}
