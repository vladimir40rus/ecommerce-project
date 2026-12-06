"""add comment_date default now

Revision ID: 39b8580197f9
Revises: d4921d43b8c9
Create Date: 2026-09-21 23:57:11.411771

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '39b8580197f9'
down_revision: Union[str, Sequence[str], None] = 'd4921d43b8c9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add DEFAULT now() to reviews.comment_date."""
    op.alter_column(
        'reviews',
        'comment_date',
        server_default=sa.text('now()'),
        existing_type=sa.DateTime(),
        existing_nullable=False,
    )


def downgrade() -> None:
    """Remove DEFAULT now() from reviews.comment_date."""
    op.alter_column(
        'reviews',
        'comment_date',
        server_default=None,
        existing_type=sa.DateTime(),
        existing_nullable=False,
    )
