import "server-only";

import { Prisma } from "@prisma/client";

import { empreinte } from "./compte/secret";
import { compteCourant } from "./compte/session";
import { prisma } from "./prisma";

/**
 * Le propriétaire du site, par l'EMPREINTE (SHA-256) de son adresse : le dépôt
 * est public, l'adresse n'y est donc jamais écrite en clair.
 */
const ADMINS_PAR_EMPREINTE = new Set(["5c2de223cc4366aaaccb5f3a270955a3ea656f99214c38af64ff6d9993a6277d"]);

/**
 * Les administrateurs : le propriétaire (ci-dessus), plus les adresses de
 * ADMIN_EMAILS (séparées par des virgules), connectés avec leur compte.
 */
export async function estAdmin(): Promise<boolean> {
  const moi = await compteCourant();
  if (!moi) return false;
  if (ADMINS_PAR_EMPREINTE.has(empreinte(moi.email))) return true;
  const liste = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return liste.includes(moi.email);
}

const JOUR = 24 * 3600 * 1000;

/** Une série « par jour » sur les `jours` derniers jours (dates en heure de Paris). */
async function parJour(table: "Groupe" | "Liste" | "Participant" | "Compte" | "Souhait" | "IdeeListe", jours: number) {
  const lignes = await prisma.$queryRaw<{ jour: string; n: bigint }[]>`
    SELECT to_char(("creeLe" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Paris', 'YYYY-MM-DD') AS jour, count(*)::bigint AS n
    FROM ${Prisma.raw(`"${table}"`)}
    WHERE "creeLe" >= now() - (${jours} * interval '1 day')
    GROUP BY 1`;
  return new Map(lignes.map((l) => [l.jour, Number(l.n)]));
}

/**
 * Les chiffres de l'application, tous AGRÉGÉS : aucun prénom, aucune adresse,
 * aucun jeton, aucun tirage. Rien qui permette de remonter à une personne.
 */
export async function statistiques(maintenant = new Date()) {
  const il = (j: number) => new Date(maintenant.getTime() - j * JOUR);
  const amazon = { contains: "amazon.", mode: "insensitive" as const };
  const c = prisma;
  const [
    groupes, groupes7, groupes30, tires, mysteres,
    participants, participantsEmail, ouverts, participantsCompte, listesRattachees,
    souhaits, souhaitsLien, souhaitsAmazon, souhaitsAmazonSansImage, souhaitsReserves,
    listes, listes30, listesSurprise, listesPourAutre, idees, ideesLien, ideesAmazon, ideesAmazonSansImage, ideesReservees,
    comptes, comptes30, sessionsActives, abonnementsPush, questions, rappels, exclusions,
    occasions,
  ] = await Promise.all([
    c.groupe.count(), c.groupe.count({ where: { creeLe: { gte: il(7) } } }), c.groupe.count({ where: { creeLe: { gte: il(30) } } }),
    c.groupe.count({ where: { tirageLe: { not: null } } }), c.groupe.count({ where: { nomsDeCode: true } }),
    c.participant.count(), c.participant.count({ where: { NOT: { email: "" } } }), c.participant.count({ where: { ouvertLe: { not: null } } }),
    c.participant.count({ where: { compteId: { not: null } } }), c.participant.count({ where: { listeId: { not: null } } }),
    c.souhait.count(), c.souhait.count({ where: { NOT: { lien: "" } } }), c.souhait.count({ where: { lien: amazon } }),
    c.souhait.count({ where: { lien: amazon, image: "" } }), c.souhait.count({ where: { reserveParId: { not: null } } }),
    c.liste.count(), c.liste.count({ where: { creeLe: { gte: il(30) } } }), c.liste.count({ where: { surprise: true } }), c.liste.count({ where: { pourAutre: true } }),
    c.ideeListe.count(), c.ideeListe.count({ where: { NOT: { lien: "" } } }), c.ideeListe.count({ where: { lien: amazon } }),
    c.ideeListe.count({ where: { lien: amazon, image: "" } }), c.ideeListe.count({ where: { NOT: { jetonReserve: "" } } }),
    c.compte.count(), c.compte.count({ where: { creeLe: { gte: il(30) } } }), c.session.count({ where: { expireLe: { gt: maintenant } } }),
    c.abonnementPush.count(), c.question.count(), c.rappel.count(), c.exclusion.count(),
    c.liste.groupBy({ by: ["occasion"], _count: { _all: true } }),
  ]);

  const [sG, sL, sP, sC] = await Promise.all([parJour("Groupe", 30), parJour("Liste", 30), parJour("Participant", 30), parJour("Compte", 30)]);
  const jours = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(maintenant.getTime() - (29 - i) * JOUR);
    const cle = d.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
    return { jour: cle, groupes: sG.get(cle) ?? 0, listes: sL.get(cle) ?? 0, participants: sP.get(cle) ?? 0, comptes: sC.get(cle) ?? 0 };
  });

  return {
    groupes: { total: groupes, sur7j: groupes7, sur30j: groupes30, tires, mysteres, participantsMoyens: groupes ? participants / groupes : 0 },
    participants: { total: participants, avecEmail: participantsEmail, ontOuvert: ouverts, avecCompte: participantsCompte, listeRattachee: listesRattachees },
    souhaits: { total: souhaits, avecLien: souhaitsLien, amazon: souhaitsAmazon, amazonSansImage: souhaitsAmazonSansImage, reserves: souhaitsReserves },
    listes: {
      total: listes, sur30j: listes30, surprise: listesSurprise, pourAutre: listesPourAutre,
      idees, ideesAvecLien: ideesLien, ideesAmazon, ideesAmazonSansImage, ideesReservees,
      parOccasion: occasions.map((o) => ({ occasion: o.occasion, n: o._count._all })).sort((a, b) => b.n - a.n),
    },
    comptes: { total: comptes, sur30j: comptes30, sessionsActives },
    engagement: { abonnementsPush, questions, rappels, exclusions },
    jours,
  };
}
