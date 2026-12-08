"""GitHub workspace integration (Phase 3).

OAuth tokens must be encrypted at rest and must never be sent to the browser.
"""

from __future__ import annotations

import base64
import hashlib
import re
import secrets
from collections import Counter
from dataclasses import dataclass
from pathlib import PurePosixPath
from typing import Any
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
from app.repositories.user_repository import UserRepository

GITHUB_AUTHORIZE_URL = "https://github.com/login/oauth/authorize"
GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token"
GITHUB_API = "https://api.github.com"

OAUTH_STATE_COOKIE = "github_oauth_state"
OAUTH_INTENT_COOKIE = "github_oauth_intent"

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
        self.users = UserRepository(db)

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
        user.github_user_id = github_user_id
        if avatar:
            user.avatar_url = avatar
        self.db.commit()
        self.db.refresh(conn)
        return conn

    def sign_in_with_code(self, code: str) -> User:
        """OAuth login: find or create a CodeSpace user and store the GitHub connection."""
        self.assert_configured()
        token_payload = self._exchange_code(code)
        access_token = token_payload.get("access_token")
        if not access_token:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="GitHub did not return an access token",
            )
        gh_user = self._api_get(access_token, "/user")
        if not isinstance(gh_user, dict):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Unexpected GitHub user response",
            )
        github_user_id = int(gh_user["id"])
        login = str(gh_user["login"])
        avatar = gh_user.get("avatar_url")
        scope = token_payload.get("scope") or settings.github_oauth_scopes
        email = self._primary_email(access_token, gh_user)

        user = self.users.get_by_github_user_id(github_user_id)
        if user is None:
            user = self.users.get_by_email(email)
        if user is None:
            username = self._unique_username(login)
            user = User(
                username=username,
                email=email.strip().lower(),
                password_hash=None,
                github_user_id=github_user_id,
                avatar_url=avatar,
            )
            user = self.users.add(user)
        else:
            user.github_user_id = github_user_id
            if avatar:
                user.avatar_url = avatar
            self.users.save(user)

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
        return user

    def _primary_email(self, token: str, gh_user: dict) -> str:
        login = str(gh_user.get("login") or "user")
        emails = self._api_request(token, "GET", "/user/emails", allow_404=True)
        if isinstance(emails, list):
            primary = next(
                (
                    e
                    for e in emails
                    if isinstance(e, dict) and e.get("primary") and e.get("verified") and e.get("email")
                ),
                None,
            )
            if primary:
                return str(primary["email"])
            verified = next(
                (
                    e
                    for e in emails
                    if isinstance(e, dict) and e.get("verified") and e.get("email")
                ),
                None,
            )
            if verified:
                return str(verified["email"])
        public = gh_user.get("email")
        if public:
            return str(public)
        return f"{login}@users.noreply.github.com"

    def _unique_username(self, login: str) -> str:
        base = re.sub(r"[^A-Za-z0-9_-]", "", login)[:40] or "github"
        candidate = base[:50]
        if self.users.get_by_username(candidate) is None:
            return candidate
        for i in range(2, 1000):
            suffix = f"-{i}"
            candidate = f"{base[: 50 - len(suffix)]}{suffix}"
            if self.users.get_by_username(candidate) is None:
                return candidate
        return f"{base[:40]}-{secrets.token_hex(3)}"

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

    def _api_request(
        self,
        token: str,
        method: str,
        path: str,
        *,
        params: dict | None = None,
        json_body: dict | list | None = None,
        allow_404: bool = False,
    ) -> dict | list | None:
        with httpx.Client(timeout=60.0) as client:
            response = client.request(
                method.upper(),
                f"{GITHUB_API}{path}",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Accept": "application/vnd.github+json",
                    "X-GitHub-Api-Version": "2022-11-28",
                },
                params=params,
                json=json_body,
            )
        if response.status_code == 401:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="GitHub token expired; reconnect GitHub",
            )
        if response.status_code == 404:
            if allow_404:
                return None
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Not found on GitHub")
        # Empty repos return 409 (not 404) for missing branch refs.
        if response.status_code == 409:
            empty_msg = ""
            try:
                body = response.json()
                empty_msg = str(body.get("message") or "") if isinstance(body, dict) else ""
            except Exception:
                empty_msg = response.text or ""
            if allow_404 and "empty" in empty_msg.lower():
                return None
            detail = empty_msg or "GitHub conflict (409)"
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=detail)
        if response.status_code == 403:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="GitHub rate limit or permission denied",
            )
        if response.status_code == 422:
            detail = "GitHub rejected the request"
            try:
                body = response.json()
                detail = body.get("message") or detail
            except Exception:
                pass
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=detail)
        if response.status_code >= 400:
            detail = f"GitHub API error ({response.status_code})"
            try:
                body = response.json()
                if isinstance(body, dict) and body.get("message"):
                    detail = f"{detail}: {body.get('message')}"
            except Exception:
                pass
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=detail,
            )
        if response.status_code == 204 or not response.content:
            return None
        return response.json()

    def _api_get(self, token: str, path: str, params: dict | None = None) -> dict | list:
        result = self._api_request(token, "GET", path, params=params)
        if result is None:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Empty GitHub response",
            )
        return result

    def _owned_project(self, user: User, project_id: UUID) -> Project:
        project = self.projects.get(project_id)
        if project is None or project.user_id != user.id:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
        return project

    def _require_linked_project(self, user: User, project_id: UUID) -> Project:
        project = self._owned_project(user, project_id)
        if not project.github_owner or not project.github_repo or not project.github_branch:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Project is not linked to a GitHub repository",
            )
        return project

    @staticmethod
    def _git_blob_sha(content: str) -> str:
        data = content.encode("utf-8")
        return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()

    def _validate_push_files(self, files: list[ProjectFile]) -> None:
        if not files:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Project has no files to commit",
            )
        if len(files) > settings.github_import_max_files:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Too many files ({len(files)}). Max is {settings.github_import_max_files}.",
            )
        total = 0
        for f in files:
            data = (f.content or "").encode("utf-8")
            if len(data) > settings.github_import_max_file_bytes:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"File too large: {f.file_path}",
                )
            if b"\x00" in data:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Binary file not supported: {f.file_path}",
                )
            total += len(data)
        if total > settings.github_import_max_total_bytes:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Project exceeds the maximum total size for a GitHub push",
            )

    def _resolve_branch_tip(
        self, token: str, owner: str, repo: str, branch: str
    ) -> tuple[str | None, str | None]:
        """Return (commit_sha, tree_sha). Both None when the branch/repo has no commits yet."""
        ref = self._api_request(
            token,
            "GET",
            f"/repos/{owner}/{repo}/git/ref/heads/{branch}",
            allow_404=True,
        )
        if not isinstance(ref, dict):
            return None, None
        commit_sha = (ref.get("object") or {}).get("sha")
        if not commit_sha:
            return None, None
        commit = self._api_get(token, f"/repos/{owner}/{repo}/git/commits/{commit_sha}")
        if not isinstance(commit, dict):
            return commit_sha, None
        tree_sha = (commit.get("tree") or {}).get("sha")
        return commit_sha, tree_sha

    def _remote_text_blobs(
        self, token: str, owner: str, repo: str, tree_sha: str
    ) -> dict[str, str]:
        """Map path -> blob sha for importable text files on the remote tree."""
        tree = self._api_get(
            token,
            f"/repos/{owner}/{repo}/git/trees/{tree_sha}",
            params={"recursive": "1"},
        )
        if not isinstance(tree, dict):
            return {}
        out: dict[str, str] = {}
        for node in tree.get("tree") or []:
            if node.get("type") != "blob":
                continue
            path = node.get("path") or ""
            parts = PurePosixPath(path).parts
            if any(part in SKIP_DIR_PARTS for part in parts):
                continue
            size = int(node.get("size") or 0)
            if size > settings.github_import_max_file_bytes:
                continue
            sha = node.get("sha")
            if path and sha:
                out[path] = sha
        return out

    def list_changes(self, user: User, project_id: UUID) -> dict:
        project = self._require_linked_project(user, project_id)
        token = self._require_token(user)
        owner = project.github_owner or ""
        repo = project.github_repo or ""
        branch = project.github_branch or "main"
        commit_sha, tree_sha = self._resolve_branch_tip(token, owner, repo, branch)
        remote: dict[str, str] = {}
        if tree_sha:
            remote = self._remote_text_blobs(token, owner, repo, tree_sha)

        local = {f.file_path: self._git_blob_sha(f.content or "") for f in project.files}
        changes: list[dict[str, str]] = []
        for path, sha in sorted(local.items()):
            if path not in remote:
                changes.append({"path": path, "status": "added"})
            elif remote[path] != sha:
                changes.append({"path": path, "status": "modified"})
        for path in sorted(remote):
            if path not in local:
                changes.append({"path": path, "status": "deleted"})
        return {"branch": branch, "base_sha": commit_sha, "changes": changes}

    def _seed_empty_repo(
        self,
        token: str,
        owner: str,
        repo: str,
        branch: str,
        file: ProjectFile,
        message: str,
    ) -> None:
        """Bootstrap an empty repo so the Git Data API (blobs/trees) becomes usable.

        GitHub returns 409 for POST /git/blobs on repos with no commits; the Contents
        API can create the first commit.
        """
        encoded = base64.b64encode((file.content or "").encode("utf-8")).decode("ascii")
        self._api_request(
            token,
            "PUT",
            f"/repos/{owner}/{repo}/contents/{file.file_path}",
            json_body={
                "message": message,
                "content": encoded,
                "branch": branch,
            },
        )

    def commit_project(
        self,
        user: User,
        project_id: UUID,
        message: str,
        branch: str | None = None,
    ) -> dict:
        project = self._require_linked_project(user, project_id)
        self._validate_push_files(list(project.files))
        token = self._require_token(user)
        owner = project.github_owner or ""
        repo = project.github_repo or ""
        use_branch = (branch or project.github_branch or "main").strip()
        message = message.strip()
        if not message:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Commit message required")
        if not project.files:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Project has no files to commit",
            )

        parent_sha, base_tree = self._resolve_branch_tip(token, owner, repo, use_branch)

        # Empty repos cannot use Git Data API until they have at least one commit.
        if not parent_sha:
            seed = sorted(project.files, key=lambda f: f.file_path)[0]
            self._seed_empty_repo(
                token,
                owner,
                repo,
                use_branch,
                seed,
                message if len(project.files) == 1 else f"{message} (bootstrap)",
            )
            parent_sha, base_tree = self._resolve_branch_tip(token, owner, repo, use_branch)
            if not parent_sha:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="Failed to initialize empty GitHub repository",
                )
            # Single-file project: Contents API already wrote the final commit.
            if len(project.files) == 1:
                if project.github_branch != use_branch:
                    project.github_branch = use_branch
                    self.projects.save(project)
                return {
                    "sha": parent_sha,
                    "branch": use_branch,
                    "html_url": f"https://github.com/{owner}/{repo}/commit/{parent_sha}",
                }

        remote = self._remote_text_blobs(token, owner, repo, base_tree) if base_tree else {}
        local_paths = {f.file_path for f in project.files}

        tree_items: list[dict[str, Any]] = []
        for f in project.files:
            blob = self._api_request(
                token,
                "POST",
                f"/repos/{owner}/{repo}/git/blobs",
                json_body={"content": f.content or "", "encoding": "utf-8"},
            )
            if not isinstance(blob, dict) or not blob.get("sha"):
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Failed to create blob for {f.file_path}",
                )
            tree_items.append(
                {
                    "path": f.file_path,
                    "mode": "100644",
                    "type": "blob",
                    "sha": blob["sha"],
                }
            )
        for path in remote:
            if path not in local_paths:
                tree_items.append(
                    {"path": path, "mode": "100644", "type": "blob", "sha": None}
                )

        tree_body: dict[str, Any] = {"tree": tree_items}
        if base_tree:
            tree_body["base_tree"] = base_tree
        tree = self._api_request(
            token,
            "POST",
            f"/repos/{owner}/{repo}/git/trees",
            json_body=tree_body,
        )
        if not isinstance(tree, dict) or not tree.get("sha"):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to create git tree",
            )

        commit_body: dict[str, Any] = {
            "message": message,
            "tree": tree["sha"],
        }
        if parent_sha:
            commit_body["parents"] = [parent_sha]
        commit = self._api_request(
            token,
            "POST",
            f"/repos/{owner}/{repo}/git/commits",
            json_body=commit_body,
        )
        if not isinstance(commit, dict) or not commit.get("sha"):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to create commit",
            )
        new_sha = commit["sha"]

        if parent_sha:
            self._api_request(
                token,
                "PATCH",
                f"/repos/{owner}/{repo}/git/refs/heads/{use_branch}",
                json_body={"sha": new_sha, "force": False},
            )
        else:
            self._api_request(
                token,
                "POST",
                f"/repos/{owner}/{repo}/git/refs",
                json_body={"ref": f"refs/heads/{use_branch}", "sha": new_sha},
            )

        if project.github_branch != use_branch:
            project.github_branch = use_branch
            self.projects.save(project)

        return {
            "sha": new_sha,
            "branch": use_branch,
            "html_url": commit.get("html_url"),
        }

    def create_branch(
        self,
        user: User,
        project_id: UUID,
        name: str,
        checkout: bool = True,
    ) -> dict:
        project = self._require_linked_project(user, project_id)
        token = self._require_token(user)
        owner = project.github_owner or ""
        repo = project.github_repo or ""
        branch_name = name.strip().lstrip("refs/heads/")
        if not branch_name or "/" in branch_name and branch_name.startswith("."):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid branch name")
        if not re.match(r"^[A-Za-z0-9._/-]+$", branch_name) or branch_name.endswith(".lock"):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid branch name")

        tip, _ = self._resolve_branch_tip(token, owner, repo, project.github_branch or "main")
        if not tip:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current branch has no commits to branch from",
            )
        existing = self._api_request(
            token,
            "GET",
            f"/repos/{owner}/{repo}/git/ref/heads/{branch_name}",
            allow_404=True,
        )
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Branch '{branch_name}' already exists",
            )
        self._api_request(
            token,
            "POST",
            f"/repos/{owner}/{repo}/git/refs",
            json_body={"ref": f"refs/heads/{branch_name}", "sha": tip},
        )
        if checkout:
            project.github_branch = branch_name
            self.projects.save(project)
        return {"name": branch_name, "sha": tip}

    def create_repo_from_project(
        self,
        user: User,
        project_id: UUID,
        name: str,
        private: bool = True,
        description: str | None = None,
    ) -> Project:
        project = self._owned_project(user, project_id)
        if project.github_owner and project.github_repo:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Project is already linked to a GitHub repository",
            )
        self._validate_push_files(list(project.files))
        token = self._require_token(user)
        repo_name = name.strip()
        body: dict[str, Any] = {
            "name": repo_name,
            "private": private,
            "auto_init": False,
        }
        if description:
            body["description"] = description
        elif project.description:
            body["description"] = project.description[:350]

        created = self._api_request(token, "POST", "/user/repos", json_body=body)
        if not isinstance(created, dict):
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Failed to create GitHub repository",
            )
        owner = (created.get("owner") or {}).get("login") or ""
        repo = created.get("name") or repo_name
        default_branch = created.get("default_branch") or "main"

        project.github_owner = owner
        project.github_repo = repo
        project.github_branch = default_branch
        self.projects.save(project)

        try:
            self.commit_project(
                user,
                project.id,
                message="Initial commit from CodeSpace",
                branch=default_branch,
            )
        except HTTPException:
            # Leave the link in place so the user can retry commit.
            raise

        return self.projects.get(project.id) or project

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
        commit_sha, _ = self._resolve_branch_tip(token, owner, repo, use_branch)
        if not commit_sha:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Repository '{owner}/{repo}' is empty or branch '{use_branch}' "
                    "has no commits. Push files first, then import."
                ),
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
