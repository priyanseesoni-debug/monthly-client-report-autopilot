from fastapi import APIRouter
from app.services.contracts import Health
router = APIRouter()


@router.get("/health")
def health() -> Health:
    return Health(status="ok")
