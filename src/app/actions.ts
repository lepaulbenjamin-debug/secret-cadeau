"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";

import { groupeParJetonAdmin, participantParJeton } from "@/lib/acces";
import { deplierLienCourt } from "@/lib/affiliation";
import { apercuDuLien, type Apercu } from "@/lib/apercu";
import { compteCourant } from "@/lib/compte/session";
import { lienSur, lirePrenoms } from "@/lib/format";
import { nouveauJeton } from "@/lib/jeton";
import { nomDeCodeAleatoire, nomsDeCodeAleatoires } from "@/lib/noms-de-code";
import { prisma } from "@/lib/prisma";
import { dateOuNull, emailFacultatif, entierPositif, lireIdee, texte } from "@/lib/saisie";
import { messageIndice, messageManche, messageQuestion, messageReponse } from "@/lib/push";
import { envoyerPush, signalerNouvellesIdees } from "@/lib/push-serveur";
import { envoyerAjustements, envoyerBienvenueOrganisateur, envoyerLiensRetrouves, envoyerRappels, prevenirRevelation } from "@/lib/rappels-serveur";
import { MAX_MANCHES, prochainNumero, SUGGESTIONS, sujetsPossibles, typeManche } from "@/lib/manches";
import { dateHeureParis, revelationFaite } from "@/lib/revelation";
import { echangerTirages, retirerDuTirage, tirageValide, tirer } from "@/lib/tirage";

export type Etat = { erreur?: string; ok?: string } | null;

/**
 * Réponse d'une action lancée par un bouton : rien si tout va bien, sinon le
 * message à montrer.
 *
 * ⚠️ JAMAIS `throw` POUR UN REFUS ATTENDU. En production, Next.js masque le
 * texte des erreurs levées côté serveur : la personne voyait « Minified React
 * error #441 » au lieu de « Il ne resterait que deux personnes ».
 */
export type Refus = { erreur: string } | void;

/** E-mail de l'organisateur : vide, ou valide. `null` = invalide. */
const emailOrganisateur = (f: FormData) => emailFacultatif(f, "emailOrganisateur");


const MAX_PARTICIPANTS = 60;

/* ───────────────────────────── Organisateur ───────────────────────────── */

export type GroupeCree = { jetonAdmin: string; nom: string; jetonPerso: string | null } | { erreur: string };

export async function creerGroupe(_: unknown, f: FormData): Promise<GroupeCree> {
  const nom = texte(f, "nom", 80);
  const organisateur = texte(f, "organisateur", 40);
  const participe = f.get("participe") === "on";
  const autres = lirePrenoms(String(f.get("participants") ?? ""));

  if (!nom) return { erreur: "Donnez un nom au groupe." };
  if (participe && !organisateur) return { erreur: "Indiquez votre prénom." };
  const email = emailOrganisateur(f);
  if (email === null) return { erreur: "Cette adresse e-mail ne semble pas valide." };

  // La liste peut rester vide : chacun peut s'inscrire avec le lien d'invitation.
  // Le minimum de trois participants est exigé au tirage, pas ici.
  const prenoms = participe
    ? [organisateur, ...autres.filter((p) => p.toLowerCase() !== organisateur.toLowerCase())]
    : autres;
  if (prenoms.length > MAX_PARTICIPANTS) return { erreur: `${MAX_PARTICIPANTS} participants au maximum.` };

  const noms = nomsDeCodeAleatoires(prenoms.length);
  // Connecté : le groupe (et son espace de participant) arrive dans « Mon espace ».
  const compte = await compteCourant();
  const groupe = await prisma.groupe.create({
    data: {
      nom,
      dateEchange: dateOuNull(texte(f, "date", 10)),
      budget: entierPositif(texte(f, "budget", 10)),
      message: texte(f, "message", 500),
      nomsDeCode: f.get("nomsDeCode") === "on",
      emailOrganisateur: email,
      compteOrganisateurId: compte?.id,
      jetonAdmin: nouveauJeton(),
      jetonInvitation: nouveauJeton(),
      participants: {
        // L'organisateur qui participe reçoit aussi les rappels des participants, à la même adresse.
        create: prenoms.map((prenom, i) => ({
          prenom,
          nomDeCode: noms[i],
          jeton: nouveauJeton(),
          email: participe && i === 0 ? email : "",
          compteId: participe && i === 0 ? compte?.id : undefined,
        })),
      },
    },
    include: { participants: { orderBy: { creeLe: "asc" } } },
  });

  const perso = participe ? groupe.participants.find((p) => p.prenom === organisateur) : null;
  if (email) {
    // Son lien d'organisateur par e-mail, après la réponse : la création n'attend pas l'envoi.
    after(() =>
      envoyerBienvenueOrganisateur(groupe.id, { prenom: participe ? organisateur : "", jetonPerso: perso?.jeton ?? null }).then((r) =>
        console.log("Bienvenue organisateur :", JSON.stringify(r)),
      ),
    );
  }
  return { jetonAdmin: groupe.jetonAdmin, nom: groupe.nom, jetonPerso: perso?.jeton ?? null };
}

export async function modifierGroupe(jetonAdmin: string, _: Etat, f: FormData): Promise<Etat> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  const nom = texte(f, "nom", 80);
  if (!nom) return { erreur: "Le nom ne peut pas être vide." };
  const email = emailOrganisateur(f);
  if (email === null) return { erreur: "Cette adresse e-mail ne semble pas valide." };
  await prisma.groupe.update({
    where: { id: groupe.id },
    data: {
      nom,
      dateEchange: dateOuNull(texte(f, "date", 10)),
      budget: entierPositif(texte(f, "budget", 10)),
      message: texte(f, "message", 500),
      nomsDeCode: f.get("nomsDeCode") === "on",
      emailOrganisateur: email,
      rappelsOrganisateur: f.get("rappelsOrganisateur") === "on",
    },
  });
  revalidatePath("/", "layout");
  return { ok: "Enregistré." };
}

