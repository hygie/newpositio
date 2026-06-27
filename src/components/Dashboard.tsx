"use client";

import { useMemo } from "react";
import { Header } from "@/components/Header";
import { FilterBar } from "@/components/FilterBar";
import { BiasTable } from "@/components/BiasTable";
import { MatrixView } from "@/components/MatrixView";
import { ConflictsSection } from "@/components/ConflictsSection";
import { AssetDetail } from "@/components/AssetDetail";
import { useBiasData, useRefresh } from "@/lib/hooks";
import { useUi } from "@/store/ui";
import { alignmentBucket } from "@/lib/bias-ui";
import { hasConflict } from "@/lib/conflicts";
import type { AssetBiasRowDTO } from "@/lib/api/dto";

interface FilterInputs {
  search: string;
  biasFilter: ReturnType<typeof alignmentBucket> | "all";
  onlyStrong: boolean;
  onlyConflicts: boolean;
  onlyRecentlyChanged: boolean;
}

function applyFilters(
  rows: AssetBiasRowDTO[],
  ui: FilterInputs
): AssetBiasRowDTO[] {
  const q = ui.search.trim().toLowerCase();
  return rows.filter((row) => {
    if (q && !row.symbol.toLowerCase().includes(q) && !row.name.toLowerCase().includes(q)) {
      return false;
    }
    if (ui.biasFilter !== "all" && alignmentBucket(row.alignmentScore) !== ui.biasFilter) {
      return false;
    }
    if (ui.onlyStrong && Math.abs(row.alignmentScore) < 8) {
      return false;
    }
    if (ui.onlyConflicts && !hasConflict(row)) {
      return false;
    }
    if (ui.onlyRecentlyChanged && !row.recentlyChanged) {
      return false;
    }
    return true;
  });
}

export function Dashboard() {
  const ui = useUi();
  const { data, isLoading, isError } = useBiasData();
  const refresh = useRefresh();

  const rows = useMemo(() => data?.assets ?? [], [data?.assets]);
  const filtered = useMemo(
    () => applyFilters(rows, ui),
    [
      rows,
      ui.search,
      ui.biasFilter,
      ui.onlyStrong,
      ui.onlyConflicts,
      ui.onlyRecentlyChanged,
    ]
  );

  return (
    <div className="min-h-screen">
      <Header
        data={data}
        onRefresh={() => refresh.mutate()}
        refreshing={refresh.isPending}
      />

      <main className="container space-y-5 pb-16">
        <FilterBar count={filtered.length} />

        {isLoading ? (
          <div className="rounded-lg border border-border py-16 text-center text-sm text-muted-foreground">
            Chargement des biais…
          </div>
        ) : isError ? (
          <div className="rounded-lg border border-bear/30 bg-bear/5 py-16 text-center text-sm text-bear-fg">
            Erreur de chargement. Vérifiez la base et lancez un refresh.
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-lg border border-border py-16 text-center text-sm text-muted-foreground">
            Aucune donnée. Lancez un refresh (bouton ci-dessus) ou{" "}
            <code className="rounded bg-muted px-1">npm run db:seed</code> pour
            des données de démonstration.
          </div>
        ) : (
          <>
            {ui.view === "table" ? (
              <BiasTable rows={filtered} />
            ) : (
              <MatrixView rows={filtered} />
            )}
            <ConflictsSection rows={rows} />
          </>
        )}

        <footer className="pt-4 text-center text-[11px] text-muted-foreground">
          Outil de lecture du biais HTF multi-timeframe (W / D / H4 / H1) basé
          sur le dernier IFVG confirmé à la clôture. Read-only — aucun signal
          d&apos;achat / vente, aucune exécution d&apos;ordre.
        </footer>
      </main>

      <AssetDetail />
    </div>
  );
}
