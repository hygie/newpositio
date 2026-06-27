// ===========================================================================
// Centralised product copy. Sober, macro, pedagogical — never a signal.
// Mirrors docs/PRODUCT_COPY.md.
// ===========================================================================

export const SITE = {
  name: "Positio",
  tagline: "Des thèses de marché pour traders sérieux.",
  taglineEn: "Market theses for serious traders.",
  subtagline: "Pas de signaux. Pas de promesses. Du contexte, du positionnement et du risque.",
  principle: "Le COT est du carburant, pas un déclencheur.",
  url: "https://positio.app",
};

export const DISCLAIMER =
  "Les informations présentées par Positio sont fournies à titre éducatif et informatif. Elles ne constituent ni un conseil en investissement, ni une recommandation d'achat ou de vente, ni une incitation à intervenir sur les marchés financiers.";

export const DISCLAIMER_SHORT =
  "Contenu éducatif. Pas de conseil en investissement, ni de recommandation d'achat ou de vente.";

/** The Price First formula, displayed across the app. */
export const PRICE_FIRST_FORMULA =
  "Prix → Niveau → Institutionnels → Longs/Shorts → Zéro/50 % → Macro → Scénario";

export const NAV_LINKS = [
  { href: "/fr/cot", label: "Radar COT" },
  { href: "/fr/screener", label: "Screener" },
  { href: "/fr/methode", label: "Méthode" },
  { href: "/fr/pro", label: "Pro" },
] as const;