export async function ajouterParticipants(jetonAdmin: string, _: Etat, f: FormData): Promise<Etat> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  if (groupe.tirageLe) return { erreur: "Le tirage est fait : annulez-le pour ajouter quelqu'un." };
  const existants = await prisma.participant.findMany({ where: { groupeId: groupe.id }, select: { prenom: true, nomDeCode: true } });
  const deja = new Set(existants.map((p) => p.prenom.toLowerCase()));

  // Une personne avec ses coordonnées (formulaire détaillé)…
  const seul = lirePrenoms(texte(f, "prenom", 40))[0];
  if (seul) {
    if (deja.has(seul.toLowerCase())) return { erreur: `Il y a déjà un « ${seul} » : ajoutez l'initiale du nom.` };
    if (existants.length >= MAX_PARTICIPANTS) return { erreur: `${MAX_PARTICIPANTS} participants au maximum.` };
    const coordonnees = lireCoordonnees(f);
    if ("erreur" in coordonnees) return coordonnees;
    await prisma.participant.create({
      data: {
        groupeId: groupe.id,
        prenom: seul,
        nomDeCode: nomDeCodeAleatoire(existants.map((p) => p.nomDeCode)),
        jeton: nouveauJeton(),
        ...coordonnees,
      },
    });
    revalidatePath(`/g/${jetonAdmin}`);
    return { ok: `${seul} est ajouté·e.` };
  }

  // … ou plusieurs prénoms d'un coup.
  const nouveaux = lirePrenoms(String(f.get("prenoms") ?? "")).filter((p) => !deja.has(p.toLowerCase()));
  if (!nouveaux.length) return { erreur: "Aucun nouveau prénom." };
  if (existants.length + nouveaux.length > MAX_PARTICIPANTS) return { erreur: `${MAX_PARTICIPANTS} participants au maximum.` };
  const noms = nomsDeCodeAleatoires(nouveaux.length, existants.map((p) => p.nomDeCode));
  await prisma.participant.createMany({
    data: nouveaux.map((prenom, i) => ({ prenom, nomDeCode: noms[i], jeton: nouveauJeton(), groupeId: groupe.id })),
  });
  revalidatePath(`/g/${jetonAdmin}`);
  return { ok: nouveaux.length > 1 ? `${nouveaux.length} personnes ajoutées.` : `${nouveaux[0]} est ajouté·e.` };
}

/**
 * L'organisateur corrige le prénom ou les coordonnées d'un participant
 * (ajouté à la main, ou faute de frappe). Si un e-mail apparaît après le
 * tirage, l'e-mail « le tirage est fait » part aussitôt.
 */
export async function modifierParticipant(jetonAdmin: string, participantId: string, _: Etat, f: FormData): Promise<Etat> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  const p = await prisma.participant.findFirst({ where: { id: participantId, groupeId: groupe.id } });
  if (!p) return { erreur: "Participant introuvable." };
  const prenom = lirePrenoms(texte(f, "prenom", 40))[0];
  if (!prenom) return { erreur: "Le prénom ne peut pas être vide." };
  if (prenom.toLowerCase() !== p.prenom.toLowerCase()) {
    const doublon = await prisma.participant.count({ where: { groupeId: groupe.id, prenom: { equals: prenom, mode: "insensitive" } } });
    if (doublon) return { erreur: `Il y a déjà un « ${prenom} » dans le groupe.` };
  }
  const coordonnees = lireCoordonnees(f);
  if ("erreur" in coordonnees) return coordonnees;
  await prisma.participant.update({ where: { id: p.id }, data: { prenom, ...coordonnees } });
  if (groupe.tirageLe && coordonnees.email && coordonnees.email !== p.email) {
    after(() => envoyerRappels({ groupeId: groupe.id }).then((b) => console.log("Rappels après ajout d'e-mail :", JSON.stringify(b))));
  }
  revalidatePath(`/g/${jetonAdmin}`);
  return { ok: "Enregistré." };
}

export async function retirerParticipant(jetonAdmin: string, participantId: string): Promise<Refus> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  if (groupe.tirageLe) return { erreur: "Le tirage est fait : annulez-le d'abord." };
  await prisma.participant.deleteMany({ where: { id: participantId, groupeId: groupe.id } });
  revalidatePath(`/g/${jetonAdmin}`);
}

/**
 * Le participant quitte lui-même le groupe, AVANT le tirage (ses idées partent
 * avec lui). Après le tirage, c'est l'organisateur qui ajuste (désistement).
 * Pas de revalidatePath : sa page n'existe plus, le client part vers l'accueil.
 */
export async function quitterGroupe(jeton: string): Promise<Refus> {
  const moi = await participantParJeton(jeton);
  if (moi.groupe.tirageLe) return { erreur: "Le tirage est déjà fait : demandez à l'organisateur de vous retirer, il ajustera le tirage." };
  await prisma.participant.delete({ where: { id: moi.id } });
}

/**
 * Un participant se désiste APRÈS le tirage. Au lieu de tout refaire, on
 * ajuste le moins possible (voir `retirerDuTirage`) : une ou deux personnes
 * changent de destinataire, les autres gardent le leur et leur cadeau.
 *
 * Ses idées, ses questions et ses réservations partent avec lui. Les
 * personnes ajustées perdent les questions qu'elles avaient posées à leur
 * ancien destinataire, et sont prévenues dans leur espace et par e-mail.
 * L'organisateur ne sait ni qui, ni à qui : seulement combien.
 */
