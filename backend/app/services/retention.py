"""Execution log retention: clear IP hashes early, delete old rows."""

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.execution import Execution


@dataclass(frozen=True)
class PruneResult:
    ip_hashes_cleared: int
    rows_deleted: int


def prune_executions(db: Session, now: datetime | None = None) -> PruneResult:
    now = now or datetime.now(UTC)
    ip_cutoff = now - timedelta(hours=settings.execution_ip_hash_retention_hours)
    row_cutoff = now - timedelta(days=settings.execution_retention_days)

    cleared = db.execute(
        update(Execution)
        .where(Execution.created_at < ip_cutoff, Execution.ip_hash.is_not(None))
        .values(ip_hash=None)
    ).rowcount
    deleted = db.execute(delete(Execution).where(Execution.created_at < row_cutoff)).rowcount
    db.commit()
    return PruneResult(ip_hashes_cleared=cleared or 0, rows_deleted=deleted or 0)
