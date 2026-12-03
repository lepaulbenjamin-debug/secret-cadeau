"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";

import type { Etat, Refus } from "@/app/actions";
import { lienSur, lirePrenoms } from "@/lib/format";
import { nouveauJeton } from "@/lib/jeton";
import { occasion } from "@/lib/occasions";
import { compteCourant } from "@/lib/compte/session";
import { prisma } from "@/lib/prisma";
import { signalerIdeesDeListe } from "@/lib/push-serveur";
import { envoyerBienvenueListe } from "@/lib/rappels-serveur";
import { dateOuNull, emailFacultatif, lireIdee, prixPositif, texte } from "@/lib/saisie";

/**
 * Les listes de cadeaux hors Secret Santa (anniversaire, naissance…).
 *
 * Deux liens, comme pour les groupes : `jetonProprio` (la personne fêtée remplit
 * sa liste) et `jetonPartage` (ses proches réservent). Le propriétaire ne voit
 * JAMAIS les réservations : ni qui, ni quoi.
 */

const MAX_IDEES = 80;

async function listeProprio(jetonProprio: string) {
  return prisma.liste.findUnique({ where: { jetonProprio } });
}

export type ListeCreee = { jetonProprio: string; jetonPartage: string; prenom: string; occasion: string } | { erreur: string };

export async function creerListe(_: unknown, f: FormData): Promise<ListeCreee> {
  const prenom = lirePrenoms(texte(f, "prenom", 40))[0];
  if (!prenom) return { erreur: "Pour qui est cette liste ? Indiquez un prénom." };
  const email = emailFacultatif(f, "email");
  if (email === null) return { erreur: "Cette adresse e-mail ne semble pas valide." };
  const liste = await prisma.liste.create({
    data: {
      prenom,
      occasion: occasion(texte(f, "occasion", 20)),
      date: dateOuNull(texte(f, "date", 10)),
      message: texte(f, "message", 500),
      emailProprio: email,
      surprise: f.get("surprise") === "on",
      pourAutre: f.get("pour") === "autre",
      compteId: (await compteCourant())?.id,
      jetonProprio: nouveauJeton(),
      jetonPartage: nouveauJeton(),
    },
  });
  if (email) {
    after(() => envoyerBienvenueListe(liste.id).then((r) => console.log("Bienvenue liste :", JSON.stringify(r))));
  }
  return { jetonProprio: liste.jetonProprio, jetonPartage: liste.jetonPartage, prenom, occasion: liste.occasion };
}

export async function modifierListe(jetonProprio: string, _: Etat, f: FormData): Promise<Etat> {
  const liste = await listeProprio(jetonProprio);
  if (!liste) return { erreur: "Cette liste n'existe plus." };
  const prenom = lirePrenoms(texte(f, "prenom", 40))[0];
  if (!prenom) return { erreur: "Le prénom ne peut pas être vide." };
  const email = emailFacultatif(f, "email");
  if (email === null) return { erreur: "Cette adresse e-mail ne semble pas valide." };
  await prisma.liste.update({
    where: { id: liste.id },
    data: { prenom, occasion: occasion(texte(f, "occasion", 20)), date: dateOuNull(texte(f, "date", 10)), message: texte(f, "message", 500), emailProprio: email, surprise: f.get("surprise") === "on", pourAutre: f.get("pour") === "autre", cagnotte: lienSur(texte(f, "cagnotte", 500)), adresse: texte(f, "adresse", 300) },
  });
  revalidatePath(`/ma-liste/${jetonProprio}`);
  revalidatePath(`/liste/${liste.jetonPartage}`);
  return { ok: "Enregistré." };
}

