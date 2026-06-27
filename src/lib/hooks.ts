"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  AssetDetailDTO,
  BiasListResponse,
  HealthResponse,
} from "@/lib/api/dto";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

export function useBiasData() {
  return useQuery({
    queryKey: ["bias"],
    queryFn: () => getJson<BiasListResponse>("/api/bias"),
    refetchInterval: 60_000,
  });
}

export function useAssetDetail(symbol: string | null) {
  return useQuery({
    queryKey: ["asset", symbol],
    queryFn: () => getJson<AssetDetailDTO>(`/api/bias/${symbol}`),
    enabled: Boolean(symbol),
  });
}

export function useHealth() {
  return useQuery({
    queryKey: ["health"],
    queryFn: () => getJson<HealthResponse>("/api/health"),
    refetchInterval: 120_000,
  });
}

export function useRefresh() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope: "all" }),
      });
      if (!res.ok && res.status !== 202) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bias"] });
      qc.invalidateQueries({ queryKey: ["health"] });
    },
  });
}
