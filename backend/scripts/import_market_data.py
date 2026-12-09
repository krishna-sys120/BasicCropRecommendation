"""Import recorded mandi prices into the configured database.

Two accepted inputs, both real recorded data — nothing is generated:

* `--zip` / `--csv-dir`: the Kaggle "Daily Commodity Prices India" archive
  (per-year CSVs, zipped or extracted).
* `--parquet-dir`: the same Agmarknet-derived records published as yearly
  Parquet files (2025–2026 are a practical, much smaller download).

The raw files are large, so they are streamed in batches: only the fifteen
crops the app recommends are kept, duplicate variety/grade rows for the same
market and day are averaged, and only records since `--since` are loaded. The
app never reads the source files at request time.

The target comes from `DATABASE_URL` (see `app/config.py`), so the same script
fills a local SQLite file or a hosted Postgres database. On Postgres the SQL is
portable: named binds, a stage table whose key columns are never NULL, and
`CAST(... AS NUMERIC)` before `ROUND`, because Postgres has no
`round(double precision, integer)`.

Usage (from backend/):

    .venv/Scripts/python scripts/import_market_data.py \
        --parquet-dir data/raw/parquet --since 2025-01-01 --replace

    .venv/Scripts/python scripts/import_market_data.py \
        --zip data/raw/daily-commodity-prices.zip --since 2024-01-01 --replace

Every inserted row keeps the dataset's own commodity name, market, district,
state, date and prices, and names the source it came from.
"""

from __future__ import annotations

import argparse
import csv
import io
import sys
import time
import zipfile
from collections import Counter
from datetime import date, datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from sqlalchemy import text  # noqa: E402

try:
    import app.config  # noqa: E402, F401  (reads backend/.env and checks DATABASE_URL)
except RuntimeError as error:
    # A bad backend/.env: print its short message instead of a traceback.
    sys.exit(f"import_market_data: {error}")

from app.data.crops import CROP_RULES  # noqa: E402
from app.database import engine, init_db  # noqa: E402

KAGGLE_URL = "https://www.kaggle.com/datasets/khandelwalmanas/daily-commodity-prices-india"
KAGGLE_SOURCE = "Kaggle daily commodity prices (India)"
PARQUET_URL = (
    "https://huggingface.co/datasets/DHIVAKARNAIDUSUNKARI/"
    "mandi-india-daily-prices-2001-2026"
)
PARQUET_SOURCE = "India mandi daily prices, Agmarknet-derived (2001–2026)"

COMMODITY_ALIASES = {
    "rice": "Rice",
    "paddy": "Rice",
    "paddy(dhan)(common)": "Rice",
    "paddy(dhan)(grade-a)": "Rice",
    "wheat": "Wheat",
    "maize": "Maize",
    "ragi": "Ragi",
    "jowar(sorghum)": "Jowar",
    "jowar": "Jowar",
    "bajra(pearl millet/cumbu)": "Bajra",
    "bajra": "Bajra",
    "cotton": "Cotton",
    "cotton(lint)": "Cotton",
    "sugarcane": "Sugarcane",
    "groundnut": "Groundnut",
    "groundnut(split)": "Groundnut",
    "soyabean": "Soybean",
    "soybean": "Soybean",
    "bengal gram(gram)(whole)": "Chickpea",
    "chickpea": "Chickpea",
    "arhar/tur": "Pigeon pea",
    "red gram": "Pigeon pea",
    "pigeon pea": "Pigeon pea",
    "mustard": "Mustard",
    "potato": "Potato",
    "tomato": "Tomato",
}

FALLBACK_KEYWORDS = [
    ("paddy", "Rice"),
    ("rice", "Rice"),
    ("wheat", "Wheat"),
    ("maize", "Maize"),
    ("ragi", "Ragi"),
    ("jowar", "Jowar"),
    ("bajra", "Bajra"),
    ("cotton", "Cotton"),
    ("sugarcane", "Sugarcane"),
    ("groundnut", "Groundnut"),
    ("soyabean", "Soybean"),
    ("soybean", "Soybean"),
    ("bengal gram", "Chickpea"),
    ("arhar", "Pigeon pea"),
    ("pigeon pea", "Pigeon pea"),
    ("mustard", "Mustard"),
    ("potato", "Potato"),
    ("tomato", "Tomato"),
]

