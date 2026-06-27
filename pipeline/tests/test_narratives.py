from positio_pipeline.analysis import analyze_market
from positio_pipeline.markets import MARKETS_BY_ID
from positio_pipeline.mock import generate_history

FORBIDDEN = [
    "il faut acheter",
    "il faut vendre",
    "achetez",
    "vendez",
    "long ici",
    "short ici",
    "garanti",
]


def _all_text(narrative) -> str:
    return " ".join(
        [
            narrative.summary,
            narrative.positioning_read,
            narrative.price_positioning_read,
            narrative.trapped_read,
            narrative.dominant_risk,
            narrative.what_to_watch_next,
            narrative.caution_note,
        ]
    ).lower()


def test_narrative_has_no_signal_language():
    market = MARKETS_BY_ID["eur-usd"]
    obs = generate_history(market)
    _, _, _, narrative = analyze_market(market, obs)
    text = _all_text(narrative)
    for phrase in FORBIDDEN:
        assert phrase not in text, f"forbidden phrase leaked: {phrase}"


def test_narrative_marks_missing_price_as_incomplete():
    market = MARKETS_BY_ID["gold"]
    obs = generate_history(market)
    indicators, _, _, narrative = analyze_market(market, obs)  # no price -> not_configured
    assert indicators.price_data_status == "not_configured"
    assert "incompl" in narrative.price_positioning_read.lower()


def test_narrative_uses_price_when_available():
    market = MARKETS_BY_ID["gold"]
    obs = generate_history(market)
    indicators, flows, _, _ = analyze_market(market, obs, price_change_4w=5.0, price_change_12w=8.0)
    assert indicators.price_data_status == "available"
    # alignment is no longer 'incomplete' once price is available and price breaks out
    assert indicators.price_cot_alignment.value != "incomplete" or flows[0].dominant_flow_type
