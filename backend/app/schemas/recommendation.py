from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field, model_validator

from app.schemas.farmer import FarmerCreate, FarmerRead
from app.schemas.market_price import MarketPriceRead
from app.schemas.soil_report import SoilAndClimateInput, SoilReportRead


class FactorScore(BaseModel):
    factor: str
    label: str
    value: float | str
    unit: str
    optimum: str
    weight: float
    score: float
    status: Literal["match", "partial", "mismatch"]


class Explanation(BaseModel):
    """A localisable explanation: a code plus the values needed to render it.

    The frontend composes the sentence, so the API never has to ship English.
    """

    code: str
    params: dict[str, Any] = Field(default_factory=dict)


class ScoredCropRead(BaseModel):
    rank: int
    crop_name: str
    score: float
    # Strings are kept for recommendations created before structured output.
    reasons: list[Explanation | str]
    limitations: list[Explanation | str]
    suggestions: list[Explanation | str]
    factors: list[FactorScore]
    guidance: dict[str, Any] | None = None
    market_price: MarketPriceRead | None = None


class RecommendationCreate(SoilAndClimateInput):
    farmer_id: int | None = Field(default=None, gt=0)
    farmer: FarmerCreate | None = None
    source: Literal["manual", "ocr"] = "manual"

    @model_validator(mode="after")
    def one_farmer_reference(self):
        if self.farmer_id is not None and self.farmer is not None:
            raise ValueError("Send either farmer_id or farmer, not both")
        return self


class RecommendationRead(BaseModel):
    id: int
    created_at: datetime
    engine_version: str
    farmer: FarmerRead | None
    soil_report: SoilReportRead
    crops: list[ScoredCropRead]
    disclaimer: str


class RecommendationSummary(BaseModel):
    id: int
    created_at: datetime
    district: str | None
    soil_type: str
    top_crop: str | None
    top_score: float | None
    crop_count: int