export async function desisterApresTirage(jetonAdmin: string, participantId: string): Promise<Refus> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  if (!groupe.tirageLe) return { erreur: "Le tirage n'est pas fait : retirez simplement la personne." };
  const [participants, exclusions] = await Promise.all([
    prisma.participant.findMany({ where: { groupeId: groupe.id }, select: { id: true, destinataireId: true } }),
    prisma.exclusion.findMany({ where: { groupeId: groupe.id }, select: { aId: true, bId: true } }),
  ]);
  if (!participants.some((p) => p.id === participantId)) return { erreur: "Participant introuvable." };
  if (participants.length <= 3) return { erreur: "Il ne resterait que deux personnes : un Secret Santa en demande au moins trois." };

  const table = new Map(participants.filter((p) => p.destinataireId).map((p) => [p.id, p.destinataireId!]));
  const r = retirerDuTirage(table, participantId, exclusions.map((e) => ({ a: e.aId, b: e.bId })));
  if (!r) return { erreur: "Impossible d'ajuster le tirage avec ces exclusions : annulez-le et relancez-le." };

  const maintenant = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.question.deleteMany({ where: { pereId: { in: r.changes } } });
    // La suppression libère son destinataire et celui qui lui offrait (SetNull).
    await tx.participant.delete({ where: { id: participantId } });
    // Les changements s'appliquent dans l'ordre : chaque destinataire est libre au moment où on l'attribue.
    for (const de of [...r.changes].reverse()) {
      await tx.participant.update({ where: { id: de }, data: { destinataireId: null } });
    }
    for (const de of [...r.changes].reverse()) {
      await tx.participant.update({ where: { id: de }, data: { destinataireId: r.table.get(de)!, tirageAjusteLe: maintenant } });
    }
  });
  after(() => envoyerAjustements(r.changes).then((b) => console.log("Ajustement du tirage :", JSON.stringify(b))));
  revalidatePath(`/g/${jetonAdmin}`);
}

/**
 * L'organisateur échange les destinataires de deux personnes, sans jamais voir
 * le tirage. Les deux sont prévenues (espace + e-mail, sans nom) et perdent les
 * questions posées à leur ancien destinataire.
 */
export async function echangerTirage(jetonAdmin: string, aId: string, bId: string): Promise<Refus> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  if (!groupe.tirageLe) return { erreur: "Le tirage n'est pas encore fait." };
  if (aId === bId) return { erreur: "Choisissez deux personnes différentes." };
  const [participants, exclusions] = await Promise.all([
    prisma.participant.findMany({ where: { groupeId: groupe.id }, select: { id: true, destinataireId: true } }),
    prisma.exclusion.findMany({ where: { groupeId: groupe.id }, select: { aId: true, bId: true } }),
  ]);
  const table = new Map(participants.filter((p) => p.destinataireId).map((p) => [p.id, p.destinataireId!]));
  if (!table.has(aId) || !table.has(bId)) return { erreur: "Participant introuvable." };
  const r = echangerTirages(table, aId, bId, exclusions.map((e) => ({ a: e.aId, b: e.bId })));
  // Message volontairement vague : préciser la raison dévoilerait une partie du tirage.
  if (!r) return { erreur: "Cet échange n'est pas possible avec le tirage actuel (quelqu'un s'offrirait à lui-même, ou une exclusion l'interdit)." };

  const maintenant = new Date();
  await prisma.$transaction([
    prisma.question.deleteMany({ where: { pereId: { in: [aId, bId] } } }),
    // Libérer d'abord : `destinataireId` est unique.
    prisma.participant.updateMany({ where: { id: { in: [aId, bId] } }, data: { destinataireId: null } }),
    prisma.participant.update({ where: { id: aId }, data: { destinataireId: r.get(aId)!, tirageAjusteLe: maintenant } }),
    prisma.participant.update({ where: { id: bId }, data: { destinataireId: r.get(bId)!, tirageAjusteLe: maintenant } }),
  ]);
  after(() => envoyerAjustements([aId, bId]).then((b) => console.log("Échange de tirages :", JSON.stringify(b))));
  revalidatePath("/", "layout");
}

/**
 * Ajoute une exclusion. ⚠️ JAMAIS UNE BASCULE : choisir deux fois la même paire
 * (page lente, double clic) retirait l'exclusion sans rien dire, et le tirage
 * laissait ensuite un couple se tirer. Ajouter est idempotent ; retirer passe par
 * la croix de l'exclusion (`retirerExclusion`).
 */
export async function ajouterExclusion(jetonAdmin: string, x: string, y: string): Promise<Refus> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  if (groupe.tirageLe) return { erreur: "Le tirage est fait : annulez-le d'abord." };
  if (x === y) return { erreur: "Choisissez deux personnes différentes." };
  const [aId, bId] = [x, y].sort();
  const membres = await prisma.participant.count({ where: { id: { in: [aId, bId] }, groupeId: groupe.id } });
  if (membres !== 2) return { erreur: "Participant inconnu." };
  await prisma.exclusion.upsert({ where: { aId_bId: { aId, bId } }, create: { groupeId: groupe.id, aId, bId }, update: {} });
  revalidatePath(`/g/${jetonAdmin}`);
}

export async function retirerExclusion(jetonAdmin: string, x: string, y: string): Promise<Refus> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  if (groupe.tirageLe) return { erreur: "Le tirage est fait : annulez-le d'abord." };
  const [aId, bId] = [x, y].sort();
  await prisma.exclusion.deleteMany({ where: { groupeId: groupe.id, aId, bId } });
  revalidatePath(`/g/${jetonAdmin}`);
}

