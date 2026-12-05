-- AlterTable
ALTER TABLE "motoristas" ADD COLUMN IF NOT EXISTS "id_usuario" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "motoristas_id_usuario_key" ON "motoristas"("id_usuario");

-- AddForeignKey
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'motoristas_id_usuario_fkey'
      AND conrelid = '"motoristas"'::regclass
  ) THEN
    ALTER TABLE "motoristas"
      ADD CONSTRAINT "motoristas_id_usuario_fkey"
      FOREIGN KEY ("id_usuario") REFERENCES "usuarios"("id_usuario")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
