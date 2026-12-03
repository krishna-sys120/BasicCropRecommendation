"""Create, persist and serialize crop recommendations."""

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import ENGINE_VERSION
from app.data.crops import CROP_RULES
from app.data.guidance import guidance_for
from app.models import CropRecommendation, Farmer, RecommendedCrop, SoilReport
from app.schemas.farmer import FarmerRead
from app.schemas.market_price import MarketPriceRead
from app.schemas.recommendation import (
    FactorScore,
    RecommendationCreate,
    RecommendationRead,
    RecommendationSummary,
    ScoredCropRead,
)
from app.schemas.soil_report import SoilReportRead
from app.services.market import latest_prices_by_crop
from app.services.scoring import MAX_CROPS, rank_crops

DISCLAIMER = (
    "Compatibility scores describe how closely your reported values match each "
    "crop's documented requirements. They are decision support, not a yield "
    "prediction or guaranteed income. Confirm the choice with your local "
    "agricultural officer before sowing."
)


def _resolve_farmer(db: Session, payload: RecommendationCreate) -> Farmer | None:
    if payload.farmer_id is not None:
        farmer = db.get(Farmer, payload.farmer_id)
        if farmer is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Farmer {payload.farmer_id} was not found",
            )
        return farmer

    if payload.farmer is not None:
        farmer = Farmer(**payload.farmer.model_dump())
        db.add(farmer)
        db.flush()
        return farmer

    return None


def create_recommendation(db: Session, payload: RecommendationCreate) -> CropRecommendation:
    farmer = _resolve_farmer(db, payload)

    values = payload.model_dump()
    soil_report = SoilReport(
        farmer_id=farmer.id if farmer else None,
        soil_type=payload.soil_type,
        soil_condition=payload.soil_condition,
        nitrogen=payload.nitrogen,
        phosphorus=payload.phosphorus,
        potassium=payload.potassium,
        ph=payload.ph,
        ec=payload.ec,
        organic_carbon=payload.organic_carbon,
        temperature=payload.temperature,
        humidity=payload.humidity,
        rainfall=payload.rainfall,
        district=payload.district,
        state=payload.state,
        source=payload.source,
    )
    db.add(soil_report)
    db.flush()

    recommendation = CropRecommendation(
        farmer_id=farmer.id if farmer else None,
        soil_report_id=soil_report.id,
        engine_version=ENGINE_VERSION,
    )
    db.add(recommendation)
    db.flush()

    for rank, crop in enumerate(rank_crops(values, limit=MAX_CROPS), start=1):
        db.add(
            RecommendedCrop(
                recommendation_id=recommendation.id,
                crop_name=crop["crop_name"],
                rank=rank,
                score=crop["score"],
                factors=crop["factors"],
                reasons=crop["reasons"],
                limitations=crop["limitations"],
                suggestions=crop["suggestions"],
            )
        )

    db.commit()
    db.refresh(recommendation)
    return recommendation


def serialize_recommendation(
    db: Session, recommendation: CropRecommendation
) -> RecommendationRead:
    soil = recommendation.soil_report
    values = {
        "nitrogen": soil.nitrogen,
        "phosphorus": soil.phosphorus,
        "potassium": soil.potassium,
        "ph": soil.ph,
        "temperature": soil.temperature,
        "humidity": soil.humidity,
        "rainfall": soil.rainfall,
        "soil_type": soil.soil_type,
    }
    prices = latest_prices_by_crop(
        db,
        [crop.crop_name for crop in recommendation.crops],
        state=soil.state,
        district=soil.district,
    )

    return RecommendationRead(
        id=recommendation.id,
        created_at=recommendation.created_at,
        engine_version=recommendation.engine_version,
        farmer=(
            FarmerRead.model_validate(recommendation.farmer)
            if recommendation.farmer
            else None
        ),
        soil_report=SoilReportRead.model_validate(recommendation.soil_report),
        crops=[
            ScoredCropRead(
                rank=crop.rank,
                crop_name=crop.crop_name,
                score=crop.score,
                reasons=crop.reasons,
                limitations=crop.limitations,
                suggestions=crop.suggestions,
                factors=[FactorScore(**factor) for factor in crop.factors],
                guidance=(
                    guidance_for(crop.crop_name, values, CROP_RULES[crop.crop_name])
                    if crop.crop_name in CROP_RULES
                    else None
                ),
                market_price=(
                    MarketPriceRead(**prices[crop.crop_name])
                    if crop.crop_name in prices
                    else None
                ),
            )
            for crop in recommendation.crops
        ],
        disclaimer=DISCLAIMER,
    )


def get_recommendation(db: Session, recommendation_id: int) -> CropRecommendation:
    recommendation = db.get(CropRecommendation, recommendation_id)
    if recommendation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Recommendation {recommendation_id} was not found",
        )
    return recommendation


def list_recommendations(db: Session, limit: int = 50) -> list[RecommendationSummary]:
    rows = db.scalars(
        select(CropRecommendation)
        .order_by(CropRecommendation.created_at.desc(), CropRecommendation.id.desc())
        .limit(limit)
    ).all()

    return [
        RecommendationSummary(
            id=row.id,
            created_at=row.created_at,
            district=row.soil_report.district,
            soil_type=row.soil_report.soil_type,
            top_crop=row.crops[0].crop_name if row.crops else None,
            top_score=row.crops[0].score if row.crops else None,
            crop_count=len(row.crops),
        )
        for row in rows
    ]