export async function ajouterIdeeListe(jetonProprio: string, _: Etat, f: FormData): Promise<Etat> {
  const liste = await listeProprio(jetonProprio);
  if (!liste) return { erreur: "Cette liste n'existe plus." };
  const idee = await lireIdee(f);
  if (!idee.titre) return { erreur: "Quel cadeau ?" };
  if ((await prisma.ideeListe.count({ where: { listeId: liste.id } })) >= MAX_IDEES) return { erreur: `${MAX_IDEES} idées au maximum.` };
  await prisma.ideeListe.create({ data: { ...idee, aPlusieurs: f.get("aPlusieurs") === "on" && idee.prix != null, listeId: liste.id } });
  // Rattachée à des tirages : leurs Pères Noël secrets sont prévenus (sans nom).
  after(() => signalerIdeesDeListe(liste.id, 1));
  revalidatePath(`/ma-liste/${jetonProprio}`);
  return { ok: "Ajouté à votre liste." };
}

export async function modifierIdeeListe(jetonProprio: string, ideeId: string, _: Etat, f: FormData): Promise<Etat> {
  const liste = await listeProprio(jetonProprio);
  if (!liste) return { erreur: "Cette liste n'existe plus." };
  const idee = await lireIdee(f);
  if (!idee.titre) return { erreur: "Quel cadeau ?" };
  const { count } = await prisma.ideeListe.updateMany({ where: { id: ideeId, listeId: liste.id }, data: { ...idee, aPlusieurs: f.get("aPlusieurs") === "on" && idee.prix != null } });
  if (!count) return { erreur: "Idée introuvable." };
  revalidatePath(`/ma-liste/${jetonProprio}`);
  return { ok: "Modifié." };
}

export async function supprimerIdeeListe(jetonProprio: string, ideeId: string): Promise<Refus> {
  const liste = await listeProprio(jetonProprio);
  if (!liste) return { erreur: "Cette liste n'existe plus." };
  await prisma.ideeListe.deleteMany({ where: { id: ideeId, listeId: liste.id } });
  revalidatePath(`/ma-liste/${jetonProprio}`);
}

/** Supprime la liste et ses idées. Renvoie les jetons à oublier sur l'appareil. */
export async function supprimerListe(jetonProprio: string): Promise<{ jetons: string[] } | { erreur: string }> {
  const liste = await listeProprio(jetonProprio);
  if (!liste) return { erreur: "Cette liste n'existe plus." };
  await prisma.liste.delete({ where: { id: liste.id } });
  // Pas de revalidatePath : la page courante n'existe plus (voir supprimerGroupe).
  return { jetons: [liste.jetonProprio, liste.jetonPartage] };
}

/* ───────────────────────────── Réservations par les proches ───────────────────────────── */

const JETON_APPAREIL = /^[\w-]{16,64}$/;

/**
 * Un proche réserve une idée, ANONYMEMENT : personne ne sait qui s'en occupe, les
 * autres voient seulement « Déjà réservé ». Le jeton de son appareil (ou son
 * compte) lui permet d'annuler, et à personne d'autre.
 */
export async function reserverIdee(jetonPartage: string, ideeId: string, jetonAppareil: string): Promise<Refus> {
  if (!JETON_APPAREIL.test(jetonAppareil)) return { erreur: "Réservation impossible depuis ce navigateur." };
  const liste = await prisma.liste.findUnique({ where: { jetonPartage } });
  if (!liste) return { erreur: "Cette liste n'existe plus." };
  // Conditionnel : deux proches qui touchent « réserver » à la même seconde ne s'écrasent pas.
  // Un cadeau à plusieurs déjà entamé ne se réserve plus en entier.
  const { count } = await prisma.ideeListe.updateMany({
    where: { id: ideeId, listeId: liste.id, jetonReserve: "", participations: { none: {} } },
    data: { jetonReserve: jetonAppareil, reserveLe: new Date(), reserveCompteId: (await compteCourant())?.id ?? null },
  });
  if (!count) return { erreur: "Quelqu'un vient de la réserver." };
  revalidatePath(`/liste/${jetonPartage}`);
}

