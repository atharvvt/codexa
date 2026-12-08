"""Project and file payloads."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class ProjectFileCreate(BaseModel):
    file_name: str = Field(min_length=1, max_length=255)
    file_path: str | None = Field(default=None, max_length=1024)
    content: str = ""
    is_entrypoint: bool = False


class ProjectFileUpdate(BaseModel):
    file_name: str | None = Field(default=None, min_length=1, max_length=255)
    file_path: str | None = Field(default=None, min_length=1, max_length=1024)
    content: str | None = None
    is_entrypoint: bool | None = None


class ProjectFileOut(BaseModel):
    id: UUID
    project_id: UUID
    file_name: str
    file_path: str
    content: str
    is_entrypoint: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ProjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    description: str | None = None
    language_slug: str = Field(min_length=1, max_length=50)
    visibility: str = Field(default="private", pattern="^(private|public)$")
    entrypoint_name: str = Field(default="main.py", min_length=1, max_length=255)
    content: str = ""


class ProjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    description: str | None = None
    language_slug: str | None = Field(default=None, min_length=1, max_length=50)
    visibility: str | None = Field(default=None, pattern="^(private|public)$")
    stdin: str | None = Field(default=None, max_length=16000)


class ProjectOut(BaseModel):
    id: UUID
    user_id: UUID
    language_id: int | None
    name: str
    description: str | None
    visibility: str
    stdin: str | None = None
    github_owner: str | None = None
    github_repo: str | None = None
    github_branch: str | None = None
    created_at: datetime
    updated_at: datetime
    files: list[ProjectFileOut] = []

    model_config = {"from_attributes": True}


class ProjectSummary(BaseModel):
    id: UUID
    user_id: UUID
    language_id: int | None
    name: str
    description: str | None
    visibility: str
    github_owner: str | None = None
    github_repo: str | None = None
    github_branch: str | None = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
