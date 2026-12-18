from fastapi import APIRouter, File, HTTPException, UploadFile

from app.schemas.soil_report_extraction import SoilReportExtraction
from app.services.report_extraction import (
    EncryptedPdfError,
    InvalidPdfError,
    extract_soil_values,
)

router = APIRouter(prefix="/soil-reports", tags=["soil-reports"])

MAX_UPLOAD_BYTES = 10 * 1024 * 1024


@router.post("/extract", response_model=SoilReportExtraction)
async def extract_soil_report(file: UploadFile = File(...)):
    """Read soil values from the text layer of a PDF report. No OCR is used."""
    filename = (file.filename or "").lower()
    content_type = (file.content_type or "").lower()
    if content_type != "application/pdf" and not filename.endswith(".pdf"):
        raise HTTPException(
            status_code=415,
            detail="Only PDF files can be read. Images are not read because OCR is not used.",
        )

    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="The file is larger than 10 MB.")
    if not data:
        raise HTTPException(status_code=422, detail="The file is empty.")

    try:
        return extract_soil_values(data)
    except (EncryptedPdfError, InvalidPdfError) as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
