"""CLI: python -m app.scripts.prune_executions  (schedule daily)"""

from __future__ import annotations

from app.core.config import settings
from app.database.connection import SessionLocal
from app.services.retention import prune_executions


def main() -> None:
    db = SessionLocal()
    try:
        result = prune_executions(db)
    finally:
        db.close()

    print(
        f"Execution retention: cleared {result.ip_hashes_cleared} ip_hash value(s) older than "
        f"{settings.execution_ip_hash_retention_hours}h; deleted {result.rows_deleted} row(s) "
        f"older than {settings.execution_retention_days}d."
    )


if __name__ == "__main__":
    main()
