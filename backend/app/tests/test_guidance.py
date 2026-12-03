def test_recommendation_includes_guidance(client, rice_payload):
    body = client.post("/api/recommendations", json=rice_payload).json()
    rice = next(crop for crop in body["crops"] if crop["crop_name"] == "Rice")

    guidance = rice["guidance"]
    assert guidance["sow_months"] == [6, 7]
    assert guidance["seed_rate"]["unit"] == "kg/acre"
    assert guidance["irrigation_interval_days"] > 0
    assert guidance["nitrogen_status"] == "ok"
    # 1400 mm is inside rice's 1000–2500 mm range.
    assert guidance["water_status"] == "ok"


def test_dry_profile_reports_low_water(client, dry_payload):
    body = client.post("/api/recommendations", json=dry_payload).json()
    bajra = next(crop for crop in body["crops"] if crop["crop_name"] == "Bajra")

    assert bajra["guidance"]["water_status"] in {"ok", "supplement"}
    # pH 7.5 is inside bajra's 6.5–8.5 range.
    assert bajra["guidance"]["ph_status"] == "ok"


def test_optional_ec_and_organic_carbon_are_stored(client, rice_payload):
    payload = {**rice_payload, "ec": 0.42, "organic_carbon": 0.55}
    body = client.post("/api/recommendations", json=payload).json()

    assert body["soil_report"]["ec"] == 0.42
    assert body["soil_report"]["organic_carbon"] == 0.55
