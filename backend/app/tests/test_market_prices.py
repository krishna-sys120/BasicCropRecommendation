from datetime import date, timedelta


def _price(crop="Rice", days_ago=0, **overrides):
    payload = {
        "crop_name": crop,
        "market_name": "Thanjavur Regulated Market",
        "location": "Thanjavur",
        "state": "Tamil Nadu",
        "price_per_quintal": 2350,
        "price_date": (date.today() - timedelta(days=days_ago)).isoformat(),
        "source": "Agmarknet",
        "source_url": "https://agmarknet.gov.in",
    }
    payload.update(overrides)
    return payload


def test_record_fresh_price(client):
    response = client.post("/api/market-prices", json=_price())
    assert response.status_code == 201

    body = response.json()
    assert body["count"] == 1
    item = body["items"][0]
    assert item["crop_name"] == "Rice"
    assert item["stale"] is False
    assert item["age_days"] == 0


def test_old_price_is_marked_stale(client):
    client.post("/api/market-prices", json=_price(days_ago=30))
    items = client.get("/api/market-prices?crops=Rice").json()["items"]

    assert items[0]["stale"] is True
    assert items[0]["age_days"] == 30


def test_recommendation_attaches_latest_price(client, rice_payload):
    client.post("/api/market-prices", json=_price(days_ago=10))
    client.post("/api/market-prices", json=_price(days_ago=1, price_per_quintal=2450))

    body = client.post("/api/recommendations", json=rice_payload).json()
    rice = next(crop for crop in body["crops"] if crop["crop_name"] == "Rice")

    assert rice["market_price"]["price_per_quintal"] == 2450
    assert rice["market_price"]["source"] == "Agmarknet"
    assert rice["market_price"]["stale"] is False


def test_future_price_date_is_rejected(client):
    future = _price(price_date=(date.today() + timedelta(days=2)).isoformat())
    response = client.post("/api/market-prices", json=future)
    assert response.status_code == 422


def test_unknown_crop_price_is_rejected(client):
    response = client.post("/api/market-prices", json=_price(crop="Cocoa"))
    assert response.status_code == 422


def test_negative_price_is_rejected(client):
    response = client.post("/api/market-prices", json=_price(price_per_quintal=-5))
    assert response.status_code == 422
