from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.recommendation import (
    RecommendationCreate,
    RecommendationRead,
    RecommendationSummary,
)
from app.services.recommendation_service import (
    create_recommendation,
    get_recommendation,
    list_recommendations,
    serialize_recommendation,
)

router = APIRouter(prefix="/recommendations", tags=["recommendations"])


@router.post("", response_model=RecommendationRead, status_code=status.HTTP_201_CREATED)
def post_recommendation(payload: RecommendationCreate, db: Session = Depends(get_db)):
    """Score the supplied soil and climate values and save the result."""
    recommendation = create_recommendation(db, payload)
    return serialize_recommendation(db, recommendation)


@router.get("", response_model=list[RecommendationSummary])
def get_recommendations(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
):
    return list_recommendations(db, limit=limit)


@router.get("/{recommendation_id}", response_model=RecommendationRead)
def get_recommendation_by_id(recommendation_id: int, db: Session = Depends(get_db)):
    recommendation = get_recommendation(db, recommendation_id)
    return serialize_recommendation(db, recommendation)