export async function lancerTirage(jetonAdmin: string, _etat: Etat, f: FormData): Promise<Etat> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  if (groupe.tirageLe) return { erreur: "Le tirage est déjà fait." };
  const [participants, exclusions] = await Promise.all([
    prisma.participant.findMany({
      where: { groupeId: groupe.id },
      select: { id: true, prenom: true, _count: { select: { souhaits: true } }, liste: { select: { _count: { select: { idees: true } } } } },
    }),
    prisma.exclusion.findMany({ where: { groupeId: groupe.id }, select: { aId: true, bId: true } }),
  ]);
  if (participants.length < 3) return { erreur: "Il faut au moins trois participants." };

  // Mode mystère : on offre à un nom de code, sans savoir qui c'est. Sans liste,
  // le Père Noël n'a strictement rien pour choisir.
  const vides = participants.filter((p) => p._count.souhaits + (p.liste?._count.idees ?? 0) === 0).map((p) => p.prenom);
  if (groupe.nomsDeCode && vides.length && f?.get("forcer") !== "on") {
    return {
      erreur: `Mode mystère : la liste est obligatoire, et ${vides.length > 1 ? `${vides.length} personnes n'ont` : "1 personne n'a"} encore rien noté (${vides.join(", ")}). Relancez-les, ou cochez « Lancer quand même ».`,
    };
  }

  const paires = exclusions.map((e) => ({ a: e.aId, b: e.bId }));
  const ids = participants.map((p) => p.id);
  // Groupe reconduit : on évite de retomber sur la même personne que la dernière fois…
  const anciens = (await prisma.ancienTirage.findMany({ where: { groupeId: groupe.id }, select: { deId: true, pourId: true } }))
    .filter((t) => ids.includes(t.deId) && ids.includes(t.pourId))
    .map((t) => ({ de: t.deId, pour: t.pourId }));
  let resultat = anciens.length ? tirer(ids, paires, Math.random, anciens) : null;
  const sansRepetition = Boolean(resultat);
  // … et si c'est impossible (petit groupe, exclusions), les exclusions passent avant.
  resultat ??= tirer(ids, paires);
  if (!resultat) return { erreur: "Impossible de faire un tirage avec ces exclusions. Retirez-en une ou deux." };
  // Garde-fou : on revérifie chaque flèche avant d'enregistrer, quoi qu'il arrive.
  if (!tirageValide(resultat, paires)) return { erreur: "Le tirage n'a pas pu respecter les exclusions. Relancez-le." };

  await prisma.$transaction([
    // Libérer d'abord : `destinataireId` est unique, une écriture croisée échouerait sinon.
    prisma.participant.updateMany({ where: { groupeId: groupe.id }, data: { destinataireId: null, tirageAjusteLe: null, pronosticId: null } }),
    ...[...resultat].map(([de, pour]) => prisma.participant.update({ where: { id: de }, data: { destinataireId: pour } })),
    prisma.groupe.update({ where: { id: groupe.id }, data: { tirageLe: new Date(), sansRepetition: anciens.length ? sansRepetition : null, reveleLe: null, revelationNotifieeLe: null, murOuvertLe: null } }),
    prisma.manche.updateMany({ where: { groupeId: groupe.id }, data: { lanceeLe: null } }),
  ]);
  // L'e-mail « le tirage est fait » part après la réponse : l'organisateur n'attend pas les envois.
  after(() => envoyerRappels({ groupeId: groupe.id }).then((b) => console.log("Rappels du tirage :", JSON.stringify(b))));
  revalidatePath("/", "layout");
  return {
    ok:
      anciens.length && sansRepetition
        ? "Le tirage est fait ! Personne n'a retiré la même personne que la dernière fois."
        : anciens.length
          ? "Le tirage est fait ! Il n'était pas possible d'éviter toutes les paires de la dernière fois avec ce groupe."
          : "Le tirage est fait ! Chacun découvre sa personne en ouvrant son lien.",
  };
}

export async function annulerTirage(jetonAdmin: string) {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  await prisma.$transaction([
    // Les questions s'adressaient à un Père Noël qui n'est plus le bon.
    prisma.question.deleteMany({ where: { pere: { groupeId: groupe.id } } }),
    // Un nouveau tirage mérite un nouvel e-mail « le tirage est fait ».
    prisma.rappel.deleteMany({ where: { type: "tirage", participant: { groupeId: groupe.id } } }),
    prisma.participant.updateMany({ where: { groupeId: groupe.id }, data: { destinataireId: null, tirageAjusteLe: null, pronosticId: null } }),
    prisma.groupe.update({ where: { id: groupe.id }, data: { tirageLe: null, sansRepetition: null, reveleLe: null, revelationNotifieeLe: null, murOuvertLe: null } }),
    prisma.manche.updateMany({ where: { groupeId: groupe.id }, data: { lanceeLe: null } }),
  ]);
  revalidatePath("/", "layout");
}

export type Suppression = { jetons: string[] } | { erreur: string };

/**
 * Supprime le groupe et tout ce qu'il contient : participants, listes,
 * réservations, questions, tirage, rappels (suppression en cascade).
 *
 * Le nom du groupe doit être retapé : un appui distrait ne doit pas effacer
 * les listes de toute une famille. Renvoie les liens du groupe pour que
 * l'appareil de l'organisateur les oublie.
 */
export async function supprimerGroupe(jetonAdmin: string, _: unknown, f: FormData): Promise<Suppression> {
  const groupe = await prisma.groupe.findUnique({ where: { jetonAdmin }, include: { participants: { select: { jeton: true } } } });
  if (!groupe) return { erreur: "Ce groupe n'existe plus." };
  const tape = texte(f, "confirmation", 80).toLowerCase().replace(/\s+/g, " ");
  if (tape !== groupe.nom.toLowerCase().replace(/\s+/g, " ")) return { erreur: `Tapez exactement « ${groupe.nom} » pour confirmer.` };
  await prisma.groupe.delete({ where: { id: groupe.id } });
  // ⚠️ Pas de revalidatePath ici : il re-rendrait la page courante, qui n'existe
  // plus, et la page « introuvable » remplacerait le formulaire avant qu'il ait
  // pu nettoyer l'appareil et rediriger. Les pages du groupe sont dynamiques :
  // elles tombent d'elles-mêmes en 404.
  return { jetons: [jetonAdmin, ...groupe.participants.map((p) => p.jeton)] };
}

/** Un nouveau lien d'invitation : l'ancien cesse de marcher (utile s'il a trop circulé). */
export async function regenererInvitation(jetonAdmin: string) {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  await prisma.groupe.update({ where: { id: groupe.id }, data: { jetonInvitation: nouveauJeton() } });
  revalidatePath(`/g/${jetonAdmin}`);
}

/* ─────────────────────────────── Inscription et coordonnées ─────────────────────────────── */

function lireCoordonnees(f: FormData): { email: string; telephone: string } | { erreur: string } {
  const email = texte(f, "email", 120).toLowerCase();
  const telephone = texte(f, "telephone", 30).replace(/[^\d+]/g, "");
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { erreur: "Cette adresse e-mail ne semble pas valide." };
  if (telephone && !/^\+?\d{6,15}$/.test(telephone)) return { erreur: "Ce numéro de téléphone ne semble pas valide." };
  return { email, telephone };
}

export type Inscription = { jeton: string; nom: string; prenom: string } | { erreur: string };

