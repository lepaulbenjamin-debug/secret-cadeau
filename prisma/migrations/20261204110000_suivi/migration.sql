-- Listes suivies : le calendrier des proches et son rappel par e-mail.
-- CreateTable
CREATE TABLE "Suivi" (
    "id" TEXT NOT NULL,
    "compteId" TEXT NOT NULL,
    "listeId" TEXT NOT NULL,
    "rappelLe" TIMESTAMP(3),
    "creeLe" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Suivi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Suivi_listeId_idx" ON "Suivi"("listeId");

-- CreateIndex
CREATE UNIQUE INDEX "Suivi_compteId_listeId_key" ON "Suivi"("compteId", "listeId");

-- AddForeignKey
ALTER TABLE "Suivi" ADD CONSTRAINT "Suivi_compteId_fkey" FOREIGN KEY ("compteId") REFERENCES "Compte"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Suivi" ADD CONSTRAINT "Suivi_listeId_fkey" FOREIGN KEY ("listeId") REFERENCES "Liste"("id") ON DELETE CASCADE ON UPDATE CASCADE;

