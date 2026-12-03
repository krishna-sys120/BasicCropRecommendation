"""Runtime configuration, read from environment variables."""

import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{(BASE_DIR / 'cropsense.db').as_posix()}")

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:4173,http://127.0.0.1:4173",
    ).split(",")
    if origin.strip()
]

# A stored market price older than this is reported as stale, never hidden.
MARKET_STALE_DAYS = int(os.getenv("MARKET_STALE_DAYS", "7"))

ENGINE_VERSION = "rules-1.0"
