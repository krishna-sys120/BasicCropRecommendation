from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class SoilReport(Base):
    """One set of soil and climate values, from a lab card or manual entry."""

    __tablename__ = "soil_reports"

    id: Mapped[int] = mapped_column(primary_key=True)
    farmer_id: Mapped[int | None] = mapped_column(
        ForeignKey("farmers.id", ondelete="CASCADE"), nullable=True, index=True
    )

    soil_type: Mapped[str] = mapped_column(String(40))
    soil_condition: Mapped[str | None] = mapped_column(String(60), nullable=True)

    nitrogen: Mapped[float] = mapped_column(Float)
    phosphorus: Mapped[float] = mapped_column(Float)
    potassium: Mapped[float] = mapped_column(Float)
    ph: Mapped[float] = mapped_column(Float)

    # Recorded from a lab report when available. Not used in the ranking, so
    # null simply means "the report did not show it".
    ec: Mapped[float | None] = mapped_column(Float, nullable=True)
    organic_carbon: Mapped[float | None] = mapped_column(Float, nullable=True)

    temperature: Mapped[float] = mapped_column(Float)
    humidity: Mapped[float] = mapped_column(Float)
    rainfall: Mapped[float] = mapped_column(Float)

    district: Mapped[str | None] = mapped_column(String(120), nullable=True)
    state: Mapped[str | None] = mapped_column(String(120), nullable=True)
    source: Mapped[str] = mapped_column(String(20), default="manual", nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )

    farmer: Mapped[Farmer | None] = relationship(back_populates="soil_reports")
    recommendation: Mapped[CropRecommendation | None] = relationship(
        back_populates="soil_report", cascade="all, delete-orphan", uselist=False
    )
