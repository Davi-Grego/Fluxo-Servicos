"""Provision the upstream default categories without creating demo users."""
import sqlite3
import sys
from contextlib import closing
from pathlib import Path
from uuid import uuid4

categories = (
    "Limpeza", "Reparos", "Jardinagem", "Aulas particulares", "Desenvolvimento", "Design",
)

database = Path(sys.argv[1]).resolve(strict=True)
with closing(sqlite3.connect(database.as_uri() + "?mode=rw", uri=True, timeout=10)) as connection:
    with connection:
        connection.executemany(
            'INSERT INTO "Categoria" (id, nome) VALUES (?, ?) ON CONFLICT(nome) DO NOTHING',
            [(str(uuid4()), category) for category in categories],
        )