export async function annulerReservation(jetonPartage: string, ideeId: string, jetonAppareil: string): Promise<Refus> {
  // Un vrai jeton d'appareil seulement : jamais la marque d'un participant (« p:… »).
  if (jetonAppareil && !JETON_APPAREIL.test(jetonAppareil)) return { erreur: "Annulation impossible depuis ce navigateur." };
  const liste = await prisma.liste.findUnique({ where: { jetonPartage } });
  if (!liste) return { erreur: "Cette liste n'existe plus." };
  // Depuis l'appareil de la réservation, ou depuis n'importe quel appareil connecté au même compte.
  const compte = await compteCourant();
  const qui = [{ jetonReserve: jetonAppareil || "—" }, ...(compte ? [{ reserveCompteId: compte.id }] : [])];
  const { count } = await prisma.ideeListe.updateMany({
    where: { id: ideeId, listeId: liste.id, NOT: { jetonReserve: "" }, OR: qui },
    data: { jetonReserve: "", reserveLe: null, reserveCompteId: null, mot: "" },
  });
  if (!count) return { erreur: "Seule la personne qui a réservé peut annuler, depuis son appareil." };
  revalidatePath(`/liste/${jetonPartage}`);
}

/**
 * Le créateur d'une liste faite POUR QUELQU'UN D'AUTRE (un parent pour son
 * enfant…) réserve depuis sa page : même réservation anonyme que les proches.
 * Sa marque « c:<liste> » (jamais montrée) se distingue d'un jeton d'appareil.
 */
export async function basculerReservationCreateur(jetonProprio: string, ideeId: string): Promise<Refus> {
  const liste = await listeProprio(jetonProprio);
  if (!liste) return { erreur: "Cette liste n'existe plus." };
  if (!liste.pourAutre) return { erreur: "C'est votre liste : vos proches réservent pour vous." };
  const marque = `c:${liste.id}`;
  const idee = await prisma.ideeListe.findFirst({ where: { id: ideeId, listeId: liste.id }, select: { jetonReserve: true } });
  if (!idee) return { erreur: "Idée introuvable." };
  if (idee.jetonReserve === marque) {
    await prisma.ideeListe.updateMany({ where: { id: ideeId, jetonReserve: marque }, data: { jetonReserve: "", reserveLe: null, reserveCompteId: null } });
  } else {
    const { count } = await prisma.ideeListe.updateMany({ where: { id: ideeId, listeId: liste.id, jetonReserve: "", participations: { none: {} } }, data: { jetonReserve: marque, reserveLe: new Date() } });
    if (!count) return { erreur: "Quelqu'un vient de la réserver." };
  }
  revalidatePath(`/ma-liste/${jetonProprio}`);
  revalidatePath(`/liste/${liste.jetonPartage}`);
}

/* ───────────────────────────── Cadeau à plusieurs ───────────────────────────── */

/** Marque d'une idée entièrement financée : elle s'affiche « Déjà réservé » partout. */
const COLLECTE = "collecte:complete";

/**
 * « Je participe pour 20 € » à un cadeau à plusieurs. Anonyme, une participation
 * par appareil et par idée (la suivante la remplace), plafonnée à ce qui manque.
 * Aucun argent ne passe par le site : c'est un engagement entre proches.
 */
export async function participer(jetonPartage: string, ideeId: string, montantBrut: string, jetonAppareil: string): Promise<{ erreur: string } | { montant: number }> {
  if (!JETON_APPAREIL.test(jetonAppareil)) return { erreur: "Participation impossible depuis ce navigateur." };
  const montant = prixPositif(String(montantBrut).slice(0, 15));
  if (!montant) return { erreur: "Indiquez un montant, par exemple 20." };
  const idee = await prisma.ideeListe.findFirst({
    where: { id: String(ideeId), liste: { jetonPartage } },
    select: { id: true, prix: true, aPlusieurs: true, jetonReserve: true, participations: { select: { montant: true, jeton: true } } },
  });
  if (!idee || !idee.aPlusieurs || idee.prix == null) return { erreur: "Cette idée n'est pas un cadeau à plusieurs." };
  if (idee.jetonReserve && idee.jetonReserve !== COLLECTE) return { erreur: "Quelqu'un a déjà réservé ce cadeau en entier." };
  const desAutres = idee.participations.filter((p) => p.jeton !== jetonAppareil).reduce((t, p) => t + p.montant, 0);
  const manque = Math.round((idee.prix - desAutres) * 100) / 100;
  if (manque <= 0) return { erreur: "Ce cadeau est déjà entièrement financé." };
  const retenu = Math.min(montant, manque);
  await prisma.participation.upsert({
    where: { ideeId_jeton: { ideeId: idee.id, jeton: jetonAppareil } },
    create: { ideeId: idee.id, jeton: jetonAppareil, montant: retenu },
    update: { montant: retenu },
  });
  await prisma.ideeListe.update({ where: { id: idee.id }, data: retenu >= manque ? { jetonReserve: COLLECTE, reserveLe: new Date() } : { jetonReserve: "", reserveLe: null } });
  revalidatePath(`/liste/${jetonPartage}`);
  return { montant: retenu };
}

