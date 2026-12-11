-- Manches d'indices et mur d'indices.
-- AlterTable
ALTER TABLE "Groupe" ADD COLUMN     "murOuvertLe" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "mancheId" TEXT;

-- CreateTable
CREATE TABLE "Manche" (
    "id" TEXT NOT NULL,
    "groupeId" TEXT NOT NULL,
    "numero" INTEGER NOT NULL,
    "theme" TEXT NOT NULL,
    "aide" TEXT NOT NULL DEFAULT '',
    "lanceeLe" TIMESTAMP(3),

    CONSTRAINT "Manche_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Manche_groupeId_numero_key" ON "Manche"("groupeId", "numero");

-- CreateIndex
CREATE INDEX "Question_mancheId_idx" ON "Question"("mancheId");

-- CreateIndex
CREATE UNIQUE INDEX "Question_pereId_mancheId_key" ON "Question"("pereId", "mancheId");

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_mancheId_fkey" FOREIGN KEY ("mancheId") REFERENCES "Manche"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Manche" ADD CONSTRAINT "Manche_groupeId_fkey" FOREIGN KEY ("groupeId") REFERENCES "Groupe"("id") ON DELETE CASCADE ON UPDATE CASCADE;