export async function rejoindreGroupe(jetonInvitation: string, _: unknown, f: FormData): Promise<Inscription> {
  const groupe = await prisma.groupe.findUnique({
    where: { jetonInvitation },
    include: { participants: { select: { prenom: true, nomDeCode: true } } },
  });
  if (!groupe) return { erreur: "Ce lien d'invitation n'est plus valable. Demandez-en un nouveau à l'organisateur." };
  if (groupe.tirageLe) return { erreur: "Le tirage est déjà fait : demandez à l'organisateur de vous ajouter." };
  if (groupe.participants.length >= MAX_PARTICIPANTS) return { erreur: "Le groupe est complet." };

  const prenom = lirePrenoms(texte(f, "prenom", 40))[0];
  if (!prenom) return { erreur: "Indiquez votre prénom." };
  if (groupe.participants.some((p) => p.prenom.toLowerCase() === prenom.toLowerCase())) {
    return { erreur: `Il y a déjà un « ${prenom} » dans le groupe. Ajoutez l'initiale de votre nom (ex. « ${prenom} B. »). Si c'est vous, retrouvez votre lien auprès de l'organisateur.` };
  }
  const coordonnees = lireCoordonnees(f);
  if ("erreur" in coordonnees) return coordonnees;
  // Obligatoire à l'inscription : c'est par là qu'arrivent le lien, le tirage et les rappels.
  if (!coordonnees.email) return { erreur: "Indiquez une adresse e-mail : vous y recevrez votre lien et le tirage." };

  const p = await prisma.participant.create({
    data: {
      groupeId: groupe.id,
      prenom,
      nomDeCode: nomDeCodeAleatoire(groupe.participants.map((x) => x.nomDeCode)),
      jeton: nouveauJeton(),
      ...coordonnees,
      // Inscrit pour soi en étant connecté : l'espace arrive dans « Mon espace » (pas celui d'un enfant).
      compteId: f.get("pourAutre") ? undefined : (await compteCourant())?.id,
    },
  });
  revalidatePath("/", "layout");
  return { jeton: p.jeton, nom: groupe.nom, prenom };
}

/** « Tirer un autre nom de code » : un nouveau, toujours unique dans le groupe. */
export async function changerNomDeCode(jeton: string): Promise<Refus> {
  const moi = await participantParJeton(jeton);
  // Après le tirage, le nom de code est écrit sur le paquet : il ne bouge plus.
  if (moi.groupe.tirageLe) return { erreur: "Le tirage est fait : votre nom de code est figé, c'est lui qui sera écrit sur votre paquet." };
  const autres = await prisma.participant.findMany({ where: { groupeId: moi.groupeId }, select: { nomDeCode: true } });
  await prisma.participant.update({
    where: { id: moi.id },
    data: { nomDeCode: nomDeCodeAleatoire(autres.map((p) => p.nomDeCode)) },
  });
  revalidatePath("/", "layout");
}

export async function modifierCoordonnees(jeton: string, _: Etat, f: FormData): Promise<Etat> {
  const moi = await participantParJeton(jeton);
  const coordonnees = lireCoordonnees(f);
  if ("erreur" in coordonnees) return coordonnees;
  await prisma.participant.update({ where: { id: moi.id }, data: { ...coordonnees, rappelsEmail: f.get("rappelsEmail") === "on" } });
  revalidatePath("/", "layout");
  return { ok: "Coordonnées enregistrées." };
}

/* ─────────────────────────────── Liste de souhaits ─────────────────────────────── */

export async function ajouterSouhait(jeton: string, _: Etat, f: FormData): Promise<Etat> {
  const moi = await participantParJeton(jeton);
  const s = await lireIdee(f);
  if (!s.titre) return { erreur: "Quel cadeau ?" };
  if ((await prisma.souhait.count({ where: { participantId: moi.id } })) >= 50) return { erreur: "50 idées au maximum." };
  await prisma.souhait.create({ data: { ...s, participantId: moi.id } });
  // Son Père Noël secret est prévenu (sans nom dans la notification), après la réponse.
  if (moi.groupe.tirageLe) after(() => signalerNouvellesIdees(moi.id, 1).then(() => {}));
  revalidatePath("/", "layout");
  return { ok: "Ajouté à votre liste." };
}

export async function modifierSouhait(jeton: string, souhaitId: string, _: Etat, f: FormData): Promise<Etat> {
  const moi = await participantParJeton(jeton);
  const s = await lireIdee(f);
  if (!s.titre) return { erreur: "Quel cadeau ?" };
  const { count } = await prisma.souhait.updateMany({ where: { id: souhaitId, participantId: moi.id }, data: s });
  if (!count) return { erreur: "Idée introuvable." };
  revalidatePath("/", "layout");
  return { ok: "Modifié." };
}

export async function supprimerSouhait(jeton: string, souhaitId: string) {
  const moi = await participantParJeton(jeton);
  await prisma.souhait.deleteMany({ where: { id: souhaitId, participantId: moi.id } });
  revalidatePath("/", "layout");
}

/** Réserver (ou libérer) l'idée d'un autre membre du groupe, pour éviter les doublons. */
export async function basculerReservation(jeton: string, souhaitId: string): Promise<Refus> {
  const moi = await participantParJeton(jeton);
  const souhait = await prisma.souhait.findUnique({ where: { id: souhaitId }, include: { participant: true } });
  if (!souhait || souhait.participant.groupeId !== moi.groupeId) return { erreur: "Idée introuvable." };
  if (souhait.participantId === moi.id) return { erreur: "On ne réserve pas sa propre idée." };
  if (souhait.reserveParId === moi.id) {
    await prisma.souhait.update({ where: { id: souhaitId }, data: { reserveParId: null } });
  } else {
    // Conditionnel : deux personnes qui touchent « réserver » à la même seconde ne s'écrasent pas.
    const { count } = await prisma.souhait.updateMany({ where: { id: souhaitId, reserveParId: null }, data: { reserveParId: moi.id } });
    if (!count) return { erreur: "Quelqu'un vient de la réserver." };
  }
  revalidatePath(`/p/${jeton}`);
}

/**
 * Ce qu'on peut deviner d'un lien collé (titre, image, prix), pour remplir le
 * formulaire. Réservé aux participants : sans jeton, ce serait un service
 * public de récupération de pages au nom de notre serveur.
 */
