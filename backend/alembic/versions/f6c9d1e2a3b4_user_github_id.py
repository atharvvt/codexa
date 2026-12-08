"""Add users.github_user_id for Sign in with GitHub.

Revision ID: f6c9d1e2a3b4
Revises: e5b8c3f0a2d1
Create Date: 2026-12-08
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "f6c9d1e2a3b4"
down_revision: Union[str, Sequence[str], None] = "e5b8c3f0a2d1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("users", sa.Column("github_user_id", sa.BigInteger(), nullable=True))
    op.create_unique_constraint("uq_users_github_user_id", "users", ["github_user_id"])


def downgrade() -> None:
    op.drop_constraint("uq_users_github_user_id", "users", type_="unique")
    op.drop_column("users", "github_user_id")
