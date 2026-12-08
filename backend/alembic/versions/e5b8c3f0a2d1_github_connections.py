"""GitHub connections and project remote metadata.

Revision ID: e5b8c3f0a2d1
Revises: d4a7b2e9c1f3
Create Date: 2026-12-08
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "e5b8c3f0a2d1"
down_revision: Union[str, Sequence[str], None] = "d4a7b2e9c1f3"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "github_connections",
        sa.Column("id", sa.UUID(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("user_id", sa.UUID(), nullable=False),
        sa.Column("github_user_id", sa.BigInteger(), nullable=False),
        sa.Column("github_login", sa.String(length=100), nullable=False),
        sa.Column("avatar_url", sa.Text(), nullable=True),
        sa.Column("access_token_encrypted", sa.Text(), nullable=False),
        sa.Column("token_scope", sa.String(length=255), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", name="uq_github_connections_user_id"),
    )
    op.add_column("projects", sa.Column("github_owner", sa.String(length=100), nullable=True))
    op.add_column("projects", sa.Column("github_repo", sa.String(length=200), nullable=True))
    op.add_column("projects", sa.Column("github_branch", sa.String(length=255), nullable=True))


def downgrade() -> None:
    op.drop_column("projects", "github_branch")
    op.drop_column("projects", "github_repo")
    op.drop_column("projects", "github_owner")
    op.drop_table("github_connections")
