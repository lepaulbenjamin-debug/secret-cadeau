-- Liste créée pour quelqu'un d'autre : le créateur suit les réservations et peut réserver.
-- AlterTable
ALTER TABLE "Liste" ADD COLUMN     "pourAutre" BOOLEAN NOT NULL DEFAULT false;
