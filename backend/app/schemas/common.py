"""Language and execution response models."""

from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel


class LanguageOut(BaseModel):
    """Public language shape. Judge0 IDs stay server-side as a provider mapping."""

    id: int
    name: str
    slug: str
    version: str | None
    is_active: bool

    model_config = {"from_attributes": True}


class ExecutionOut(BaseModel):
    id: UUID
    project_id: UUID | None
    user_id: UUID | None
    language_id: int
    status: str
    stdin: str | None
    stdout: str | None
    stderr: str | None
    execution_time: Decimal | None
    memory_kb: int | None
    created_at: datetime

    model_config = {"from_attributes": True}
