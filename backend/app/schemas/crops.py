from pydantic import BaseModel


class CropRange(BaseModel):
    low: float
    high: float
    unit: str
    label: str
    weight: float


class CropRead(BaseModel):
    name: str
    soil_types: list[str]
    ranges: dict[str, CropRange]
