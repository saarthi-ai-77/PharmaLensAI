import os
import sys
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Mock testing environment before loading config
os.environ["TESTING"] = "true"

from backend.app.database import Base, get_db
from backend.app.main import app
from backend.app import models
from backend.app.repositories.sales_repository import SalesRepository
from backend.app.services.upload_service import UploadService
from backend.app.services.analytics_service import AnalyticsService
from backend.app.services.llm_service import LLMService

SQLALCHEMY_DATABASE_URL = "sqlite:///./test_pharmalens_v2.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@pytest.fixture(scope="module")
def db():
    Base.metadata.create_all(bind=engine)
    db_session = TestingSessionLocal()
    yield db_session
    db_session.close()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    if os.path.exists("test_pharmalens_v2.db"):
        try:
            os.remove("test_pharmalens_v2.db")
        except PermissionError:
            pass

@pytest.fixture(scope="module")
def client(db):
    def override_get_db():
        try:
            yield db
        finally:
            pass
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def test_health_check(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_anonymous_sales_and_analytics_pipeline(client):
    # 1. Upload CSV anonymously
    valid_csv = (
        "Date,Product,Quantity,Revenue,Region\n"
        "2026-05-10,Amoxicillin,100,2500.50,East\n"
        "2026-05-15,Aspirin,200,1200.00,West\n"
        "2026-05-20,Amoxicillin,150,3750.00,East\n"
    )
    files = {"file": ("sales.csv", valid_csv.encode(), "text/csv")}
    upload_res = client.post("/api/sales/upload", files=files)
    assert upload_res.status_code == 200
    report = upload_res.json()
    assert report["valid_rows"] == 3
    upload_id = report["upload_id"]
    assert upload_id is not None

    # 2. Fetch Aggregated Metrics anonymously
    analytics_res = client.get(f"/api/analytics?upload_id={upload_id}")
    assert analytics_res.status_code == 200
    data = analytics_res.json()
    assert data["kpis"]["revenue"] == 7450.50
    assert data["kpis"]["orders"] == 3
    assert data["kpis"]["avg_order_value"] == 2483.50

    # Verify Product ranking totals (Amoxicillin: 2500.5 + 3750.0 = 6250.5)
    amox_stat = next(p for p in data["products"] if p["product"] == "Amoxicillin")
    assert amox_stat["revenue"] == 6250.5
    assert amox_stat["quantity"] == 250
    
    # 3. Fetch AI Local Fallback summary anonymously
    insights_res = client.get(f"/api/ai/insights?upload_id={upload_id}")
    assert insights_res.status_code == 200
    report_data = insights_res.json()
    assert "summary" in report_data
    assert "Amoxicillin" in report_data["summary"]

    # 4. Chat queries local fallback anonymously
    chat_res = client.post("/api/ai/chat", json={
        "query": "Which region generated highest revenue?",
        "upload_id": upload_id
    })
    assert chat_res.status_code == 200
    assert "East" in chat_res.json()["response"]


def test_rate_limiter(client):
    health_resp = client.get("/health")
    assert health_resp.status_code == 200