COLUMN_ALIASES = {
    "state": ["state", "state_name", "state name", "State"],
    "district": ["district", "district_name", "district name", "District"],
    "market": ["market", "market_name", "market name", "mandi", "apmc", "Market"],
    "commodity": ["commodity", "commodity_name", "commodity name", "crop", "Commodity"],
    "date": [
        "arrival_date",
        "date",
        "price_date",
        "reported_date",
        "Arrival_Date",
    ],
    "min": ["min_price", "min price", "minimum_price", "Min_x0020_Price", "Min Price"],
    "max": ["max_price", "max price", "maximum_price", "Max_x0020_Price", "Max Price"],
    "modal": ["modal_price", "modal price", "Modal_x0020_Price", "Modal Price"],
}

DATE_FORMATS = ["%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y", "%Y/%m/%d", "%d.%m.%Y"]
ISO_SPECIAL = {"12:00:00 AM": "", "00:00:00": ""}

# Postgres refuses a primary key over columns that can be NULL, so unknown
# state and district are stored as an empty string here and turned back into
# NULL when the rows are copied into market_prices.
STAGE_SQL = """
CREATE TABLE IF NOT EXISTS market_import_stage (
    crop_name TEXT NOT NULL,
    commodity_name TEXT NOT NULL,
    state TEXT NOT NULL,
    district TEXT NOT NULL,
    market_name TEXT NOT NULL,
    price_date TEXT NOT NULL,
    min_sum DOUBLE PRECISION NOT NULL DEFAULT 0,
    max_sum DOUBLE PRECISION NOT NULL DEFAULT 0,
    modal_sum DOUBLE PRECISION NOT NULL DEFAULT 0,
    row_count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (crop_name, commodity_name, state, district, market_name, price_date)
)
"""

def insert_sql(date_expr: str) -> str:
    """Copy the stage rows into market_prices.

    `date_expr` gives the date value. Postgres will not assign text to a date
    column, but SQLite turns a date cast into a number, so the caller passes
    `price_date::date` only for Postgres.
    """
    return f"""
                INSERT INTO market_prices
                    (crop_name, commodity_name, market_name, location, district, state,
                     price_per_quintal, min_price, max_price, modal_price, currency,
                     price_date, source, source_url, recorded_at)
                SELECT
                    crop_name,
                    commodity_name,
                    market_name,
                    NULLIF(district, ''),
                    NULLIF(district, ''),
                    NULLIF(state, ''),
                    ROUND(CAST(modal_sum / row_count AS NUMERIC), 2),
                    ROUND(CAST(min_sum / row_count AS NUMERIC), 2),
                    ROUND(CAST(max_sum / row_count AS NUMERIC), 2),
                    ROUND(CAST(modal_sum / row_count AS NUMERIC), 2),
                    'INR',
                    {date_expr},
                    :source,
                    :url,
                    CURRENT_TIMESTAMP
                FROM market_import_stage
                WHERE row_count > 0
                """


# Postgres reads a bare column on the right of DO UPDATE SET as ambiguous, so the
# target row is named with the table name, which SQLite accepts too.
UPSERT_SQL = """
INSERT INTO market_import_stage
    (crop_name, commodity_name, state, district, market_name, price_date,
     min_sum, max_sum, modal_sum, row_count)
VALUES (:crop_name, :commodity_name, :state, :district, :market_name, :price_date,
        :min_sum, :max_sum, :modal_sum, 1)
ON CONFLICT (crop_name, commodity_name, state, district, market_name, price_date)
DO UPDATE SET
    min_sum = market_import_stage.min_sum + excluded.min_sum,
    max_sum = market_import_stage.max_sum + excluded.max_sum,
    modal_sum = market_import_stage.modal_sum + excluded.modal_sum,
    row_count = market_import_stage.row_count + 1
"""


def normalise(name: str | None) -> str:
    return " ".join((name or "").strip().lower().replace("_", " ").split())


def crop_for(commodity: str) -> str | None:
    key = normalise(commodity)
    if key in COMMODITY_ALIASES:
        return COMMODITY_ALIASES[key]
    for keyword, crop in FALLBACK_KEYWORDS:
        if keyword in key:
            return crop
    return None


def parse_date(value) -> date | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    cleaned = str(value).strip()
    for special, replacement in ISO_SPECIAL.items():
        cleaned = cleaned.replace(special, replacement)
    cleaned = cleaned.strip()
    for fmt in DATE_FORMATS:
        try:
            return datetime.strptime(cleaned, fmt).date()
        except ValueError:
            continue
    try:
        return datetime.fromisoformat(cleaned).date()
    except ValueError:
        return None


