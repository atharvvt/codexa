"""Execution persistence and rate-limit counts."""

from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.execution import Execution


class ExecutionRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def list_for_user(self, user_id: UUID, limit: int = 50) -> list[Execution]:
        statement = (
            select(Execution)
            .where(Execution.user_id == user_id)
            .order_by(Execution.created_at.desc())
            .limit(limit)
        )
        return list(self.db.scalars(statement))

    def add(self, execution: Execution) -> Execution:
        self.db.add(execution)
        self.db.commit()
        self.db.refresh(execution)
        return execution

    def count_recent_for_user(self, user_id: UUID, *, window_seconds: int = 60) -> int:
        since = datetime.now(UTC) - timedelta(seconds=window_seconds)
        statement = select(func.count()).select_from(Execution).where(
            Execution.user_id == user_id,
            Execution.created_at >= since,
        )
        return int(self.db.scalar(statement) or 0)

    def count_recent_for_ip(self, ip_hash: str, *, window_seconds: int = 60) -> int:
        since = datetime.now(UTC) - timedelta(seconds=window_seconds)
        statement = select(func.count()).select_from(Execution).where(
            Execution.ip_hash == ip_hash,
            Execution.created_at >= since,
        )
        return int(self.db.scalar(statement) or 0)
