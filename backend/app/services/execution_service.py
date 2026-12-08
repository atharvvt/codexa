"""Create and list executions. Browser never talks to Judge0 directly."""

from __future__ import annotations

import hashlib
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.execution import Execution
from app.models.language import Language
from app.models.project import Project
from app.models.user import User
from app.repositories.execution_repository import ExecutionRepository
from app.schemas.execution import ExecuteRequest, ExecuteResponse
from app.services.judge0 import JUDGE0_MULTIFILE_LANGUAGE_ID, Judge0Error, get_judge0_client
from app.services.multifile_run import RunFile, build_additional_files_b64


class ExecutionService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = ExecutionRepository(db)

    def list_for_user(self, user: User) -> list[Execution]:
        return self.repo.list_for_user(user.id)

    def execute(
        self,
        payload: ExecuteRequest,
        *,
        user: User | None,
        client_ip: str | None,
    ) -> ExecuteResponse:
        if not settings.judge0_base_url:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Code execution is not configured",
            )

        stdin = payload.stdin or ""
        if len(stdin.encode("utf-8")) > settings.execute_max_stdin_bytes:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Stdin too large")

        language = self._language_by_slug(payload.language_slug)
        ip_hash = self._hash_ip(client_ip) if client_ip else None
        self._enforce_rate_limit(user=user, ip_hash=ip_hash)

        project_id = self._resolve_project_id(payload.project_id, user)
        use_multifile = payload.files is not None and len(payload.files) >= 2

        if use_multifile:
            run_files = [RunFile(path=f.path, content=f.content) for f in payload.files or []]
            entry_path = (payload.entry_path or "").strip() or self._infer_entry_path(
                run_files, payload.source
            )
            additional_files_b64 = build_additional_files_b64(
                language_slug=language.slug,
                files=run_files,
                entry_path=entry_path,
            )
            snapshot = {
                "mode": "multifile",
                "entry_path": entry_path,
                "files": [{"path": f.path, "content": f.content} for f in run_files],
            }
            judge0_language_id = JUDGE0_MULTIFILE_LANGUAGE_ID
            source_for_judge0: str | None = None
        else:
            source_bytes = len(payload.source.encode("utf-8"))
            if source_bytes > settings.execute_max_source_bytes:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Source too large")
            additional_files_b64 = None
            snapshot = {"files": [{"path": "main", "content": payload.source}]}
            judge0_language_id = language.judge0_language_id
            source_for_judge0 = payload.source

        execution = Execution(
            project_id=project_id,
            user_id=user.id if user else None,
            language_id=language.id,
            status="queued",
            ip_hash=ip_hash,
            stdin=stdin or None,
            source_snapshot=snapshot,
        )
        execution = self.repo.add(execution)

        try:
            client = get_judge0_client()
            if use_multifile and not client.supports_multifile():
                raise Judge0Error(
                    "Multi-file execution is not available on this Judge0 host (language 89 missing)"
                )
            result = client.create_submission(
                language_id=judge0_language_id,
                source=source_for_judge0,
                stdin=stdin or None,
                additional_files_b64=additional_files_b64,
            )
        except Judge0Error as exc:
            execution.status = "failed"
            execution.stderr = self._cap(str(exc))
            self.db.commit()
            self.db.refresh(execution)
            return self._to_response(execution, language.slug)

        stderr_parts = [part for part in (result.compile_output, result.stderr) if part]
        execution.judge0_token = result.token
        execution.status = result.status if result.status in {
            "queued",
            "processing",
            "completed",
            "failed",
            "cancelled",
        } else "failed"
        execution.stdout = self._cap(result.stdout)
        execution.stderr = self._cap("\n".join(stderr_parts) if stderr_parts else None)
        execution.execution_time = (
            Decimal(str(result.execution_time)) if result.execution_time is not None else None
        )
        execution.memory_kb = result.memory_kb
        self.db.commit()
        self.db.refresh(execution)
        return self._to_response(execution, language.slug)

    @staticmethod
    def _infer_entry_path(files: list[RunFile], source: str) -> str:
        for item in files:
            if item.content == source:
                return item.path
        return files[0].path

    def _language_by_slug(self, slug: str) -> Language:
        language = self.db.scalar(
            select(Language).where(Language.slug == slug, Language.is_active.is_(True))
        )
        if language is None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Unknown language")
        return language

    def _resolve_project_id(self, project_id: UUID | None, user: User | None) -> UUID | None:
        if project_id is None:
            return None
        project = self.db.get(Project, project_id)
        if project is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
        if project.visibility == "private":
            if user is None or project.user_id != user.id:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
        return project.id

    def _enforce_rate_limit(self, *, user: User | None, ip_hash: str | None) -> None:
        limit = settings.execute_rate_limit_per_minute
        if user is not None:
            count = self.repo.count_recent_for_user(user.id)
        elif ip_hash is not None:
            count = self.repo.count_recent_for_ip(ip_hash)
        else:
            return
        if count >= limit:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Execution rate limit exceeded",
            )

    def _hash_ip(self, ip: str) -> str:
        material = f"{settings.jwt_secret}:{ip}"
        return hashlib.sha256(material.encode("utf-8")).hexdigest()

    def _cap(self, value: str | None) -> str | None:
        if value is None:
            return None
        max_chars = settings.execute_max_output_chars
        if len(value) <= max_chars:
            return value
        return value[:max_chars] + "\n...[truncated]"

    def _to_response(self, execution: Execution, language_slug: str) -> ExecuteResponse:
        return ExecuteResponse(
            id=execution.id,
            status=execution.status,
            stdout=execution.stdout,
            stderr=execution.stderr,
            execution_time=execution.execution_time,
            memory_kb=execution.memory_kb,
            language_id=execution.language_id,
            language_slug=language_slug,
            created_at=execution.created_at,
        )
