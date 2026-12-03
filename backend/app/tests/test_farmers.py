def test_create_and_list_farmers(client):
    response = client.post(
        "/api/farmers",
        json={"name": "Anita Patil", "district": "Pune", "state": "Maharashtra"},
    )
    assert response.status_code == 201
    assert response.json()["id"]

    listed = client.get("/api/farmers").json()
    assert [farmer["name"] for farmer in listed] == ["Anita Patil"]


def test_farmer_name_is_validated(client):
    response = client.post("/api/farmers", json={"name": "A"})
    assert response.status_code == 422


def test_invalid_phone_is_rejected(client):
    response = client.post(
        "/api/farmers", json={"name": "Test Farmer", "phone": "call-me"}
    )
    assert response.status_code == 422


def test_missing_farmer_returns_404(client):
    response = client.get("/api/farmers/99999")
    assert response.status_code == 404
