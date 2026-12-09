"""Rules for the .env reader, checked in a subprocess.

The config module reads the file once, at import, so each case runs
`python -c "from app.config import DATABASE_URL"` against a real file. That is
the only way to exercise the module-level import.

`CROPSENSE_ENV_FILE` points the subprocess at a file in the pytest temp folder,
so a checkout's backend/.env is never written or read here, and a crash cannot
lose it. The subprocess also runs without DATABASE_URL, because an exported
value wins over the file and would hide every case.
"""

import os
import subprocess
import sys
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[2]


def run_config(env_file: Path) -> subprocess.CompletedProcess:
    env = {key: value for key, value in os.environ.items() if key != "DATABASE_URL"}
    env["CROPSENSE_ENV_FILE"] = str(env_file)
    return subprocess.run(
        [sys.executable, "-c", "from app.config import DATABASE_URL; print(DATABASE_URL)"],
        cwd=BACKEND,
        env=env,
        capture_output=True,
        text=True,
        timeout=120,
    )


def test_empty_database_url_stops_startup(tmp_path):
    env_file = tmp_path / "empty.env"
    env_file.write_text('DATABASE_URL=""\n', encoding="utf-8")

    result = run_config(env_file)

    assert result.returncode != 0
    assert "DATABASE_URL is empty." in result.stderr
    assert "Set it to a postgresql://" in result.stderr


def test_misspelled_key_stops_startup(tmp_path):
    env_file = tmp_path / "typo.env"
    env_file.write_text('DATABASE_URI="postgresql://user:pass@host/db"\n', encoding="utf-8")

    result = run_config(env_file)

    assert result.returncode != 0
    assert "'DATABASE_URI' is not read." in result.stderr
    assert "Rename it to DATABASE_URL." in result.stderr


def test_file_without_database_url_warns_and_uses_sqlite(tmp_path):
    env_file = tmp_path / "cors-only.env"
    env_file.write_text("CORS_ORIGINS=http://localhost:5173\n", encoding="utf-8")

    result = run_config(env_file)

    assert result.returncode == 0
    assert "has no DATABASE_URL" in result.stderr
    assert "to stop this warning." in result.stderr
    assert result.stdout.strip().startswith("sqlite:///")
    assert result.stdout.strip().endswith("cropsense.db")


def test_checkout_env_file_is_not_touched(tmp_path):
    """The default file is only read when nothing overrides the path."""
    checkout = BACKEND / ".env"
    before = checkout.read_bytes() if checkout.is_file() else None

    result = run_config(tmp_path / "missing.env")

    assert result.returncode == 0
    assert "has no DATABASE_URL" not in result.stderr  # the file does not exist
    after = checkout.read_bytes() if checkout.is_file() else None
    assert before == after
