"""Nullable executions.user_id and ip_hash for anonymous runs (Option A).

Revision ID: c3f8e9a1b2d4
Revises: b7e1a2c4d9f0
Create Date: 2026-12-07
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "c3f8e9a1b2d4"
down_revision: Union[str, Sequence[str], None] = "b7e1a2c4d9f0"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column(
        "executions",
        "user_id",
        existing_type=sa.UUID(),
        nullable=True,
    )
    op.add_column(
        "executions",
        sa.Column("ip_hash", sa.String(length=64), nullable=True),
    )
    op.create_index("idx_executions_ip_hash_created", "executions", ["ip_hash", "created_at"])


def downgrade() -> None:
    op.drop_index("idx_executions_ip_hash_created", table_name="executions")
    op.drop_column("executions", "ip_hash")
    op.execute("DELETE FROM executions WHERE user_id IS NULL")
    op.alter_column(
        "executions",
        "user_id",
        existing_type=sa.UUID(),
        nullable=False,
    )
