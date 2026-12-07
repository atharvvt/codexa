"""Execute request/response payloads."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class ExecuteRequest(BaseModel):
    language_slug: str = Field(min_length=1, max_length=50)
    source: str = Field(min_length=1)
    stdin: str | None = None
    project_id: UUID | None = None


class ExecuteResponse(BaseModel):
    id: UUID
    status: str
    stdout: str | None
    stderr: str | None
    execution_time: Decimal | None
    memory_kb: int | None
    language_id: int
    language_slug: str
    created_at: datetime
