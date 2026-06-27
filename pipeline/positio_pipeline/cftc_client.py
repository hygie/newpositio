"""CFTC client (Phase 2). Reads COT reports from the CFTC Socrata public API.

The Socrata datasets expose Traders in Financial Futures (TFF) and Disaggregated
reports. This client fetches rows by `cftc_contract_market_code` and normalises
them into CotObservation rows. Network calls only happen in 'cftc' mode.
"""

from __future__ import annotations

from datetime import date, datetime
from typing import Optional

import requests

from .config import Config
from .models import CotObservation, CotReportType, Market

# Socrata dataset ids per report type.
DATASETS = {
    CotReportType.TFF: "gpe5-46x4",
    CotReportType.DISAGGREGATED: "72hh-3qpy",
    CotReportType.LEGACY: "6dca-aqww",
}

# Mapping of normalised group -> Socrata long/short column prefixes per report.
TFF_GROUPS = {
    "asset_manager": ("asset_mgr_positions_long", "asset_mgr_positions_short"),
    "leveraged_fund": ("lev_money_positions_long", "lev_money_positions_short"),
    "dealer": ("dealer_positions_long", "dealer_positions_short"),
    "other_reportable": ("other_rept_positions_long", "other_rept_positions_short"),
}
DISAGG_GROUPS = {
    "managed_money": ("m_money_positions_long_all", "m_money_positions_short_all"),
    "producer_merchant": ("prod_merc_positions_long", "prod_merc_positions_short"),
    "swap_dealer": ("swap_positions_long_all", "swap__positions_short_all"),
    "other_reportable": ("other_rept_positions_long", "other_rept_positions_short"),
}


class CftcClient:
    def __init__(self, config: Config):
        self.config = config

    def _headers(self) -> dict:
        if self.config.cftc_app_token:
            return {"X-App-Token": self.config.cftc_app_token}
        return {}

    def _dataset_url(self, report_type: CotReportType) -> str:
        return f"{self.config.cftc_base_url}/{DATASETS[report_type]}.json"

    def fetch_market(
        self, market: Market, limit: int = 260, since: Optional[date] = None
    ) -> list[CotObservation]:
        """Fetch recent observations for a market, normalised by group."""
        params = {
            "cftc_contract_market_code": market.cftc_market_code,
            "$order": "report_date_as_yyyy_mm_dd DESC",
            "$limit": str(limit),
        }
        if since is not None:
            params["$where"] = f"report_date_as_yyyy_mm_dd > '{since.isoformat()}'"

        resp = requests.get(
            self._dataset_url(market.cot_report_type),
            params=params,
            headers=self._headers(),
            timeout=30,
        )
        resp.raise_for_status()
        rows = resp.json()
        return self._normalise(market, rows)

    def _normalise(self, market: Market, rows: list[dict]) -> list[CotObservation]:
        groups = (
            DISAGG_GROUPS
            if market.cot_report_type == CotReportType.DISAGGREGATED
            else TFF_GROUPS
        )
        observations: list[CotObservation] = []
        for row in rows:
            raw_date = row.get("report_date_as_yyyy_mm_dd", "")[:10]
            if not raw_date:
                continue
            report_date = datetime.fromisoformat(raw_date).date()
            oi = int(float(row.get("open_interest_all", 0) or 0))
            for group, (long_col, short_col) in groups.items():
                longs = int(float(row.get(long_col, 0) or 0))
                shorts = int(float(row.get(short_col, 0) or 0))
                if longs == 0 and shorts == 0:
                    continue
                observations.append(
                    CotObservation(
                        market_id=market.id,
                        report_date=report_date,
                        report_type=market.cot_report_type,
                        group_name=group,
                        long_positions=longs,
                        short_positions=shorts,
                        spread_positions=0,
                        net_position=longs - shorts,
                        open_interest=oi,
                        source="cftc",
                    )
                )
        return observations
