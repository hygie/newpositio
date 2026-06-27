"""Market-specific reads: USD inversion, DXY validation, Gold deleveraging.
Mirrors web/lib/cot/special-reads.ts."""

from __future__ import annotations

from dataclasses import dataclass

from .models import DominantFlowType


@dataclass
class UsdRead:
    usd_bias: str  # bullish_usd | bearish_usd | neutral_usd
    text: str


def invert_fx_read_for_usd(
    net_position: float, net_change_1w: float, flow_type: DominantFlowType
) -> UsdRead:
    """Read an EUR/USD-style position from the USD's point of view (inverted)."""
    if net_change_1w > 0:
        usd_bias = "bearish_usd"
    elif net_change_1w < 0:
        usd_bias = "bullish_usd"
    else:
        usd_bias = "neutral_usd"

    direction_word = (
        "majoritairement long EUR/USD" if net_position > 0 else "majoritairement short EUR/USD"
    )
    usd_word = "donc bearish dollar" if net_position > 0 else "donc bullish dollar"

    qualifier = ""
    if flow_type == DominantFlowType.SHORT_COVERING:
        qualifier = (
            " La hausse vient surtout d'un short covering EUR/USD : la pression baissière "
            "sur le dollar est moins franche qu'une vraie accumulation."
        )
    elif flow_type == DominantFlowType.DELEVERAGING:
        qualifier = (
            " La baisse vient surtout d'une réduction des longs EUR/USD : soutien du "
            "dollar par défaut plus que vraie demande."
        )

    if net_change_1w > 0:
        variation = "favorable à l'euro / défavorable au dollar"
    elif net_change_1w < 0:
        variation = "favorable au dollar"
    else:
        variation = "stable"

    return UsdRead(
        usd_bias=usd_bias,
        text=(
            f"Positionnement institutionnel {direction_word} ({usd_word}). Sur une "
            f"semaine, la variation est {variation}.{qualifier}"
        ),
    )


@dataclass
class ChecklistItem:
    label: str
    status: str  # confirms | contradicts | neutral
    note: str


@dataclass
class DxyValidationChecklist:
    items: list[ChecklistItem]
    verdict: str
    warning: str


def build_dxy_validation_checklist(
    eurusd_breaks_down: bool,
    usdjpy_breaks_up: bool,
    gbpusd_breaks_down: bool,
    eurusd_real_shorts: bool,
    dxy_breaks_resistance: bool,
) -> DxyValidationChecklist:
    items = [
        ChecklistItem(
            "DXY casse une résistance ?",
            "confirms" if dxy_breaks_resistance else "neutral",
            "Le panier dollar valide techniquement."
            if dxy_breaks_resistance
            else "Le panier dollar n'a pas encore cassé.",
        ),
        ChecklistItem(
            "EUR/USD casse un support ?",
            "confirms" if eurusd_breaks_down else "contradicts",
            "L'euro cède, cohérent avec un dollar fort."
            if eurusd_breaks_down
            else "L'euro tient : lecture dollar fragile.",
        ),
        ChecklistItem(
            "USD/JPY casse une résistance ?",
            "confirms" if usdjpy_breaks_up else "neutral",
            "Le yen confirme la force du dollar."
            if usdjpy_breaks_up
            else "Le yen ne confirme pas encore.",
        ),
        ChecklistItem(
            "GBP/USD casse un support ?",
            "confirms" if gbpusd_breaks_down else "neutral",
            "La livre confirme la lecture."
            if gbpusd_breaks_down
            else "La livre ne confirme pas.",
        ),
        ChecklistItem(
            "COT EUR/USD se dégrade par de vrais shorts ?",
            "confirms" if eurusd_real_shorts else "contradicts",
            "Vraie pression vendeuse EUR/USD : lecture dollar plus crédible."
            if eurusd_real_shorts
            else "Dégradation surtout par réduction de longs : lecture dollar suspecte.",
        ),
    ]
    confirms = sum(1 for i in items if i.status == "confirms")
    contradicts = sum(1 for i in items if i.status == "contradicts")

    if confirms >= 4 and contradicts == 0:
        verdict = "credible_bullish_usd"
    elif contradicts >= 2:
        verdict = "suspect"
    else:
        verdict = "mixed"

    return DxyValidationChecklist(
        items=items,
        verdict=verdict,
        warning=(
            "Le DXY ne capture pas toute la dynamique du dollar mondial, notamment face "
            "au yuan et aux devises asiatiques."
        ),
    )


@dataclass
class GoldReadResult:
    read: str
    label: str
    text: str


def build_gold_deleveraging_read(
    long_change: float,
    short_change: float,
    price_breaks_support: bool,
    price_continues_up: bool,
    real_rates_contradict: bool,
    central_bank_demand: bool,
) -> GoldReadResult:
    if long_change > 0 and price_continues_up and not real_rates_contradict:
        return GoldReadResult(
            "speculative_accumulation",
            "Accumulation spéculative",
            "Les longs managed money progressent, le prix continue, et taux réels / "
            "dollar ne contredisent pas : participation acheteuse de qualité.",
        )
    if long_change < 0 and short_change > abs(long_change) and price_breaks_support:
        return GoldReadResult(
            "regime_change",
            "Changement de régime",
            "Les longs reculent, les shorts augmentent et le prix casse un support "
            "important : le débouclage tactique est confirmé par le prix.",
        )
    if central_bank_demand and long_change < 0:
        return GoldReadResult(
            "structural_support_bad_timing",
            "Soutien structurel, timing défavorable",
            "Le soutien structurel (banques centrales) reste présent, mais les positions "
            "futures se réduisent : il ne suffit pas à fournir un timing haussier si le "
            "prix casse.",
        )
    return GoldReadResult(
        "deleveraging",
        "Deleveraging",
        "Les longs diminuent progressivement, les shorts n'augmentent pas fortement, le "
        "net baisse : le mouvement ressemble davantage à une prise de profit qu'à une "
        "vente agressive contre l'or.",
    )
