"""cifra las claves de OpenAI y Gemini que se guardaban en claro (L-S6)

Revision ID: 0024
Revises: 0023
Create Date: 2026-12-22 00:00:00.000000

Idempotente: un valor que ya descifra correctamente no se vuelve a cifrar.
El downgrade no descifra (dejar los valores cifrados es seguro: la lectura
tolera ambos formatos).
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

from app.core.crypto_utils import decrypt, encrypt

revision: str = "0024"
down_revision: Union[str, None] = "0023"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_KEYS = ("openai_api_key", "gemini_api_key")


def upgrade() -> None:
    conn = op.get_bind()
    rows = conn.execute(
        sa.text("SELECT id, value FROM settings WHERE key IN :keys AND value IS NOT NULL AND value <> ''")
        .bindparams(sa.bindparam("keys", expanding=True)),
        {"keys": list(_KEYS)},
    ).fetchall()
    for row_id, value in rows:
        try:
            decrypt(value)
            continue  # ya cifrado
        except Exception:
            pass
        conn.execute(
            sa.text("UPDATE settings SET value = :v WHERE id = :id"),
            {"v": encrypt(value), "id": row_id},
        )


def downgrade() -> None:
    pass
