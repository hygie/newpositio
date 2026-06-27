"""Price First / COT Confirmation — pure classifiers.

Mirrors web/lib/cot/flow.ts. The COT is never read in isolation: it confirms,
contradicts or qualifies a price move. Net position alone can mislead — always
decompose it (real buying vs short covering, real selling vs deleveraging).
"""

from __future__ import annotations

from .models import (
    BullishRatioStatus,
    DominantFlowType,
    NetDecomposition,
    FlowScores,
    PriceCotAlignment,
    PriceState,
    ZeroLineStatus,
)

ZERO_LINE_LABELS: dict[ZeroLineStatus, str] = {
    ZeroLineStatus.NET_POSITIVE: "Net positif",
    ZeroLineStatus.NET_NEGATIVE: "Net négatif",
    ZeroLineStatus.CROSSING_ABOVE_ZERO: "Franchissement au-dessus de zéro",
    ZeroLineStatus.CROSSING_BELOW_ZERO: "Franchissement sous zéro",
    ZeroLineStatus.NEAR_ZERO: "Proche de zéro / transition",
}

BULLISH_RATIO_LABELS: dict[BullishRatioStatus, str] = {
    BullishRatioStatus.SELLERS_DOMINANT: "Vendeurs dominants (<45 %)",
    BullishRatioStatus.TRANSITION: "Zone de bascule (45–55 %)",
    BullishRatioStatus.BUYERS_DOMINANT: "Acheteurs dominants (>55 %)",
    BullishRatioStatus.CROSS_ABOVE_50: "Passage au-dessus de 50 %",
    BullishRatioStatus.CROSS_BELOW_50: "Passage sous 50 %",
}

FLOW_TYPE_LABELS: dict[DominantFlowType, str] = {
    DominantFlowType.TRUE_BUYING: "Vraie accumulation acheteuse",
    DominantFlowType.SHORT_COVERING: "Short covering",
    DominantFlowType.TRUE_SELLING: "Vraie pression vendeuse",
    DominantFlowType.DELEVERAGING: "Deleveraging / prise de profit",
    DominantFlowType.DIVIDED_MARKET: "Marché divisé",
    DominantFlowType.REDUCED_PARTICIPATION: "Réduction de participation",
}

ALIGNMENT_READS: dict[PriceCotAlignment, str] = {
    PriceCotAlignment.BREAKOUT_CONFIRMED: "Le mouvement de prix est accompagné par une participation institutionnelle cohérente.",
    PriceCotAlignment.BREAKOUT_WITHOUT_PARTICIPATION: "La cassure est techniquement visible mais la participation institutionnelle reste insuffisante.",
    PriceCotAlignment.COT_STRONG_PRICE_BLOCKED: "Le consensus existe mais le prix ne le valide pas encore. Risque de piège ou de crowded trade.",
    PriceCotAlignment.BEARISH_COT_PRICE_HOLDS: "Malgré la pression de positionnement, le prix refuse de casser. Divergence à surveiller.",
    PriceCotAlignment.BULLISH_COT_PRICE_FAILS: "La participation acheteuse ne suffit pas encore à produire une cassure valide.",
    PriceCotAlignment.PROFIT_TAKING: "La baisse du net ressemble davantage à une réduction d'exposition qu'à une vente agressive.",
    PriceCotAlignment.AGGRESSIVE_SHORT_BUILD: "La pression vendeuse est active et confirmée par le prix.",
    PriceCotAlignment.AGGRESSIVE_LONG_BUILD: "La pression acheteuse est active et confirmée par le prix.",
    PriceCotAlignment.INCOMPLETE: "La lecture reste incomplète tant que le seuil technique n'est pas franchi ou que le prix manque.",
}


def calculate_bullish_ratio(longs: float, shorts: float) -> float:
    """% bullish = longs / (longs + shorts). 0.5 when there are no positions."""
    denom = longs + shorts
    if denom <= 0:
        return 0.5
    return max(0.0, min(1.0, longs / denom))


