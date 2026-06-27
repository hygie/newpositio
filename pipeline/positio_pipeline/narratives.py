"""Deterministic narrative engine. Sober, macro, pedagogical.
NEVER says buy/sell/signal. Mirrors web/lib/cot/narrative.ts.

Editorial rules enforced here:
 - never over-interpret the net position in isolation,
 - always explain WHY the net moved,
 - a strong read mentions what would invalidate it,
 - a weak read is owned as weak; missing data stays visible.
"""

from __future__ import annotations

from .flow import (
    ALIGNMENT_READS,
    BULLISH_RATIO_LABELS,
    FLOW_TYPE_READS,
    ZERO_LINE_LABELS,
)
from .models import (
    CotFlowAnalysis,
    CotIndicators,
    CotRegime,
    Market,
    MarketNarrative,
)
from .regimes import REGIMES

_CONFIDENCE_LABELS = {"low": "faible", "medium": "modérée", "high": "élevée"}


def _percentile_word(p: float) -> str:
    if p >= 85:
        return "un extrême haut"
    if p >= 65:
        return "une zone haute"
    if p <= 15:
        return "un extrême bas"
    if p <= 35:
        return "une zone basse"
    return "une zone médiane"


def _macro_word(market: Market) -> str:
    return ", ".join(market.macro_sensitivity[:3])


def summarize_regime(regime: CotRegime) -> str:
    return REGIMES[regime.regime].description


def _trapped_read(regime: CotRegime, indicators: CotIndicators) -> str:
    side = regime.trapped_side
    if side == "longs":
        return (
            f"Les longs sont les plus exposés : un positionnement tendu (crowding "
            f"{indicators.crowding_score}/100) sans progression du prix alimente le "
            f"risque de débouclage."
        )
    if side == "shorts":
        return (
            f"Les shorts sont les plus exposés : si le prix refuse de casser le support, "
            f"un short covering peut se déclencher (crowding {indicators.crowding_score}/100)."
        )
    if side == "unclear":
        return (
            "Aucun camp n'est clairement piégé : le positionnement n'est pas assez tendu "
            "pour identifier un déséquilibre exploitable."
        )
    return (
        "Pas de camp manifestement piégé à ce stade : le positionnement reste dans une "
        "zone gérable."
    )


def _caution_note(indicators: CotIndicators, market: Market) -> str:
    notes: list[str] = []
    if indicators.price_data_status != "available":
        notes.append(
            "Le prix n'est pas branché : toute lecture prix / positionnement reste "
            "provisoire."
        )
    if indicators.data_quality_score < 70:
        notes.append("La qualité des données est partielle : interpréter avec prudence.")
    if market.family.value == "rates":
        notes.append(
            "Sur les taux, le positionnement leveraged est en partie lié au basis trade : "
            "à ne pas lire comme un pari directionnel pur."
        )
    if not notes:
        notes.append(
            "Le COT accompagne le mouvement mais ne fournit pas le timing : attendre la "
            "confirmation prix."
        )
    return " ".join(notes)


def generate_market_narrative(
    market: Market,
    indicators: CotIndicators,
    regime: CotRegime,
    institutional_flow: CotFlowAnalysis,
) -> MarketNarrative:
    regime_def = REGIMES[regime.regime]
    flow_read = FLOW_TYPE_READS[institutional_flow.dominant_flow_type]
    alignment_read = ALIGNMENT_READS[indicators.price_cot_alignment]

    summary = (
        f"Sur {market.name}, le positionnement se situe dans "
        f"{_percentile_word(indicators.percentile_260w)} "
        f"({regime_def.label.lower()}). {regime_def.pedagogy}"
    )

    net_word = "positif" if indicators.net_position >= 0 else "négatif"
    positioning_read = (
        f"{flow_read} Le net est {net_word} "
        f"({ZERO_LINE_LABELS[indicators.zero_line_cross].lower()}), avec un ratio "
        f"acheteur de {indicators.institutional_bullish_ratio * 100:.0f} % "
        f"({BULLISH_RATIO_LABELS[indicators.fifty_percent_cross].lower()})."
    )

    if indicators.price_data_status in ("unavailable", "not_configured"):
        price_positioning_read = (
            f"Le prix n'est pas encore branché pour {market.name} : la lecture reste "
            f"incomplète tant que la confirmation prix n'est pas disponible. {alignment_read}"
        )
    else:
        price_positioning_read = alignment_read

    what_to_watch = (
        f"{regime_def.vigilance} Contexte macro à surveiller : {_macro_word(market)}."
    )

    return MarketNarrative(
        market_id=market.id,
        report_date=indicators.report_date,
        summary=summary,
        positioning_read=positioning_read,
        price_positioning_read=price_positioning_read,
        trapped_read=_trapped_read(regime, indicators),
        dominant_risk=regime.dominant_risk,
        what_to_watch_next=what_to_watch,
        caution_note=_caution_note(indicators, market),
    )


def build_analyst_note(
    regime: CotRegime, indicators: CotIndicators
) -> str:
    biais = (
        "contexte plutôt haussier en positionnement"
        if indicators.net_position >= 0
        else "contexte plutôt baissier en positionnement"
    )
    confidence = _CONFIDENCE_LABELS.get(regime.confidence, regime.confidence)
    return (
        f"{regime.summary} En synthèse : {biais}, confiance {confidence}. Cette lecture "
        f"est un contexte, pas un signal d'entrée."
    )