export async function apercuLien(jeton: string, brut: string): Promise<Apercu | null> {
  // Un participant, ou le propriétaire d'une liste d'anniversaire.
  const autorise =
    (await prisma.participant.count({ where: { jeton } })) + (await prisma.liste.count({ where: { jetonProprio: jeton } }));
  if (!autorise) return null;
  const lien = await deplierLienCourt(lienSur(brut.slice(0, 1000)));
  if (!lien) return null;
  return apercuDuLien(lien);
}

/* ───────────────────────────── Questions anonymes ───────────────────────────── */

export async function poserQuestion(jeton: string, _: Etat, f: FormData): Promise<Etat> {
  const moi = await participantParJeton(jeton);
  if (!moi.destinataireId) return { erreur: "Le tirage n'est pas encore fait." };
  const t = texte(f, "texte", 400);
  if (!t) return { erreur: "Votre question est vide." };
  if ((await prisma.question.count({ where: { pereId: moi.id, indice: false } })) >= 30) return { erreur: "30 questions au maximum." };
  await prisma.question.create({ data: { pereId: moi.id, destinataireId: moi.destinataireId, texte: t } });
  // Notification à la personne tirée, ouverte sur SON espace (sans dire qui demande, évidemment).
  const destinataire = await prisma.participant.findUnique({ where: { id: moi.destinataireId }, select: { id: true, jeton: true } });
  if (destinataire) after(() => envoyerPush([destinataire.id], messageQuestion(moi.groupe.nom, destinataire.jeton)).then(() => {}));
  revalidatePath("/", "layout");
  return { ok: "Question envoyée, anonymement." };
}

/**
 * Un indice anonyme du Père Noël secret à la personne qu'il a tirée : pour
 * faire monter le suspense avant l'échange. Jamais signé, pas de réponse.
 */
export async function envoyerIndice(jeton: string, _: Etat, f: FormData): Promise<Etat> {
  const moi = await participantParJeton(jeton);
  if (!moi.destinataireId) return { erreur: "Le tirage n'est pas encore fait." };
  const t = texte(f, "texte", 200);
  if (!t) return { erreur: "Votre indice est vide." };
  if ((await prisma.question.count({ where: { pereId: moi.id, indice: true, mancheId: null } })) >= 10) return { erreur: "10 indices au maximum : gardez un peu de mystère !" };
  await prisma.question.create({ data: { pereId: moi.id, destinataireId: moi.destinataireId, texte: t, indice: true } });
  const destinataire = await prisma.participant.findUnique({ where: { id: moi.destinataireId }, select: { id: true, jeton: true } });
  if (destinataire) after(() => envoyerPush([destinataire.id], messageIndice(moi.groupe.nom, destinataire.jeton)).then(() => {}));
  revalidatePath("/", "layout");
  return { ok: "Indice envoyé, sans votre nom." };
}

export async function retirerIndice(jeton: string, id: string): Promise<Refus> {
  const moi = await participantParJeton(jeton);
  await prisma.question.deleteMany({ where: { id, pereId: moi.id, indice: true, mancheId: null } });
  revalidatePath("/", "layout");
}

/**
 * Le Père Noël secret retire une de ses questions (avec la réponse éventuelle) :
 * une faute, un regret, une question trop directe. Seul celui qui l'a posée le peut.
 */
export async function retirerQuestion(jeton: string, id: string): Promise<Refus> {
  const moi = await participantParJeton(jeton);
  await prisma.question.deleteMany({ where: { id, pereId: moi.id, indice: false } });
  revalidatePath("/", "layout");
}

export async function repondreQuestion(jeton: string, questionId: string, _: Etat, f: FormData): Promise<Etat> {
  const moi = await participantParJeton(jeton);
  const r = texte(f, "reponse", 400);
  if (!r) return { erreur: "Votre réponse est vide." };
  const question = await prisma.question.findFirst({ where: { id: questionId, destinataireId: moi.id, indice: false }, include: { pere: { select: { id: true, jeton: true } } } });
  if (!question) return { erreur: "Question introuvable." };
  await prisma.question.update({ where: { id: question.id }, data: { reponse: r } });
  // Le Père Noël est prévenu sur son espace ; une réponse modifiée ne renotifie pas.
  if (!question.reponse) after(() => envoyerPush([question.pere.id], messageReponse(moi.groupe.nom, question.pere.jeton)).then(() => {}));
  revalidatePath("/", "layout");
  return { ok: "Réponse envoyée." };
}

/* ───────────────────────────── Retrouver ses liens ───────────────────────────── */

/**
 * ⚠️ LA MÊME RÉPONSE QUE L'ADRESSE SOIT CONNUE OU NON : sinon n'importe qui
 * pourrait vérifier si telle personne fait partie de tel groupe.
 */
export async function retrouverLiens(_: Etat, f: FormData): Promise<Etat> {
  const email = emailFacultatif(f, "email");
  if (!email) return { erreur: "Indiquez une adresse e-mail valide." };
  const r = await envoyerLiensRetrouves(email);
  console.log("Retrouver mes liens :", r.motif);
  return {
    ok: "Si cette adresse est associée à un groupe ou à une liste, un e-mail avec vos liens vient de partir. Pensez à regarder dans les indésirables.",
  };
}

/* ───────────────────────────── Reconduire un groupe ───────────────────────────── */

export type Reconduction = { jetonAdmin: string; nom: string } | { erreur: string };

/** « Noël 2026 » → « Noël 2027 » ; sans année dans le nom, il ne change pas. */
const nomSuivant = (nom: string) => nom.replace(/\b(20\d{2})\b/, (a) => String(Number(a) + 1));

/**
 * Une nouvelle édition du même groupe : mêmes participants (coordonnées, compte,
 * liste rattachée), mêmes exclusions, nouveaux liens, listes d'envies vides. Le
 * tirage en cours est recopié en « anciens tirages » pour que personne ne
 * retombe sur la même personne — sans jamais être montré à l'organisateur.
 */
