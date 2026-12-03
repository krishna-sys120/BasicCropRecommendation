from datetime import date

from pydantic import BaseModel, Field, field_validator, model_validator

from app.data.crops import CROP_RULES

CROP_LOOKUP = {name.lower(): name for name in CROP_RULES}


class MarketPriceBase(BaseModel):
    crop_name: str = Field(max_length=60)
    commodity_name: str | None = Field(default=None, max_length=120)
    market_name: str = Field(min_length=2, max_length=120)
    location: str | None = Field(default=None, max_length=120)
    district: str | None = Field(default=None, max_length=120)
    state: str | None = Field(default=None, max_length=120)
    price_per_quintal: float = Field(gt=0, le=1_000_000)
    min_price: float | None = Field(default=None, ge=0, le=1_000_000)
    max_price: float | None = Field(default=None, ge=0, le=1_000_000)
    modal_price: float | None = Field(default=None, ge=0, le=1_000_000)
    currency: str = Field(default="INR", min_length=3, max_length=3)
    price_date: date
    source: str = Field(min_length=2, max_length=120)
    source_url: str | None = Field(default=None, max_length=300)

    @field_validator("crop_name")
    @classmethod
    def known_crop(cls, value: str) -> str:
        canonical = CROP_LOOKUP.get(value.strip().lower())
        if canonical is None:
            raise ValueError(
                "Unknown crop. Choose one of: " + ", ".join(sorted(CROP_RULES))
            )
        return canonical

    @field_validator("price_date")
    @classmethod
    def not_in_future(cls, value: date) -> date:
        if value > date.today():
            raise ValueError("price_date cannot be in the future")
        return value

    @model_validator(mode="after")
    def band_is_ordered(self):
        if (
            self.min_price is not None
            and self.max_price is not None
            and self.min_price > self.max_price
        ):
            raise ValueError("min_price cannot be greater than max_price")
        return self


class MarketPriceCreate(MarketPriceBase):
    pass


class MarketPriceRead(MarketPriceBase):
    id: int
    age_days: int
    stale: bool
    historical: bool = False


class MarketPriceList(BaseModel):
    items: list[MarketPriceRead]
    count: int
    stale_after_days: int
    dataset_latest_date: date | None = None


class MarketLocation(BaseModel):
    state: str
    districts: list[str]


class MarketLocations(BaseModel):
    states: list[MarketLocation]
    crops: list[str]


class MarketCoverage(BaseModel):
    records: int
    earliest_date: date | None
    latest_date: date | None
    state_count: int
    market_count: int
    crops: list[str]
    source: str
    historical: bool


class MarketRow(BaseModel):
    crop_name: str
    state: str | None
    district: str | None
    market_name: str
    min_price: float | None
    max_price: float | None
    modal_price: float | None
    price_per_quintal: float
    price_date: date
    source: str
    stale: bool
    historical: bool


class CropComparison(BaseModel):
    crop_name: str
    markets: list[MarketRow]
    latest_date: date | None
    min_price: float | None
    max_price: float | None
    modal_price: float | None
    market_count: int


class MarketComparison(BaseModel):
    crops: list[CropComparison]
    state: str | None = None
    district: str | None = None
    dataset_latest_date: date | None = None
    missing_crops: list[str] = Field(default_factory=list)


class TrendPoint(BaseModel):
    date: date
    min_price: float | None
    max_price: float | None
    modal_price: float | None
    markets: int


class PriceTrend(BaseModel):
    crop_name: str
    state: str | None
    district: str | None
    points: list[TrendPoint]
    latest_date: date | None
    unit: str = "INR/quintal"
