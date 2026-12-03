-- Après la fête : mot joint à une réservation, levée de la surprise, merci.
-- AlterTable
ALTER TABLE "IdeeListe" ADD COLUMN     "mot" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Liste" ADD COLUMN     "merci" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "reveleLe" TIMESTAMP(3);

