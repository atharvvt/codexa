"""Saved stdin per project.

Revision ID: d4a7b2e9c1f3
Revises: c3f8e9a1b2d4
Create Date: 2026-12-07
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "d4a7b2e9c1f3"
down_revision: Union[str, Sequence[str], None] = "c3f8e9a1b2d4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("projects", sa.Column("stdin", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("projects", "stdin")
