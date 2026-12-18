"""Read stored mandi prices for recommended crops.

All figures come from rows that were actually recorded. When a crop has no
matching record the result is absent, never zero and never invented.
"""

from datetime import date

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import MARKET_STALE_DAYS
from app.models import MarketPrice


def is_historical(source: str | None) -> bool:
    """Every stored row is a recorded observation, not a live quote."""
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
    """Newest price per crop, preferring the field's district and state."""
    latest: dict[str, dict] = {}
    for name in crop_names:
        row = _newest(db, name, state, district)
        if row is None and (state or district):
            row = _newest(db, name)  # fall back to any state, still a real record
        if row is not None:
            latest[name] = serialize_price(row, stale_days)
    return latest
