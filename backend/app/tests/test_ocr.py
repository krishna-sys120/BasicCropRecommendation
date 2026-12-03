SAMPLE_REPORT = """
GOVERNMENT SOIL TESTING LABORATORY
Soil Health Card
Farmer: Ramesh  Village: Kolar  District: Kolar
Soil type: Red loam
Available Nitrogen (N) : 240 kg/ha
Available Phosphorus (P2O5) : 22.5 kg/ha
Available Potassium (K2O) : 145 kg/ha
Soil pH : 6.8
Electrical Conductivity (EC) : 0.42 dS/m
Organic Carbon : 0.55 %
"""


def test_extracts_npk_ph_ec_and_carbon(client):
    response = client.post("/api/ocr/parse", json={"text": SAMPLE_REPORT, "pages": 1})
    assert response.status_code == 200

    body = response.json()
    fields = body["fields"]
    assert fields["nitrogen"]["value"] == 240
    assert fields["nitrogen"]["unit"] == "kg/ha"
    assert fields["phosphorus"]["value"] == 22.5
    assert fields["potassium"]["value"] == 145
    assert fields["ph"]["value"] == 6.8
    assert fields["ec"]["value"] == 0.42
    assert fields["organic_carbon"]["value"] == 0.55
    assert body["soil_type"]["value"] == "Red loam"


def test_missing_values_stay_missing_not_zero(client):
    body = client.post(
        "/api/ocr/parse",
        json={"text": "Soil Health Card. Sample collected on 12/05/2024. Report attached."},
    ).json()

    assert body["fields"]["nitrogen"]["detected"] is False
    assert body["fields"]["nitrogen"]["value"] is None
    assert "noValues" in body["warnings"]


def test_ppm_is_converted_and_flagged(client):
    body = client.post(
        "/api/ocr/parse",
        json={"text": "Available Phosphorus 10 ppm\nAvailable Nitrogen 50 ppm"},
    ).json()

    phosphorus = body["fields"]["phosphorus"]
    assert phosphorus["value"] == 22.4
    assert phosphorus["unit"] == "kg/ha"
    assert phosphorus["converted"] is True
    assert phosphorus["original_unit"] == "ppm"


def test_implausible_value_is_marked_suspicious(client):
    body = client.post(
        "/api/ocr/parse",
        json={"text": "Available Nitrogen (N) 980 kg/ha\nSoil pH 6.5"},
    ).json()

    assert body["fields"]["nitrogen"]["value"] == 980
    assert body["fields"]["nitrogen"]["suspicious"] is True
    assert "suspiciousValues" in body["warnings"]


def test_ocr_confused_digits_are_repaired_and_flagged(client):
    body = client.post("/api/ocr/parse", json={"text": "Soil pH : 6.O"}).json()

    ph = body["fields"]["ph"]
    assert ph["value"] == 6.0
    assert ph["suspicious"] is True


def test_text_before_label_is_used_as_fallback(client):
    body = client.post("/api/ocr/parse", json={"text": "6.9 Soil pH"}).json()
    assert body["fields"]["ph"]["value"] == 6.9


def test_formula_read_as_letters_does_not_become_the_value(client):
    """OCR often reads P2O5 / K2O as P205 / K20; those digits are not the result."""
    text = (
        "Available Phosphorus (P205) : 22.5 kg/ha\n"
        "Available Potassium (K20) : 145 kg/ha"
    )
    response = client.post("/api/ocr/parse", json={"text": text, "pages": 1})
    assert response.status_code == 200
    fields = response.json()["fields"]
    assert fields["phosphorus"]["value"] == 22.5
    assert fields["potassium"]["value"] == 145
