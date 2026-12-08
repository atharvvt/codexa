"""GitHub OAuth connect, import, commit, and Sign in with GitHub."""

from uuid import UUID
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, Query, Request, Response
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_optional_user
from app.core.config import settings
from app.core.security import create_access_token
from app.database.connection import get_db
from app.models.project import Project
from app.models.user import User
from app.schemas.github import (
    GitHubBranchIn,
    GitHubBranchOut,
    GitHubChangesOut,
    GitHubCommitIn,
    GitHubCommitOut,
    GitHubConnectOut,
    GitHubCreateRepoIn,
    GitHubImportIn,
    GitHubRepoOut,
    GitHubStatusOut,
)
from app.schemas.project import ProjectOut
from app.services.github_service import (
    OAUTH_INTENT_COOKIE,
    OAUTH_STATE_COOKIE,
    GitHubService,
)

router = APIRouter(prefix="/github", tags=["github"])


def _frontend_redirect(query: dict[str, str], path: str = "/projects") -> RedirectResponse:
    base = settings.frontend_base_url.rstrip("/")
    return RedirectResponse(url=f"{base}{path}?{urlencode(query)}", status_code=302)


def _clear_oauth_cookies(response: Response) -> None:
    for key in (OAUTH_STATE_COOKIE, OAUTH_INTENT_COOKIE):
        response.delete_cookie(
            key=key,
            path="/",
            httponly=True,
            secure=settings.cookie_secure,
            samesite="lax",
        )


def _set_oauth_cookies(response: Response, state: str, intent: str) -> None:
    common = {
        "max_age": 600,
        "httponly": True,
        "secure": settings.cookie_secure,
        "samesite": "lax",
        "path": "/",
    }
    response.set_cookie(key=OAUTH_STATE_COOKIE, value=state, **common)
    response.set_cookie(key=OAUTH_INTENT_COOKIE, value=intent, **common)


@router.get("/status", response_model=GitHubStatusOut)
def github_status(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return GitHubService(db).status(user)


@router.get("/connect", response_model=None)
def github_connect(
    response: Response,
    redirect: bool = Query(default=False),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GitHubConnectOut | RedirectResponse:
    """Start OAuth to link GitHub on an existing account."""
    _ = user
    service = GitHubService(db)
    service.assert_configured()
    state = service.new_oauth_state()
    authorize_url = service.authorize_url(state)
    if redirect:
        redirect_response = RedirectResponse(url=authorize_url, status_code=302)
        _set_oauth_cookies(redirect_response, state, "connect")
        return redirect_response
    _set_oauth_cookies(response, state, "connect")
    return GitHubConnectOut(authorize_url=authorize_url)


@router.get("/login", response_model=None)
def github_login(
    response: Response,
    redirect: bool = Query(default=False),
    next: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> GitHubConnectOut | RedirectResponse:
    """Start OAuth Sign in with GitHub (no existing session required)."""
    _ = db
    service = GitHubService(db)
    service.assert_configured()
    state = service.new_oauth_state()
    authorize_url = service.authorize_url(state)
    # Stash next path in a short-lived cookie when safe.
    safe_next = next if next and next.startswith("/") and not next.startswith("//") else None
    if redirect:
        redirect_response = RedirectResponse(url=authorize_url, status_code=302)
        _set_oauth_cookies(redirect_response, state, "login")
        if safe_next:
            redirect_response.set_cookie(
                key="github_oauth_next",
                value=safe_next,
                max_age=600,
                httponly=True,
                secure=settings.cookie_secure,
                samesite="lax",
                path="/",
            )
        return redirect_response
    _set_oauth_cookies(response, state, "login")
    return GitHubConnectOut(authorize_url=authorize_url)


@router.get("/callback")
def github_callback(
    request: Request,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
) -> RedirectResponse:
    intent = request.cookies.get(OAUTH_INTENT_COOKIE) or "connect"
    next_path = request.cookies.get("github_oauth_next") or "/projects"

    def finish(query: dict[str, str], path: str = "/projects") -> RedirectResponse:
        redirect = _frontend_redirect(query, path=path)
        _clear_oauth_cookies(redirect)
        redirect.delete_cookie(
            key="github_oauth_next",
            path="/",
            httponly=True,
            secure=settings.cookie_secure,
            samesite="lax",
        )
        return redirect

    if error:
        return finish({"github": "error", "reason": error})
    expected = request.cookies.get(OAUTH_STATE_COOKIE)
    if not code or not state or not expected or state != expected:
        return finish({"github": "error", "reason": "invalid_state"})

    service = GitHubService(db)
    try:
        if intent == "login":
            signed_in = service.sign_in_with_code(code)
            redirect = finish({"github": "signed_in"}, path=next_path)
            redirect.set_cookie(
                key=settings.session_cookie_name,
                value=create_access_token(signed_in.id),
                max_age=settings.jwt_expire_minutes * 60,
                httponly=True,
                secure=settings.cookie_secure,
                samesite="lax",
                path="/",
            )
            return redirect
        if user is None:
            return finish({"github": "error", "reason": "login_required"})
        service.upsert_connection_from_code(user, code)
    except Exception:
        return finish({"github": "error", "reason": "exchange_failed"})
    return finish({"github": "connected"})


@router.delete("/connection", status_code=204)
def github_disconnect(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    GitHubService(db).disconnect(user)


@router.get("/repos", response_model=list[GitHubRepoOut])
def github_repos(
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=30, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    return GitHubService(db).list_repos(user, page=page, per_page=per_page)


@router.post("/import", response_model=ProjectOut, status_code=201)
def github_import(
    payload: GitHubImportIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Project:
    return GitHubService(db).import_repo(
        user,
        owner=payload.owner,
        repo=payload.repo,
        branch=payload.branch,
        path=payload.path,
    )


@router.get("/projects/{project_id}/changes", response_model=GitHubChangesOut)
def github_project_changes(
    project_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return GitHubService(db).list_changes(user, project_id)


@router.post("/projects/{project_id}/commit", response_model=GitHubCommitOut)
def github_project_commit(
    project_id: UUID,
    payload: GitHubCommitIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return GitHubService(db).commit_project(
        user,
        project_id,
        message=payload.message,
        branch=payload.branch,
    )


@router.post("/projects/{project_id}/branch", response_model=GitHubBranchOut, status_code=201)
def github_project_branch(
    project_id: UUID,
    payload: GitHubBranchIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return GitHubService(db).create_branch(
        user,
        project_id,
        name=payload.name,
        checkout=payload.checkout,
    )


@router.post("/projects/{project_id}/create-repo", response_model=ProjectOut, status_code=201)
def github_create_repo(
    project_id: UUID,
    payload: GitHubCreateRepoIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Project:
    return GitHubService(db).create_repo_from_project(
        user,
        project_id,
        name=payload.name,
        private=payload.private,
        description=payload.description,
    )
