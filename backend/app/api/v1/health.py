"""Health and readiness."""

from fastapi import APIRouter

from app.core.config import settings
from app.database.connection import database_ok

router = APIRouter(tags=["health"])


@router.get("/health")
def health() -> dict[str, object]:
    return {
        "status": "healthy",
        "env": settings.app_env,
        "database": "ok" if database_ok() else "unavailable",
        "judge0_configured": bool(settings.judge0_base_url),
    }
