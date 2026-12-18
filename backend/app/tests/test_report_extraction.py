from pathlib import Path

from app.services.report_extraction import convert_acre_values, parse_soil_values


def make_pdf(lines: list[str]) -> bytes:
    """Build a small one-page PDF with a real text layer."""

    def escape(text: str) -> str:
        return text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")

    content = (
        "BT /F1 12 Tf 72 720 Td "
        + " ".join(f"({escape(line)}) Tj 0 -16 Td" for line in lines)
        + " ET"
    )
    objects = [
        "<< /Type /Catalog /Pages 2 0 R >>",
        "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
        "/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        f"<< /Length {len(content)} >>\nstream\n{content}\nendstream",
    ]
    out = bytearray(b"%PDF-1.4\n")
    offsets = []
    for number, body in enumerate(objects, start=1):
        offsets.append(len(out))
        out += f"{number} 0 obj\n{body}\nendobj\n".encode("latin-1")
    xref_pos = len(out)
    out += f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("latin-1")
    for offset in offsets:
        out += f"{offset:010d} 00000 n \n".encode("latin-1")
    out += (
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
        f"startxref\n{xref_pos}\n%%EOF\n"
    ).encode("latin-1")
    return bytes(out)


def test_parse_label_value_lines():
    text = """
    Soil Health Card - Sample
    Available Nitrogen (N) : 240 kg/ha
    Available Phosphorus (P) : 35 kg/ha
    Available Potassium (K) : 190 kg/ha
    Soil pH (1:2.5) : 6.8
    Temperature: 28 C
    Relative Humidity: 75 %
    Annual Rainfall: 1,100 mm
    """
    values = parse_soil_values(text)
    assert values == {
        "nitrogen": 240.0,
        "phosphorus": 35.0,
        "potassium": 190.0,
        "ph": 6.8,
        "temperature": 28.0,
        "humidity": 75.0,
        "rainfall": 1100.0,
    }


def test_parse_table_row():
    text = "N P K pH\n240 35 190 6.8\n"
    assert parse_soil_values(text) == {
        "nitrogen": 240.0,
        "phosphorus": 35.0,
        "potassium": 190.0,
        "ph": 6.8,
    }


def test_missing_and_out_of_range_values_are_skipped():
    text = "Nitrogen: 450 kg/ha\npH: 6.5\n"
    assert parse_soil_values(text) == {"ph": 6.5}


