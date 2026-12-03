from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class CropRecommendation(Base):
    """A saved ranking produced from one soil report."""

    __tablename__ = "crop_recommendations"

    id: Mapped[int] = mapped_column(primary_key=True)
    farmer_id: Mapped[int | None] = mapped_column(
        ForeignKey("farmers.id", ondelete="CASCADE"), nullable=True, index=True
    )
    soil_report_id: Mapped[int] = mapped_column(
        ForeignKey("soil_reports.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    engine_version: Mapped[str] = mapped_column(String(30), default="rules-1.0")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False, index=True
    )

    farmer: Mapped[Farmer | None] = relationship(back_populates="recommendations")
    soil_report: Mapped[SoilReport] = relationship(back_populates="recommendation")
    crops: Mapped[list[RecommendedCrop]] = relationship(
        back_populates="recommendation",
        cascade="all, delete-orphan",
        order_by="RecommendedCrop.rank",
    )


class RecommendedCrop(Base):
    """One ranked crop inside a recommendation, with its full explanation."""

    __tablename__ = "recommended_crops"

    id: Mapped[int] = mapped_column(primary_key=True)
    recommendation_id: Mapped[int] = mapped_column(
        ForeignKey("crop_recommendations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    crop_name: Mapped[str] = mapped_column(String(60), nullable=False)
    rank: Mapped[int] = mapped_column(Integer, nullable=False)
    score: Mapped[float] = mapped_column(Float, nullable=False)

    factors: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    reasons: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    limitations: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    suggestions: Mapped[list] = mapped_column(JSON, default=list, nullable=False)

    recommendation: Mapped[CropRecommendation] = relationship(back_populates="crops")
