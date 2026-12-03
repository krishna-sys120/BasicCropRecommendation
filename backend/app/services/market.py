"""Market price lookup, comparison and trend aggregation.

All figures come from rows that were actually recorded: either an official
observation posted to the API or a record imported from the Kaggle daily
commodity price archive. When a crop or district has no matching record the
result is absent — never zero, never invented.
"""

from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import MARKET_STALE_DAYS
from app.models import MarketPrice

def is_historical(source: str | None) -> bool:
    """Stored rows are recorded observations, never a live quote.

    No row in this database is a live tick: every record has an arrival date
    that is already in the past. The UI therefore labels prices as historical
    and shows the recorded date, rather than presenting them as today's rate.
    """
    return bool(source)


def serialize_price(price: MarketPrice, stale_days: int = MARKET_STALE_DAYS) -> dict:
    age_days = (date.today() - price.price_date).days
    return {
        "id": price.id,
        "crop_name": price.crop_name,
        "commodity_name": price.commodity_name,
        "market_name": price.market_name,
        "location": price.location,
        "district": price.district or price.location,
        "state": price.state,
        "price_per_quintal": price.price_per_quintal,
        "min_price": price.min_price,
        "max_price": price.max_price,
        "modal_price": price.modal_price,
        "currency": price.currency,
        "price_date": price.price_date.isoformat(),
        "source": price.source,
        "source_url": price.source_url,
        "age_days": age_days,
        "stale": age_days > stale_days,
        "historical": is_historical(price.source),
    }


def _newest(
    db: Session,
    crop_name: str,
    state: str | None = None,
    district: str | None = None,
) -> MarketPrice | None:
    query = select(MarketPrice).where(MarketPrice.crop_name == crop_name)
    if state:
        query = query.where(func.lower(MarketPrice.state) == state.strip().lower())
    if district:
        query = query.where(
            func.lower(func.coalesce(MarketPrice.district, MarketPrice.location))
            == district.strip().lower()
        )
    return db.scalars(
        query.order_by(MarketPrice.price_date.desc(), MarketPrice.id.desc()).limit(1)
    ).first()


def latest_prices_by_crop(
    db: Session,
    crop_names: list[str],
    state: str | None = None,
    district: str | None = None,
    stale_days: int = MARKET_STALE_DAYS,
) -> dict[str, dict]:
    """Newest price per crop, preferring the farmer's own district and state.

    A crop with no record at all is simply absent from the result.
    """
    latest: dict[str, dict] = {}
    for name in crop_names:
        row = _newest(db, name, state, district)
        if row is None and (state or district):
            row = _newest(db, name)  # fall back to any state, still a real record
        if row is not None:
            latest[name] = serialize_price(row, stale_days)
    return latest


def list_prices(
    db: Session,
    crop_names: list[str] | None = None,
    state: str | None = None,
    district: str | None = None,
    limit: int = 100,
    stale_days: int = MARKET_STALE_DAYS,
) -> list[dict]:
    query = select(MarketPrice).order_by(
        MarketPrice.price_date.desc(), MarketPrice.id.desc()
    )
    if crop_names:
        query = query.where(MarketPrice.crop_name.in_(crop_names))
    if state:
        query = query.where(func.lower(MarketPrice.state) == state.strip().lower())
    if district:
        query = query.where(
            func.lower(func.coalesce(MarketPrice.district, MarketPrice.location))
            == district.strip().lower()
        )
    rows = db.scalars(query.limit(limit)).all()
    return [serialize_price(row, stale_days) for row in rows]


def _latest_rows(
    db: Session,
    crop_names: list[str],
    state: str | None = None,
    district: str | None = None,
    scan_limit: int = 4000,
) -> dict[str, dict[str, MarketPrice]]:
    """Latest record per (crop, market) inside the filter, bounded in size."""
    query = (
        select(MarketPrice)
        .where(MarketPrice.crop_name.in_(crop_names))
        .order_by(MarketPrice.price_date.desc(), MarketPrice.id.desc())
        .limit(scan_limit)
    )
    if state:
        query = query.where(func.lower(MarketPrice.state) == state.strip().lower())
    if district:
        query = query.where(
            func.lower(func.coalesce(MarketPrice.district, MarketPrice.location))
            == district.strip().lower()
        )

    grouped: dict[str, dict[str, MarketPrice]] = {name: {} for name in crop_names}
    for row in db.scalars(query).all():
        markets = grouped.setdefault(row.crop_name, {})
        markets.setdefault(row.market_name, row)
    return grouped


