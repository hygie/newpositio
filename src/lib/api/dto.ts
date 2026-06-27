/**
 * dto.ts — Types des réponses API (sérialisables JSON, BigInt déjà convertis
 * en number). Partagés entre serveur et client.
 */
import type { Bias, Direction, Timeframe } from "@/lib/bias/ifvg-engine";

export type DataFreshness = "fresh" | "stale" | "error";

export interface TimeframeBiasDTO {
  timeframe: Timeframe;
  bias: Bias;
  lastIfvgType: Direction | null;
  lastIfvgTime: number | null;
  lastIfvgBottom: number | null;
  lastIfvgTop: number | null;
  lastIfvgStatus: "active" | "invalidated" | null;
  lastClose: number | null;
  closedCount: number;
  limitedHistory: boolean;
  recentlyChanged: boolean;
}

export interface AssetBiasRowDTO {
  id: string;
  symbol: string;
  name: string;
  hyperliquidCoin: string;
  coingeckoId: string | null;
  marketType: string;
  marketCap: number | null;
  marketCapRank: number | null;
  price: number | null;
  volume24h: number | null;
  openInterest: number | null;
  rankingSource: string;
  isActive: boolean;
  updatedAt: number;
  biases: Record<Timeframe, TimeframeBiasDTO>;
  alignmentScore: number;
  alignmentLabel: string;
  limitedHistory: boolean;
  recentlyChanged: boolean;
}

export interface IfvgZoneDTO {
  id: string;
  type: Direction;
  originalFvgType: Direction;
  bottom: number;
  top: number;
  confirmationTime: number;
  status: "active" | "invalidated";
  invalidatedAtCandleTime: number | null;
}

export interface BiasChangeDTO {
  timeframe: Timeframe;
  type: Direction;
  bottom: number;
  top: number;
  confirmationTime: number;
  status: "active" | "invalidated";
}

export interface CandlePointDTO {
  openTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface AssetDetailDTO extends AssetBiasRowDTO {
  /** Derniers IFVG confirmés par timeframe (zone + statut + heure). */
  lastIfvgByTimeframe: Record<Timeframe, IfvgZoneDTO | null>;
  /** Historique des derniers changements de biais (tous timeframes). */
  recentChanges: BiasChangeDTO[];
  /** Mini-série de prix (clôtures) H1 pour le mini-chart. */
  priceSeries: CandlePointDTO[];
}

export interface RankingInfoDTO {
  source: string; // coingecko_market_cap | hyperliquid_volume | hyperliquid_open_interest
  usedFallback: boolean;
  label: string; // libellé lisible pour l'UI
}

export interface BiasListResponse {
  assets: AssetBiasRowDTO[];
  ranking: RankingInfoDTO;
  lastUpdate: number | null;
  freshness: DataFreshness;
  warnings: string[];
}

export interface HealthResponse {
  db: { ok: boolean; error?: string };
  hyperliquid: { ok: boolean; error?: string };
  coingecko: { ok: boolean; configured: boolean; error?: string };
  lastRefresh: {
    universe: number | null;
    candles: number | null;
    bias: number | null;
  };
  recentErrors: { job: string; message: string; at: number }[];
  freshness: DataFreshness;
}