export async function retirerParticipation(jetonPartage: string, ideeId: string, jetonAppareil: string): Promise<Refus> {
  if (!JETON_APPAREIL.test(jetonAppareil)) return { erreur: "Impossible depuis ce navigateur." };
  const idee = await prisma.ideeListe.findFirst({ where: { id: String(ideeId), liste: { jetonPartage } }, select: { id: true, jetonReserve: true } });
  if (!idee) return { erreur: "Idée introuvable." };
  const { count } = await prisma.participation.deleteMany({ where: { ideeId: idee.id, jeton: jetonAppareil } });
  if (!count) return { erreur: "Seule la personne qui participe peut retirer sa participation, depuis son appareil." };
  // Le cadeau n'est plus entièrement financé : il redevient ouvert.
  if (idee.jetonReserve === COLLECTE) await prisma.ideeListe.update({ where: { id: idee.id }, data: { jetonReserve: "", reserveLe: null } });
  revalidatePath(`/liste/${jetonPartage}`);
}

/* ───────────────────────────── Après la fête ───────────────────────────── */

/** 💌 Un mot joint à sa réservation, que la personne fêtée ne lira qu'après la fête. */
export async function laisserMot(jetonPartage: string, ideeId: string, motBrut: string, jetonAppareil: string): Promise<Refus> {
  if (jetonAppareil && !JETON_APPAREIL.test(jetonAppareil)) return { erreur: "Impossible depuis ce navigateur." };
  const compte = await compteCourant();
  const qui = [{ jetonReserve: jetonAppareil || "—" }, ...(compte ? [{ reserveCompteId: compte.id }] : [])];
  const { count } = await prisma.ideeListe.updateMany({
    where: { id: String(ideeId), liste: { jetonPartage }, NOT: { jetonReserve: "" }, OR: qui },
    data: { mot: String(motBrut).trim().slice(0, 300) },
  });
  if (!count) return { erreur: "Seule la personne qui a réservé peut laisser un mot, depuis son appareil." };
}

/** « 🎉 La fête est passée » : la personne fêtée lève elle-même la surprise. */
export async function revelerApresFete(jetonProprio: string): Promise<Refus> {
  const liste = await listeProprio(jetonProprio);
  if (!liste) return { erreur: "Cette liste n'existe plus." };
  await prisma.liste.update({ where: { id: liste.id }, data: { reveleLe: new Date() } });
  revalidatePath(`/ma-liste/${jetonProprio}`);
}

/** Le merci de la personne fêtée, affiché à tous ceux qui ont le lien partagé. */
export async function direMerci(jetonProprio: string, _: Etat, f: FormData): Promise<Etat> {
  const liste = await listeProprio(jetonProprio);
  if (!liste) return { erreur: "Cette liste n'existe plus." };
  await prisma.liste.update({ where: { id: liste.id }, data: { merci: texte(f, "merci", 500) } });
  revalidatePath(`/ma-liste/${jetonProprio}`);
  revalidatePath(`/liste/${liste.jetonPartage}`);
  return { ok: "Merci enregistré : vos proches le verront sur la liste." };
}
