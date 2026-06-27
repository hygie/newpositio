/**
 * ui.ts — État UI local (filtres, vue, actif sélectionné). Zustand.
 */
import { create } from "zustand";
import type { Timeframe } from "@/lib/bias/ifvg-engine";
import type { AlignmentBucket } from "@/lib/bias-ui";

export type ViewMode = "table" | "matrix";

interface UiState {
  search: string;
  biasFilter: AlignmentBucket | "all";
  /** Timeframe mise en avant (tri/lecture), null = vue d'ensemble. */
  focusTimeframe: Timeframe | null;
  onlyStrong: boolean;
  onlyConflicts: boolean;
  onlyRecentlyChanged: boolean;
  view: ViewMode;
  selectedSymbol: string | null;

  setSearch: (v: string) => void;
  setBiasFilter: (v: AlignmentBucket | "all") => void;
  setFocusTimeframe: (v: Timeframe | null) => void;
  toggleOnlyStrong: () => void;
  toggleOnlyConflicts: () => void;
  toggleOnlyRecentlyChanged: () => void;
  setView: (v: ViewMode) => void;
  selectSymbol: (s: string | null) => void;
}

export const useUi = create<UiState>((set) => ({
  search: "",
  biasFilter: "all",
  focusTimeframe: null,
  onlyStrong: false,
  onlyConflicts: false,
  onlyRecentlyChanged: false,
  view: "table",
  selectedSymbol: null,

  setSearch: (v) => set({ search: v }),
  setBiasFilter: (v) => set({ biasFilter: v }),
  setFocusTimeframe: (v) => set({ focusTimeframe: v }),
  toggleOnlyStrong: () => set((s) => ({ onlyStrong: !s.onlyStrong })),
  toggleOnlyConflicts: () => set((s) => ({ onlyConflicts: !s.onlyConflicts })),
  toggleOnlyRecentlyChanged: () =>
    set((s) => ({ onlyRecentlyChanged: !s.onlyRecentlyChanged })),
  setView: (v) => set({ view: v }),
  selectSymbol: (s) => set({ selectedSymbol: s }),
}));
