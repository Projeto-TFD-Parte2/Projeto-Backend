/*
  Warnings:

  - A unique constraint covering the columns `[id_usuario]` on the table `motoristas` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "motoristas" ADD COLUMN     "id_usuario" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "motoristas_id_usuario_key" ON "motoristas"("id_usuario");

-- AddForeignKey
ALTER TABLE "motoristas" ADD CONSTRAINT "motoristas_id_usuario_fkey" FOREIGN KEY ("id_usuario") REFERENCES "usuarios"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;
