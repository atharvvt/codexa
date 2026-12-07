"""CodeSpace API entrypoint."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.models  # noqa: F401  — register ORM models
from app.api.v1 import api_router
from app.core.config import settings

app = FastAPI(
    title="CodeSpace API",
    version="0.1.0",
    description="Backend for the CodeSpace developer playground.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")


@app.get("/")
def root() -> dict[str, str]:
    return {"product": "CodeSpace", "status": "ok", "docs": "/docs"}
