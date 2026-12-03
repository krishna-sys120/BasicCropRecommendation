from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class FarmerCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    district: str | None = Field(default=None, max_length=120)
    state: str | None = Field(default=None, max_length=120)
    phone: str | None = Field(default=None, max_length=20)

    @field_validator("name", "district", "state", "phone")
    @classmethod
    def strip_text(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("phone")
    @classmethod
    def check_phone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        digits = value.replace(" ", "").replace("-", "").replace("+", "")
        if not digits.isdigit() or not 6 <= len(digits) <= 15:
            raise ValueError("Phone must contain 6–15 digits, optionally with +, - or spaces")
        return value


class FarmerRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    district: str | None
    state: str | None
    phone: str | None
    created_at: datetime
