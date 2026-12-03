"""Free weather lookup through Open-Meteo (no API key, no paid plan).

The backend proxies the request so the browser makes one same-origin call and
the provider's name, timezone and observation time travel with the data. When
the provider cannot be reached the caller gets an explicit error instead of a
made-up forecast.
"""

import time
from datetime import datetime, timezone

import httpx

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
CACHE_SECONDS = 15 * 60

_cache: dict[str, tuple[float, dict]] = {}

WEATHER_CODES = {
    0: "clear",
    1: "mainlyClear",
    2: "partlyCloudy",
    3: "overcast",
    45: "fog",
    48: "fog",
    51: "drizzle",
    53: "drizzle",
    55: "drizzle",
    61: "rain",
    63: "rain",
    65: "heavyRain",
    66: "rain",
    67: "rain",
    71: "snow",
    73: "snow",
    75: "snow",
    77: "snow",
    80: "showers",
    81: "showers",
    82: "heavyRain",
    85: "snow",
    86: "snow",
    95: "thunderstorm",
    96: "thunderstorm",
    99: "thunderstorm",
}


class WeatherError(Exception):
    def __init__(self, code: str, status_code: int = 502):
        super().__init__(code)
        self.code = code
        self.status_code = status_code


def _condition(code: int | None) -> str:
    if code is None:
        return "unknown"
    return WEATHER_CODES.get(int(code), "unknown")


def _geocode(district: str | None, state: str | None) -> dict:
    query = ", ".join(part for part in (district, state) if part) or ""
    if not query:
        raise WeatherError("locationRequired", 400)

    with httpx.Client(timeout=12) as client:
        response = client.get(
            GEOCODE_URL,
            params={"name": district or state, "count": 5, "language": "en", "format": "json"},
        )
    if response.status_code >= 500:
        raise WeatherError("upstreamUnavailable")
    payload = response.json() if response.status_code == 200 else {}
    results = payload.get("results") or []
    if not results:
        raise WeatherError("locationNotFound", 404)

    country_matches = [item for item in results if item.get("country_code") == "IN"]
    chosen = country_matches[0] if country_matches else results[0]
    return {
        "name": chosen.get("name") or district or state,
        "state": chosen.get("admin1"),
        "district": chosen.get("admin2") or chosen.get("name"),
        "latitude": chosen.get("latitude"),
        "longitude": chosen.get("longitude"),
        "timezone": chosen.get("timezone"),
        "country": chosen.get("country"),
        "query": query,
    }


def get_weather(district: str | None, state: str | None) -> dict:
    key = f"{(district or '').strip().lower()}|{(state or '').strip().lower()}"
    cached = _cache.get(key)
    if cached and time.time() - cached[0] < CACHE_SECONDS:
        return cached[1]

    location = _geocode(district, state)
    if location["latitude"] is None or location["longitude"] is None:
        raise WeatherError("locationNotFound", 404)

    with httpx.Client(timeout=12) as client:
        response = client.get(
            FORECAST_URL,
            params={
                "latitude": location["latitude"],
                "longitude": location["longitude"],
                "current": "temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m",
                "daily": "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum",
                "timezone": "auto",
                "forecast_days": 7,
            },
        )
    if response.status_code != 200:
        raise WeatherError("upstreamUnavailable")
    payload = response.json()

    current = payload.get("current") or {}
    daily = payload.get("daily") or {}
    days = []
    for index, day in enumerate(daily.get("time") or []):
        days.append(
            {
                "date": day,
                "code": _condition((daily.get("weather_code") or [None])[index]),
                "max": (daily.get("temperature_2m_max") or [None])[index],
                "min": (daily.get("temperature_2m_min") or [None])[index],
                "rain": (daily.get("precipitation_sum") or [None])[index],
            }
        )

    result = {
        "location": location,
        "current": {
            "time": current.get("time"),
            "temperature": current.get("temperature_2m"),
            "humidity": current.get("relative_humidity_2m"),
            "rain": current.get("precipitation"),
            "wind": current.get("wind_speed_10m"),
            "code": _condition(current.get("weather_code")),
        },
        "daily": days,
        "units": {
            "temperature": "°C",
            "humidity": "%",
            "rain": "mm",
            "wind": "km/h",
        },
        "source": "Open-Meteo",
        "source_url": "https://open-meteo.com",
        "fetched_at": datetime.now(timezone.utc).isoformat(),
    }
    _cache[key] = (time.time(), result)
    return result
