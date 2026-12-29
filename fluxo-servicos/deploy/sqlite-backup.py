"""Take a consistent pre-migration copy of the production SQLite catalogue."""
import os
import sqlite3
import sys
from contextlib import closing
from pathlib import Path

source, target = map(Path, sys.argv[1:])
source = source.resolve(strict=True)
with closing(sqlite3.connect(source.as_uri() + "?mode=ro", uri=True)) as live:
    fd = os.open(target, os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW | os.O_WRONLY, 0o600)
    os.close(fd)
    with closing(sqlite3.connect(target)) as copy:
        live.backup(copy)
        if copy.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
            raise RuntimeError("Cópia SQLite inválida")
        copy.execute("PRAGMA journal_mode=DELETE")
