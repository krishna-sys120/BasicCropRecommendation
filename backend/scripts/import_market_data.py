"""Import recorded mandi prices into SQLite.

Two accepted inputs, both real recorded data — nothing is generated:

* `--zip` / `--csv-dir`: the Kaggle "Daily Commodity Prices India" archive
  (per-year CSVs, zipped or extracted).
* `--parquet-dir`: the same Agmarknet-derived records published as yearly
  Parquet files (2025–2026 are a practical, much smaller download).

The raw files are large, so they are streamed in batches: only the fifteen
crops the app recommends are kept, duplicate variety/grade rows for the same
market and day are averaged, and only records since `--since` are loaded. The
app never reads the source files at request time.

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

STAGE_SQL = """
CREATE TABLE IF NOT EXISTS market_import_stage (
    crop_name TEXT NOT NULL,
    commodity_name TEXT NOT NULL,
    state TEXT,
    district TEXT,
    market_name TEXT NOT NULL,
    price_date TEXT NOT NULL,
    min_sum REAL NOT NULL DEFAULT 0,
    max_sum REAL NOT NULL DEFAULT 0,
    modal_sum REAL NOT NULL DEFAULT 0,
    row_count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (crop_name, commodity_name, state, district, market_name, price_date)
)
"""

UPSERT_SQL = """
INSERT INTO market_import_stage
    (crop_name, commodity_name, state, district, market_name, price_date,
     min_sum, max_sum, modal_sum, row_count)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
ON CONFLICT (crop_name, commodity_name, state, district, market_name, price_date)
DO UPDATE SET
    min_sum = min_sum + excluded.min_sum,
    max_sum = max_sum + excluded.max_sum,
    modal_sum = modal_sum + excluded.modal_sum,
    row_count = row_count + 1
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
    import pyarrow.parquet as pq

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

        state = (str(row.get(columns["state"]) or "")).strip() or None
        district = (
            (str(row.get(columns["district"]) or "")).strip()
            if columns.get("district")
            else None
        ) or None
        market = (
            str(row.get(columns["market"]) or "").strip()
            if columns.get("market")
            else ""
        )
        if not market:
            market = district or state or "Unknown market"

        batch.append(
            (
                crop,
                str(row.get(columns["commodity"]) or "").strip(),
                state,
                district,
                market,
                day.isoformat(),
                min_price or 0,
                max_price or 0,
                modal or 0,
            )
        )
        counter[crop] += 1

        if len(batch) >= 5000:
            connection.exec_driver_sql(UPSERT_SQL, batch)
            batch.clear()

    if batch:
        connection.exec_driver_sql(UPSERT_SQL, batch)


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

        inserted = connection.execute(
            text(
                """
                INSERT INTO market_prices
                    (crop_name, commodity_name, market_name, location, district, state,
                     price_per_quintal, min_price, max_price, modal_price, currency,
                     price_date, source, source_url, recorded_at)
                SELECT
                    crop_name,
                    commodity_name,
                    market_name,
                    district,
                    district,
                    state,
                    ROUND(modal_sum / row_count, 2),
                    ROUND(min_sum / row_count, 2),
                    ROUND(max_sum / row_count, 2),
                    ROUND(modal_sum / row_count, 2),
                    'INR',
                    price_date,
                    :source,
                    :url,
                    CURRENT_TIMESTAMP
                FROM market_import_stage
                WHERE row_count > 0
                """
            ),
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
