"""Project and file APIs. Private projects are visible only to the owner."""

from uuid import UUID

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, get_optional_user
from app.database.connection import get_db
from app.models.project import Project
from app.models.user import User
from app.schemas.project import (
    ProjectCreate,
    ProjectFileCreate,
    ProjectFileUpdate,
    ProjectOut,
    ProjectSummary,
    ProjectUpdate,
)
from app.services.project_service import ProjectService

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=list[ProjectSummary])
def list_projects(
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Project]:
    return ProjectService(db).list_owned(user)


@router.post("", response_model=ProjectOut, status_code=201)
def create_project(
    payload: ProjectCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Project:
    return ProjectService(db).create(user, payload)


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: UUID,
    user: User | None = Depends(get_optional_user),
    db: Session = Depends(get_db),
) -> Project:
    return ProjectService(db).get_readable(project_id, user)


@router.post("/{project_id}/fork", response_model=ProjectOut, status_code=201)
def fork_project(
    project_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Project:
    return ProjectService(db).fork(user, project_id)


@router.patch("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: UUID,
    payload: ProjectUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Project:
    return ProjectService(db).update(user, project_id, payload)


@router.delete("/{project_id}", status_code=204)
def delete_project(
    project_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    ProjectService(db).delete(user, project_id)


@router.get("/{project_id}/zip")
def download_project_zip(
    project_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    filename, payload = ProjectService(db).zip_bytes(user, project_id)
    return Response(
        content=payload,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/{project_id}/files", response_model=ProjectOut, status_code=201)
def add_file(
    project_id: UUID,
    payload: ProjectFileCreate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Project:
    return ProjectService(db).add_file(user, project_id, payload)


@router.patch("/{project_id}/files/{file_id}", response_model=ProjectOut)
def update_file(
    project_id: UUID,
    file_id: UUID,
    payload: ProjectFileUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Project:
    return ProjectService(db).update_file(user, project_id, file_id, payload)


@router.delete("/{project_id}/files/{file_id}", response_model=ProjectOut)
def delete_file(
    project_id: UUID,
    file_id: UUID,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Project:
    return ProjectService(db).delete_file(user, project_id, file_id)
