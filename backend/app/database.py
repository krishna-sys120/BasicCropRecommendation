"""SQLAlchemy engine, session factory and declarative base."""

from collections.abc import Iterator

from sqlalchemy import create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import DATABASE_URL

engine_kwargs: dict = {"future": True}

if DATABASE_URL.startswith("sqlite"):
    engine_kwargs["connect_args"] = {"check_same_thread": False}
    if ":memory:" in DATABASE_URL or DATABASE_URL == "sqlite://":
        engine_kwargs["poolclass"] = StaticPool

engine = create_engine(DATABASE_URL, **engine_kwargs)

if DATABASE_URL.startswith("sqlite"):

    @event.listens_for(engine, "connect")
    def _enable_sqlite_foreign_keys(dbapi_connection, _record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


def get_db() -> Iterator[Session]:
    """FastAPI dependency yielding a request-scoped session."""
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def _add_missing_sqlite_columns() -> None:
    """Bring an existing SQLite file up to date without dropping data.

    `create_all` only creates missing tables, so columns added after the first
    release need an explicit ALTER TABLE. Only additive, nullable columns are
    handled here.
    """
    from sqlalchemy import inspect, text

    additions = {
        "market_prices": {
            "commodity_name": "VARCHAR(120)",
            "district": "VARCHAR(120)",
            "min_price": "FLOAT",
            "max_price": "FLOAT",
            "modal_price": "FLOAT",
        },
        "soil_reports": {
            "ec": "FLOAT",
            "organic_carbon": "FLOAT",
        },
    }

    inspector = inspect(engine)
    tables = set(inspector.get_table_names())
    with engine.begin() as connection:
        for table, columns in additions.items():
            if table not in tables:
                continue
            existing = {column["name"] for column in inspector.get_columns(table)}
            for name, ddl in columns.items():
                if name not in existing:
                    connection.execute(
                        text(f"ALTER TABLE {table} ADD COLUMN {name} {ddl}")
                    )


def init_db() -> None:
    """Create tables for the configured database. Safe to call repeatedly."""
    from app import models  # noqa: F401  (register mapped classes)

    Base.metadata.create_all(bind=engine)
    if DATABASE_URL.startswith("sqlite"):
        _add_missing_sqlite_columns()
