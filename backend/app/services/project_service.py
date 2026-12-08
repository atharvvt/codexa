"""Project CRUD with ownership checks on every private operation."""

import io
import zipfile
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.project import Project
from app.models.project_file import ProjectFile
from app.models.user import User
from app.repositories.project_repository import ProjectRepository
from app.schemas.project import ProjectCreate, ProjectFileCreate, ProjectFileUpdate, ProjectUpdate


class ProjectService:
    def __init__(self, db: Session) -> None:
        self.repo = ProjectRepository(db)

    def list_owned(self, user: User) -> list[Project]:
        return self.repo.list_for_user(user.id)

    def create(self, user: User, payload: ProjectCreate) -> Project:
        language = self.repo.language_by_slug(payload.language_slug)
        if language is None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unknown language")
        project = Project(
            user_id=user.id,
            language_id=language.id,
            name=payload.name.strip(),
            description=payload.description,
            visibility=payload.visibility,
        )
        project.files.append(
            ProjectFile(
                file_name=payload.entrypoint_name,
                file_path=payload.entrypoint_name,
                content=payload.content,
                is_entrypoint=True,
            )
        )
        return self.repo.add(project)

    def get_readable(self, project_id: UUID, user: User | None) -> Project:
        project = self._require(project_id)
        if project.visibility == "private" and (user is None or project.user_id != user.id):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
        return project

    def fork(self, user: User, project_id: UUID) -> Project:
        source = self.get_readable(project_id, user)
        copy = Project(
            user_id=user.id,
            language_id=source.language_id,
            name=source.name if source.user_id != user.id else f"{source.name} (copy)",
            description=source.description,
            visibility="private",
            stdin=source.stdin,
        )
        for f in source.files:
            copy.files.append(
                ProjectFile(
                    file_name=f.file_name,
                    file_path=f.file_path,
                    content=f.content,
                    is_entrypoint=f.is_entrypoint,
                )
            )
        return self.repo.add(copy)

    def update(self, user: User, project_id: UUID, payload: ProjectUpdate) -> Project:
        project = self._owned(user, project_id)
        if payload.name is not None:
            project.name = payload.name.strip()
        if payload.description is not None:
            project.description = payload.description
        if payload.visibility is not None:
            project.visibility = payload.visibility
        if payload.stdin is not None:
            project.stdin = payload.stdin
        if payload.language_slug is not None:
            language = self.repo.language_by_slug(payload.language_slug)
            if language is None:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unknown language")
            project.language_id = language.id
        return self.repo.save(project)

    def delete(self, user: User, project_id: UUID) -> None:
        project = self._owned(user, project_id)
        self.repo.delete(project)

    def add_file(self, user: User, project_id: UUID, payload: ProjectFileCreate) -> Project:
        project = self._owned(user, project_id)
        path = (payload.file_path or payload.file_name).strip()
        if any(existing.file_path == path for existing in project.files):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="File path already exists")
        if payload.is_entrypoint:
            for existing in project.files:
                existing.is_entrypoint = False
        project.files.append(
            ProjectFile(
                file_name=payload.file_name.strip(),
                file_path=path,
                content=payload.content,
                is_entrypoint=payload.is_entrypoint,
            )
        )
        return self.repo.save(project)

    def update_file(
        self,
        user: User,
        project_id: UUID,
        file_id: UUID,
        payload: ProjectFileUpdate,
    ) -> Project:
        project = self._owned(user, project_id)
        project_file = self.repo.get_file(project_id, file_id)
        if project_file is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")
        if payload.file_name is not None:
            project_file.file_name = payload.file_name.strip()
        if payload.file_path is not None:
            project_file.file_path = payload.file_path.strip()
        if payload.content is not None:
            project_file.content = payload.content
        if payload.is_entrypoint is True:
            for existing in project.files:
                existing.is_entrypoint = existing.id == project_file.id
        elif payload.is_entrypoint is False:
            project_file.is_entrypoint = False
        return self.repo.save(project)

    def delete_file(self, user: User, project_id: UUID, file_id: UUID) -> Project:
        project = self._owned(user, project_id)
        project_file = self.repo.get_file(project_id, file_id)
        if project_file is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")
        project.files.remove(project_file)
        return self.repo.save(project)

    def zip_bytes(self, user: User, project_id: UUID) -> tuple[str, bytes]:
        project = self._owned(user, project_id)
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as archive:
            for f in project.files:
                path = f.file_path.strip().lstrip("/") or f.file_name
                archive.writestr(path, f.content or "")
        safe = "".join(c if c.isalnum() or c in "-_." else "-" for c in project.name)[:80] or "project"
        return f"{safe}.zip", buffer.getvalue()

    def _require(self, project_id: UUID) -> Project:
        project = self.repo.get(project_id)
        if project is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
        return project

    def _owned(self, user: User, project_id: UUID) -> Project:
        project = self._require(project_id)
        if project.user_id != user.id:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
        return project
