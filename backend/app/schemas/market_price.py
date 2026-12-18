from datetime import date

from pydantic import BaseModel


class MarketPriceRead(BaseModel):
    """One stored mandi price shown next to a recommended crop."""

    id: int
    crop_name: str
    commodity_name: str | None = None
    market_name: str
    location: str | None = None
    district: str | None = None
    state: str | None = None
    price_per_quintal: float
    min_price: float | None = None
    max_price: float | None = None
    modal_price: float | None = None
    currency: str = "INR"
    price_date: date
    source: str
    source_url: str | None = None
    age_days: int
    stale: bool
    historical: bool = False
