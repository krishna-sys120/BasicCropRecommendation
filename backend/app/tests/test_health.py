def test_health_reports_database_and_crops(client):
    response = client.get("/api/health")
    assert response.status_code == 200

    body = response.json()
    assert body["status"] == "ok"
    assert body["database"] == "ok"
    assert body["crops_available"] == 15
    assert body["version"]


def test_root_metadata(client):
    response = client.get("/")
    assert response.status_code == 200
    assert response.json()["health"] == "/api/health"


def test_crop_catalog_lists_ranges(client):
    response = client.get("/api/crops")
    assert response.status_code == 200

    crops = response.json()
    assert len(crops) == 15
    rice = next(crop for crop in crops if crop["name"] == "Rice")
    assert rice["ranges"]["rainfall"]["unit"] == "mm"
    assert rice["ranges"]["rainfall"]["high"] == 2500
    assert "Clay" in rice["soil_types"]
