"""Parquet mode must say what to install, not fail with a bare ImportError.

pyarrow is left out of requirements.txt on purpose, so a fresh checkout that
runs --parquet-dir has to be told that in one line.
"""

import importlib.util
import sys
from datetime import date
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "import_market_data.py"


@pytest.fixture(scope="module")
def importer():
    spec = importlib.util.spec_from_file_location("import_market_data", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_missing_pyarrow_explains_the_fix(importer, monkeypatch):
    # None in sys.modules makes `import pyarrow.parquet` raise ImportError, so the
    # message is tested without uninstalling the package.
    monkeypatch.setitem(sys.modules, "pyarrow", None)
    monkeypatch.setitem(sys.modules, "pyarrow.parquet", None)

    with pytest.raises(SystemExit) as error:
        next(iter(importer.parquet_sources(Path("nowhere"), date(2026, 1, 1))))

    message = str(error.value)
    assert "needs pyarrow" in message
    assert "requirements-import.txt" in message
    assert "--csv-dir" in message
