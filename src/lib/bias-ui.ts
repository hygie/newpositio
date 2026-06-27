/**
 * bias-ui.ts — Présentation des biais (couleurs sobres, libellés FR).
 * Couleurs imposées par le cahier des charges :
 *   bullish = bleu, bearish = orange, neutral = gris. Aucune couleur agressive.
 */
import type { Bias } from "@/lib/bias/ifvg-engine";

export function biasLabel(bias: Bias): string {
  if (bias === "bullish") return "Bullish";
  if (bias === "bearish") return "Bearish";
  return "Neutre";
}

export function biasShort(bias: Bias): string {
  if (bias === "bullish") return "B+";
  if (bias === "bearish") return "B−";
  return "·";
}

/** Classes de badge (fond doux + texte lisible + bordure discrète). */
export function biasBadgeClasses(bias: Bias): string {
  if (bias === "bullish")
    return "border-bull/30 bg-bull/10 text-bull-fg";
  if (bias === "bearish")
    return "border-bear/30 bg-bear/10 text-bear-fg";
  return "border-neutralz/30 bg-neutralz/10 text-neutralz-fg";
}

/** Classe de cellule pour la matrice (fond légèrement teinté). */
export function biasCellClasses(bias: Bias): string {
  if (bias === "bullish") return "bg-bull/15 text-bull-fg hover:bg-bull/25";
  if (bias === "bearish") return "bg-bear/15 text-bear-fg hover:bg-bear/25";
  return "bg-neutralz/10 text-neutralz-fg hover:bg-neutralz/20";
}

export type AlignmentBucket =
  | "strong-bullish"
  | "bullish"
  | "mixed"
  | "bearish"
  | "strong-bearish";

export function alignmentBucket(score: number): AlignmentBucket {
  if (score >= 8) return "strong-bullish";
  if (score >= 4) return "bullish";
  if (score >= -3) return "mixed";
  if (score >= -7) return "bearish";
  return "strong-bearish";
}

export const ALIGNMENT_FILTERS: { value: AlignmentBucket | "all"; label: string }[] =
  [
    { value: "all", label: "Tous" },
    { value: "strong-bullish", label: "Strong bullish" },
    { value: "bullish", label: "Bullish leaning" },
    { value: "mixed", label: "Mixed / neutre" },
    { value: "bearish", label: "Bearish leaning" },
    { value: "strong-bearish", label: "Strong bearish" },
  ];

export function alignmentLabelFr(score: number): string {
  const b = alignmentBucket(score);
  switch (b) {
    case "strong-bullish":
      return "Alignement fortement bullish";
    case "bullish":
      return "Tendance bullish";
    case "mixed":
      return "Mixte / neutre";
    case "bearish":
      return "Tendance bearish";
    case "strong-bearish":
      return "Alignement fortement bearish";
  }
}

/** Couleur du score d'alignement (texte). */
export function alignmentScoreClasses(score: number): string {
  const b = alignmentBucket(score);
  if (b === "strong-bullish" || b === "bullish") return "text-bull-fg";
  if (b === "strong-bearish" || b === "bearish") return "text-bear-fg";
  return "text-neutralz-fg";
}
