from __future__ import annotations

from datetime import date, datetime, timezone

from sqlalchemy import Date, DateTime, Float, Index, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class MarketPrice(Base):
    """A price observation from a named source.

    Rows are either entered from an official observation or imported from the
    Kaggle daily commodity price archive. Nothing is fabricated to fill a gap
    in the UI. `price_per_quintal` is kept as the representative (modal) price
    so older clients and tests keep working; the min/max/modal columns carry
    the full record when the source provides it.
    """

    __tablename__ = "market_prices"
    __table_args__ = (
        Index("ix_market_prices_crop_date", "crop_name", "price_date"),
        Index("ix_market_prices_state_district", "state", "district"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    crop_name: Mapped[str] = mapped_column(String(60), nullable=False)
    commodity_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    market_name: Mapped[str] = mapped_column(String(120), nullable=False)
    location: Mapped[str | None] = mapped_column(String(120), nullable=True)
    district: Mapped[str | None] = mapped_column(String(120), nullable=True)
    state: Mapped[str | None] = mapped_column(String(120), nullable=True)

    price_per_quintal: Mapped[float] = mapped_column(Float, nullable=False)
    min_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    max_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    modal_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    currency: Mapped[str] = mapped_column(String(3), default="INR", nullable=False)

    price_date: Mapped[date] = mapped_column(Date, nullable=False)
    source: Mapped[str] = mapped_column(String(120), nullable=False)
    source_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    recorded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
