import { CalendarDays } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { basculerSuivi } from "@/app/actions-compte";
import { BoutonAction } from "@/components/bouton-action";
import { champsFiche, FicheCadeaux } from "@/components/fiche-cadeaux";
import { IdeesPartagees } from "@/components/idees-partagees";
import { compteCourant } from "@/lib/compte/session";
import { LienListeExterne } from "@/components/lien-liste-externe";
import { SeSouvenir } from "@/components/se-souvenir";
import { lienAffiche } from "@/lib/affiliation";
import { compteARebours, dateLongue, domaine } from "@/lib/format";
import { titreListe } from "@/lib/occasions";
import { ordonner } from "@/lib/idees";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Liste de cadeaux", robots: { index: false, follow: false } };

export default async function ListePartagee({ params }: { params: Promise<{ jeton: string }> }) {
  const { jeton } = await params;
  const liste = await prisma.liste.findUnique({
    where: { jetonPartage: jeton },
    // ⚠️ `jetonReserve` (il permet d'annuler) ne sort jamais du serveur : on n'envoie qu'un booléen. Jamais `jetonProprio`.
    include: {
      // La fiche cadeaux du compte de la liste (pas pour une liste tenue pour quelqu'un d'autre).
      compte: { select: champsFiche },
      idees: {
        orderBy: { creeLe: "asc" },
        select: { id: true, titre: true, lien: true, image: true, prix: true, note: true, coupDeCoeur: true, occasionOk: true, rubrique: true, jetonReserve: true, reserveCompteId: true, aPlusieurs: true, participations: { select: { montant: true } } },
      },
    },
  });
  if (!liste) notFound();
  const moi = await compteCourant();
  // La personne fêtée, connectée : les réservations ne quittent même pas le serveur.
  const proprioConnecte = liste.surprise && !liste.pourAutre && Boolean(moi && (liste.compteId === moi.id || (liste.emailProprio && liste.emailProprio.toLowerCase() === moi.email)));
  const suivie = moi ? Boolean(await prisma.suivi.findUnique({ where: { compteId_listeId: { compteId: moi.id, listeId: liste.id } } })) : false;
  const estMienne = Boolean(moi && (liste.compteId === moi.id || (liste.emailProprio && liste.emailProprio.toLowerCase() === moi.email)));
  const duCompte = moi ? liste.idees.filter((i) => i.reserveCompteId === moi.id).map((i) => i.id) : [];

  const titre = titreListe(liste);
  const rebours = liste.date ? compteARebours(liste.date) : null;
  const idees = ordonner(liste.idees).map((i) => {
    const l = i.lien ? lienAffiche(i.lien) : { url: "", affilie: false };
    return { id: i.id, titre: i.titre, url: l.url, affilie: l.affilie, domaine: i.lien ? domaine(i.lien) : "", image: i.image, prix: i.prix, note: i.note, coupDeCoeur: i.coupDeCoeur, occasionOk: i.occasionOk, entete: i.entete,
      // Cadeau à plusieurs : le total promis (jamais qui, ni combien chacun). Rien pour la personne fêtée.
      collecte: i.aPlusieurs && i.prix != null ? (proprioConnecte ? 0 : Math.round(i.participations.reduce((t, x) => t + x.montant, 0) * 100) / 100) : null,
      reserve: !proprioConnecte && i.jetonReserve !== "" };
  });

  return (
    <main className="space-y-6 pt-6">
      <SeSouvenir type="liste" jeton={jeton} groupe={titre} prenom={liste.prenom} />
      <header className="text-center">
        <h1 className="mt-6 font-titre text-3xl font-bold">{titre}</h1>
        {liste.date && (
          <p className="mt-2 inline-flex items-center gap-1 text-sm text-doux">
            <CalendarDays size={15} /> {dateLongue(liste.date)}{rebours && ` · ${rebours}`}
          </p>
        )}
        {liste.message && <p className="carte mt-4 !py-3 text-sm italic">« {liste.message} »</p>}
        {liste.merci && (
          <p className="carte mt-4 border-or/50 bg-[color-mix(in_oklab,var(--or)_10%,var(--carte))] !py-3 text-sm">
            <span className="font-semibold">💌 Un mot de {liste.prenom} :</span> <span className="whitespace-pre-line">{liste.merci}</span>
          </p>
        )}
      </header>

      <section className="carte">
        <h2 className="font-titre text-xl font-semibold">Ses idées de cadeaux</h2>
        <p className="mt-1 mb-2 text-sm text-doux">
          {idees.length === 0
            ? `${liste.prenom} n'a pas encore ajouté d'idée. Revenez bientôt !`
            : liste.surprise
              ? `Touchez « Je m'en occupe » sur le cadeau que vous offrez : ${liste.prenom} ne le saura pas, et les autres éviteront le doublon.`
              : `Touchez « Je m'en occupe » sur le cadeau que vous offrez : les autres éviteront le doublon.`}
        </p>
        <LienListeExterne lien={liste.listeExterne} />
        {!liste.pourAutre && <FicheCadeaux fiche={liste.compte} />}
        {(liste.cagnotte || liste.adresse) && (
          <div className="mb-3 space-y-2 rounded-xl bg-creme p-3 text-sm">
            {liste.cagnotte && (
              <p className="flex flex-wrap items-center gap-2">
                <span>💶 Un cadeau à plusieurs ?</span>
                <a href={liste.cagnotte} target="_blank" rel="noopener noreferrer nofollow" className="bouton !min-h-8 !px-3 text-sm">Participer à la cagnotte</a>
              </p>
            )}
            {liste.adresse && (
              <p>
                <span className="font-semibold">📦 Adresse de livraison :</span> <span className="whitespace-pre-line">{liste.adresse}</span>
              </p>
            )}
          </div>
        )}
        {idees.length > 0 && <IdeesPartagees jetonPartage={jeton} idees={idees} duCompte={duCompte} proprioConnecte={proprioConnecte} surprise={liste.surprise} prenomFete={liste.prenom} pourAutre={liste.pourAutre} />}
      </section>

      {!estMienne && (
        <section className="carte flex flex-wrap items-center gap-3 text-sm">
          <span className="min-w-0 flex-1">
            {suivie
              ? "🔔 Vous suivez cette liste : elle est dans « Mon espace », et un e-mail vous préviendra trois semaines avant la date."
              : "🔔 Suivez cette liste pour la retrouver dans « Mon espace » et être prévenu trois semaines avant la date."}
          </span>
          {moi ? (
            <BoutonAction action={basculerSuivi.bind(null, jeton)} className={suivie ? "text-doux underline" : "bouton !min-h-9 text-sm"}>
              {suivie ? "Ne plus suivre" : "Suivre"}
            </BoutonAction>
          ) : (
            <Link href={`/connexion?suite=${encodeURIComponent(`/liste/${jeton}`)}`} className="bouton bouton-discret !min-h-9 text-sm">Me connecter</Link>
          )}
        </section>
      )}

      <aside className="carte text-center">
        <p className="font-semibold">Vous aussi, un anniversaire approche ?</p>
        <Link href="/liste/nouvelle" className="bouton bouton-discret mt-3">Créer ma liste de cadeaux</Link>
      </aside>
    </main>
  );
}