def market_comparison(
    db: Session,
    crop_names: list[str],
    state: str | None = None,
    district: str | None = None,
    per_crop: int = 8,
    stale_days: int = MARKET_STALE_DAYS,
) -> dict:
    grouped = _latest_rows(db, crop_names, state, district)
    crops: list[dict] = []
    missing: list[str] = []

    for name in crop_names:
        rows = list(grouped.get(name, {}).values())
        if not rows:
            missing.append(name)
            continue

        rows.sort(
            key=lambda row: (
                row.price_date,
                (row.modal_price or row.price_per_quintal),
            ),
            reverse=True,
        )
        selected = rows[:per_crop]
        latest = max(selected, key=lambda row: row.price_date)
        same_day = [row for row in selected if row.price_date == latest.price_date]

        modal_values = [
            row.modal_price or row.price_per_quintal
            for row in same_day
            if (row.modal_price or row.price_per_quintal)
        ]
        min_values = [
            row.min_price for row in same_day if row.min_price is not None
        ] or [row.price_per_quintal for row in same_day]
        max_values = [
            row.max_price for row in same_day if row.max_price is not None
        ] or [row.price_per_quintal for row in same_day]

        modal_values.sort()
        median = (
            modal_values[len(modal_values) // 2] if modal_values else None
        )

        crops.append(
            {
                "crop_name": name,
                "markets": [
                    {
                        "crop_name": row.crop_name,
                        "state": row.state,
                        "district": row.district or row.location,
                        "market_name": row.market_name,
                        "min_price": row.min_price,
                        "max_price": row.max_price,
                        "modal_price": row.modal_price or row.price_per_quintal,
                        "price_per_quintal": row.price_per_quintal,
                        "price_date": row.price_date,
                        "source": row.source,
                        "stale": (date.today() - row.price_date).days > stale_days,
                        "historical": is_historical(row.source),
                    }
                    for row in selected
                ],
                "latest_date": latest.price_date,
                "min_price": min(min_values) if min_values else None,
                "max_price": max(max_values) if max_values else None,
                "modal_price": median,
                "market_count": len(rows),
            }
        )

    return {
        "crops": crops,
        "state": state,
        "district": district,
        "dataset_latest_date": latest_dataset_date(db),
        "missing_crops": missing,
    }


def price_trends(
    db: Session,
    crop_name: str,
    state: str | None = None,
    district: str | None = None,
    months: int = 12,
    stale_days: int = MARKET_STALE_DAYS,
) -> dict:
    """Daily average min/max/modal for one crop, ending at its newest record.

    Anchoring the window to the newest record keeps a historical dataset
    useful instead of returning an empty chart.
    """
    newest = _newest(db, crop_name, state, district)
    if newest is None:
        return {
            "crop_name": crop_name,
            "state": state,
            "district": district,
            "points": [],
            "latest_date": None,
            "unit": "INR/quintal",
        }

    start = newest.price_date - timedelta(days=months * 30)
    query = (
        select(
            MarketPrice.price_date,
            func.avg(MarketPrice.min_price).label("min_price"),
            func.avg(MarketPrice.max_price).label("max_price"),
            func.avg(MarketPrice.modal_price).label("modal_price"),
            func.avg(MarketPrice.price_per_quintal).label("modal_fallback"),
            func.count(func.distinct(MarketPrice.market_name)).label("markets"),
        )
        .where(
            MarketPrice.crop_name == crop_name,
            MarketPrice.price_date >= start,
            MarketPrice.price_date <= newest.price_date,
        )
        .group_by(MarketPrice.price_date)
        .order_by(MarketPrice.price_date)
    )
    if state:
        query = query.where(func.lower(MarketPrice.state) == state.strip().lower())
    if district:
        query = query.where(
            func.lower(func.coalesce(MarketPrice.district, MarketPrice.location))
            == district.strip().lower()
        )

    points = []
    for row in db.execute(query).all():
        points.append(
            {
                "date": row.price_date,
                "min_price": round(row.min_price, 2) if row.min_price is not None else None,
                "max_price": round(row.max_price, 2) if row.max_price is not None else None,
                "modal_price": round(
                    row.modal_price if row.modal_price is not None else row.modal_fallback,
                    2,
                ),
                "markets": row.markets,
            }
        )

    return {
        "crop_name": crop_name,
        "state": state,
        "district": district,
        "points": points,
        "latest_date": newest.price_date,
        "unit": "INR/quintal",
    }


def available_locations(db: Session) -> dict:
    rows = db.execute(
        select(MarketPrice.state, MarketPrice.district, MarketPrice.location)
        .where(MarketPrice.state.is_not(None))
        .distinct()
    ).all()

    states: dict[str, set[str]] = {}
    for state, district, location in rows:
        if not state:
            continue
        districts = states.setdefault(state, set())
        value = district or location
        if value:
            districts.add(value)

    crops = db.scalars(
        select(MarketPrice.crop_name).distinct().order_by(MarketPrice.crop_name)
    ).all()

    return {
        "states": [
            {"state": state, "districts": sorted(districts)}
            for state, districts in sorted(states.items())
        ],
        "crops": list(crops),
    }


def latest_dataset_date(db: Session) -> date | None:
    return db.scalar(select(func.max(MarketPrice.price_date)))


def coverage(db: Session) -> dict:
    total = db.scalar(select(func.count(MarketPrice.id))) or 0
    earliest, latest = db.execute(
        select(func.min(MarketPrice.price_date), func.max(MarketPrice.price_date))
    ).one()
    states = db.scalar(
        select(func.count(func.distinct(MarketPrice.state))).where(
            MarketPrice.state.is_not(None)
        )
    ) or 0
    markets = db.scalar(select(func.count(func.distinct(MarketPrice.market_name)))) or 0
    crops = db.scalars(
        select(MarketPrice.crop_name).distinct().order_by(MarketPrice.crop_name)
    ).all()
    sources = db.scalars(select(MarketPrice.source).distinct()).all()

    return {
        "records": total,
        "earliest_date": earliest,
        "latest_date": latest,
        "state_count": states,
        "market_count": markets,
        "crops": list(crops),
        "source": ", ".join(sorted(set(sources))) if sources else "",
        "historical": any(is_historical(source) for source in sources),
    }
