"""Runtime configuration, read from environment variables."""

import os
import tempfile
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent



def _default_database_url() -> str:
    """SQLite file next to the app, or /tmp when deployed to Vercel.

    A Vercel Function is deployed with a read-only bundle and a writable /tmp
    only, so the bundled path cannot be opened there.
    """
    if os.getenv("VERCEL"):
        return f"sqlite:///{(Path(tempfile.gettempdir()) / 'cropsense.db').as_posix()}"
    return f"sqlite:///{(BASE_DIR / 'cropsense.db').as_posix()}"


DATABASE_URL = os.getenv("DATABASE_URL", _default_database_url())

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
