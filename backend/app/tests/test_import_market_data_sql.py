"""The importer's statements must compile for Postgres, not only for SQLite.

No Postgres server is available, so these tests compile the SQL with the
Postgres dialect and inspect the result instead of running it. They catch a
leftover `?` placeholder or SQLite-only syntax before a Neon import does.
"""

import importlib.util
from pathlib import Path

import pytest
from sqlalchemy import text
from sqlalchemy.dialects import postgresql, sqlite

SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "import_market_data.py"

# Statements that carry :name binds, so they must compile to psycopg's %(name)s.
BOUND_STATEMENTS = ("upsert", "insert")


@pytest.fixture(scope="module")
def importer():
    spec = importlib.util.spec_from_file_location("import_market_data", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def statements(importer) -> dict[str, str]:
    """Every statement the import runs, with the Postgres date expression."""
    return {
        "stage": importer.STAGE_SQL,
        "upsert": importer.UPSERT_SQL,
        "insert": importer.insert_sql("price_date::date"),
    }


def test_postgres_compilation_leaves_no_sqlite_placeholders(importer):
    for name, sql in statements(importer).items():
        compiled = str(text(sql).compile(dialect=postgresql.dialect()))
        assert "?" not in compiled, f"{name}: SQLite '?' placeholder left"
        assert "%s" not in compiled, f"{name}: printf placeholder left"
        if name in BOUND_STATEMENTS:
            assert "%(" in compiled, f"{name}: no psycopg bind parameter"


def test_statements_use_no_sqlite_only_syntax(importer):
    banned = (
        "AUTOINCREMENT",
        "INSERT OR REPLACE",
        "INSERT OR IGNORE",
        "PRAGMA",
        "last_insert_rowid",
        "IFNULL",
    )
    for name, sql in statements(importer).items():
        upper = sql.upper()
        for word in banned:
            assert word not in upper, f"{name} uses SQLite-only {word}"


def test_stage_primary_key_columns_are_not_null(importer):
    # Postgres refuses a PRIMARY KEY over nullable columns.
    key_columns = (
        "crop_name",
        "commodity_name",
        "state",
        "district",
        "market_name",
        "price_date",
    )
    lines = {line.strip().split()[0]: line for line in importer.STAGE_SQL.splitlines()[1:-1]}
    for column in key_columns:
        assert "NOT NULL" in lines[column], f"{column} is nullable"
    assert "PRIMARY KEY (" in importer.STAGE_SQL


def test_date_cast_is_postgres_only(importer):
    pg_sql = importer.insert_sql("price_date::date")
    sqlite_sql = importer.insert_sql("price_date")
    assert "price_date::date" in pg_sql
    assert "::" not in sqlite_sql, "SQLite would turn the date into a number"
    assert "?" in str(text(sqlite_sql).compile(dialect=sqlite.dialect()))