def classify_zero_line_status(
    net: float, previous_net: float, scale: float = 0.0
) -> ZeroLineStatus:
    band = scale * 0.03 if scale > 0 else 0.0
    if previous_net < 0 <= net:
        return ZeroLineStatus.CROSSING_ABOVE_ZERO
    if previous_net > 0 >= net:
        return ZeroLineStatus.CROSSING_BELOW_ZERO
    if band > 0 and abs(net) <= band:
        return ZeroLineStatus.NEAR_ZERO
    return ZeroLineStatus.NET_POSITIVE if net >= 0 else ZeroLineStatus.NET_NEGATIVE


def classify_bullish_ratio_status(
    ratio: float, previous_ratio: float
) -> BullishRatioStatus:
    if previous_ratio < 0.5 <= ratio:
        return BullishRatioStatus.CROSS_ABOVE_50
    if previous_ratio > 0.5 >= ratio:
        return BullishRatioStatus.CROSS_BELOW_50
    if ratio < 0.45:
        return BullishRatioStatus.SELLERS_DOMINANT
    if ratio > 0.55:
        return BullishRatioStatus.BUYERS_DOMINANT
    return BullishRatioStatus.TRANSITION


def _direction(change: float, base: float) -> str:
    threshold = max(abs(base) * 0.015, 1)
    if change > threshold:
        return "up"
    if change < -threshold:
        return "down"
    return "flat"


_FLOW_TABLE: dict[tuple[str, str], DominantFlowType] = {
    ("up", "up"): DominantFlowType.DIVIDED_MARKET,
    ("up", "flat"): DominantFlowType.TRUE_BUYING,
    ("up", "down"): DominantFlowType.TRUE_BUYING,
    ("flat", "up"): DominantFlowType.TRUE_SELLING,
    ("flat", "flat"): DominantFlowType.REDUCED_PARTICIPATION,
    ("flat", "down"): DominantFlowType.SHORT_COVERING,
    ("down", "up"): DominantFlowType.TRUE_SELLING,
    ("down", "flat"): DominantFlowType.DELEVERAGING,
    ("down", "down"): DominantFlowType.REDUCED_PARTICIPATION,
}


def classify_dominant_flow_type(long_dir: str, short_dir: str) -> DominantFlowType:
    return _FLOW_TABLE[(long_dir, short_dir)]


def decompose_net_position_change(
    current_longs: float,
    current_shorts: float,
    previous_longs: float,
    previous_shorts: float,
) -> NetDecomposition:
    """Decompose WHY the net moved — the whole point of Positio."""
    long_change = current_longs - previous_longs
    short_change = current_shorts - previous_shorts
    net_change = long_change - short_change

    base = (current_longs + current_shorts + previous_longs + previous_shorts) / 2
    long_dir = _direction(long_change, base)
    short_dir = _direction(short_change, base)
    flow_type = classify_dominant_flow_type(long_dir, short_dir)

    long_contrib = abs(long_change)
    short_contrib = abs(short_change)
    total = (long_contrib + short_contrib) or 1

    return NetDecomposition(
        long_change=long_change,
        short_change=short_change,
        net_change=net_change,
        long_driver=round(long_contrib / total, 3),
        short_driver=round(short_contrib / total, 3),
        flow_type=flow_type,
    )


def compute_flow_scores(decomp: NetDecomposition, base: float) -> FlowScores:
    scale = max(base, 1)
    long_up = max(decomp.long_change, 0) / scale
    long_down = max(-decomp.long_change, 0) / scale
    short_up = max(decomp.short_change, 0) / scale
    short_down = max(-decomp.short_change, 0) / scale

    def norm(x: float) -> int:
        return int(max(0, min(100, round(x * 600))))

    return FlowScores(
        true_buying_score=norm(long_up + short_down * 0.5),
        true_selling_score=norm(short_up + long_down * 0.5),
        short_covering_score=norm(short_down - long_up * 0.5),
        deleveraging_score=norm(long_down - short_up * 0.5),
        participation_score=norm(abs(decomp.long_change) + abs(decomp.short_change)),
    )


