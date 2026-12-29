"""Audita o armazenamento privado. Para quarentena, pare o app e use --offline."""
import argparse
import sqlite3
import time
from pathlib import Path
from uuid import UUID

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("dados", type=Path)
parser.add_argument("--offline", action="store_true", help="mover órfãos para quarentena com a aplicação parada")
args = parser.parse_args()
pasta = args.dados / "evidencias"
banco = (args.dados / "tcc.sqlite3").resolve(strict=True)
with sqlite3.connect(banco.as_uri() + "?mode=ro", uri=True) as db:
    referencias = {chave for linha in db.execute("SELECT arquivoPagamento, arquivoConclusao FROM Contratacao")
                   for chave in linha if chave}
faltando = sum(not (pasta / nome).is_file() for nome in referencias)
if faltando:
    raise SystemExit(f"Evidências referenciadas ausentes: {faltando}. Verifique o backup.")
orfaos = 0
for arquivo in pasta.iterdir() if pasta.exists() else []:
    try:
        nome = str(UUID(arquivo.name))
    except ValueError:
        continue
    if nome != arquivo.name or arquivo.is_symlink() or not arquivo.is_file() or nome in referencias:
        continue
    if time.time() - arquivo.stat().st_mtime < 86400:
        continue
    orfaos += 1
    if args.offline:
        destino = args.dados / "quarentena"
        destino.mkdir(mode=0o700, exist_ok=True)
        if (destino / nome).exists():
            raise SystemExit("Já existe uma cópia em quarentena.")
        arquivo.rename(destino / nome)
print(f"Referências: {len(referencias)}. Órfãos com mais de 24 horas: {orfaos}.")
