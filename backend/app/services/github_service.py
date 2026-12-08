"""GitHub workspace integration (Phase 3).

OAuth tokens must be encrypted at rest and must never be sent to the browser.
"""

from __future__ import annotations

import base64
import secrets
from collections import Counter
from dataclasses import dataclass
from pathlib import PurePosixPath
from urllib.parse import urlencode
from uuid import UUID

import httpx
from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.github_connection import GitHubConnection
from app.models.project import Project
from app.models.project_file import ProjectFile
from app.models.user import User
from app.repositories.project_repository import ProjectRepository

GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize"
GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token"
GITHUB_API = "https://api.github.com"

OAUTH_STATE_COOKIE = "github_oauth_state"

ENTRYPOINT_CANDIDATES = (
    "main.py",
    "Main.java",
    "main.c",
    "main.cpp",
    "index.js",
    "main.go",
)

EXT_TO_LANG = {
    ".py": "python",
    ".java": "java",
    ".c": "c",
    ".h": "c",
    ".cpp": "cpp",
    ".cc": "cpp",
    ".cxx": "cpp",
    ".hpp": "cpp",
    ".js": "javascript",
    ".mjs": "javascript",
    ".cjs": "javascript",
    ".go": "go",
}

# Skip common non-source / bulky paths.
SKIP_DIR_PARTS = {
    ".git",
    "node_modules",
    "vendor",
    "dist",
    "build",
    ".next",
    "__pycache__",
    ".venv",
    "venv",
    "target",
}


@dataclass(frozen=True)
class ImportedFile:
    path: str
    content: str


