-- AlterTable (idempotente para deploy seguro em produção)
ALTER TABLE "pessoas"
  ADD COLUMN IF NOT EXISTS "esus_id" VARCHAR(40),
  ADD COLUMN IF NOT EXISTS "esus_sincronizado_em" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "pessoas_esus_id_key" ON "pessoas"("esus_id");