export async function reconduireGroupe(jetonAdmin: string): Promise<Reconduction> {
  const ancien = await prisma.groupe.findUnique({
    where: { jetonAdmin },
    include: { participants: { orderBy: { creeLe: "asc" } }, exclusions: true },
  });
  if (!ancien) return { erreur: "Groupe introuvable." };
  if (!ancien.tirageLe) return { erreur: "Faites d'abord le tirage de cette édition." };
  if (!ancien.participants.length) return { erreur: "Ce groupe n'a aucun participant." };

  const noms = nomsDeCodeAleatoires(ancien.participants.length);
  // Le nouveau lien de chacun, choisi d'avance : c'est lui (unique) qui relie l'ancien participant au nouveau.
  const jetons = new Map(ancien.participants.map((p) => [p.id, nouveauJeton()]));
  const date = ancien.dateEchange ? new Date(ancien.dateEchange) : null;
  // L'édition suivante : au moins un an plus tard, et dans le futur.
  if (date) {
    do date.setFullYear(date.getFullYear() + 1);
    while (date < new Date());
  }

  const nouveau = await prisma.groupe.create({
    data: {
      nom: nomSuivant(ancien.nom),
      dateEchange: date,
      budget: ancien.budget,
      message: ancien.message,
      nomsDeCode: ancien.nomsDeCode,
      emailOrganisateur: ancien.emailOrganisateur,
      rappelsOrganisateur: ancien.rappelsOrganisateur,
      compteOrganisateurId: ancien.compteOrganisateurId,
      jetonAdmin: nouveauJeton(),
      jetonInvitation: nouveauJeton(),
      participants: {
        create: ancien.participants.map((p, i) => ({
          prenom: p.prenom,
          nomDeCode: noms[i],
          jeton: jetons.get(p.id)!,
          email: p.email,
          telephone: p.telephone,
          rappelsEmail: p.rappelsEmail,
          compteId: p.compteId,
          listeId: p.listeId,
          listeExterne: p.listeExterne,
        })),
      },
    },
    include: { participants: { select: { id: true, jeton: true } } },
  });
  const parJeton = new Map(nouveau.participants.map((p) => [p.jeton, p.id]));
  const versNouveau = new Map(ancien.participants.map((p) => [p.id, parJeton.get(jetons.get(p.id)!)!]));
  await prisma.$transaction([
    prisma.exclusion.createMany({
      data: ancien.exclusions.map((e) => {
        const [aId, bId] = [versNouveau.get(e.aId)!, versNouveau.get(e.bId)!].sort();
        return { groupeId: nouveau.id, aId, bId };
      }),
    }),
    prisma.ancienTirage.createMany({
      data: ancien.participants
        .filter((p) => p.destinataireId && versNouveau.has(p.destinataireId))
        .map((p) => ({ groupeId: nouveau.id, deId: versNouveau.get(p.id)!, pourId: versNouveau.get(p.destinataireId!)! })),
    }),
  ]);
  return { jetonAdmin: nouveau.jetonAdmin, nom: nouveau.nom };
}

/** Oublier le tirage précédent : le prochain tirage sera libre. */
export async function oublierAnciensTirages(jetonAdmin: string): Promise<Refus> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  await prisma.ancienTirage.deleteMany({ where: { groupeId: groupe.id } });
  revalidatePath(`/g/${jetonAdmin}`);
}

/* ───────────────────────────── Pronostic et révélation ───────────────────────────── */

/**
 * 🔮 « Qui est mon Père Noël secret ? » : un pronostic privé, modifiable jusqu'à
 * la révélation. Aucun nom n'est montré à personne avant ce moment-là.
 */
export async function pronostiquer(jeton: string, _: Etat, f: FormData): Promise<Etat> {
  const moi = await participantParJeton(jeton);
  if (!moi.destinataireId) return { erreur: "Le tirage n'est pas encore fait." };
  if (revelationFaite(moi.groupe)) return { erreur: "La révélation a eu lieu : il est trop tard pour pronostiquer." };
  const id = String(f.get("pronostic") ?? "");
  if (!id) {
    await prisma.participant.update({ where: { id: moi.id }, data: { pronosticId: null } });
    revalidatePath("/", "layout");
    return { ok: "Pronostic retiré." };
  }
  const cible = await prisma.participant.findFirst({ where: { id, groupeId: moi.groupeId, NOT: { id: moi.id } }, select: { id: true } });
  if (!cible) return { erreur: "Choisissez quelqu'un du groupe." };
  await prisma.participant.update({ where: { id: moi.id }, data: { pronosticId: cible.id } });
  revalidatePath("/", "layout");
  return { ok: "Pronostic enregistré ! Réponse à la révélation 🤫" };
}

/** L'organisateur programme la révélation à une heure précise (heure de Paris). */
export async function planifierRevelation(jetonAdmin: string, _: Etat, f: FormData): Promise<Etat> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  if (!groupe.tirageLe) return { erreur: "Faites d'abord le tirage." };
  const quand = dateHeureParis(texte(f, "quand", 16));
  if (!quand) return { erreur: "Choisissez le jour et l'heure de la révélation." };
  if (quand.getTime() <= Date.now()) return { erreur: "Choisissez un moment à venir (ou touchez « Révéler maintenant »)." };
  await prisma.groupe.update({ where: { id: groupe.id }, data: { reveleLe: quand, revelationNotifieeLe: null } });
  revalidatePath("/", "layout");
  return { ok: "Révélation programmée : le compte à rebours est lancé chez tous les participants." };
}

/** Pour tester (ou pour de vrai) : la révélation dans quelques minutes, ou tout de suite (0). */
export async function revelerDans(jetonAdmin: string, minutes: number): Promise<Refus> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  if (!groupe.tirageLe) return { erreur: "Faites d'abord le tirage." };
  const m = Math.min(Math.max(Math.floor(Number(minutes) || 0), 0), 24 * 60);
  await prisma.groupe.update({ where: { id: groupe.id }, data: { reveleLe: new Date(Date.now() + m * 60_000), revelationNotifieeLe: null } });
  if (m === 0) after(() => prevenirRevelation(groupe.id));
  revalidatePath("/", "layout");
}

/** Annuler la révélation (ou la remettre à zéro pour la rejouer) : les pronostics sont conservés. */
export async function annulerRevelation(jetonAdmin: string): Promise<Refus> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  await prisma.groupe.update({ where: { id: groupe.id }, data: { reveleLe: null, revelationNotifieeLe: null } });
  revalidatePath("/", "layout");
}

