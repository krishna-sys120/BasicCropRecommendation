"""FastAPI application entry point.

Run from backend/:  uvicorn app.main:app --reload
Interactive docs:   http://127.0.0.1:8000/docs
"""

from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import __version__
from app.config import CORS_ORIGINS, DATABASE_URL
from app.data.crops import CROP_RULES
from app.database import init_db
from app.routes import crops, farmers, health, market_prices, ocr, recommendations, weather


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="CropSense API",
    version=__version__,
    description=(
        "CropSense — Smart Farming. Better Decisions. Transparent, rule-based crop "
        "recommendations from soil test and climate values. Scores describe fit "
        "with documented crop requirements; they are not machine-learning accuracy "
        "or a yield guarantee."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

api = APIRouter(prefix="/api")
api.include_router(health.router)
api.include_router(crops.router)
api.include_router(farmers.router)
api.include_router(recommendations.router)
api.include_router(market_prices.router)
api.include_router(ocr.router)
api.include_router(weather.router)
app.include_router(api)


@app.get("/", tags=["meta"])
def root():
    return {
        "name": "CropSense API",
        "version": __version__,
        "docs": "/docs",
        "health": "/api/health",
        "crops": len(CROP_RULES),
        "database": DATABASE_URL.split("///")[0],
    }
