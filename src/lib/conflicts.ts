/**
 * conflicts.ts — Détection des "conflits de timeframes" (situations à
 * surveiller, JAMAIS des signaux). Logique partagée table / section conflits.
 */
import type { AssetBiasRowDTO } from "@/lib/api/dto";

export type ConflictKind =
  | "htf-bull-ltf-bear"
  | "htf-bear-ltf-bull"
  | "weekly-neutral-aligned"
  | "htf-ifvg-active-ltf-opposite";

export interface ConflictTag {
  kind: ConflictKind;
  label: string;
}

function htf(row: AssetBiasRowDTO) {
  return { w: row.biases["1w"].bias, d: row.biases["1d"].bias };
}
function ltf(row: AssetBiasRowDTO) {
  return { h4: row.biases["4h"].bias, h1: row.biases["1h"].bias };
}

export function detectConflicts(row: AssetBiasRowDTO): ConflictTag[] {
  const { w, d } = htf(row);
  const { h4, h1 } = ltf(row);
  const tags: ConflictTag[] = [];

  // W+D bullish mais H4/H1 bearish
  if (w === "bullish" && d === "bullish" && h4 === "bearish" && h1 === "bearish") {
    tags.push({
      kind: "htf-bull-ltf-bear",
      label: "HTF bullish, LTF bearish",
    });
  }
  // W+D bearish mais H4/H1 bullish
  if (w === "bearish" && d === "bearish" && h4 === "bullish" && h1 === "bullish") {
    tags.push({
      kind: "htf-bear-ltf-bull",
      label: "HTF bearish, LTF bullish",
    });
  }
  // Weekly neutre mais D/H4/H1 alignés (tous identiques non neutres)
  if (
    w === "neutral" &&
    d !== "neutral" &&
    d === h4 &&
    h4 === h1
  ) {
    tags.push({
      kind: "weekly-neutral-aligned",
      label: `Weekly neutre, D/H4/H1 ${d}`,
    });
  }
  // Dernier IFVG HTF actif mais LTF opposé
  const wActive = row.biases["1w"].lastIfvgStatus === "active";
  const dActive = row.biases["1d"].lastIfvgStatus === "active";
  const htfBias = w !== "neutral" ? w : d;
  const htfActive = (w !== "neutral" && wActive) || (d !== "neutral" && dActive);
  if (
    htfActive &&
    htfBias !== "neutral" &&
    h1 !== "neutral" &&
    h1 !== htfBias
  ) {
    tags.push({
      kind: "htf-ifvg-active-ltf-opposite",
      label: "Zone IFVG HTF active, H1 opposé",
    });
  }

  return tags;
}

export function hasConflict(row: AssetBiasRowDTO): boolean {
  return detectConflicts(row).length > 0;
}
