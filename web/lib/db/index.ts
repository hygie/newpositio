import { config } from "@/lib/config";
import { MARKETS } from "@/lib/constants/markets";
import { getAllSnapshots, getSnapshotBySlug } from "@/lib/cot/mock";
import type { IngestionRun, Market, MarketSnapshot } from "@/lib/cot/types";
import {
  toRadarItem,
  toScreenerRow,
  type RadarItem,
  type ScreenerRow,
} from "@/lib/db/views";

// ===========================================================================
// Data-access layer. Phase 1 serves the deterministic mock engine. The
// repository shape is stable so Phase 2 can add a Postgres-backed
// implementation behind DATA_SOURCE=db without touching the API/UI.
// ===========================================================================

export interface Repository {
  getMarkets(): Promise<Market[]>;
  getSnapshots(): Promise<MarketSnapshot[]>;
  getSnapshot(slug: string): Promise<MarketSnapshot | null>;
  getRadar(): Promise<RadarItem[]>;
  getScreener(): Promise<ScreenerRow[]>;
  getIngestionRuns(): Promise<IngestionRun[]>;
}

const mockRepository: Repository = {
  async getMarkets() {
    return MARKETS.filter((m) => m.active);
  },
  async getSnapshots() {
    return getAllSnapshots();
  },
  async getSnapshot(slug: string) {
    return getSnapshotBySlug(slug) ?? null;
  },
  async getRadar() {
    return getAllSnapshots().map(toRadarItem);
  },
  async getScreener() {
    return getAllSnapshots().map(toScreenerRow);
  },
  async getIngestionRuns() {
    return mockIngestionRuns();
  },
};

// Phase 2+ would implement a dbRepository here (Drizzle/Prisma over Postgres),
// reading cot_indicators / cot_regimes / market_narratives / cot_flow_analysis.
function getRepository(): Repository {
  if (config.dataSource === "db") {
    // Intentionally falls back to mock until the Postgres repository lands
    // (Phase 2). The swap is isolated to this function.
    return mockRepository;
  }
  return mockRepository;
}

export const repository = getRepository();

function mockIngestionRuns(): IngestionRun[] {
  return [
    {
      id: "run-2026-06-23",
      jobName: "run-weekly",
      startedAt: "2026-06-26T15:30:00Z",
      finishedAt: "2026-06-26T15:31:12Z",
      status: "success",
      mode: "mock",
      source: "mock-generator",
      sourceReportDate: "2026-06-23",
      rowsFetched: 92,
      rowsInserted: 92,
      rowsUpdated: 0,
      errorMessage: null,
    },
    {
      id: "run-2026-06-16",
      jobName: "run-weekly",
      startedAt: "2026-06-19T15:30:00Z",
      finishedAt: "2026-06-19T15:31:04Z",
      status: "success",
      mode: "mock",
      source: "mock-generator",
      sourceReportDate: "2026-06-16",
      rowsFetched: 92,
      rowsInserted: 0,
      rowsUpdated: 92,
      errorMessage: null,
    },
  ];
}

export type { RadarItem, ScreenerRow };
