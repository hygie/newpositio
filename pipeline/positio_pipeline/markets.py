"""Market universe seed. Mirrors web/lib/constants/markets.ts."""

from __future__ import annotations

from .models import CotReportType, Market, MarketFamily

MARKETS: list[Market] = [
    # FX
    Market("eur-usd", "eur-usd", "Euro FX", MarketFamily.FX, "6E", CotReportType.TFF,
           "099741", "Contrat à terme euro / dollar.", "contracts", "direct",
           ("DXY", "US 2Y", "BCE", "Fed", "CPI/PCE"),
           "Pour lire le dollar, inverser la lecture EUR/USD."),
    Market("jpy-usd", "japanese-yen", "Japanese Yen", MarketFamily.FX, "6J", CotReportType.TFF,
           "097741", "Yen japonais.", "contracts", "direct",
           ("US 10Y", "BoJ", "Risk sentiment", "DXY"),
           "Souvent structurellement short ; surveiller le short covering."),
    Market("gbp-usd", "british-pound", "British Pound", MarketFamily.FX, "6B", CotReportType.TFF,
           "096742", "Livre sterling.", "contracts", "direct",
           ("BoE", "DXY", "UK CPI"), "Utilisé dans la checklist DXY."),
    Market("chf-usd", "swiss-franc", "Swiss Franc", MarketFamily.FX, "6S", CotReportType.TFF,
           "092741", "Franc suisse, valeur refuge.", "contracts", "direct",
           ("SNB", "Risk sentiment", "EUR"), "Refuge : croiser avec l'or."),
    Market("cad-usd", "canadian-dollar", "Canadian Dollar", MarketFamily.FX, "6C", CotReportType.TFF,
           "090741", "Dollar canadien.", "contracts", "direct",
           ("WTI", "BoC", "US 2Y"), "Corrélation pétrole."),
    Market("aud-usd", "australian-dollar", "Australian Dollar", MarketFamily.FX, "6A", CotReportType.TFF,
           "232741", "Dollar australien, proxy Chine.", "contracts", "direct",
           ("Chine / Asie", "Copper", "Risk sentiment"), "Croiser avec le cuivre."),
    Market("nzd-usd", "new-zealand-dollar", "New Zealand Dollar", MarketFamily.FX, "6N", CotReportType.TFF,
           "112741", "Dollar néo-zélandais.", "contracts", "direct",
           ("RBNZ", "Risk sentiment", "Chine / Asie"), "Liquidité plus faible."),
    Market("mxn-usd", "mexican-peso", "Mexican Peso", MarketFamily.FX, "6M", CotReportType.TFF,
           "095741", "Peso mexicain, carry.", "contracts", "direct",
           ("Carry", "US rates", "Risk sentiment"), "Carry crowded."),
    # Indices
    Market("sp500", "sp-500", "S&P 500", MarketFamily.INDEX, "ES", CotReportType.TFF,
           "13874A", "S&P 500 e-mini.", "contracts", "direct",
           ("Fed", "US 10Y", "Earnings", "Liquidity"),
           "Asset managers souvent structurellement longs : lire les variations."),
    Market("nasdaq100", "nasdaq-100", "Nasdaq 100", MarketFamily.INDEX, "NQ", CotReportType.TFF,
           "209742", "Nasdaq 100 e-mini.", "contracts", "direct",
           ("Taux réels", "Liquidity", "Tech earnings"), "Sensibilité duration."),
    Market("dow", "dow-jones", "Dow Jones", MarketFamily.INDEX, "YM", CotReportType.TFF,
           "12460P", "Dow Jones e-mini.", "contracts", "direct",
           ("Cycle US", "Earnings"), "Liquidité COT plus faible."),
    Market("russell2000", "russell-2000", "Russell 2000", MarketFamily.INDEX, "RTY", CotReportType.TFF,
           "239742", "Russell 2000 e-mini, small caps.", "contracts", "direct",
           ("Crédit", "Cycle US", "Taux"), "Baromètre du crédit."),
    # Metals
    Market("gold", "gold", "Gold", MarketFamily.METAL, "GC", CotReportType.DISAGGREGATED,
           "088691", "Or.", "contracts", "direct",
           ("Taux réels", "DXY", "Banques centrales", "Géopolitique"),
           "Distinguer deleveraging d'une vraie vente agressive."),
    Market("silver", "silver", "Silver", MarketFamily.METAL, "SI", CotReportType.DISAGGREGATED,
           "084691", "Argent.", "contracts", "direct",
           ("Taux réels", "Cycle industriel", "Gold"), "Squeeze fréquent."),
    Market("copper", "copper", "Copper", MarketFamily.METAL, "HG", CotReportType.DISAGGREGATED,
           "085692", "Cuivre, baromètre cyclique.", "contracts", "direct",
           ("Chine / Asie", "Cycle industriel", "USD"), "Proxy croissance."),
    # Energy
    Market("wti", "crude-oil-wti", "Crude Oil WTI", MarketFamily.ENERGY, "CL", CotReportType.DISAGGREGATED,
           "067651", "Pétrole WTI.", "contracts", "direct",
           ("OPEP", "Demande Chine", "USD", "Géopolitique"),
           "Lire managed money vs producer/merchant."),
    Market("natgas", "natural-gas", "Natural Gas", MarketFamily.ENERGY, "NG", CotReportType.DISAGGREGATED,
           "023651", "Gaz naturel, saisonnier.", "contracts", "direct",
           ("Météo", "Stocks", "Demande industrielle"), "Saisonnalité forte."),
    # Rates
    Market("ust-2y", "2y-treasury", "2Y Treasury", MarketFamily.RATES, "ZT", CotReportType.TFF,
           "042601", "Note 2 ans US.", "contracts", "inverse",
           ("Fed", "US CPI", "Emploi"), "Prix inverse au taux."),
    Market("ust-5y", "5y-treasury", "5Y Treasury", MarketFamily.RATES, "ZF", CotReportType.TFF,
           "044601", "Note 5 ans US.", "contracts", "inverse",
           ("Fed", "Croissance", "Inflation"), "Basis trade."),
    Market("ust-10y", "10y-treasury", "10Y Treasury", MarketFamily.RATES, "ZN", CotReportType.TFF,
           "043602", "Note 10 ans US.", "contracts", "inverse",
           ("Fed", "Inflation longue", "Terme premium"),
           "Positionnement dominé par le basis trade."),
    Market("ust-30y", "30y-treasury", "30Y Treasury", MarketFamily.RATES, "ZB", CotReportType.TFF,
           "020601", "Bond 30 ans US.", "contracts", "inverse",
           ("Terme premium", "Inflation longue", "Déficit"), "Forte sensibilité duration."),
]

MARKETS_BY_SLUG = {m.slug: m for m in MARKETS}
MARKETS_BY_ID = {m.id: m for m in MARKETS}


def component_groups(market: Market) -> list[str]:
    if market.family in (MarketFamily.METAL, MarketFamily.ENERGY):
        return ["managed_money", "producer_merchant", "swap_dealer", "other_reportable"]
    return ["asset_manager", "leveraged_fund", "dealer", "other_reportable"]


def composite_members(market: Market) -> list[str]:
    if market.family in (MarketFamily.METAL, MarketFamily.ENERGY):
        return ["managed_money", "other_reportable"]
    return ["asset_manager", "leveraged_fund"]


def composite_group(market: Market) -> str:
    if market.family in (MarketFamily.METAL, MarketFamily.ENERGY):
        return "speculative_composite"
    return "institutional_composite"
