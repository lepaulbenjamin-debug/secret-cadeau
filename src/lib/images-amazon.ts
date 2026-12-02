import "server-only";

import { asinDe, boutiqueAmazon } from "./affiliation";
import { amazonApiConfiguree, infosAmazonLot } from "./amazon-api";
import { prisma } from "./prisma";

/**
 * Complète l'image des idées qui ont un lien Amazon mais pas d'image (listes
 * des tirages et listes de cadeaux), par l'API officielle : jamais en lisant
 * les pages d'Amazon. On ne touche qu'aux idées SANS image : une image choisie
 * ou retirée à la main n'est pas écrasée… sauf une image vide, par nature.
 *
 * Par lots de 10 ASIN, une requête par seconde (le débit de l'API), et au plus
 * `max` ASIN par passage pour tenir dans la durée d'une fonction.
 */
export async function completerImagesAmazon({
  max = 300,
  pause = 1100,
  env = process.env as Record<string, string | undefined>,
  fetcher = fetch as typeof fetch,
} = {}) {
  const bilan = { asins: 0, trouves: 0, idees: 0, souhaits: 0, appels: 0 };
  if (!amazonApiConfiguree(env)) return { ...bilan, motif: "API Amazon non configurée" };

  const filtre = { image: "", lien: { contains: "amazon." } };
  const [souhaits, idees] = await Promise.all([
    prisma.souhait.findMany({ where: filtre, select: { lien: true }, take: 5000 }),
    prisma.ideeListe.findMany({ where: filtre, select: { lien: true }, take: 5000 }),
  ]);

  // ASIN à chercher, par boutique (amazon.fr, amazon.de…).
  const parBoutique = new Map<string, Set<string>>();
  for (const { lien } of [...souhaits, ...idees]) {
    const b = boutiqueAmazon(lien);
    const a = asinDe(lien);
    if (!b || !a) continue;
    if (!parBoutique.has(b)) parBoutique.set(b, new Set());
    parBoutique.get(b)!.add(a);
  }

  let restant = max;
  for (const [boutique, ensemble] of parBoutique) {
    const asins = [...ensemble].slice(0, restant);
    restant -= asins.length;
    for (let i = 0; i < asins.length; i += 10) {
      if (bilan.appels) await new Promise((r) => setTimeout(r, pause));
      const lot = asins.slice(i, i + 10);
      bilan.asins += lot.length;
      bilan.appels++;
      const infos = await infosAmazonLot(boutique, lot, env, fetcher);
      if (!infos) continue;
      for (const [asin, info] of infos) {
        if (!info.image) continue;
        bilan.trouves++;
        // L'ASIN est dans le chemin du lien (/dp/ASIN) : toutes les idées de ce produit d'un coup.
        const ou = { image: "", lien: { contains: `/${asin}`, mode: "insensitive" as const } };
        bilan.souhaits += (await prisma.souhait.updateMany({ where: ou, data: { image: info.image } })).count;
        bilan.idees += (await prisma.ideeListe.updateMany({ where: ou, data: { image: info.image } })).count;
      }
    }
    if (restant <= 0) break;
  }
  return bilan;
}
