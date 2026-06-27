"""Lightweight weekly scheduler hook.

In production the weekly job is driven by cron (see scripts/run-weekly-ingestion.sh
and docs/OPERATIONS.md). This module exposes a callable so the same logic can be
triggered from a process manager or an API route if desired.

CFTC COT reports are released Fridays ~15:30 ET, for the prior Tuesday. The
recommended cron is therefore Friday evening (UTC), with a Saturday retry.
"""

from __future__ import annotations

from datetime import date

# Suggested crontab (UTC):
#   30 21 * * 5  positio run-weekly   # Friday 21:30 UTC
#   30 12 * * 6  positio run-weekly   # Saturday retry
WEEKLY_CRON = "30 21 * * 5"
RETRY_CRON = "30 12 * * 6"


def next_expected_report(today: date | None = None) -> date:
    """Return the Tuesday the next report will cover (most recent Tuesday)."""
    today = today or date.today()
    # weekday(): Mon=0 .. Sun=6 ; Tuesday=1
    delta = (today.weekday() - 1) % 7
    return date.fromordinal(today.toordinal() - delta)
