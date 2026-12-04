import type { Metadata } from "next";

import { BoutonFavoris, ChoisirDestination, type Destination } from "@/components/ajouter-ailleurs";
import { LienRetour } from "@/components/lien-retour";
import { monEspace } from "@/lib/compte/espace";
import { compteCourant } from "@/lib/compte/session";
import { domaine, lienSur } from "@/lib/format";
import { titreListe } from "@/lib/occasions";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = { title: "Ajouter une idée depuis un autre site", robots: { index: false, follow: false } };

/**
 * Point d'arrivée de « Partager → Qui Offre » (Android, application installée) et
 * du bouton de favoris (ordinateur) : on reçoit l'adresse d'une page, on demande
 * dans quelle liste la ranger. Sans adresse : le mode d'emploi.
 */
export default async function Ajouter({ searchParams }: { searchParams: Promise<{ url?: string; text?: string; title?: string }> }) {
  const { url = "", text = "", title = "" } = await searchParams;
  // Android met souvent l'adresse dans « text », parfois précédée du nom du produit.
  const brut = url || text.match(/https?:\/\/\S+/)?.[0] || "";
  const lien = lienSur(brut.slice(0, 1000));
  const titre = (title || text.replace(/https?:\/\/\S+/g, "")).trim().slice(0, 120);

  const moi = lien ? await compteCourant() : null;
  const espace = moi ? await monEspace(moi) : null;
  const duCompte: Destination[] = espace
    ? [
        ...espace.listes.map((l) => ({ sorte: "liste" as const, jeton: l.jetonProprio, titre: titreListe(l) })),
        ...espace.participations.map((p) => ({ sorte: "perso" as const, jeton: p.jeton, titre: p.groupe.nom })),
      ]
    : [];

  return (
    <main className="space-y-6 pt-6">
      <LienRetour />
      {lien ? (
        <>
          <header>
            <h1 className="mt-2 font-titre text-3xl font-bold">Ajouter à quelle liste ?</h1>
            <p className="mt-2 rounded-xl bg-creme p-3 text-sm">
              {titre && <span className="block font-semibold">{titre}</span>}
              <span className="break-all text-doux">{domaine(lien) || lien}</span>
            </p>
          </header>
          <ChoisirDestination lien={lien} titre={titre} duCompte={duCompte} />
        </>
      ) : (
        <>
          <header>
            <h1 className="mt-2 font-titre text-3xl font-bold">Ajouter une idée depuis n&apos;importe quel site</h1>
            <p className="mt-1 text-doux">Vous voyez un cadeau qui vous plaît sur une boutique ? Envoyez-le dans votre liste en deux gestes.</p>
          </header>
          <section className="carte space-y-2">
            <h2 className="font-titre text-xl font-semibold">📱 Sur téléphone Android</h2>
            <ol className="list-decimal space-y-1.5 pl-5 text-sm">
              <li>Installez Qui Offre sur l&apos;écran d&apos;accueil (menu ⋮ du navigateur → « Installer l&apos;application »).</li>
              <li>Sur la page d&apos;un produit, touchez <strong>Partager</strong>, puis <strong>Qui Offre</strong>.</li>
              <li>Choisissez la liste : le lien, le titre et l&apos;image se remplissent.</li>
            </ol>
            <p className="text-sm text-doux">Sur iPhone, copiez le lien du produit et collez-le dans « Ajouter une idée ».</p>
          </section>
          <section className="carte space-y-3">
            <h2 className="font-titre text-xl font-semibold">💻 Sur ordinateur</h2>
            <p className="text-sm">Glissez ce bouton dans la barre de favoris de votre navigateur. Ensuite, sur la page d&apos;un produit, cliquez dessus.</p>
            <BoutonFavoris site={SITE_URL} />
            <p className="text-sm text-doux">Il n&apos;envoie que l&apos;adresse et le titre de la page ouverte, au moment où vous cliquez.</p>
          </section>
        </>
      )}
    </main>
  );
}
