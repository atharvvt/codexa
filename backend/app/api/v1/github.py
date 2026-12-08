"""GitHub OAuth connect and repository import."""

from urllib.parse import urlencode

from fastapi import APIRouter, Depends, Query, Request, Response
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_optional_user
from app.core.config import settings
from app.database.connection import get_db
from app.models.project import Project
from app.models.user import User
from app.schemas.github import (
    GitHubConnectOut,
    GitHubImportIn,
    GitHubRepoOut,
    GitHubStatusOut,
)
from app.schemas.project import ProjectOut
from app.services.github_service import OAUTH_STATE_COOKIE, GitHubService

router = APIRouter(prefix="/github", tags=["github"])


def _frontend_redirect(query: dict[str, str]) -> RedirectResponse:
    base = settings.frontend_base_url.rstrip("/")
    return RedirectResponse(url=f"{base}/projects?{urlencode(query)}", status_code=302)


def _clear_oauth_state(response: Response) -> None:
    response.delete_cookie(
        key=OAUTH_STATE_COOKIE,
        path="/",
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
    )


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
    """Start OAuth. Prefer `?redirect=1` as a top-level navigation so the state cookie sticks."""
    _ = user
    service = GitHubService(db)
    service.assert_configured()
    state = service.new_oauth_state()
    authorize_url = service.authorize_url(state)
    if redirect:
        redirect_response = RedirectResponse(url=authorize_url, status_code=302)
        redirect_response.set_cookie(
            key=OAUTH_STATE_COOKIE,
            value=state,
            max_age=600,
            httponly=True,
            secure=settings.cookie_secure,
            samesite="lax",
            path="/",
        )
        return redirect_response
    response.set_cookie(
        key=OAUTH_STATE_COOKIE,
        value=state,
        max_age=600,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="lax",
        path="/",
    )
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
    if error:
        redirect = _frontend_redirect({"github": "error", "reason": error})
        _clear_oauth_state(redirect)
        return redirect
    expected = request.cookies.get(OAUTH_STATE_COOKIE)
    if not code or not state or not expected or state != expected:
        redirect = _frontend_redirect({"github": "error", "reason": "invalid_state"})
        _clear_oauth_state(redirect)
        return redirect
    if user is None:
        redirect = _frontend_redirect({"github": "error", "reason": "login_required"})
        _clear_oauth_state(redirect)
        return redirect
    try:
        GitHubService(db).upsert_connection_from_code(user, code)
    except Exception:
        redirect = _frontend_redirect({"github": "error", "reason": "exchange_failed"})
        _clear_oauth_state(redirect)
        return redirect
    redirect = _frontend_redirect({"github": "connected"})
    _clear_oauth_state(redirect)
    return redirect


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
