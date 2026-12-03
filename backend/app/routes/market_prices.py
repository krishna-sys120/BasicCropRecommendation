from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.config import MARKET_STALE_DAYS
from app.data.crops import CROP_RULES
from app.database import get_db
from app.models import MarketPrice
from app.schemas.market_price import (
    MarketComparison,
    MarketCoverage,
    MarketLocations,
    MarketPriceCreate,
    MarketPriceList,
    PriceTrend,
)
from app.services.market import (
    available_locations,
    coverage,
    latest_dataset_date,
    list_prices,
    market_comparison,
    price_trends,
)

router = APIRouter(prefix="/market-prices", tags=["market prices"])

CROP_LOOKUP = {name.lower(): name for name in CROP_RULES}


def _crop_names(crops: str | None) -> list[str] | None:
    if not crops:
        return None
    names = []
    for item in crops.split(","):
        cleaned = item.strip()
        if not cleaned:
            continue
        canonical = CROP_LOOKUP.get(cleaned.lower())
        if canonical is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Unknown crop '{cleaned}'",
            )
        names.append(canonical)
    return names or None


@router.post("", status_code=status.HTTP_201_CREATED, response_model=MarketPriceList)
def record_price(payload: MarketPriceCreate, db: Session = Depends(get_db)):
    """Store one price observation from a named source.

    Imports from the Kaggle archive use the same table through the import
    script; nothing is auto-generated here and no placeholder prices exist.
    """
    price = MarketPrice(**payload.model_dump())
    db.add(price)
    db.commit()

    items = list_prices(db, crop_names=[payload.crop_name], limit=1)
    return MarketPriceList(
        items=items,
        count=len(items),
        stale_after_days=MARKET_STALE_DAYS,
        dataset_latest_date=latest_dataset_date(db),
    )


@router.get("", response_model=MarketPriceList)
def get_prices(
    crops: str | None = Query(default=None, description="Comma-separated crop names"),
    state: str | None = Query(default=None),
    district: str | None = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    items = list_prices(
        db,
        crop_names=_crop_names(crops),
        state=state,
        district=district,
        limit=limit,
    )
    return MarketPriceList(
        items=items,
        count=len(items),
        stale_after_days=MARKET_STALE_DAYS,
        dataset_latest_date=latest_dataset_date(db),
    )


@router.get("/locations", response_model=MarketLocations)
def get_locations(db: Session = Depends(get_db)):
    """States, districts and crops that actually have price records."""
    return available_locations(db)


@router.get("/coverage", response_model=MarketCoverage)
def get_coverage(db: Session = Depends(get_db)):
    """What the stored dataset covers, including its real latest date."""
    return coverage(db)


@router.get("/compare", response_model=MarketComparison)
def compare_prices(
    crops: str = Query(..., description="Comma-separated crop names"),
    state: str | None = Query(default=None),
    district: str | None = Query(default=None),
    per_crop: int = Query(default=8, ge=1, le=25),
    db: Session = Depends(get_db),
):
    names = _crop_names(crops) or []
    if not names:
        raise HTTPException(status_code=422, detail="At least one crop is required")
    return market_comparison(db, names, state, district, per_crop=per_crop)


@router.get("/trends", response_model=PriceTrend)
def get_trends(
    crop: str = Query(...),
    state: str | None = Query(default=None),
    district: str | None = Query(default=None),
    months: int = Query(default=12, ge=1, le=60),
    db: Session = Depends(get_db),
):
    names = _crop_names(crop) or []
    if not names:
        raise HTTPException(status_code=422, detail="A crop is required")
    return price_trends(db, names[0], state, district, months=months)
