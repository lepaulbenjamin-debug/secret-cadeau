-- « Ma fiche cadeaux » du compte : tailles, goûts, à éviter, déjà là.
-- AlterTable
ALTER TABLE "Compte" ADD COLUMN     "ficheAime" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "ficheDeja" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "ficheEvite" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "ficheTailles" TEXT NOT NULL DEFAULT '';

