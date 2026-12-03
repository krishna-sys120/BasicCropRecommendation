from fastapi import APIRouter

from app.schemas.ocr import OcrParseRequest, OcrParseResponse
from app.services.ocr import parse_report_text

router = APIRouter(prefix="/ocr", tags=["ocr"])


@router.post("/parse", response_model=OcrParseResponse)
def parse_ocr_text(payload: OcrParseRequest):
    """Turn browser-side OCR text into verifiable soil parameters.

    The OCR engine (Tesseract.js) runs on the farmer's device; this endpoint
    only structures the recognised text, so no image ever leaves the phone.
    Missing values stay missing — they are never filled with zero.
    """
    return parse_report_text(payload.text, payload.pages)
