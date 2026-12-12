-- Manches : type (sur soi, sur un tiers, libre) et sujet d'un indice sur un tiers.
-- AlterTable
ALTER TABLE "Manche" ADD COLUMN     "type" TEXT NOT NULL DEFAULT 'libre';

-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "sujetId" TEXT;

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_sujetId_fkey" FOREIGN KEY ("sujetId") REFERENCES "Participant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

