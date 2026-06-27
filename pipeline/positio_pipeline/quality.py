"""Data hygiene: quality scoring and visible data warnings.
Mirrors the editorial rule: missing data stays visible, never hidden."""

from __future__ import annotations

from typing import Optional, Sequence


def data_quality_score(
    observed_groups: int,
    expected_groups: int,
    history_weeks: int,
    price_available: bool,
) -> int:
    """0..100 score blending group completeness, history depth and price."""
    group_ratio = observed_groups / expected_groups if expected_groups else 0
    history_ratio = min(history_weeks / 156, 1.0)
    score = group_ratio * 55 + history_ratio * 30 + (15 if price_available else 0)
    return int(round(max(0, min(100, score))))


def build_data_warnings(
    price_available: bool,
    quality_score: int,
    history_weeks: int,
    family: str,
    gaps: Optional[Sequence[str]] = None,
) -> list[str]:
    warnings: list[str] = []
    if not price_available:
        warnings.append(
            "Prix non branché pour ce marché : la lecture prix / positionnement reste "
            "incomplète."
        )
    if quality_score < 80:
        warnings.append("Qualité de données partielle sur la fenêtre récente.")
    if history_weeks < 156:
        warnings.append(
            "Historique inférieur à 3 ans : percentiles 156s / 260s à interpréter avec "
            "prudence."
        )
    if family == "rates":
        warnings.append(
            "Sur les taux, le positionnement leveraged est en partie lié au basis trade."
        )
    for gap in gaps or []:
        warnings.append(gap)
    return warnings
