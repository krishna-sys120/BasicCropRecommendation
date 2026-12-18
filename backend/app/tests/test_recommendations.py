from datetime import date

from sqlalchemy import select

from app.models import CropRecommendation, MarketPrice, RecommendedCrop, SoilReport


def test_create_recommendation_returns_ranked_crops(client, rice_payload):
    response = client.post("/api/recommendations", json=rice_payload)
    assert response.status_code == 201

    body = response.json()
    assert body["engine_version"] == "rules-1.0"
    assert body["disclaimer"]
    assert body["soil_report"]["district"] == "Thanjavur"
    assert len(body["crops"]) == 5

    ranks = [crop["rank"] for crop in body["crops"]]
    scores = [crop["score"] for crop in body["crops"]]
    assert ranks == [1, 2, 3, 4, 5]
    assert scores == sorted(scores, reverse=True)
    assert body["crops"][0]["crop_name"] == "Rice"

    top = body["crops"][0]
    assert len(top["factors"]) == 8
    assert top["reasons"] and isinstance(top["reasons"], list)
    assert all(
        factor["status"] in {"match", "partial", "mismatch"} for factor in top["factors"]
    )


def test_recommendation_shows_latest_market_price(client, db, rice_payload):
    db.add(
        MarketPrice(
            crop_name="Rice",
            market_name="Thanjavur APMC",
            district="Thanjavur",
            state="Tamil Nadu",
            price_per_quintal=2200,
            min_price=2000,
            max_price=2400,
            modal_price=2200,
            currency="INR",
            price_date=date(2025, 1, 1),
            source="Test mandi source",
        )
    )
    db.commit()

    body = client.post("/api/recommendations", json=rice_payload).json()
    rice = next(crop for crop in body["crops"] if crop["crop_name"] == "Rice")
    other = next(crop for crop in body["crops"] if crop["crop_name"] != "Rice")

    assert rice["market_price"]["market_name"] == "Thanjavur APMC"
    assert rice["market_price"]["price_per_quintal"] == 2200
    assert rice["market_price"]["district"] == "Thanjavur"
    assert other["market_price"] is None


def test_recommendation_is_persisted(client, db, rice_payload):
    created = client.post("/api/recommendations", json=rice_payload).json()

    soil_reports = db.scalars(select(SoilReport)).all()
    recommendations = db.scalars(select(CropRecommendation)).all()
    crops = db.scalars(select(RecommendedCrop)).all()

    assert len(soil_reports) == 1
    assert len(recommendations) == 1
    assert len(crops) == 5
    assert recommendations[0].soil_report_id == soil_reports[0].id
    assert created["id"] == recommendations[0].id


def test_get_recommendation_by_id(client, rice_payload):
    created = client.post("/api/recommendations", json=rice_payload).json()

    response = client.get(f"/api/recommendations/{created['id']}")
    assert response.status_code == 200

    body = response.json()
    assert body["id"] == created["id"]
    assert body["crops"][0]["crop_name"] == created["crops"][0]["crop_name"]


def test_get_missing_recommendation_returns_404(client):
    response = client.get("/api/recommendations/9999")
    assert response.status_code == 404
    assert "9999" in response.json()["detail"]


def test_list_recommendations_returns_summaries(client, rice_payload, dry_payload):
    client.post("/api/recommendations", json=rice_payload)
    client.post("/api/recommendations", json=dry_payload)

    response = client.get("/api/recommendations")
    assert response.status_code == 200

    items = response.json()
    assert len(items) == 2
    assert items[0]["crop_count"] == 5
    assert items[0]["top_crop"] in {"Rice", "Bajra"}
    assert set(items[0]) >= {
        "id",
        "created_at",
        "district",
        "soil_type",
        "top_crop",
        "top_score",
        "crop_count",
    }


def test_dry_payload_ranks_bajra_first(client, dry_payload):
    body = client.post("/api/recommendations", json=dry_payload).json()
    assert body["crops"][0]["crop_name"] == "Bajra"


def test_inline_farmer_is_created(client, rice_payload):
    payload = {
        **rice_payload,
        "farmer": {
            "name": "Lakshmi Devi",
            "district": "Thanjavur",
            "state": "Tamil Nadu",
            "phone": "+91 98765 43210",
        },
    }
    body = client.post("/api/recommendations", json=payload).json()
    assert body["farmer"]["name"] == "Lakshmi Devi"

    farmers = client.get("/api/farmers").json()
    assert len(farmers) == 1
    assert farmers[0]["phone"] == "+91 98765 43210"


def test_existing_farmer_can_be_reused(client, rice_payload):
    farmer = client.post(
        "/api/farmers",
        json={"name": "Ravi Kumar", "district": "Nashik", "state": "Maharashtra"},
    ).json()

    body = client.post(
        "/api/recommendations", json={**rice_payload, "farmer_id": farmer["id"]}
    ).json()
    assert body["farmer"]["id"] == farmer["id"]

    fetched = client.get(f"/api/farmers/{farmer['id']}")
    assert fetched.status_code == 200
    assert fetched.json()["name"] == "Ravi Kumar"


def test_unknown_farmer_returns_404(client, rice_payload):
    response = client.post(
        "/api/recommendations", json={**rice_payload, "farmer_id": 4242}
    )
    assert response.status_code == 404
    assert "4242" in response.json()["detail"]


def test_farmer_and_farmer_id_together_is_rejected(client, rice_payload):
    response = client.post(
        "/api/recommendations",
        json={**rice_payload, "farmer_id": 1, "farmer": {"name": "Both"}},
    )
    assert response.status_code == 422


def test_missing_values_are_rejected(client, rice_payload):
    payload = dict(rice_payload)
    payload.pop("nitrogen")

    response = client.post("/api/recommendations", json=payload)
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert any(field["loc"][-1] == "nitrogen" for field in detail)


def test_out_of_range_values_are_rejected(client, rice_payload):
    for field, value in (("ph", 15), ("humidity", 130), ("rainfall", -1)):
        response = client.post(
            "/api/recommendations", json={**rice_payload, field: value}
        )
        assert response.status_code == 422, field


def test_unknown_soil_type_is_rejected(client, rice_payload):
    response = client.post(
        "/api/recommendations", json={**rice_payload, "soil_type": "Moon dust"}
    )
    assert response.status_code == 422
    assert "Unknown soil type" in str(response.json()["detail"])
