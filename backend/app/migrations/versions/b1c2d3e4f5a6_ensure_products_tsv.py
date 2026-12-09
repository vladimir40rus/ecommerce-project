"""Ensure products.tsv exists (idempotent)

Revision ID: b1c2d3e4f5a6
Revises: 39b8580197f9
"""
from typing import Sequence, Union

from alembic import op

revision: str = 'b1c2d3e4f5a6'
down_revision: Union[str, Sequence[str], None] = '39b8580197f9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        ALTER TABLE products ADD COLUMN IF NOT EXISTS tsv tsvector
        GENERATED ALWAYS AS (
            setweight(to_tsvector('english', coalesce(name, '')), 'A')
            || setweight(to_tsvector('english', coalesce(description, '')), 'B')
        ) STORED
    """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_products_tsv_gin ON products USING gin (tsv)")


def downgrade() -> None:
    pass