def to_float(value) -> float | None:
    if value is None:
        return None
    cleaned = str(value).strip().replace(",", "").replace("₹", "")
    if not cleaned:
        return None
    try:
        number = float(cleaned)
    except ValueError:
        return None
    return number if number > 0 else None


def resolve_columns(fieldnames: list[str]) -> dict[str, str]:
    mapping: dict[str, str] = {}
    lookup = {normalise(name): name for name in fieldnames}
    for target, aliases in COLUMN_ALIASES.items():
        for alias in aliases:
            key = normalise(alias)
            if key in lookup:
                mapping[target] = lookup[key]
                break
    missing = [
        target
        for target in ("state", "commodity", "date", "min", "max")
        if target not in mapping
    ]
    if missing:
        raise SystemExit(f"Input is missing required columns {missing}; found {fieldnames}")
    return mapping


def year_from_name(name: str) -> int | None:
    stem = Path(name).stem
    for part in stem.replace("-", "_").split("_"):
        if len(part) == 4 and part.isdigit():
            return int(part)
    return None


def csv_sources(zip_path: Path | None, csv_dir: Path | None, since: date):
    if zip_path is not None:
        archive = zipfile.ZipFile(zip_path)
        for info in archive.infolist():
            if not info.filename.lower().endswith(".csv"):
                continue
            year = year_from_name(info.filename)
            if year is not None and year < since.year:
                continue
            with archive.open(info) as handle:
                yield info.filename, io.TextIOWrapper(
                    handle, encoding="utf-8-sig", errors="replace"
                )
        archive.close()
    elif csv_dir is not None:
        for path in sorted(csv_dir.rglob("*.csv")):
            year = year_from_name(path.name)
            if year is not None and year < since.year:
                continue
            with path.open("r", encoding="utf-8-sig", errors="replace", newline="") as handle:
                yield str(path), handle


def parquet_sources(parquet_dir: Path, since: date):
    """Yield (path, batches) for yearly Parquet files, newest first."""
    try:
        import pyarrow.parquet as pq
    except ImportError:
        raise SystemExit(
            "--parquet-dir needs pyarrow, which is not installed.\n"
            "Install it: pip install -r backend/requirements-import.txt\n"
            "Or use --zip / --csv-dir, which need no extra package."
        ) from None

    files = sorted(parquet_dir.glob("*.parquet"), reverse=True)
    for path in files:
        year = year_from_name(path.name)
        if year is not None and year < since.year:
            continue
        handle = pq.ParquetFile(path)
        yield str(path), handle, handle.schema_arrow.names


def ingest_rows(connection, rows, columns, since: date, counter: Counter, skipped: list[int]) -> None:
    batch: list[tuple] = []
    for row in rows:
        crop = crop_for(row.get(columns["commodity"], ""))
        if crop not in CROP_RULES:
            skipped[0] += 1
            continue
        day = parse_date(row.get(columns["date"]))
        if day is None or day < since:
            skipped[0] += 1
            continue

        min_price = to_float(row.get(columns["min"]))
        max_price = to_float(row.get(columns["max"]))
        modal = (
            to_float(row.get(columns["modal"]))
            if columns.get("modal")
            else None
        )
        if modal is None:
            if min_price is None and max_price is None:
                skipped[0] += 1
                continue
            modal = (
                (min_price + max_price) / 2
                if min_price is not None and max_price is not None
                else (min_price or max_price)
            )

        state = (str(row.get(columns["state"]) or "")).strip()
        district = (
            (str(row.get(columns["district"]) or "")).strip()
            if columns.get("district")
            else ""
        )
        market = (
            str(row.get(columns["market"]) or "").strip()
            if columns.get("market")
            else ""
        )
        if not market:
            market = district or state or "Unknown market"

        batch.append(
            {
                "crop_name": crop,
                "commodity_name": str(row.get(columns["commodity"]) or "").strip(),
                "state": state,
                "district": district,
                "market_name": market,
                "price_date": day.isoformat(),
                "min_sum": min_price or 0,
                "max_sum": max_price or 0,
                "modal_sum": modal or 0,
            }
        )
        counter[crop] += 1

        if len(batch) >= 5000:
            connection.execute(text(UPSERT_SQL), batch)
            batch.clear()

    if batch:
        connection.execute(text(UPSERT_SQL), batch)


