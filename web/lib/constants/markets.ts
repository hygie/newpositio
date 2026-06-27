import type { Market } from "@/lib/cot/types";

// ===========================================================================
// Positio market universe (Phase 1). Mirrors pipeline/positio_pipeline seed.
// ===========================================================================

export const MARKETS: Market[] = [
  // --- FX (TFF: asset managers + leveraged funds) --------------------------
  {
    id: "eur-usd",
    slug: "eur-usd",
    name: "Euro FX",
    family: "fx",
    futuresSymbol: "6E",
    cotReportType: "TFF",
    cftcMarketCode: "099741",
    description:
      "Contrat à terme euro / dollar. Référence FX la plus suivie ; lecture clé pour raisonner sur le dollar par inversion.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["DXY", "US 2Y", "BCE", "Fed", "CPI/PCE"],
    methodologyNotes:
      "Pour lire le dollar, inverser : net EUR/USD qui monte = dollar sous pression.",
    active: true,
  },
  {
    id: "jpy-usd",
    slug: "japanese-yen",
    name: "Japanese Yen",
    family: "fx",
    futuresSymbol: "6J",
    cotReportType: "TFF",
    cftcMarketCode: "097741",
    description:
      "Yen japonais. Sensible aux différentiels de taux et à la politique de la BoJ ; baromètre du carry et du risque global.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["US 10Y", "BoJ", "Risk sentiment", "DXY"],
    methodologyNotes:
      "Positionnement souvent structurellement short ; surveiller le short covering brutal.",
    active: true,
  },
  {
    id: "gbp-usd",
    slug: "british-pound",
    name: "British Pound",
    family: "fx",
    futuresSymbol: "6B",
    cotReportType: "TFF",
    cftcMarketCode: "096742",
    description:
      "Livre sterling. Sensible à la BoE, à l'inflation UK et au sentiment de risque ; composant de la lecture panier dollar.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["BoE", "DXY", "UK CPI"],
    methodologyNotes: "Utilisé dans la checklist de validation du DXY.",
    active: true,
  },
  {
    id: "chf-usd",
    slug: "swiss-franc",
    name: "Swiss Franc",
    family: "fx",
    futuresSymbol: "6S",
    cotReportType: "TFF",
    cftcMarketCode: "092741",
    description:
      "Franc suisse. Valeur refuge ; sensible à la SNB et au stress de marché.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["SNB", "Risk sentiment", "EUR"],
    methodologyNotes: "Refuge : lecture à croiser avec l'or et le sentiment.",
    active: true,
  },
  {
    id: "cad-usd",
    slug: "canadian-dollar",
    name: "Canadian Dollar",
    family: "fx",
    futuresSymbol: "6C",
    cotReportType: "TFF",
    cftcMarketCode: "090741",
    description:
      "Dollar canadien. Devise pro-cyclique, sensible au pétrole et au différentiel de taux Fed / BoC.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["WTI", "BoC", "US 2Y"],
    methodologyNotes: "Corrélation pétrole à intégrer dans la lecture macro.",
    active: true,
  },
  {
    id: "aud-usd",
    slug: "australian-dollar",
    name: "Australian Dollar",
    family: "fx",
    futuresSymbol: "6A",
    cotReportType: "TFF",
    cftcMarketCode: "232741",
    description:
      "Dollar australien. Proxy croissance Chine / matières premières ; baromètre du risque.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["Chine / Asie", "Copper", "Risk sentiment"],
    methodologyNotes: "Sensible aux flux Chine ; croiser avec le cuivre.",
    active: true,
  },
  {
    id: "nzd-usd",
    slug: "new-zealand-dollar",
    name: "New Zealand Dollar",
    family: "fx",
    futuresSymbol: "6N",
    cotReportType: "TFF",
    cftcMarketCode: "112741",
    description:
      "Dollar néo-zélandais. Devise à beta élevé, sensible au carry et au risque global.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["RBNZ", "Risk sentiment", "Chine / Asie"],
    methodologyNotes: "Liquidité plus faible : prudence sur les extrêmes.",
    active: true,
  },
  {
    id: "mxn-usd",
    slug: "mexican-peso",
    name: "Mexican Peso",
    family: "fx",
    futuresSymbol: "6M",
    cotReportType: "TFF",
    cftcMarketCode: "095741",
    description:
      "Peso mexicain. Devise de carry émergente, sensible aux flux et au différentiel de taux.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["Carry", "US rates", "Risk sentiment"],
    methodologyNotes: "Carry crowded : risque de débouclage rapide.",
    active: true,
  },

  // --- Indices (TFF) -------------------------------------------------------
  {
    id: "sp500",
    slug: "sp-500",
    name: "S&P 500",
    family: "index",
    futuresSymbol: "ES",
    cotReportType: "TFF",
    cftcMarketCode: "13874A",
    description:
      "S&P 500 e-mini. Référence actions US ; positionnement asset managers structurel vs leveraged funds tactique.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["Fed", "US 10Y", "Earnings", "Liquidity"],
    methodologyNotes:
      "Asset managers souvent structurellement longs (hedging) : lire les variations, pas le niveau brut.",
    active: true,
  },
  {
    id: "nasdaq100",
    slug: "nasdaq-100",
    name: "Nasdaq 100",
    family: "index",
    futuresSymbol: "NQ",
    cotReportType: "TFF",
    cftcMarketCode: "209742",
    description:
      "Nasdaq 100 e-mini. Beta tech élevé ; sensible aux taux réels et à la liquidité.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["Taux réels", "Liquidity", "Tech earnings"],
    methodologyNotes: "Sensibilité duration : croiser avec les taux réels.",
    active: true,
  },
  {
    id: "dow",
    slug: "dow-jones",
    name: "Dow Jones",
    family: "index",
    futuresSymbol: "YM",
    cotReportType: "TFF",
    cftcMarketCode: "12460P",
    description:
      "Dow Jones e-mini. Biais value / cyclique ; complément de lecture des indices US.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["Cycle US", "Earnings"],
    methodologyNotes: "Liquidité COT plus faible que ES : prudence.",
    active: true,
  },
  {
    id: "russell2000",
    slug: "russell-2000",
    name: "Russell 2000",
    family: "index",
    futuresSymbol: "RTY",
    cotReportType: "TFF",
    cftcMarketCode: "239742",
    description:
      "Russell 2000 e-mini. Small caps US, proxy cycle domestique et conditions de crédit.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["Crédit", "Cycle US", "Taux"],
    methodologyNotes: "Baromètre du risque domestique et du crédit.",
    active: true,
  },

  // --- Metals (Disaggregated) ---------------------------------------------
  {
    id: "gold",
    slug: "gold",
    name: "Gold",
    family: "metal",
    futuresSymbol: "GC",
    cotReportType: "Disaggregated",
    cftcMarketCode: "088691",
    description:
      "Or. Lecture prioritaire : distinguer accumulation spéculative, deleveraging et changement de régime.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["Taux réels", "DXY", "Banques centrales", "Géopolitique"],
    methodologyNotes:
      "Distinguer prise de profit / deleveraging d'une vraie vente agressive (voir GoldDeleveragingCard).",
    active: true,
  },
  {
    id: "silver",
    slug: "silver",
    name: "Silver",
    family: "metal",
    futuresSymbol: "SI",
    cotReportType: "Disaggregated",
    cftcMarketCode: "084691",
    description:
      "Argent. Hybride métal précieux / industriel ; volatilité et squeeze fréquents.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["Taux réels", "Cycle industriel", "Gold"],
    methodologyNotes: "Squeeze fréquent : surveiller le crowding spéculatif.",
    active: true,
  },
  {
    id: "copper",
    slug: "copper",
    name: "Copper",
    family: "metal",
    futuresSymbol: "HG",
    cotReportType: "Disaggregated",
    cftcMarketCode: "085692",
    description:
      "Cuivre. Baromètre cyclique mondial (Chine, industrie, transition énergétique).",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["Chine / Asie", "Cycle industriel", "USD"],
    methodologyNotes: "Proxy croissance : croiser avec AUD et Chine.",
    active: true,
  },

  // --- Energy (Disaggregated) ---------------------------------------------
  {
    id: "wti",
    slug: "crude-oil-wti",
    name: "Crude Oil WTI",
    family: "energy",
    futuresSymbol: "CL",
    cotReportType: "Disaggregated",
    cftcMarketCode: "067651",
    description:
      "Pétrole WTI. Managed money vs producteurs ; sensible à l'OPEP, à la demande et au dollar.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["OPEP", "Demande Chine", "USD", "Géopolitique"],
    methodologyNotes:
      "Lire managed money vs producer/merchant pour distinguer flux et couverture.",
    active: true,
  },
  {
    id: "natgas",
    slug: "natural-gas",
    name: "Natural Gas",
    family: "energy",
    futuresSymbol: "NG",
    cotReportType: "Disaggregated",
    cftcMarketCode: "023651",
    description:
      "Gaz naturel. Très volatil, saisonnier ; positionnement managed money souvent extrême.",
    unit: "contracts",
    interpretationSense: "direct",
    macroSensitivity: ["Météo", "Stocks", "Demande industrielle"],
    methodologyNotes: "Saisonnalité forte : prudence sur les percentiles.",
    active: true,
  },

  // --- Rates / Bonds (architecture prévue) --------------------------------
  {
    id: "ust-2y",
    slug: "2y-treasury",
    name: "2Y Treasury",
    family: "rates",
    futuresSymbol: "ZT",
    cotReportType: "TFF",
    cftcMarketCode: "042601",
    description:
      "Note 2 ans US. Très sensible aux anticipations Fed court terme.",
    unit: "contracts",
    interpretationSense: "inverse",
    macroSensitivity: ["Fed", "US CPI", "Emploi"],
    methodologyNotes:
      "Prix futures inverse au taux : hausse du prix = baisse du rendement attendu.",
    active: true,
  },
  {
    id: "ust-5y",
    slug: "5y-treasury",
    name: "5Y Treasury",
    family: "rates",
    futuresSymbol: "ZF",
    cotReportType: "TFF",
    cftcMarketCode: "044601",
    description: "Note 5 ans US. Cœur de courbe, sensible au cycle de taux.",
    unit: "contracts",
    interpretationSense: "inverse",
    macroSensitivity: ["Fed", "Croissance", "Inflation"],
    methodologyNotes: "Basis trade des leveraged funds à garder en tête.",
    active: true,
  },
  {
    id: "ust-10y",
    slug: "10y-treasury",
    name: "10Y Treasury",
    family: "rates",
    futuresSymbol: "ZN",
    cotReportType: "TFF",
    cftcMarketCode: "043602",
    description:
      "Note 10 ans US. Référence de duration ; pilote actions, or et FX.",
    unit: "contracts",
    interpretationSense: "inverse",
    macroSensitivity: ["Fed", "Inflation longue", "Terme premium"],
    methodologyNotes:
      "Positionnement leveraged funds dominé par le basis trade : interpréter avec prudence.",
    active: true,
  },
  {
    id: "ust-30y",
    slug: "30y-treasury",
    name: "30Y Treasury",
    family: "rates",
    futuresSymbol: "ZB",
    cotReportType: "TFF",
    cftcMarketCode: "020601",
    description:
      "Bond 30 ans US. Sensibilité maximale à la duration et au terme premium.",
    unit: "contracts",
    interpretationSense: "inverse",
    macroSensitivity: ["Terme premium", "Inflation longue", "Déficit"],
    methodologyNotes: "Forte sensibilité duration : extrêmes à relativiser.",
    active: true,
  },
];

export const MARKETS_BY_SLUG: Record<string, Market> = Object.fromEntries(
  MARKETS.map((m) => [m.slug, m]),
);

export const MARKETS_BY_ID: Record<string, Market> = Object.fromEntries(
  MARKETS.map((m) => [m.id, m]),
);

export const FAMILY_LABELS: Record<Market["family"], string> = {
  fx: "Devises",
  index: "Indices",
  metal: "Métaux",
  energy: "Énergie",
  rates: "Taux",
};

export function getMarketBySlug(slug: string): Market | undefined {
  return MARKETS_BY_SLUG[slug];
}