_BULLISH_FLOWS = {DominantFlowType.TRUE_BUYING, DominantFlowType.SHORT_COVERING}
_BEARISH_FLOWS = {DominantFlowType.TRUE_SELLING, DominantFlowType.DELEVERAGING}


def classify_price_cot_alignment(
    price_state: PriceState,
    flow_type: DominantFlowType,
    crossed_threshold: bool,
    macro_contradicts: bool,
    price_available: bool,
) -> PriceCotAlignment:
    """Price read FIRST; the COT only confirms, contradicts or qualifies it."""
    if not price_available:
        return PriceCotAlignment.INCOMPLETE

    if price_state == PriceState.BREAKOUT_UP:
        if flow_type == DominantFlowType.TRUE_BUYING:
            if macro_contradicts:
                return PriceCotAlignment.BREAKOUT_WITHOUT_PARTICIPATION
            return (
                PriceCotAlignment.BREAKOUT_CONFIRMED
                if crossed_threshold
                else PriceCotAlignment.AGGRESSIVE_LONG_BUILD
            )
        return PriceCotAlignment.BREAKOUT_WITHOUT_PARTICIPATION

    if price_state == PriceState.BREAKOUT_DOWN:
        if flow_type == DominantFlowType.TRUE_SELLING:
            if macro_contradicts:
                return PriceCotAlignment.BREAKOUT_WITHOUT_PARTICIPATION
            return (
                PriceCotAlignment.BREAKOUT_CONFIRMED
                if crossed_threshold
                else PriceCotAlignment.AGGRESSIVE_SHORT_BUILD
            )
        return PriceCotAlignment.BREAKOUT_WITHOUT_PARTICIPATION

    if price_state == PriceState.BLOCKED_RESISTANCE:
        if flow_type == DominantFlowType.TRUE_BUYING:
            return PriceCotAlignment.COT_STRONG_PRICE_BLOCKED
        if flow_type in _BULLISH_FLOWS:
            return PriceCotAlignment.BULLISH_COT_PRICE_FAILS
        return PriceCotAlignment.INCOMPLETE

    if price_state == PriceState.HOLDING_SUPPORT:
        if flow_type in _BEARISH_FLOWS:
            return PriceCotAlignment.BEARISH_COT_PRICE_HOLDS
        return PriceCotAlignment.INCOMPLETE

    # range / default
    if flow_type in (
        DominantFlowType.DELEVERAGING,
        DominantFlowType.REDUCED_PARTICIPATION,
    ):
        return PriceCotAlignment.PROFIT_TAKING
    return PriceCotAlignment.INCOMPLETE


FLOW_TYPE_READS: dict[DominantFlowType, str] = {
    DominantFlowType.TRUE_BUYING: (
        "Les longs progressent réellement pendant que les shorts reculent ou stagnent : "
        "participation acheteuse de qualité, sous réserve de confirmation prix."
    ),
    DominantFlowType.SHORT_COVERING: (
        "La hausse du net vient surtout d'une réduction des shorts. Soutien possible, "
        "mais moins puissant qu'une vraie accumulation acheteuse."
    ),
    DominantFlowType.TRUE_SELLING: (
        "Les shorts progressent fortement pendant que les longs reculent ou stagnent : "
        "pression vendeuse active, à confirmer par le prix."
    ),
    DominantFlowType.DELEVERAGING: (
        "La baisse du net vient surtout d'une réduction des longs. Cela ressemble "
        "davantage à une prise de profit qu'à une vente directionnelle forte."
    ),
    DominantFlowType.DIVIDED_MARKET: (
        "Longs et shorts augmentent simultanément : désaccord institutionnel et "
        "volatilité possible. Le signal COT est moins clair."
    ),
    DominantFlowType.REDUCED_PARTICIPATION: (
        "Longs et shorts diminuent : baisse du levier et marché moins engagé. Prudence "
        "sur les conclusions directionnelles."
    ),
}
