import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.contracts import Period, change
from app.models.schema import metadata, tables
from sqlalchemy import create_engine


def test_health():
    assert TestClient(app).get("/health").json() == {"status": "ok"}


def test_period():
    with pytest.raises(ValueError):
        Period(client_id="x", month="2025-13")


def test_change():
    assert change(330, 200) == 65
    assert change(1, 0) is None


def test_schema():
    metadata.create_all(create_engine("sqlite://"))
    assert len(tables) == 16
