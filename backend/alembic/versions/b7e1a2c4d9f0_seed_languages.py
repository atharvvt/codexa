"""Seed MVP languages from Judge0 CE.

IDs were read from https://ce.judge0.com/languages on 2026-12-07.
Re-seed if a self-hosted Judge0 deployment uses different identifiers.
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "b7e1a2c4d9f0"
down_revision: Union[str, Sequence[str], None] = "fc2cc1b1b5b6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

LANGUAGES = [
    {"name": "Python", "slug": "python", "judge0_language_id": 109, "version": "3.13.2"},
    {"name": "Java", "slug": "java", "judge0_language_id": 91, "version": "JDK 17.0.6"},
    {"name": "C", "slug": "c", "judge0_language_id": 103, "version": "GCC 14.1.0"},
    {"name": "C++", "slug": "cpp", "judge0_language_id": 105, "version": "GCC 14.1.0"},
    {"name": "JavaScript", "slug": "javascript", "judge0_language_id": 102, "version": "Node.js 22.08.0"},
    {"name": "Go", "slug": "go", "judge0_language_id": 107, "version": "1.23.5"},
]


def upgrade() -> None:
    languages = sa.table(
        "languages",
        sa.column("name", sa.String),
        sa.column("slug", sa.String),
        sa.column("judge0_language_id", sa.Integer),
        sa.column("version", sa.String),
        sa.column("is_active", sa.Boolean),
    )
    op.bulk_insert(
        languages,
        [{**row, "is_active": True} for row in LANGUAGES],
    )


def downgrade() -> None:
    op.execute(
        sa.text("DELETE FROM languages WHERE slug IN ('python', 'java', 'c', 'cpp', 'javascript', 'go')")
    )
