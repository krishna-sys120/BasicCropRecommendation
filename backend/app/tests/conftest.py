import os

# Must be set before app.database is imported so tests never touch cropsense.db.
os.environ["DATABASE_URL"] = "sqlite://"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app


@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def rice_payload():
    """Humid, high-rainfall, slightly acidic clay loam: rice country."""
    return {
        "soil_type": "Clay",
        "soil_condition": "Well drained",
        "nitrogen": 100,
        "phosphorus": 50,
        "potassium": 50,
        "ph": 6.5,
        "temperature": 28,
        "humidity": 80,
        "rainfall": 1400,
        "district": "Thanjavur",
        "state": "Tamil Nadu",
    }


@pytest.fixture()
def dry_payload():
    """Hot, dry, alkaline sandy soil: millet country."""
    return {
        "soil_type": "Sandy",
        "soil_condition": "Dry",
        "nitrogen": 45,
        "phosphorus": 22,
        "potassium": 22,
        "ph": 7.5,
        "temperature": 30,
        "humidity": 45,
        "rainfall": 400,
        "district": "Jodhpur",
        "state": "Rajasthan",
    }
