ALTER TABLE "Usuario" ADD COLUMN "visivel" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Servico" ADD COLUMN "visivel" BOOLEAN NOT NULL DEFAULT true;

UPDATE "Usuario"
SET "papel" = 'CONTRATANTE'
WHERE "papel" = 'ADMIN'
  AND lower("email") <> 'davigrns@gmail.com';

UPDATE "Usuario"
SET "papel" = 'ADMIN'
WHERE lower("email") = 'davigrns@gmail.com';
