import "server-only";

import { lienAffiche } from "./affiliation";
import { amazonApiConfiguree, rechercherAmazon } from "./amazon-api";
import { JEUX, lienRecherche, type Jeu } from "./jeux";
import { prisma } from "./prisma";

/** Amazon demande de ne pas garder images et fiches plus d'un jour : au-delà, on ne s'en sert plus. */
const VALIDITE_MS = 26 * 3600 * 1000;

const sansAccents = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** Le produit trouvé parle-t-il bien de ce jeu ? (le premier mot significatif du nom doit figurer dans le titre) */
export function correspond(jeu: Pick<Jeu, "nom">, titre: string): boolean {
  const mots = sansAccents(jeu.nom.replace(/\(.*?\)/g, "")).split(/[^a-z0-9]+/).filter((m) => m.length >= 3 && !["les", "des", "jeu", "the"].includes(m));
  const t = sansAccents(titre);
  return mots.length === 0 || t.includes(mots[0]);
}

/**
 * Chaque nuit : pour chaque jeu du conseiller, la fiche Amazon (ASIN), l'image,
 * et si le produit est noté 4 étoiles ou plus. Deux recherches par jeu, une
 * requête par seconde (le débit de l'API).
 */
export async function rafraichirJeuxAmazon({
  pause = 1100,
  env = process.env as Record<string, string | undefined>,
  fetcher = fetch as typeof fetch,
  jeux = JEUX as readonly Jeu[],
} = {}) {
  const bilan = { jeux: 0, trouves: 0, bienNotes: 0, refus: 0 };
  if (!amazonApiConfiguree(env)) return { ...bilan, motif: "API Amazon non configurée" };
  const attendre = () => new Promise((r) => setTimeout(r, pause));
  for (const jeu of jeux) {
    bilan.jeux++;
    const mots = `${jeu.nom.replace(/\(.*?\)/g, "").trim()} jeu de société`;
    const trouves = await rechercherAmazon(mots, { nombre: 5 }, env, fetcher);
    await attendre();
    if (!trouves) {
      bilan.refus++;
      continue;
    }
    const choix = trouves.find((t) => t.image && correspond(jeu, t.titre));
    if (!choix) continue;
    bilan.trouves++;
    const bienNotes = await rechercherAmazon(mots, { nombre: 10, minNote: 4 }, env, fetcher);
    await attendre();
    const bienNote = Boolean(bienNotes?.some((t) => t.asin === choix.asin));
    if (bienNote) bilan.bienNotes++;
    await prisma.jeuAmazon.upsert({
      where: { id: jeu.id },
      create: { id: jeu.id, asin: choix.asin, image: choix.image, titre: choix.titre.slice(0, 200), bienNote },
      update: { asin: choix.asin, image: choix.image, titre: choix.titre.slice(0, 200), bienNote },
    });
  }
  return bilan;
}

export type InfosJeu = { url: string; affilie: boolean; image: string; bienNote: boolean };

/**
 * Pour la page du conseiller : le lien (la fiche Amazon si on la connaît, une
 * recherche sinon, avec notre identifiant), l'image et la note, à jour du jour.
 */
export async function infosJeux(maintenant = new Date()): Promise<Record<string, InfosJeu>> {
  const lignes = await prisma.jeuAmazon
    .findMany({ where: { majLe: { gte: new Date(maintenant.getTime() - VALIDITE_MS) } } })
    .catch(() => []);
  const parId = new Map(lignes.map((l) => [l.id, l]));
  return Object.fromEntries(
    JEUX.map((j) => {
      const l = parId.get(j.id);
      const lien = lienAffiche(l ? `https://www.amazon.fr/dp/${l.asin}` : lienRecherche(j));
      return [j.id, { ...lien, image: l?.image ?? "", bienNote: l?.bienNote ?? false }];
    }),
  );
}
