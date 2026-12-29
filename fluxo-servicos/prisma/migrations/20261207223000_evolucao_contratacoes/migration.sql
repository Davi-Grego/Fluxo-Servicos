BEGIN TRANSACTION;
-- CreateTable
CREATE TABLE "Adicional" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "servicoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "precoCentavos" INTEGER NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Adicional_servicoId_fkey" FOREIGN KEY ("servicoId") REFERENCES "Servico" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Mensagem" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "contratacaoId" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "conteudo" TEXT NOT NULL,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lida" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Mensagem_contratacaoId_fkey" FOREIGN KEY ("contratacaoId") REFERENCES "Contratacao" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Mensagem_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "Usuario" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Nota" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "contratacaoId" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "conteudo" TEXT NOT NULL,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "origem" TEXT NOT NULL DEFAULT 'MANUAL',
    "transicaoId" INTEGER,
    CONSTRAINT "Nota_contratacaoId_fkey" FOREIGN KEY ("contratacaoId") REFERENCES "Contratacao" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Nota_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "Usuario" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Nota_transicaoId_fkey" FOREIGN KEY ("transicaoId") REFERENCES "Transicao" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Transicao" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "contratacaoId" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "conteudo" TEXT NOT NULL,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "anterior" TEXT,
    "destino" TEXT NOT NULL,
    "evidencia" TEXT NOT NULL,
    CONSTRAINT "Transicao_contratacaoId_fkey" FOREIGN KEY ("contratacaoId") REFERENCES "Contratacao" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Transicao_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "Usuario" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Preserve the original tables, rowids, media and unknown historical prices.
ALTER TABLE Servico ADD COLUMN precoCentavos INTEGER;
ALTER TABLE Servico ADD COLUMN unidade TEXT NOT NULL DEFAULT 'FIXO';
ALTER TABLE Contratacao ADD COLUMN unidade TEXT NOT NULL DEFAULT 'FIXO';
ALTER TABLE Contratacao ADD COLUMN quantidade INTEGER;
ALTER TABLE Contratacao ADD COLUMN unitarioCentavos INTEGER;
ALTER TABLE Contratacao ADD COLUMN totalCentavos INTEGER;
ALTER TABLE Contratacao ADD COLUMN itens JSONB;
ALTER TABLE Contratacao ADD COLUMN arquivoPagamento TEXT;
ALTER TABLE Contratacao ADD COLUMN arquivoConclusao TEXT;
CREATE INDEX Servico_contratadoId_criadoEm_idx ON Servico(contratadoId, criadoEm);
CREATE INDEX Contratacao_contratanteId_criadoEm_idx ON Contratacao(contratanteId, criadoEm);
CREATE INDEX Contratacao_servicoId_criadoEm_idx ON Contratacao(servicoId, criadoEm);

-- CreateIndex
CREATE INDEX "Adicional_servicoId_ativo_idx" ON "Adicional"("servicoId", "ativo");

-- CreateIndex
CREATE INDEX "Mensagem_contratacaoId_lida_autorId_idx" ON "Mensagem"("contratacaoId", "lida", "autorId");

-- CreateIndex
CREATE INDEX "Mensagem_contratacaoId_id_idx" ON "Mensagem"("contratacaoId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Nota_transicaoId_key" ON "Nota"("transicaoId");

-- CreateIndex
CREATE INDEX "Nota_contratacaoId_id_idx" ON "Nota"("contratacaoId", "id");

-- CreateIndex
CREATE INDEX "Transicao_contratacaoId_id_idx" ON "Transicao"("contratacaoId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Transicao_contratacaoId_destino_key" ON "Transicao"("contratacaoId", "destino");

COMMIT;
