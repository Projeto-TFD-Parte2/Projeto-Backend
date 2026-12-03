-- AlterEnum
CREATE TYPE "RoleUsuario_new" AS ENUM ('ADMIN', 'MOTORISTA');
ALTER TABLE "usuarios" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "usuarios" ALTER COLUMN "role" TYPE "RoleUsuario_new" USING (
  CASE
    WHEN "role"::text = 'OPERADOR' THEN 'MOTORISTA'::"RoleUsuario_new"
    ELSE "role"::text::"RoleUsuario_new"
  END
);
ALTER TYPE "RoleUsuario" RENAME TO "RoleUsuario_old";
ALTER TYPE "RoleUsuario_new" RENAME TO "RoleUsuario";
DROP TYPE "RoleUsuario_old";
ALTER TABLE "usuarios" ALTER COLUMN "role" SET DEFAULT 'MOTORISTA';
