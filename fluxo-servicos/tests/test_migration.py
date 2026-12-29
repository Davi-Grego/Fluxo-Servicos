import sqlite3
from pathlib import Path

MIGRATIONS = sorted((Path(__file__).resolve().parents[1] / "prisma/migrations").glob("*/migration.sql"))


def test_preserva_contratacao_legada(tmp_path):
    with sqlite3.connect(tmp_path / "legado.db") as db:
        evolucao = next(i for i, m in enumerate(MIGRATIONS) if m.parent.name.endswith("_evolucao_contratacoes"))
        for migration in MIGRATIONS[:evolucao]:
            db.executescript(migration.read_text())
        db.execute("INSERT INTO Categoria(id,nome) VALUES ('c','Teste')")
        for id_, papel in [('u', 'CONTRATANTE'), ('p', 'CONTRATADO')]:
            db.execute("INSERT INTO Usuario(id,nome,email,firebaseUid,papel) VALUES (?,?,?,?,?)",
                       (id_, 'Teste', id_ + '@example.invalid', id_, papel))
        db.execute("INSERT INTO Servico(id,contratadoId,categoriaId,titulo,descricao,preco) VALUES ('s','p','c','T','T',1.25)")
        for status in ['PENDENTE', 'ACEITA', 'EM_ANDAMENTO', 'CANCELADA', 'CONCLUIDA']:
            db.execute("INSERT INTO Contratacao(id,servicoId,contratanteId,status,comprovantePagamento) VALUES (?,'s','u',?,?)",
                       (status, status, b'arquivo legado'))
        db.commit()
        antes = db.execute("SELECT * FROM Contratacao ORDER BY id").fetchall()
        for migration in MIGRATIONS[evolucao:]:
            db.executescript(migration.read_text())
        assert db.execute("SELECT arquivadoEm FROM Servico").fetchone() == (None,)
        depois = db.execute("SELECT * FROM Contratacao ORDER BY id").fetchall()
        assert [row[:len(antes[0])] for row in depois] == antes
        assert db.execute("SELECT DISTINCT unidade,quantidade,unitarioCentavos,totalCentavos,itens FROM Contratacao").fetchall() == [
            ("FIXO", None, None, None, None)]
        assert db.execute("SELECT count(*) FROM Transicao").fetchone() == (0,)
        assert db.execute("PRAGMA integrity_check").fetchone() == ("ok",)
        assert not db.execute("PRAGMA foreign_key_check").fetchall()
