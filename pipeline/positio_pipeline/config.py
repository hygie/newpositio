"""Runtime configuration from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass

try:  # optional: load .env if python-dotenv is installed
    from dotenv import load_dotenv

    load_dotenv()
    # Also load repo-root .env when running from pipeline/.
    load_dotenv(os.path.join(os.path.dirname(__file__), "..", "..", ".env"))
except Exception:  # pragma: no cover - dotenv optional
    pass


@dataclass(frozen=True)
class Config:
    database_url: str
    cftc_base_url: str
    cftc_app_token: str
    cftc_use_public_api: bool
    price_provider: str
    databento_api_key: str
    admin_secret: str
    cron_secret: str

    @staticmethod
    def from_env() -> "Config":
        return Config(
            database_url=os.getenv(
                "DATABASE_URL", "postgresql://positio:positio@localhost:5432/positio"
            ),
            cftc_base_url=os.getenv(
                "CFTC_BASE_URL", "https://publicreporting.cftc.gov/resource"
            ),
            cftc_app_token=os.getenv("CFTC_APP_TOKEN", ""),
            cftc_use_public_api=os.getenv("CFTC_USE_PUBLIC_API", "true").lower()
            in ("1", "true", "yes"),
            price_provider=os.getenv("PRICE_PROVIDER", "none"),
            databento_api_key=os.getenv("DATABENTO_API_KEY", ""),
            admin_secret=os.getenv("ADMIN_SECRET", ""),
            cron_secret=os.getenv("CRON_SECRET", ""),
        )


def get_config() -> Config:
    return Config.from_env()