def test_extract_endpoint_reads_pdf(client):
    pdf = make_pdf(
        [
            "Available Nitrogen (N) : 240 kg/ha",
            "Available Phosphorus (P) : 35 kg/ha",
            "Available Potassium (K) : 190 kg/ha",
            "pH : 6.8",
        ]
    )
    response = client.post(
        "/api/soil-reports/extract",
        files={"file": ("soil-report.pdf", pdf, "application/pdf")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["values"] == {
        "nitrogen": 240.0,
        "phosphorus": 35.0,
        "potassium": 190.0,
        "ph": 6.8,
    }
    assert body["has_text"] is True
    assert "temperature" in body["missing"]


def test_extract_endpoint_reads_district_and_state(client):
    pdf = make_pdf(
        [
            "Soil Health Card",
            "Farmer: Test Farmer",
            "District : Nashik",
            "State: Maharashtra",
            "Available Nitrogen (N) : 240 kg/ha",
            "Soil pH : 6.8",
        ]
    )
    response = client.post(
        "/api/soil-reports/extract",
        files={"file": ("soil-report.pdf", pdf, "application/pdf")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["district"] == "Nashik"
    assert body["state"] == "Maharashtra"


def test_place_formats_from_common_cards():
    from app.services.report_extraction import _place_name

    assert _place_name("District Name : Nashik\nState Name : Maharashtra", "district") == "Nashik"
    assert _place_name("District Name : Nashik\nState Name : Maharashtra", "state") == "Maharashtra"
    assert _place_name("District\nNashik\nState\nMaharashtra", "district") == "Nashik"
    assert _place_name("District\nNashik\nState\nMaharashtra", "state") == "Maharashtra"
    assert (
        _place_name("District : NASHIK   State : MAHARASHTRA", "district") == "Nashik"
    )
    assert _place_name("District : NASHIK   State : MAHARASHTRA", "state") == "Maharashtra"
    assert _place_name("District: Nashik, Maharashtra", "district") == "Nashik"
    assert _place_name("District  Nashik", "district") == "Nashik"
    assert _place_name("The district is in the north.", "district") is None
    assert _place_name("District Name\nState", "district") is None


def test_extract_endpoint_reads_state_and_district_from_header_table(client):
    pdf = make_pdf(
        [
            "Page 1 CropSense - Single Farm Test Record One-location crop recommendation"
            " input sheet | Faculty demonstration STATE   DISTRICT   TEST FARM LOCATION",
            "Karnataka   Mandya   Agricultural land in Mandya district",
            "Nitrogen (N)   90   kg/ha*",
            "Phosphorus (P)   42   kg/ha*",
            "Potassium (K)   43   kg/ha*",
            "Temperature   27.5   C",
            "Relative humidity   80.0   %",
            "Soil pH   6.5   pH scale",
            "Rainfall   120.0   mm",
        ]
    )
    response = client.post(
        "/api/soil-reports/extract",
        files={"file": ("soil-report.pdf", pdf, "application/pdf")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["state"] == "Karnataka"
    assert body["district"] == "Mandya"
    assert body["values"] == {
        "nitrogen": 90.0,
        "phosphorus": 42.0,
        "potassium": 43.0,
        "ph": 6.5,
        "temperature": 27.5,
        "humidity": 80.0,
        "rainfall": 120.0,
    }


def test_extract_endpoint_reads_state_and_district_on_separate_lines(client):
    # Same line layout as the CropSense single-farm record: each header cell
    # and each value sits on its own line.
    pdf = make_pdf(
        [
            "STATE",
            "DISTRICT",
            "TEST FARM LOCATION",
            "Karnataka",
            "Mandya",
            "Sample farm plot",
        ]
    )
    response = client.post(
        "/api/soil-reports/extract",
        files={"file": ("soil-report.pdf", pdf, "application/pdf")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["state"] == "Karnataka"
    assert body["district"] == "Mandya"


def test_extract_endpoint_reads_place_table_fixture(client):
    fixture = Path(__file__).parent / "fixtures" / "sample_soil_report_place_table.pdf"
    response = client.post(
        "/api/soil-reports/extract",
        files={"file": (fixture.name, fixture.read_bytes(), "application/pdf")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["state"] == "Karnataka"
    assert body["district"] == "Mandya"
    assert body["values"] == {
        "nitrogen": 90.0,
        "phosphorus": 42.0,
        "potassium": 43.0,
        "ph": 6.5,
        "temperature": 27.5,
        "humidity": 80.0,
        "rainfall": 120.0,
    }
    assert body["missing"] == []


def test_places_from_flattened_text():
    from app.services.report_extraction import _places_from_text

    text = (
        "Page 1 CropSense - Single Farm Test Record STATE   DISTRICT   TEST FARM LOCATION "
        "Karnataka   Mandya   Agricultural land in Mandya district Farm and soil scenario "
        "A hypothetical irrigated agricultural plot in Mandya district, Karnataka, in the "
        "Cauvery basin. 1. Choose Karnataka as the state and Mandya as the district in "
        "the CropSense interface."
    )
    assert _places_from_text(text) == {"district": "Mandya", "state": "Karnataka"}


def test_extract_endpoint_reads_soil_type(client):
    pdf = make_pdf(
        [
            "Soil Health Card",
            "Soil Type : Clay",
            "Available Nitrogen (N) : 240 kg/ha",
        ]
    )
    response = client.post(
        "/api/soil-reports/extract",
        files={"file": ("soil-report.pdf", pdf, "application/pdf")},
    )
    assert response.status_code == 200
    assert response.json()["soil_type"] == "Clay"


def test_soil_type_needs_one_clear_match():
    from app.services.report_extraction import _soil_type

    assert _soil_type("Soil Type : Laterite Soil") == "Laterite"
    assert _soil_type("Soil Type : Black cotton soil") == "Black cotton"
    assert _soil_type("Soil texture Sandy Clay Loam") is None
    assert _soil_type("No soil type in this report") is None


def test_extract_endpoint_reads_soil_type_and_condition(client):
    pdf = make_pdf(
        [
            "Soil Health Card",
            "Soil Type : Clay",
            "Soil Condition : Well drained",
            "Available Nitrogen (N) : 240 kg/ha",
        ]
    )
    response = client.post(
        "/api/soil-reports/extract",
        files={"file": ("soil-report.pdf", pdf, "application/pdf")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["soil_type"] == "Clay"
    assert body["soil_condition"] == "Well drained"


def test_soil_condition_reads_common_terms():
    from app.services.report_extraction import _soil_condition

    assert _soil_condition("Soil condition : Well drained") == "Well drained"
    assert _soil_condition("Drainage: moderately well drained") == "Moderately drained"
    assert _soil_condition("Soil condition\nPoorly drained") == "Poorly drained"
    assert _soil_condition("Soil condition : waterlogged") == "Waterlogged"
    assert _soil_condition("Soil condition : Dry") == "Dry"
    assert _soil_condition("No condition in this report") is None
    assert _soil_condition("Soil condition : unknown") is None


def test_soil_condition_ignores_conditions_in_prose():
    from app.services.report_extraction import _soil_condition

    assert _soil_condition("Soil conditions are well drained in this area.") is None
    assert _soil_condition("These conditions suit well drained crops.") is None
    assert _soil_condition("Field conditions: dry weather") is None


def test_extract_endpoint_rejects_image(client):
    response = client.post(
        "/api/soil-reports/extract",
        files={"file": ("report.png", b"not a pdf", "image/png")},
    )
    assert response.status_code == 415


def test_parse_token_per_line_table():
    """Karnataka Horticulture report: one header label and one value per line."""
    text = """S.
No.
Plot
No
pH
EC
OC
%
N
kg/ha
P
kg/ha
K
kg/ha
Ca
ppm
Mg
ppm
S
ppm
Cu
ppm
Zn
ppm
Mn
ppm
Fe
ppm
B
ppm
Pb
ppm
Cd
ppm
Cr
ppm
Ni
ppm
1.
lake
soil
7.81
0.40
0.70
291.31
22.47
368.21
775.51
144.89
28.31
1.62
8.50
3.04
7.77
0.46
0.58
0.20
ND
ND
"""
    assert parse_soil_values(text) == {
        "nitrogen": 291.31,
        "phosphorus": 22.47,
        "potassium": 368.21,
        "ph": 7.81,
    }


def test_parse_lab_report_tables_and_ignore_water_section():
    """Soil tables are read first; values from the water report are ignored."""
    text = """SOILTESTREPORTFORAvailableN,P&K
Placesof Nitrogen(N) Phosphorous(P) Pottassium(K)
Sample Kg/acre Kg/acre Kg/acre
900/7,8,912/1,6
102.9 5.7 134.0
Placesof Samples PH ECdsm-1 Organic Carbon % Lime status Texture
900/7,8,912/1,6
7.5 0.56 0.737 Moderate BlackSand
Irrigation water parameter stobe analyzed as below
# parameters Concentrationwellwater
1 PH 7.2
9 Potassium(K)m.eq/lit 0.053
"""
    assert parse_soil_values(text) == {
        "nitrogen": 102.9,
        "phosphorus": 5.7,
        "potassium": 134.0,
        "ph": 7.5,
    }


def test_extract_endpoint_converts_acre_values(client):
    pdf = make_pdf(
        [
            "Nitrogen N 53 113-180 Low",
            "Phosphorous P 3.2 4.5 - 9 Low",
            "Pottassium K 71 48 - 113 Medium",
            "pH 6.5 6.0 - 7.5 Normal",
            "Test Result (Kg/ac)",
        ]
    )
    response = client.post(
        "/api/soil-reports/extract",
        files={"file": ("soil-report.pdf", pdf, "application/pdf")},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["values"] == {
        "nitrogen": 130.97,
        "phosphorus": 7.91,
        "potassium": 175.44,
        "ph": 6.5,
    }
    assert body["converted"] == ["nitrogen", "phosphorus", "potassium"]


def test_tamil_acre_unit_is_detected():
    # The Tamil card prints "(கிலோ / ஏக்கர்)". Its font leaves some glyphs unmapped;
    # the surviving Tamil letters and the slash identify the acre unit.
    text = "(\x00ேலா / ஏ\x00க\x00)\nதைழ N 96 113-180\nம\x00 P 4 4.5 - 9\nசா\x00ப\x00 K 98 48 - 113"
    values, converted = convert_acre_values(
        {"nitrogen": 96.0, "phosphorus": 4.0, "potassium": 98.0, "ph": 8.06}, text
    )
    assert converted == ["nitrogen", "phosphorus", "potassium"]
    assert values == {
        "nitrogen": 237.22,
        "phosphorus": 9.88,
        "potassium": 242.16,
        "ph": 8.06,
    }


def test_tamil_hectare_unit_is_not_converted():
    text = "(\x00கி / ஹெக்டேர்)"
    values, converted = convert_acre_values({"nitrogen": 96.0}, text)
    assert converted == []
    assert values == {"nitrogen": 96.0}


def test_extract_endpoint_rejects_invalid_pdf(client):
    response = client.post(
        "/api/soil-reports/extract",
        files={"file": ("report.pdf", b"not a pdf", "application/pdf")},
    )
    assert response.status_code == 422
