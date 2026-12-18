from pydantic import BaseModel


class SoilReportExtraction(BaseModel):
    """Values read from the text layer of an uploaded PDF report."""

    values: dict[str, float]
    found: list[str]
    missing: list[str]
    converted: list[str] = []
    district: str | None = None
    state: str | None = None
    soil_type: str | None = None
    soil_condition: str | None = None
    pages: int
    has_text: bool
