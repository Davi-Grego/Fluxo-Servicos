CREATE TABLE "LegalAcceptance" (
  "usuarioId" TEXT NOT NULL, "documento" TEXT NOT NULL, "versao" TEXT NOT NULL,
  "tipo" TEXT NOT NULL, "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY ("usuarioId","documento","versao"),
  FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "LegalAcceptance_documento_versao_criadoEm_idx" ON "LegalAcceptance"("documento","versao","criadoEm");
CREATE TABLE "PrivacyRequest" (
  "id" TEXT NOT NULL PRIMARY KEY, "usuarioId" TEXT NOT NULL, "tipo" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'ABERTO', "motivo" TEXT, "resposta" TEXT,
  "abertoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, "prazoEm" DATETIME, "atualizadoEm" DATETIME NOT NULL,
  FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "PrivacyRequest_usuarioId_abertoEm_id_idx" ON "PrivacyRequest"("usuarioId","abertoEm","id");
CREATE INDEX "PrivacyRequest_status_abertoEm_id_idx" ON "PrivacyRequest"("status","abertoEm","id");
CREATE INDEX "PrivacyRequest_tipo_abertoEm_id_idx" ON "PrivacyRequest"("tipo","abertoEm","id");
CREATE TABLE "PrivacyAction" (
  "id" TEXT NOT NULL PRIMARY KEY, "pedidoId" TEXT NOT NULL, "operadorId" TEXT NOT NULL,
  "acao" TEXT NOT NULL, "justificativa" TEXT NOT NULL, "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("pedidoId") REFERENCES "PrivacyRequest"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "PrivacyAction_pedidoId_criadoEm_id_idx" ON "PrivacyAction"("pedidoId","criadoEm","id");
CREATE TABLE "PrivacyDeletion" ("digest" TEXT NOT NULL PRIMARY KEY, "concluidoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE UNIQUE INDEX "PrivacyRequest_exclusao_aberta" ON "PrivacyRequest"("usuarioId")
WHERE "tipo" = 'ELIMINAR_CONTA' AND "status" IN ('ABERTO','EM_ANALISE','EM_EXECUCAO');
ALTER TABLE "Perfil" ADD COLUMN "exibirContatos" BOOLEAN NOT NULL DEFAULT false;
