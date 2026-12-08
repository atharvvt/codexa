"""GitHub connect / import payloads. Tokens never appear in responses."""

from pydantic import BaseModel, Field


class GitHubStatusOut(BaseModel):
    connected: bool
    login: str | None = None
    avatar_url: str | None = None
    configured: bool = True


class GitHubConnectOut(BaseModel):
    authorize_url: str


class GitHubRepoOut(BaseModel):
    full_name: str
    owner: str
    name: str
    private: bool
    default_branch: str
    description: str | None = None


class GitHubImportIn(BaseModel):
    owner: str = Field(min_length=1, max_length=100)
    repo: str = Field(min_length=1, max_length=200)
    branch: str | None = Field(default=None, max_length=255)
    path: str | None = Field(default=None, max_length=1024)