def import_data(
    *,
    zip_path: Path | None,
    csv_dir: Path | None,
    parquet_dir: Path | None,
    since: date,
    replace: bool,
    source: str,
    source_url: str,
) -> dict:
    init_db()
    started = time.time()
    counter: Counter[str] = Counter()
    skipped = [0]
    stage_rows = 0

    with engine.begin() as connection:
        connection.execute(text("DROP TABLE IF EXISTS market_import_stage"))
        connection.execute(text(STAGE_SQL))

        if parquet_dir is not None:
            for path, handle, names in parquet_sources(parquet_dir, since):
                columns = resolve_columns(names)
                print(f"  reading {Path(path).name}…")
                for arrow_batch in handle.iter_batches(batch_size=100_000):
                    ingest_rows(
                        connection,
                        arrow_batch.to_pylist(),
                        columns,
                        since,
                        counter,
                        skipped,
                    )
                stage_rows += connection.execute(
                    text("SELECT COALESCE(SUM(row_count), 0) FROM market_import_stage")
                ).scalar()
        else:
            for member, handle in csv_sources(zip_path, csv_dir, since):
                reader = csv.DictReader(handle)
                if not reader.fieldnames:
                    continue
                columns = resolve_columns(reader.fieldnames)
                ingest_rows(
                    connection, reader, columns, since, counter, skipped
                )

        if replace:
            connection.execute(
                text("DELETE FROM market_prices WHERE source = :source"),
                {"source": source},
            )

        # Postgres needs a date cast here; SQLite would turn the date into a number.
        date_expr = (
            "price_date::date" if engine.dialect.name == "postgresql" else "price_date"
        )
        inserted = connection.execute(
            text(insert_sql(date_expr)),
            {"source": source, "url": source_url},
        ).rowcount

        connection.execute(text("DROP TABLE IF EXISTS market_import_stage"))

    return {
        "inserted": inserted,
        "staged": stage_rows,
        "skipped": skipped[0],
        "per_crop": dict(counter),
        "seconds": round(time.time() - started, 1),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--zip", type=Path, help="Kaggle dataset zip file")
    source.add_argument("--csv-dir", type=Path, help="Directory of per-year CSV files")
    source.add_argument("--parquet-dir", type=Path, help="Directory of per-year Parquet files")
    parser.add_argument(
        "--since",
        default="2024-01-01",
        help="Earliest arrival date to keep (YYYY-MM-DD)",
    )
    parser.add_argument(
        "--replace",
        action="store_true",
        help="Delete previously imported rows from the same source before inserting",
    )
    parser.add_argument("--source", help="Label stored on every row")
    parser.add_argument("--source-url", help="Link to the dataset")
    args = parser.parse_args()

    # Say which database this will write to before touching it, so a .env that
    # was not picked up shows up as the wrong target instead of a surprise.
    print(f"Target database: {engine.url.render_as_string(hide_password=True)}")

    since = datetime.strptime(args.since, "%Y-%m-%d").date()
    if args.zip and not args.zip.exists():
        raise SystemExit(f"Zip not found: {args.zip}")
    if args.csv_dir and not args.csv_dir.exists():
        raise SystemExit(f"Directory not found: {args.csv_dir}")
    if args.parquet_dir and not args.parquet_dir.exists():
        raise SystemExit(f"Directory not found: {args.parquet_dir}")

    default_source = PARQUET_SOURCE if args.parquet_dir else KAGGLE_SOURCE
    default_url = PARQUET_URL if args.parquet_dir else KAGGLE_URL

    summary = import_data(
        zip_path=args.zip,
        csv_dir=args.csv_dir,
        parquet_dir=args.parquet_dir,
        since=since,
        replace=args.replace,
        source=args.source or default_source,
        source_url=args.source_url or default_url,
    )
    print(f"Rows inserted    : {summary['inserted']}")
    print(f"Rows staged      : {summary['staged']}")
    print(f"Skipped rows     : {summary['skipped']}")
    print(f"Elapsed          : {summary['seconds']}s")
    print("Per crop         :")
    for crop, count in sorted(summary["per_crop"].items()):
        print(f"  {crop:<12} {count}")


if __name__ == "__main__":
    main()