class GitHubService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.projects = ProjectRepository(db)

    # --- config / crypto -------------------------------------------------

    def assert_configured(self) -> None:
        if not (
            settings.github_client_id
            and settings.github_client_secret
            and settings.github_token_encryption_key
        ):
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="GitHub OAuth is not configured",
            )

    def _fernet(self) -> Fernet:
        key = settings.github_token_encryption_key
        if not key:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="GitHub OAuth is not configured",
            )
        try:
            return Fernet(key.encode("utf-8") if isinstance(key, str) else key)
        except (ValueError, TypeError) as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Invalid GITHUB_TOKEN_ENCRYPTION_KEY",
            ) from exc

    def encrypt_token(self, token: str) -> str:
        return self._fernet().encrypt(token.encode("utf-8")).decode("utf-8")

    def decrypt_token(self, encrypted: str) -> str:
        try:
            return self._fernet().decrypt(encrypted.encode("utf-8")).decode("utf-8")
        except InvalidToken as exc:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Stored GitHub token could not be decrypted",
            ) from exc

    # --- connection CRUD -------------------------------------------------

    def get_connection(self, user_id: UUID) -> GitHubConnection | None:
        statement = select(GitHubConnection).where(GitHubConnection.user_id == user_id)
        return self.db.scalar(statement)

    def status(self, user: User) -> dict:
        configured = bool(
            settings.github_client_id
            and settings.github_client_secret
            and settings.github_token_encryption_key
        )
        conn = self.get_connection(user.id)
        if conn is None:
            return {
                "connected": False,
                "login": None,
                "avatar_url": None,
                "configured": configured,
            }
        return {
            "connected": True,
            "login": conn.github_login,
            "avatar_url": conn.avatar_url,
            "configured": configured,
        }

    def new_oauth_state(self) -> str:
        return secrets.token_urlsafe(32)

    def authorize_url(self, state: str) -> str:
        self.assert_configured()
        params = {
            "client_id": settings.github_client_id,
            "redirect_uri": settings.github_oauth_redirect_uri,
            "scope": settings.github_oauth_scopes,
            "state": state,
            "allow_signup": "true",
        }
        return f"{GITHUB_AUTHORIZE_URL}?{urlencode(params)}"

    def upsert_connection_from_code(self, user: User, code: str) -> GitHubConnection:
        self.assert_configured()
        token_payload = self._exchange_code(code)
        access_token = token_payload.get("access_token")
        if not access_token:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="GitHub did not return an access token",
            )
        gh_user = self._api_get(access_token, "/user")
        github_user_id = int(gh_user["id"])
        login = str(gh_user["login"])
        avatar = gh_user.get("avatar_url")
        scope = token_payload.get("scope") or settings.github_oauth_scopes
        encrypted = self.encrypt_token(access_token)

        conn = self.get_connection(user.id)
        if conn is None:
            conn = GitHubConnection(
                user_id=user.id,
                github_user_id=github_user_id,
                github_login=login,
                avatar_url=avatar,
                access_token_encrypted=encrypted,
                token_scope=scope,
            )
            self.db.add(conn)
        else:
            conn.github_user_id = github_user_id
            conn.github_login = login
            conn.avatar_url = avatar
            conn.access_token_encrypted = encrypted
            conn.token_scope = scope
        self.db.commit()
        self.db.refresh(conn)
        return conn

    def disconnect(self, user: User) -> None:
        conn = self.get_connection(user.id)
        if conn is None:
            return
        self.db.delete(conn)
        self.db.commit()

    def _require_token(self, user: User) -> str:
        conn = self.get_connection(user.id)
        if conn is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Connect GitHub first",
            )
        return self.decrypt_token(conn.access_token_encrypted)

    # --- GitHub HTTP -----------------------------------------------------

    def _exchange_code(self, code: str) -> dict:
        with httpx.Client(timeout=20.0) as client:
            response = client.post(
                GITHUB_TOKEN_URL,
                headers={"Accept": "application/json"},
                data={
                    "client_id": settings.github_client_id,
                    "client_secret": settings.github_client_secret,
                    "code": code,
                    "redirect_uri": settings.github_oauth_redirect_uri,
                },
            )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="GitHub token exchange failed",
            )
        data = response.json()
        if data.get("error"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=data.get("error_description") or data["error"],
            )
        return data

    def _api_get(self, token: str, path: str, params: dict | None = None) -> dict | list:
        with httpx.Client(timeout=30.0) as client:
            response = client.get(
                f"{GITHUB_API}{path}",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Accept": "application/vnd.github+json",
                    "X-GitHub-Api-Version": "2022-11-28",
                },
                params=params,
            )
        if response.status_code == 401:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="GitHub token expired; reconnect GitHub",
            )
        if response.status_code == 404:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found on GitHub")
        if response.status_code == 403:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="GitHub rate limit or permission denied",
            )
        if response.status_code >= 400:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"GitHub API error ({response.status_code})",
            )
        return response.json()

    def list_repos(self, user: User, page: int = 1, per_page: int = 30) -> list[dict]:
        token = self._require_token(user)
        page = max(1, page)
        per_page = min(max(1, per_page), 100)
        raw = self._api_get(
            token,
            "/user/repos",
            params={
                "affiliation": "owner,collaborator,organization_member",
                "sort": "updated",
                "direction": "desc",
                "page": page,
                "per_page": per_page,
            },
        )
        if not isinstance(raw, list):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unexpected GitHub repos response",
            )
        out: list[dict] = []
        for item in raw:
            full = item.get("full_name") or ""
            owner = (item.get("owner") or {}).get("login") or full.split("/")[0]
            name = item.get("name") or (full.split("/")[-1] if "/" in full else full)
            out.append(
                {
                    "full_name": full,
                    "owner": owner,
                    "name": name,
                    "private": bool(item.get("private")),
                    "default_branch": item.get("default_branch") or "main",
                    "description": item.get("description"),
                }
            )
        return out

    # --- import ----------------------------------------------------------

    def import_repo(
        self,
        user: User,
        owner: str,
        repo: str,
        branch: str | None = None,
        path: str | None = None,
    ) -> Project:
        token = self._require_token(user)
        owner = owner.strip()
        repo = repo.strip()
        root = (path or "").strip().strip("/")

        meta = self._api_get(token, f"/repos/{owner}/{repo}")
        if not isinstance(meta, dict):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unexpected GitHub repo response",
            )
        use_branch = (branch or meta.get("default_branch") or "main").strip()
        ref = self._api_get(token, f"/repos/{owner}/{repo}/git/ref/heads/{use_branch}")
        if not isinstance(ref, dict):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Branch '{use_branch}' not found",
            )
        commit_sha = (ref.get("object") or {}).get("sha")
        if not commit_sha:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Could not resolve branch tip",
            )
        commit = self._api_get(token, f"/repos/{owner}/{repo}/git/commits/{commit_sha}")
        if not isinstance(commit, dict):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Could not load commit",
            )
        tree_sha = (commit.get("tree") or {}).get("sha")
        if not tree_sha:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Commit has no tree",
            )
        tree = self._api_get(
            token,
            f"/repos/{owner}/{repo}/git/trees/{tree_sha}",
            params={"recursive": "1"},
        )
        if not isinstance(tree, dict):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Could not load repository tree",
            )

        candidates = self._select_blob_paths(tree.get("tree") or [], root)
        if not candidates:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No importable text files found (or path was empty)",
            )
        if len(candidates) > settings.github_import_max_files:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Too many files ({len(candidates)}). "
                    f"Max is {settings.github_import_max_files}; narrow with path=."
                ),
            )

        files = self._fetch_blobs(token, owner, repo, candidates)
        if not files:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No text files under the size limits could be imported",
            )

        language_slug = self._infer_language(files)
        language = self.projects.language_by_slug(language_slug)
        if language is None:
            language = self.projects.language_by_slug("python")
        if language is None:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="No languages configured",
            )

        name = f"{owner}/{repo}" if not root else f"{owner}/{repo}/{root}"
        if len(name) > 150:
            name = name[:147] + "..."

        entry_path = self._pick_entrypoint(files)
        project = Project(
            user_id=user.id,
            language_id=language.id,
            name=name,
            description=meta.get("description"),
            visibility="private",
            github_owner=owner,
            github_repo=repo,
            github_branch=use_branch,
        )
        for item in files:
            project.files.append(
                ProjectFile(
                    file_name=PurePosixPath(item.path).name,
                    file_path=item.path,
                    content=item.content,
                    is_entrypoint=item.path == entry_path,
                )
            )
        return self.projects.add(project)

    def _select_blob_paths(self, tree: list, root: str) -> list[tuple[str, str]]:
        """Return (relative_path, blob_sha) under optional root prefix."""
        selected: list[tuple[str, str]] = []
        prefix = f"{root}/" if root else ""
        for node in tree:
            if node.get("type") != "blob":
                continue
            full = node.get("path") or ""
            if root and not (full == root or full.startswith(prefix)):
                continue
            parts = PurePosixPath(full).parts
            if any(part in SKIP_DIR_PARTS for part in parts):
                continue
            size = int(node.get("size") or 0)
            if size > settings.github_import_max_file_bytes:
                continue
            if root:
                rel = full[len(prefix) :] if full.startswith(prefix) else PurePosixPath(full).name
            else:
                rel = full
            if not rel or rel.endswith("/"):
                continue
            sha = node.get("sha")
            if not sha:
                continue
            selected.append((rel, sha))
        return selected

    def _fetch_blobs(
        self,
        token: str,
        owner: str,
        repo: str,
        candidates: list[tuple[str, str]],
    ) -> list[ImportedFile]:
        files: list[ImportedFile] = []
        total = 0
        for rel, sha in candidates:
            blob = self._api_get(token, f"/repos/{owner}/{repo}/git/blobs/{sha}")
            if not isinstance(blob, dict):
                continue
            encoding = blob.get("encoding")
            raw = blob.get("content") or ""
            if encoding == "base64":
                try:
                    data = base64.b64decode(raw)
                except Exception:
                    continue
            elif isinstance(raw, str):
                data = raw.encode("utf-8")
            else:
                continue
            if len(data) > settings.github_import_max_file_bytes:
                continue
            if b"\x00" in data:
                continue  # binary
            try:
                text = data.decode("utf-8")
            except UnicodeDecodeError:
                try:
                    text = data.decode("latin-1")
                except UnicodeDecodeError:
                    continue
            if total + len(data) > settings.github_import_max_total_bytes:
                break
            total += len(data)
            files.append(ImportedFile(path=rel, content=text))
            if len(files) >= settings.github_import_max_files:
                break
        return files

    def _infer_language(self, files: list[ImportedFile]) -> str:
        counts: Counter[str] = Counter()
        for item in files:
            ext = PurePosixPath(item.path).suffix.lower()
            lang = EXT_TO_LANG.get(ext)
            if lang:
                counts[lang] += 1
        if not counts:
            return "python"
        return counts.most_common(1)[0][0]

    def _pick_entrypoint(self, files: list[ImportedFile]) -> str:
        paths = {f.path for f in files}
        # Prefer candidates at repo root, then anywhere.
        for name in ENTRYPOINT_CANDIDATES:
            if name in paths:
                return name
        for name in ENTRYPOINT_CANDIDATES:
            for path in paths:
                if PurePosixPath(path).name == name:
                    return path
        # First source file matching MVP languages, else first file.
        for item in files:
            if PurePosixPath(item.path).suffix.lower() in EXT_TO_LANG:
                return item.path
        return files[0].path
