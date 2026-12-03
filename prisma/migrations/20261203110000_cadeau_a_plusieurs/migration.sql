-- Cadeau à plusieurs : participations anonymes annoncées par les proches.
-- AlterTable
ALTER TABLE "IdeeListe" ADD COLUMN     "aPlusieurs" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Participation" (
    "id" TEXT NOT NULL,
    "ideeId" TEXT NOT NULL,
    "montant" DOUBLE PRECISION NOT NULL,
    "jeton" TEXT NOT NULL,
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Participation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Participation_ideeId_jeton_key" ON "Participation"("ideeId", "jeton");

-- AddForeignKey
ALTER TABLE "Participation" ADD CONSTRAINT "Participation_ideeId_fkey" FOREIGN KEY ("ideeId") REFERENCES "IdeeListe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

