from datetime import date, timedelta


def _row(crop, market, state, district, days_ago, low, high, modal):
    return {
        "crop_name": crop,
        "commodity_name": crop,
        "market_name": market,
        "location": district,
        "district": district,
        "state": state,
        "price_per_quintal": modal,
        "min_price": low,
        "max_price": high,
        "modal_price": modal,
        "price_date": (date.today() - timedelta(days=days_ago)).isoformat(),
        "source": "Kaggle daily commodity prices (India)",
        "source_url": "https://www.kaggle.com/datasets/khandelwalmanas/daily-commodity-prices-india",
    }


def _seed(client):
    rows = [
        _row("Maize", "Davangere APMC", "Karnataka", "Davangere", 1, 2100, 2300, 2200),
        _row("Maize", "Davangere APMC", "Karnataka", "Davangere", 8, 2000, 2250, 2150),
        _row("Maize", "Hubli APMC", "Karnataka", "Dharwad", 1, 2050, 2280, 2180),
        _row("Maize", "Indore Mandi", "Madhya Pradesh", "Indore", 1, 1900, 2100, 2000),
        _row("Rice", "Thanjavur Market", "Tamil Nadu", "Thanjavur", 2, 2300, 2500, 2400),
    ]
    for row in rows:
        assert client.post("/api/market-prices", json=row).status_code == 201


def test_state_and_district_filter(client):
    _seed(client)

    state_rows = client.get("/api/market-prices?state=Karnataka").json()["items"]
    assert {row["state"] for row in state_rows} == {"Karnataka"}

    district_rows = client.get(
        "/api/market-prices?state=Karnataka&district=Dharwad"
    ).json()["items"]
    assert {row["district"] for row in district_rows} == {"Dharwad"}


def test_compare_returns_min_max_modal_and_markets(client):
    _seed(client)

    body = client.get(
        "/api/market-prices/compare?crops=Maize,Rice&state=Karnataka"
    ).json()

    maize = next(crop for crop in body["crops"] if crop["crop_name"] == "Maize")
    assert maize["latest_date"] is not None
    assert maize["market_count"] == 2
    assert maize["min_price"] == 2050
    assert maize["max_price"] == 2300
    # Rice has no Karnataka record: it is reported missing, not invented.
    assert "Rice" in body["missing_crops"]
    assert body["dataset_latest_date"] is not None


def test_trends_are_grouped_by_date(client):
    _seed(client)

    body = client.get("/api/market-prices/trends?crop=Maize&months=6").json()
    assert body["crop_name"] == "Maize"
    assert len(body["points"]) == 2
    assert all(point["modal_price"] is not None for point in body["points"])
    assert body["points"][0]["markets"] >= 1


def test_locations_and_coverage(client):
    _seed(client)

    locations = client.get("/api/market-prices/locations").json()
    states = {entry["state"] for entry in locations["states"]}
    assert {"Karnataka", "Tamil Nadu"} <= states

    coverage = client.get("/api/market-prices/coverage").json()
    assert coverage["records"] == 5
    assert coverage["historical"] is True
    assert coverage["latest_date"] is not None


def test_unknown_crop_filter_is_rejected(client):
    response = client.get("/api/market-prices?crops=Cocoa")
    assert response.status_code == 422


def test_min_greater_than_max_is_rejected(client):
    row = _row("Maize", "Test Mandi", "Karnataka", "Kolar", 1, 3000, 2000, 2500)
    assert client.post("/api/market-prices", json=row).status_code == 422
