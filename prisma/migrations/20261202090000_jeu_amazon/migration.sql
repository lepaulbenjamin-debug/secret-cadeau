-- Fiche, image et note (4 étoiles et plus) des jeux du conseiller, venues de l'API officielle d'Amazon.
-- CreateTable
CREATE TABLE "JeuAmazon" (
    "id" TEXT NOT NULL,
    "asin" TEXT NOT NULL,
    "image" TEXT NOT NULL DEFAULT '',
    "titre" TEXT NOT NULL DEFAULT '',
    "bienNote" BOOLEAN NOT NULL DEFAULT false,
    "majLe" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JeuAmazon_pkey" PRIMARY KEY ("id")
);

