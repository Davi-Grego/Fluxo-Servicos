BEGIN;
CREATE INDEX "Usuario_bloqueado_criadoEm_id_idx" ON "Usuario"("bloqueado", "criadoEm", "id");
CREATE INDEX "Usuario_bloqueado_papel_criadoEm_id_idx" ON "Usuario"("bloqueado", "papel", "criadoEm", "id");
CREATE INDEX "Servico_arquivadoEm_criadoEm_id_idx" ON "Servico"("arquivadoEm", "criadoEm", "id");
CREATE INDEX "Servico_arquivadoEm_visivel_idx" ON "Servico"("arquivadoEm", "visivel");
CREATE INDEX "Contratacao_criadoEm_id_idx" ON "Contratacao"("criadoEm", "id");
CREATE INDEX "Contratacao_status_criadoEm_id_idx" ON "Contratacao"("status", "criadoEm", "id");
CREATE INDEX "Denuncia_criadoEm_id_idx" ON "Denuncia"("criadoEm", "id");
CREATE INDEX "Denuncia_status_criadoEm_id_idx" ON "Denuncia"("status", "criadoEm", "id");
CREATE INDEX "Denuncia_denuncianteId_criadoEm_id_idx" ON "Denuncia"("denuncianteId", "criadoEm", "id");
-- SQLite uses NOCASE indexes for prefix LIKE. Keep collation explicit in SQL.
CREATE INDEX "Usuario_nome_admin_idx" ON "Usuario"("nome" COLLATE NOCASE);
CREATE INDEX "Usuario_email_admin_idx" ON "Usuario"("email" COLLATE NOCASE);
CREATE INDEX "Servico_titulo_admin_idx" ON "Servico"("titulo" COLLATE NOCASE);
COMMIT;