/* ───────────────────────────── Manches d'indices et mur ───────────────────────────── */

/** Crée une manche au premier numéro libre (une manche supprimée reprend sa place). */
async function creerManche(groupeId: string, m: { theme: string; aide: string; type: string }): Promise<Etat> {
  const existantes = (await prisma.manche.findMany({ where: { groupeId }, select: { numero: true } })).map((x) => x.numero);
  if (existantes.length >= MAX_MANCHES) return { erreur: `${MAX_MANCHES} manches au maximum.` };
  await prisma.manche.create({ data: { groupeId, numero: prochainNumero(existantes), theme: m.theme, aide: m.aide, type: typeManche(m.type) } });
  revalidatePath("/", "layout");
  return { ok: "Manche ajoutée." };
}

/** Une manche à la main : son thème, sa consigne, et sa sorte (sur soi, sur quelqu'un d'autre, libre). */
export async function ajouterManche(jetonAdmin: string, _: Etat, f: FormData): Promise<Etat> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  const theme = texte(f, "theme", 60);
  if (!theme) return { erreur: "Donnez un thème à la manche." };
  const type = typeManche(texte(f, "type", 10));
  return creerManche(groupe.id, { theme, aide: texte(f, "aide", 300), type });
}

/** Une manche suggérée, en un geste (voir SUGGESTIONS). */
export async function ajouterMancheSuggeree(jetonAdmin: string, index: number): Promise<Refus> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  const s = SUGGESTIONS[Math.floor(Number(index))];
  if (!s) return { erreur: "Suggestion introuvable." };
  const r = await creerManche(groupe.id, s);
  if (r?.erreur) return { erreur: r.erreur };
}

/**
 * Annule le lancement d'une manche (lancée par erreur) : ses indices cessent d'être
 * lisibles par les personnes tirées et du mur, et les Pères Noël peuvent à nouveau les
 * modifier. Les indices ne sont pas supprimés ; les notifications déjà parties ne se
 * rappellent pas, et qui a déjà lu un indice l'a lu.
 */
export async function annulerLancementManche(jetonAdmin: string, id: string): Promise<Refus> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  await prisma.manche.updateMany({ where: { id, groupeId: groupe.id }, data: { lanceeLe: null } });
  revalidatePath("/", "layout");
}

export async function supprimerManche(jetonAdmin: string, id: string): Promise<Refus> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  await prisma.manche.deleteMany({ where: { id, groupeId: groupe.id } });
  revalidatePath("/", "layout");
}

/**
 * Lance la manche : chacun reçoit l'indice de son Père Noël (s'il en a écrit un),
 * avec une notification qui ne nomme personne.
 */
export async function lancerManche(jetonAdmin: string, id: string): Promise<Refus> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  if (!groupe.tirageLe) return { erreur: "Faites d'abord le tirage." };
  const manche = await prisma.manche.findFirst({ where: { id, groupeId: groupe.id } });
  if (!manche) return { erreur: "Manche introuvable." };
  const { count } = await prisma.manche.updateMany({ where: { id, lanceeLe: null }, data: { lanceeLe: new Date() } });
  if (count) {
    const clues = await prisma.question.findMany({ where: { mancheId: id }, select: { destinataire: { select: { id: true, jeton: true } } } });
    after(async () => {
      for (const c of clues) await envoyerPush([c.destinataire.id], messageManche(groupe.nom, c.destinataire.jeton, manche.numero)).catch(() => 0);
    });
  }
  revalidatePath("/", "layout");
}

/** Ouvre (ou referme) le mur d'indices : tous les indices, sans aucun nom. */
export async function basculerMur(jetonAdmin: string): Promise<Refus> {
  const groupe = await groupeParJetonAdmin(jetonAdmin);
  if (!groupe.tirageLe) return { erreur: "Faites d'abord le tirage." };
  await prisma.groupe.update({ where: { id: groupe.id }, data: { murOuvertLe: groupe.murOuvertLe ? null : new Date() } });
  revalidatePath("/", "layout");
}

/**
 * Le Père Noël écrit son indice pour une manche. Modifiable tant que la manche
 * n'est pas lancée ; vide, il est retiré.
 */
export async function ecrireIndiceManche(jeton: string, mancheId: string, _: Etat, f: FormData): Promise<Etat> {
  const moi = await participantParJeton(jeton);
  if (!moi.destinataireId) return { erreur: "Le tirage n'est pas encore fait." };
  const manche = await prisma.manche.findFirst({ where: { id: String(mancheId), groupeId: moi.groupeId } });
  if (!manche) return { erreur: "Manche introuvable." };
  if (manche.lanceeLe) return { erreur: "Cette manche est déjà lancée : son indice est parti." };
  const t = texte(f, "texte", 200);
  if (!t) {
    await prisma.question.deleteMany({ where: { pereId: moi.id, mancheId: manche.id } });
    revalidatePath("/", "layout");
    return { ok: "Indice retiré." };
  }
  // Manche « sur quelqu'un d'autre » : le sujet n'est NI l'auteur NI la personne à qui il offre.
  let sujetId: string | null = null;
  if (typeManche(manche.type) === "tiers") {
    const choix = String(f.get("sujet") ?? "");
    const membres = await prisma.participant.findMany({ where: { groupeId: moi.groupeId }, select: { id: true } });
    const ok = sujetsPossibles(membres, moi.id, moi.destinataireId).some((p) => p.id === choix);
    if (!ok) return { erreur: "Choisissez de qui parle votre indice : ni vous, ni la personne à qui vous offrez." };
    sujetId = choix;
  }
  await prisma.question.upsert({
    where: { pereId_mancheId: { pereId: moi.id, mancheId: manche.id } },
    create: { pereId: moi.id, destinataireId: moi.destinataireId, texte: t, indice: true, mancheId: manche.id, sujetId },
    update: { texte: t, destinataireId: moi.destinataireId, sujetId },
  });
  revalidatePath("/", "layout");
  return { ok: "Indice enregistré : il partira au lancement de la manche, sans votre nom." };
}
