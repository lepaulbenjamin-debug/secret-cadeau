-- Pronostic (qui est mon Père Noël ?) et révélation avec compte à rebours.
-- AlterTable
ALTER TABLE "Groupe" ADD COLUMN     "revelationNotifieeLe" TIMESTAMP(3),
ADD COLUMN     "reveleLe" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Participant" ADD COLUMN     "pronosticId" TEXT;

