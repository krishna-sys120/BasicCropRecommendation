from fastapi import APIRouter, HTTPException, Query

from app.services.weather import WeatherError, get_weather

router = APIRouter(prefix="/weather", tags=["weather"])


@router.get("")
def weather(
    district: str | None = Query(default=None, max_length=120),
    state: str | None = Query(default=None, max_length=120),
):
    """Free current conditions and a seven-day outlook for a district.

    Data comes from Open-Meteo (no key, no paid tier). Failures are reported,
    never replaced with invented weather.
    """
    try:
        return get_weather(district, state)
    except WeatherError as error:
        raise HTTPException(
            status_code=error.status_code,
            detail={"code": error.code, "source": "open-meteo"},
        ) from error
