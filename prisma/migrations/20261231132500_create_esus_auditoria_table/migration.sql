-- CreateTable (idempotente para deploy seguro em produção)
CREATE TABLE IF NOT EXISTS "auditoria_esus" (
    "id_auditoria_esus" SERIAL NOT NULL,
    "id_usuario" INTEGER,
    "usuario_email" VARCHAR(160),
    "usuario_role" "RoleUsuario",
    "acao" VARCHAR(60) NOT NULL,
    "documento_consultado" VARCHAR(30),
    "esus_cidadao_id" VARCHAR(40),
    "origem_cache" BOOLEAN NOT NULL DEFAULT false,
    "sucesso" BOOLEAN NOT NULL DEFAULT true,
    "detalhe" VARCHAR(255),
    "ip" VARCHAR(64),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auditoria_esus_pkey" PRIMARY KEY ("id_auditoria_esus")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "auditoria_esus_id_usuario_created_at_idx" ON "auditoria_esus"("id_usuario", "created_at");
CREATE INDEX IF NOT EXISTS "auditoria_esus_acao_created_at_idx" ON "auditoria_esus"("acao", "created_at");
CREATE INDEX IF NOT EXISTS "auditoria_esus_esus_cidadao_id_idx" ON "auditoria_esus"("esus_cidadao_id");
