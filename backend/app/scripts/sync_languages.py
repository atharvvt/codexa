"""CLI: python -m app.scripts.sync_languages"""

from __future__ import annotations

from app.database.connection import SessionLocal
from app.services.language_sync import sync_languages


def main() -> None:
    db = SessionLocal()
    try:
        changes = sync_languages(db)
    finally:
        db.close()

    print("Language sync complete:")
    for change in changes:
        status = "active" if change.is_active else "inactive"
        print(
            f"  - {change.slug}: judge0_id={change.judge0_language_id} "
            f"version={change.version!r} matched={change.matched_name!r} [{status}]"
        )


if __name__ == "__main__":
    main()
