import type { RegimeKey, RiskLevel } from "@/lib/cot/types";

// ===========================================================================
// COT regimes. These are SECONDARY synthesis labels — the Price First method
// (lib/cot/flow.ts) always comes first. Mirrors pipeline regimes.py.
// ===========================================================================

export interface RegimeDefinition {
  key: RegimeKey;
  label: string;
  description: string;
  /** Sober tone token consumed by RegimeBadge — no aggressive red/green. */
  tone: "indigo" | "graphite" | "amber" | "rose" | "emerald" | "zinc";
  risk: RiskLevel;
  /** Pedagogical, one-paragraph summary. */
  pedagogy: string;
  /** What to watch (vigilance), never an instruction. */
  vigilance: string;
}

export const REGIMES: Record<RegimeKey, RegimeDefinition> = {
  crowded_longs: {
    key: "crowded_longs",
    label: "Longs encombrés",
    description: "Positionnement long extrême en percentile historique.",
    tone: "amber",
    risk: "elevated",
    pedagogy:
      "Le consensus acheteur est tendu. Un extrême peut durer tant que le prix le confirme ; le risque commence quand le prix cesse de valider le positionnement.",
    vigilance:
      "Surveiller un essoufflement du prix sur résistance : un crowding sans progression alimente le risque de squeeze baissier.",
  },
  crowded_shorts: {
    key: "crowded_shorts",
    label: "Shorts encombrés",
    description: "Positionnement short extrême en percentile historique.",
    tone: "amber",
    risk: "elevated",
    pedagogy:
      "Le consensus vendeur est tendu. Un short extrême n'est pas un signal d'achat : il devient un risque si le prix refuse de casser le support.",
    vigilance:
      "Surveiller la tenue d'un support : un short crowded peut alimenter un short covering brutal si le prix tient.",
  },
  long_buildup: {
    key: "long_buildup",
    label: "Construction longue",
    description: "Hausse des longs bruts, participation acheteuse réelle.",
    tone: "indigo",
    risk: "moderate",
    pedagogy:
      "Les longs bruts progressent : la participation acheteuse est réelle, pas un simple rachat de shorts. La qualité dépend de la confirmation prix.",
    vigilance:
      "Vérifier que le prix accompagne ; une construction longue sans cassure reste fragile.",
  },
  short_buildup: {
    key: "short_buildup",
    label: "Construction short",
    description: "Hausse des shorts bruts, pression vendeuse réelle.",
    tone: "graphite",
    risk: "moderate",
    pedagogy:
      "Les shorts bruts progressent : la pression vendeuse est active. Elle n'est confirmée que si le prix casse à la baisse.",
    vigilance:
      "Un short build sans cassure de support peut se retourner en short covering.",
  },
  long_unwind: {
    key: "long_unwind",
    label: "Débouclage long",
    description: "Baisse des longs, réduction d'exposition plus que vente.",
    tone: "zinc",
    risk: "moderate",
    pedagogy:
      "La baisse du net vient surtout d'une réduction des longs : cela évoque davantage une prise de profit ou un deleveraging qu'une vente directionnelle forte.",
    vigilance:
      "Distinguer prise de profit (prix consolide) d'un vrai retournement (shorts qui augmentent).",
  },
  short_covering: {
    key: "short_covering",
    label: "Short covering",
    description: "Hausse du net portée par la baisse des shorts.",
    tone: "zinc",
    risk: "moderate",
    pedagogy:
      "Le net monte surtout parce que les shorts diminuent : soutien possible, mais moins puissant qu'une vraie accumulation acheteuse.",
    vigilance:
      "Un rebond porté par le short covering peut s'épuiser si les longs ne prennent pas le relais.",
  },
  balanced: {
    key: "balanced",
    label: "Positionnement équilibré",
    description: "Net proche de zéro, pas d'excès marqué.",
    tone: "zinc",
    risk: "low",
    pedagogy:
      "Le positionnement est proche de l'équilibre. Le COT apporte peu de contexte directionnel : la lecture dépend surtout du prix et de la macro.",
    vigilance:
      "Attendre un franchissement net de zéro ou du seuil 50 % confirmé par le prix.",
  },
  divergent: {
    key: "divergent",
    label: "Positionnement divergent",
    description: "Prix et positionnement ne racontent pas la même histoire.",
    tone: "rose",
    risk: "high",
    pedagogy:
      "Le prix et le positionnement divergent. Cette tension peut précéder un ajustement, mais une divergence peut durer : ce n'est pas un signal de retournement.",
    vigilance:
      "Identifier qui doit céder : le prix qui rejoint le positionnement, ou l'inverse.",
  },
  transition: {
    key: "transition",
    label: "Transition / lecture incomplète",
    description: "Régime en formation ou données insuffisantes.",
    tone: "zinc",
    risk: "moderate",
    pedagogy:
      "La lecture est en transition ou incomplète. Mieux vaut l'assumer comme faible que de la surinterpréter.",
    vigilance:
      "Attendre une confirmation prix avant de conclure ; les données manquantes restent visibles.",
  },
};

export function getRegime(key: RegimeKey): RegimeDefinition {
  return REGIMES[key];
}

export const REGIME_ORDER: RegimeKey[] = [
  "crowded_longs",
  "crowded_shorts",
  "long_buildup",
  "short_buildup",
  "long_unwind",
  "short_covering",
  "divergent",
  "balanced",
  "transition",
];
