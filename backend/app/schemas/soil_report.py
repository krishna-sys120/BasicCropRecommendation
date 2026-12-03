from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.data.crops import canonical_soil_type

SOURCE_TYPES = ("manual", "ocr")


class SoilAndClimateInput(BaseModel):
    """Every scoring value is required — nothing is assumed when it is missing."""

    soil_type: str = Field(description="One of the supported soil textures")
    soil_condition: str | None = Field(default=None, max_length=60)

    nitrogen: float = Field(ge=0, le=300, description="Available nitrogen, kg/ha")
    phosphorus: float = Field(ge=0, le=300, description="Available phosphorus, kg/ha")
    potassium: float = Field(ge=0, le=400, description="Available potassium, kg/ha")
    ph: float = Field(ge=3, le=10, description="Soil pH")

    ec: float | None = Field(
        default=None, ge=0, le=25, description="Electrical conductivity, dS/m"
    )
    organic_carbon: float | None = Field(
        default=None, ge=0, le=15, description="Organic carbon, %"
    )

    temperature: float = Field(ge=-10, le=55, description="Average temperature, °C")
    humidity: float = Field(ge=0, le=100, description="Relative humidity, %")
    rainfall: float = Field(ge=0, le=5000, description="Seasonal rainfall, mm")

    district: str | None = Field(default=None, max_length=120)
    state: str | None = Field(default=None, max_length=120)

    @field_validator("soil_type")
    @classmethod
    def valid_soil_type(cls, value: str) -> str:
        return canonical_soil_type(value)

    @field_validator("soil_condition", "district", "state")
    @classmethod
    def strip_optional_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class SoilReportRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    soil_type: str
    soil_condition: str | None
    nitrogen: float
    phosphorus: float
    potassium: float
    ph: float
    ec: float | None = None
    organic_carbon: float | None = None
    temperature: float
    humidity: float
    rainfall: float
    district: str | None
    state: str | None
    source: str
    created_at: datetime


class SoilReportCreate(SoilAndClimateInput):
    farmer_id: int | None = Field(default=None, gt=0)
    source: Literal["manual", "ocr"] = "manual"

    @model_validator(mode="after")
    def source_is_known(self):
        if self.source not in SOURCE_TYPES:  # pragma: no cover - Literal guards this
            raise ValueError(f"source must be one of {SOURCE_TYPES}")
        return self
