from positio_pipeline.indicators import (
    crowding_score,
    detect_divergence,
    percentile_rank,
    zscore,
)


def test_percentile_max():
    assert percentile_rank(10, [1, 2, 3, 10]) == 100


def test_percentile_empty():
    assert percentile_rank(5, []) == 50


def test_zscore_at_mean():
    assert zscore(2, [1, 2, 3]) == 0


def test_crowding_high_at_extreme():
    assert crowding_score(95, 2.5) > 70


def test_crowding_low_in_middle():
    assert crowding_score(50, 0) == 0


def test_divergence_none_price():
    assert detect_divergence(1000, None) is False


def test_divergence_opposite_signs():
    assert detect_divergence(1000, -5) is True


def test_divergence_aligned():
    assert detect_divergence(1000, 5) is False
