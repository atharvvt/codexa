"""Project and file persistence. Callers must already have checked ownership."""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.language import Language
from app.models.project import Project
from app.models.project_file import ProjectFile


class ProjectRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def language_by_slug(self, slug: str) -> Language | None:
        statement = select(Language).where(Language.slug == slug, Language.is_active.is_(True))
        return self.db.scalar(statement)

    def list_for_user(self, user_id: UUID) -> list[Project]:
        statement = (
            select(Project)
            .where(Project.user_id == user_id)
            .order_by(Project.updated_at.desc())
        )
        return list(self.db.scalars(statement))

    def get(self, project_id: UUID) -> Project | None:
        statement = (
            select(Project)
            .where(Project.id == project_id)
            .options(selectinload(Project.files))
        )
        return self.db.scalar(statement)

    def add(self, project: Project) -> Project:
        self.db.add(project)
        self.db.commit()
        self.db.refresh(project)
        return self.get(project.id) or project

    def save(self, project: Project) -> Project:
        self.db.commit()
        return self.get(project.id) or project

    def delete(self, project: Project) -> None:
        self.db.delete(project)
        self.db.commit()

    def get_file(self, project_id: UUID, file_id: UUID) -> ProjectFile | None:
        statement = select(ProjectFile).where(
            ProjectFile.id == file_id,
            ProjectFile.project_id == project_id,
        )
        return self.db.scalar(statement)
