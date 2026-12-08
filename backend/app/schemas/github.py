"""GitHub connect / import / commit payloads. Tokens never appear in responses."""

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


class GitHubChangeOut(BaseModel):
    path: str
    status: str  # added | modified | deleted


class GitHubChangesOut(BaseModel):
    branch: str
    base_sha: str | None = None
    changes: list[GitHubChangeOut]


class GitHubCommitIn(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    branch: str | None = Field(default=None, max_length=255)


class GitHubCommitOut(BaseModel):
    sha: str
    branch: str
    html_url: str | None = None


class GitHubBranchIn(BaseModel):
    name: str = Field(min_length=1, max_length=255, pattern=r"^[^\s]+$")
    checkout: bool = True


class GitHubBranchOut(BaseModel):
    name: str
    sha: str


class GitHubCreateRepoIn(BaseModel):
    name: str = Field(min_length=1, max_length=100, pattern=r"^[A-Za-z0-9_.-]+$")
    private: bool = True
    description: str | None = Field(default=None, max_length=350)
