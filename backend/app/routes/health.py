from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app import __version__
from app.data.crops import CROP_RULES
from app.database import get_db

router = APIRouter(tags=["health"])


@router.get("/health", summary="Service and database health")
def health(db: Session = Depends(get_db)):
    database = "ok"
    try:
        db.execute(text("SELECT 1"))
    except Exception:  # pragma: no cover - only when the database is unavailable
        database = "error"

    payload = {
        "status": "ok" if database == "ok" else "degraded",
        "database": database,
        "version": __version__,
        "crops_available": len(CROP_RULES),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    return JSONResponse(status_code=200 if database == "ok" else 503, content=payload)
