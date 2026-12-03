-- Indices anonymes du Père Noël secret (même table que les questions).
-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "indice" BOOLEAN NOT NULL DEFAULT false;

