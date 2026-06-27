"""COT regimes — SECONDARY synthesis labels. The Price First method (flow.py)
always comes first. Mirrors web/lib/cot/regimes.ts."""

from __future__ import annotations

from dataclasses import dataclass

from .models import DominantFlowType, RegimeKey


@dataclass(frozen=True)
class RegimeDefinition:
    key: RegimeKey
    label: str
    description: str
    tone: str
    risk: str
    pedagogy: str
    vigilance: str


REGIMES: dict[RegimeKey, RegimeDefinition] = {
    RegimeKey.CROWDED_LONGS: RegimeDefinition(
        RegimeKey.CROWDED_LONGS,
        "Longs encombrés",
        "Positionnement long extrême en percentile historique.",
        "amber",
        "elevated",
        "Le consensus acheteur est tendu. Un extrême peut durer tant que le prix le "
        "confirme ; le risque commence quand le prix cesse de valider le positionnement.",
        "Surveiller un essoufflement du prix sur résistance : un crowding sans "
        "progression alimente le risque de squeeze baissier.",
    ),
    RegimeKey.CROWDED_SHORTS: RegimeDefinition(
        RegimeKey.CROWDED_SHORTS,
        "Shorts encombrés",
        "Positionnement short extrême en percentile historique.",
        "amber",
        "elevated",
        "Le consensus vendeur est tendu. Un short extrême n'est pas un signal d'achat : "
        "il devient un risque si le prix refuse de casser le support.",
        "Surveiller la tenue d'un support : un short crowded peut alimenter un short "
        "covering brutal si le prix tient.",
    ),
    RegimeKey.LONG_BUILDUP: RegimeDefinition(
        RegimeKey.LONG_BUILDUP,
        "Construction longue",
        "Hausse des longs bruts, participation acheteuse réelle.",
        "indigo",
        "moderate",
        "Les longs bruts progressent : la participation acheteuse est réelle. La qualité "
        "dépend de la confirmation prix.",
        "Vérifier que le prix accompagne ; une construction longue sans cassure reste "
        "fragile.",
    ),
    RegimeKey.SHORT_BUILDUP: RegimeDefinition(
        RegimeKey.SHORT_BUILDUP,
        "Construction short",
        "Hausse des shorts bruts, pression vendeuse réelle.",
        "graphite",
        "moderate",
        "Les shorts bruts progressent : la pression vendeuse est active. Elle n'est "
        "confirmée que si le prix casse à la baisse.",
        "Un short build sans cassure de support peut se retourner en short covering.",
    ),
    RegimeKey.LONG_UNWIND: RegimeDefinition(
        RegimeKey.LONG_UNWIND,
        "Débouclage long",
        "Baisse des longs, réduction d'exposition plus que vente.",
        "zinc",
        "moderate",
        "La baisse du net vient surtout d'une réduction des longs : cela évoque davantage "
        "une prise de profit ou un deleveraging qu'une vente directionnelle forte.",
        "Distinguer prise de profit (prix consolide) d'un vrai retournement (shorts qui "
        "augmentent).",
    ),
    RegimeKey.SHORT_COVERING: RegimeDefinition(
        RegimeKey.SHORT_COVERING,
        "Short covering",
        "Hausse du net portée par la baisse des shorts.",
        "zinc",
        "moderate",
        "Le net monte surtout parce que les shorts diminuent : soutien possible, mais "
        "moins puissant qu'une vraie accumulation acheteuse.",
        "Un rebond porté par le short covering peut s'épuiser si les longs ne prennent "
        "pas le relais.",
    ),
    RegimeKey.BALANCED: RegimeDefinition(
        RegimeKey.BALANCED,
        "Positionnement équilibré",
        "Net proche de zéro, pas d'excès marqué.",
        "zinc",
        "low",
        "Le positionnement est proche de l'équilibre. Le COT apporte peu de contexte "
        "directionnel : la lecture dépend surtout du prix et de la macro.",
        "Attendre un franchissement net de zéro ou du seuil 50 % confirmé par le prix.",
    ),
    RegimeKey.DIVERGENT: RegimeDefinition(
        RegimeKey.DIVERGENT,
        "Positionnement divergent",
        "Prix et positionnement ne racontent pas la même histoire.",
        "rose",
        "high",
        "Le prix et le positionnement divergent. Cette tension peut précéder un "
        "ajustement, mais une divergence peut durer : ce n'est pas un signal de "
        "retournement.",
        "Identifier qui doit céder : le prix qui rejoint le positionnement, ou l'inverse.",
    ),
    RegimeKey.TRANSITION: RegimeDefinition(
        RegimeKey.TRANSITION,
        "Transition / lecture incomplète",
        "Régime en formation ou données insuffisantes.",
        "zinc",
        "moderate",
        "La lecture est en transition ou incomplète. Mieux vaut l'assumer comme faible "
        "que de la surinterpréter.",
        "Attendre une confirmation prix avant de conclure ; les données manquantes "
        "restent visibles.",
    ),
}


def classify_regime(
    percentile_260w: float,
    z: float,
    flow_type: DominantFlowType,
    divergence: bool,
) -> RegimeKey:
    if divergence:
        return RegimeKey.DIVERGENT
    if percentile_260w >= 85 or z >= 1.8:
        return RegimeKey.CROWDED_LONGS
    if percentile_260w <= 15 or z <= -1.8:
        return RegimeKey.CROWDED_SHORTS
    mapping = {
        DominantFlowType.TRUE_BUYING: RegimeKey.LONG_BUILDUP,
        DominantFlowType.TRUE_SELLING: RegimeKey.SHORT_BUILDUP,
        DominantFlowType.SHORT_COVERING: RegimeKey.SHORT_COVERING,
        DominantFlowType.DELEVERAGING: RegimeKey.LONG_UNWIND,
        DominantFlowType.DIVIDED_MARKET: RegimeKey.TRANSITION,
        DominantFlowType.REDUCED_PARTICIPATION: RegimeKey.BALANCED,
    }
    return mapping.get(flow_type, RegimeKey.BALANCED)


def trapped_side_for(regime: RegimeKey, net: float) -> str:
    if regime == RegimeKey.CROWDED_LONGS:
        return "longs"
    if regime == RegimeKey.CROWDED_SHORTS:
        return "shorts"
    if regime == RegimeKey.DIVERGENT:
        return "longs" if net >= 0 else "shorts"
    if regime == RegimeKey.TRANSITION:
        return "unclear"
    return "none"


RISK_BY_REGIME: dict[RegimeKey, str] = {
    RegimeKey.CROWDED_LONGS: "Risque de squeeze baissier si le prix cesse de progresser.",
    RegimeKey.CROWDED_SHORTS: "Risque de short covering si le support tient.",
    RegimeKey.LONG_BUILDUP: "Risque que la construction longue échoue sans cassure prix.",
    RegimeKey.SHORT_BUILDUP: "Risque que la pression vendeuse se retourne en short covering.",
    RegimeKey.LONG_UNWIND: "Risque de confondre prise de profit et vrai retournement.",
    RegimeKey.SHORT_COVERING: "Risque d'un rebond porté par le rachat plutôt que par l'achat.",
    RegimeKey.BALANCED: "Risque faible : peu de contexte directionnel exploitable.",
    RegimeKey.DIVERGENT: "Risque d'ajustement brutal lorsque prix et positionnement convergeront.",
    RegimeKey.TRANSITION: "Risque de surinterpréter une lecture encore incomplète.",
}
