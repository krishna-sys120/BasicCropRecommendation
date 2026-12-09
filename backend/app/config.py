"""Runtime configuration, read from environment variables."""

import os
import sys
import tempfile
from pathlib import Path

from dotenv import dotenv_values

BASE_DIR = Path(__file__).resolve().parent.parent

# backend/.env, unless a test points CROPSENSE_ENV_FILE somewhere else.
ENV_FILE = BASE_DIR / ".env"
if os.getenv("CROPSENSE_ENV_FILE"):
    ENV_FILE = Path(os.environ["CROPSENSE_ENV_FILE"])
ENV_FILE_LABEL = "backend/.env" if ENV_FILE == BASE_DIR / ".env" else str(ENV_FILE)

# A bare postgres URL is mapped to psycopg by database.py; sqlite is the default.
SUPPORTED_URL_PREFIXES = (
    "postgresql://",
    "postgres://",
    "postgresql+psycopg://",
    "sqlite://",
)

# Common names for the same value. A key containing DATABASE is caught by the
# substring rule; these two are the ones that do not contain it.
DATABASE_KEY_ALIASES = {
    "DATABASE_URI",
    "POSTGRES_URL",
    "DB_URL",
    "DATABASEURL",
}


class EnvFileError(RuntimeError):
    """A .env file or DATABASE_URL value that cannot be used."""


def _check_database_url(value: str, where: str) -> str:
    """Return the value, or stop with an error the user can act on.

    Without this an empty .env fell back to SQLite, which looks like a working
    app that never shows the imported prices.
    """
    if not value:
        raise EnvFileError(
            f"{where}: DATABASE_URL is empty.\n"
            "Set it to a postgresql:// or sqlite:// URL, or delete it."
        )
    if any(character.isspace() for character in value):
        raise EnvFileError(
            f"{where}: DATABASE_URL has a space.\n"
            "Remove the space, or quote the whole value."
        )
    if not value.startswith(SUPPORTED_URL_PREFIXES):
        raise EnvFileError(
            f"{where}: DATABASE_URL must start with postgresql://, "
            "postgres:// or sqlite://."
        )
    return value


def _load_env_file() -> str | None:
    """DATABASE_URL from backend/.env, or None when the file does not give one.

    An exported variable wins over the file. An empty value, or a database key
    with the wrong name, stops startup here instead of falling back to SQLite.
    """
    if not ENV_FILE.is_file():
        return None

    # interpolate=False: a `$` in a password must stay a `$`.
    values = dotenv_values(ENV_FILE, interpolate=False)
    for key, value in values.items():
        if key == "DATABASE_URL":
            continue
        if "DATABASE_URL" not in os.environ and (
            "DATABASE" in key.upper() or key.upper() in DATABASE_KEY_ALIASES
        ):
            raise EnvFileError(
                f"{ENV_FILE_LABEL}: '{key}' is not read.\n"
                "Rename it to DATABASE_URL."
            )
        os.environ.setdefault(key, value or "")

    if "DATABASE_URL" in os.environ or "DATABASE_URL" not in values:
        return None
    return _check_database_url(values["DATABASE_URL"] or "", ENV_FILE_LABEL)


def _default_database_url() -> str:
    """SQLite file next to the app, or /tmp when deployed to Vercel.

    A Vercel Function is deployed with a read-only bundle and a writable /tmp
    only, so the bundled path cannot be opened there.
    """
    if os.getenv("VERCEL"):
        return f"sqlite:///{(Path(tempfile.gettempdir()) / 'cropsense.db').as_posix()}"
    return f"sqlite:///{(BASE_DIR / 'cropsense.db').as_posix()}"


def _resolve_database_url() -> str:
    from_file = _load_env_file()
    if from_file:
        return from_file

    exported = os.getenv("DATABASE_URL")
    if exported:
        return _check_database_url(exported, "environment variable DATABASE_URL")

    url = _default_database_url()
    if ENV_FILE.is_file():
        # The file exists but gives no database, so say which one is used.
        print(
            f"config: {ENV_FILE_LABEL} has no DATABASE_URL, so this run uses "
            f"{url}.\n        Add the line, or delete the file, to stop this warning.",
            file=sys.stderr,
        )
    return url


DATABASE_URL = _resolve_database_url()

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
