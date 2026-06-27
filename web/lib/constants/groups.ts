import type { GroupName } from "@/lib/cot/types";

export const GROUP_LABELS: Record<GroupName, string> = {
  asset_manager: "Asset Managers",
  leveraged_fund: "Leveraged Funds",
  dealer: "Dealers / Intermédiaires",
  other_reportable: "Other Reportables",
  managed_money: "Managed Money",
  producer_merchant: "Producer / Merchant",
  swap_dealer: "Swap Dealers",
  institutional_composite: "Composite institutionnel",
  speculative_composite: "Composite spéculatif",
};

export const GROUP_ROLES: Partial<Record<GroupName, string>> = {
  asset_manager: "Plus structurel, plus lent : valide une tendance durable.",
  leveraged_fund: "Plus tactique, plus précoce : utile pour retournements et squeeze.",
  managed_money: "Flux spéculatif tactique.",
  producer_merchant: "Couverture commerciale.",
  swap_dealer: "Intermédiation / couverture.",
  institutional_composite: "Asset Managers + Leveraged Funds.",
  speculative_composite: "Managed Money + Other Reportables.",
};
