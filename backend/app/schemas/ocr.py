from pydantic import BaseModel, Field


class OcrParseRequest(BaseModel):
    """Raw text recognised in the browser by Tesseract, plus its provenance."""

    text: str = Field(min_length=1, max_length=200_000)
    filename: str | None = Field(default=None, max_length=200)
    pages: int | None = Field(default=None, ge=1, le=20)


class OcrValue(BaseModel):
    """One extracted parameter.

    `value` is None when the parameter was not found — a missing value is never
    turned into zero. `suspicious` marks a value the farmer should double-check
    (outside a plausible agricultural range, conflicting duplicates, or a digit
    repaired from an obvious OCR confusion).
    """

    value: float | None = None
    raw_value: str | None = None
    unit: str | None = None
    detected: bool = False
    confidence: str = Field(default="none", pattern="^(high|medium|low|none)$")
    suspicious: bool = False
    converted: bool = False
    original_unit: str | None = None
    note: str | None = None
    line: str | None = None


class SoilTypeGuess(BaseModel):
    value: str | None = None
    keyword: str | None = None
    confidence: str = "none"


class OcrParseResponse(BaseModel):
    fields: dict[str, OcrValue]
    soil_type: SoilTypeGuess
    warnings: list[str] = Field(default_factory=list)
    text_length: int = 0
    pages: int | None = None
    engine: str = "tesseract.js"
