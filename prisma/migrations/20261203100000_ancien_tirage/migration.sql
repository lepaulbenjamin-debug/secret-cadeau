-- Reconduction d'un groupe : le tirage précédent, pour ne pas retomber sur la même personne.
-- CreateTable
CREATE TABLE "AncienTirage" (
    "id" TEXT NOT NULL,
    "groupeId" TEXT NOT NULL,
    "deId" TEXT NOT NULL,
    "pourId" TEXT NOT NULL,

    CONSTRAINT "AncienTirage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AncienTirage_groupeId_idx" ON "AncienTirage"("groupeId");

-- AddForeignKey
ALTER TABLE "AncienTirage" ADD CONSTRAINT "AncienTirage_groupeId_fkey" FOREIGN KEY ("groupeId") REFERENCES "Groupe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "Groupe" ADD COLUMN     "sansRepetition" BOOLEAN;

