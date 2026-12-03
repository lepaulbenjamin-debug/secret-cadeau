-- Idées : coup de cœur, « occasion acceptée » et rubrique.
-- AlterTable
ALTER TABLE "IdeeListe" ADD COLUMN     "coupDeCoeur" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "occasionOk" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "rubrique" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Souhait" ADD COLUMN     "coupDeCoeur" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "occasionOk" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "rubrique" TEXT NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "Liste" ADD COLUMN     "adresse" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "cagnotte" TEXT NOT NULL DEFAULT '';

