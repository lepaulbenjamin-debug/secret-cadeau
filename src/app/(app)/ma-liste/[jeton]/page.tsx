import { CalendarDays, Pencil, Share2, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ajouterIdeeListe, basculerReservationCreateur, direMerci, revelerApresFete, modifierIdeeListe, modifierListe, supprimerIdeeListe } from "@/app/actions-listes";
import { viderListe } from "@/app/actions-import";
import { BoutonAction } from "@/components/bouton-action";
import { ChampsSouhait } from "@/components/champs-souhait";
import { ChoixPourQui } from "@/components/choix-pour-qui";
import { CopierLien } from "@/components/copier-lien";
import { Formulaire } from "@/components/formulaire";
import { ImportListe } from "@/components/import-liste";
import { OuvrirSiAncre } from "@/components/ouvrir-si-ancre";
import { Partager } from "@/components/partager";
import { RattacherCompte } from "@/components/rattacher-compte";
import { SeSouvenir } from "@/components/se-souvenir";
import { Souhait } from "@/components/souhait";
import { SupprimerListe } from "@/components/supprimer-liste";
import { LienRetour } from "@/components/lien-retour";
import { compteARebours, dateLongue, euros } from "@/lib/format";
import { OCCASIONS, titreListe, fetePassee } from "@/lib/occasions";
import { ordonner } from "@/lib/idees";
import { prisma } from "@/lib/prisma";

/**
 * L'import d'une liste (actions-import.ts) lit une page par idée pour trouver le
 * lien de la boutique : une vingtaine de secondes pour une liste de 20 idées.
 * Les actions serveur héritent de la durée maximale de la page qui les appelle.
 */
export const maxDuration = 60;

export const metadata: Metadata = { title: "Ma liste de cadeaux", robots: { index: false, follow: false } };

export default async function MaListe({ params, searchParams }: { params: Promise<{ jeton: string }>; searchParams: Promise<{ nouveau?: string; lien?: string; titre?: string }> }) {
  const { jeton } = await params;
  const { nouveau, lien: lienRecu, titre: titreRecu } = await searchParams;
  const liste = await prisma.liste.findUnique({
    where: { jetonProprio: jeton },
    // `jetonReserve` ne sert qu'à savoir si c'est réservé (liste SANS mode surprise) ; il n'est jamais affiché.
    include: { idees: { orderBy: { creeLe: "asc" }, select: { id: true, titre: true, lien: true, image: true, prix: true, note: true, coupDeCoeur: true, occasionOk: true, rubrique: true, jetonReserve: true, mot: true, aPlusieurs: true, participations: { select: { montant: true } } } } },
  });
  if (!liste) notFound();
  // ⚠️ Mode surprise : la personne fêtée ne doit pas savoir ce qu'on lui offre. Effacé ici, avant tout affichage.
  // Liste faite POUR QUELQU'UN D'AUTRE : le créateur n'est pas la personne fêtée, il suit (anonymement) et réserve.
  // Après la fête, la surprise est levée : la personne découvre ce qui était réservé, et les mots.
  const apresFete = fetePassee(liste);
  const suivi = liste.pourAutre || !liste.surprise || apresFete;
  const mots = apresFete ? liste.idees.filter((i) => i.mot).map((i) => ({ id: i.id, titre: i.titre, mot: i.mot })) : [];
  for (const i of liste.idees) i.mot = "";
  const marqueCreateur = `c:${liste.id}`;
  const etat = new Map(
    liste.idees.map((i) => [i.id, !suivi || !i.jetonReserve ? "libre" : i.jetonReserve === marqueCreateur ? "moi" : "pris"] as const),
  );
  // Cadeaux à plusieurs : le total promis, seulement si le créateur a le droit de suivre.
  const promis = new Map(liste.idees.filter((i) => i.aPlusieurs && i.prix != null).map((i) => [i.id, suivi ? i.participations.reduce((t, x) => t + x.montant, 0) : null]));
  for (const i of liste.idees) i.jetonReserve = "";

  const titre = titreListe(liste);
  const rebours = liste.date ? compteARebours(liste.date) : null;
  const texteInvitation = liste.pourAutre
    ? `${titre} : voici sa liste d'idées cadeaux. Réservez celle que vous offrez, pour éviter les doublons !`
    : `${titre} : voici ma liste d'idées cadeaux. Réservez celle que vous m'offrez, pour éviter les doublons !`;

  return (
    <main className="space-y-6 pt-6">
      <SeSouvenir type="liste-proprio" jeton={jeton} jetonPartage={liste.jetonPartage} groupe={titre} prenom={liste.prenom} />

      <header>
        <LienRetour />
        <p className="mt-4 text-sm font-semibold text-cerise">{liste.pourAutre ? `La liste que vous tenez pour ${liste.prenom}` : "Ma liste de cadeaux"}</p>
        <h1 className="font-titre text-3xl font-bold">{titre}</h1>
        {liste.date && (
          <p className="mt-2 inline-flex items-center gap-1 text-sm text-doux">
            <CalendarDays size={15} /> {dateLongue(liste.date)}{rebours && ` · ${rebours}`}
          </p>
        )}
      </header>

      <RattacherCompte sorte="liste" jeton={jeton} compteId={liste.compteId} email={liste.emailProprio} chemin={`/ma-liste/${jeton}`} />

      {nouveau && (
        <div className="carte border-or/50 bg-[color-mix(in_oklab,var(--or)_10%,var(--carte))]">
          <p className="font-semibold">🎉 Votre liste est créée !</p>
          <p className="mt-1 text-sm">
            Cette page est <strong>votre lien personnel</strong> pour la remplir : il est gardé sur cet appareil.
            {liste.emailProprio ? " Il vient aussi de vous être envoyé par e-mail." : " Copiez-le quelque part pour le retrouver d'un autre téléphone."}
          </p>
          <div className="mt-3"><CopierLien chemin={`/ma-liste/${jeton}`} libelle="Copier mon lien personnel" /></div>
        </div>
      )}

      <section className="carte">
        <h2 className="flex items-center gap-2 font-titre text-xl font-semibold"><Share2 size={20} /> Partager ma liste</h2>
        <p className="mt-1 text-sm text-doux">
          {liste.pourAutre ? (
            <>
              Envoyez ce lien aux proches : ils voient les idées et réservent celle qu&apos;ils offrent à {liste.prenom}. Vous voyez
              ici ce qui est réservé (jamais par qui) et pouvez réserver vous aussi.
              {liste.surprise && ` 🤫 Si ${liste.prenom} ouvre le lien partagé, les réservations lui restent cachées.`}
            </>
          ) : (
            <>
              Envoyez ce lien à vos proches : ils voient vos idées et réservent celle qu&apos;ils vous offrent.{" "}
              {liste.surprise
                ? "🤫 Mode surprise : vous ne saurez pas ce qui a été réservé, ni par qui."
                : "Vous voyez ici ce qui a été réservé (mode surprise désactivé), mais jamais par qui."}
            </>
          )}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Partager chemin={`/liste/${liste.jetonPartage}`} texte={texteInvitation} libelle="Partager ma liste" />
          <CopierLien chemin={`/liste/${liste.jetonPartage}`} />
        </div>
      </section>

      <section className="carte">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-titre text-xl font-semibold">{liste.pourAutre ? "Les idées" : "Mes idées"} · {liste.idees.length}</h2>
          {liste.idees.length > 1 && (
            <BoutonAction
              action={viderListe.bind(null, jeton)}
              confirmation={`Retirer les ${liste.idees.length} idées de votre liste ? C'est définitif.`}
              className="shrink-0 text-sm font-medium text-cerise underline"
            >
              Tout retirer
            </BoutonAction>
          )}
        </div>
        {liste.idees.length > 0 && (
          <ul className="mt-2 divide-y divide-trait">
            {ordonner(liste.idees).map((s) => (
              <Souhait
                key={s.id}
                s={s}
                pied={
                  <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                    {promis.has(s.id) && (
                      <span className="shrink-0 rounded-full bg-creme px-2.5 py-0.5 text-sm font-medium">
                        🤝 À plusieurs{promis.get(s.id) != null && s.prix != null ? ` · ${euros(promis.get(s.id)!)} promis sur ${euros(s.prix)}` : ""}
                      </span>
                    )}
                    {liste.pourAutre ? (
                      etat.get(s.id) === "pris" ? (
                        <span className="shrink-0 rounded-full bg-creme px-2.5 py-0.5 text-sm font-medium text-sapin">🎁 Réservé</span>
                      ) : (
                        <BoutonAction
                          action={basculerReservationCreateur.bind(null, jeton, s.id)}
                          className={etat.get(s.id) === "moi" ? "bouton !min-h-8 shrink-0 !px-3 text-sm" : "bouton bouton-discret !min-h-8 shrink-0 !px-3 text-sm"}
                        >
                          {etat.get(s.id) === "moi" ? "✓ Je m'en occupe — annuler" : "Je m'en occupe"}
                        </BoutonAction>
                      )
                    ) : (
                      etat.get(s.id) === "pris" && (
                        <span className="shrink-0 rounded-full bg-creme px-2.5 py-0.5 text-sm font-medium text-sapin">🎁 Réservé</span>
                      )
                    )}
                    <details className="flex-1">
                      <summary className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-sapin"><Pencil size={13} /> Modifier</summary>
                      <div className="mt-3">
                        <Formulaire key={`modif-${s.id}`} action={modifierIdeeListe.bind(null, jeton, s.id)} bouton="Enregistrer">
                          <ChampsSouhait v={s} id={s.id} jeton={jeton} plusieurs />
                        </Formulaire>
                      </div>
                    </details>
                    <BoutonAction
                      action={supprimerIdeeListe.bind(null, jeton, s.id)}
                      confirmation={`Retirer « ${s.titre} » de votre liste ?`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-cerise"
                    >
                      <Trash2 size={13} /> Retirer
                    </BoutonAction>
                  </div>
                }
              />
            ))}
          </ul>
        )}
        <div className="mt-4 rounded-2xl bg-creme p-4">
          <h3 className="mb-1 font-semibold text-sapin">+ Ajouter une idée</h3>
          <p className="mb-3 text-sm text-doux">
            En panne d&apos;inspiration ? <a href="/idees-cadeaux" target="_blank" className="underline">Voir notre conseiller d&apos;idées</a>.
          </p>
          <Formulaire key="ajout" action={ajouterIdeeListe.bind(null, jeton)} bouton="Ajouter à ma liste" vider>
            <ChampsSouhait id="nouveau" jeton={jeton} plusieurs v={lienRecu ? { lien: lienRecu.slice(0, 1000), titre: titreRecu?.slice(0, 120) } : undefined} auto={Boolean(lienRecu)} />
          </Formulaire>
        </div>
        <ImportListe jeton={jeton} listeExterne={liste.listeExterne} />
      </section>

      <details id="reglages" className="carte">
        <summary className="cursor-pointer font-titre text-xl font-semibold">Modifier la liste</summary>
        <OuvrirSiAncre id="reglages" />
        <div className="mt-4">
          <Formulaire key="reglages" action={modifierListe.bind(null, jeton)} bouton="Enregistrer">
            <div>
              <label className="etiquette" htmlFor="occasion">L&apos;occasion</label>
              <select id="occasion" name="occasion" className="champ" defaultValue={liste.occasion}>
                {Object.entries(OCCASIONS).map(([cle, o]) => (
                  <option key={cle} value={cle}>{o.emoji} {o.libelle}</option>
                ))}
              </select>
            </div>
            <ChoixPourQui pourAutre={liste.pourAutre} />
            <div>
              <label className="etiquette" htmlFor="prenom">Prénom</label>
              <input id="prenom" name="prenom" className="champ" defaultValue={liste.prenom} required maxLength={40} />
            </div>
            <div>
              <label className="etiquette" htmlFor="date">Date</label>
              <input id="date" name="date" type="date" className="champ" defaultValue={liste.date?.toISOString().slice(0, 10) ?? ""} />
            </div>
            <div>
              <label className="etiquette" htmlFor="message">Mot pour vos proches</label>
              <textarea id="message" name="message" rows={2} className="champ" defaultValue={liste.message} maxLength={500} />
            </div>
            <div>
              <label className="etiquette" htmlFor="cagnotte">Lien d&apos;une cagnotte <span className="font-normal text-doux">(facultatif)</span></label>
              <input id="cagnotte" name="cagnotte" className="champ" inputMode="url" defaultValue={liste.cagnotte} maxLength={500} placeholder="https://www.leetchi.com/…" />
              <p className="mt-1 text-sm text-doux">Pour un gros cadeau à plusieurs : vos proches verront un bouton « Participer à la cagnotte ».</p>
            </div>
            <div>
              <label className="etiquette" htmlFor="adresse">Adresse de livraison <span className="font-normal text-doux">(facultatif)</span></label>
              <textarea id="adresse" name="adresse" rows={2} className="champ" defaultValue={liste.adresse} maxLength={300} placeholder="12 rue des Lilas, 75011 Paris" />
              <p className="mt-1 text-sm text-doux">Visible de toutes les personnes qui ont le lien partagé : pratique pour faire livrer un cadeau.</p>
            </div>
            <label className="flex items-start gap-3 rounded-2xl bg-creme p-4 text-sm">
              <input type="checkbox" name="surprise" defaultChecked={liste.surprise} className="mt-0.5 size-4 shrink-0 accent-[var(--sapin)]" />
              <span>
                <strong>🤫 Garder la surprise</strong> — la personne fêtée ne voit pas ce qui est réservé : le lien partagé le cache
                tant qu&apos;on n&apos;a pas confirmé ne pas être elle. Décochez pour tout montrer (pratique pour un mariage ou une
                naissance).
              </span>
            </label>
            <div>
              <label className="etiquette" htmlFor="email">Votre e-mail</label>
              <input id="email" name="email" type="email" className="champ" defaultValue={liste.emailProprio} maxLength={120} autoComplete="email" />
            </div>
          </Formulaire>
        </div>
      </details>

      {apresFete ? (
        <section className="carte">
          <h2 className="font-titre text-xl font-semibold">🎉 Après la fête</h2>
          <p className="mt-1 text-sm text-doux">La surprise est levée : vous voyez ci-dessus ce qui avait été réservé (jamais par qui).</p>
          {mots.length > 0 && (
            <ul className="mt-3 space-y-2">
              {mots.map((x) => (
                <li key={x.id} className="rounded-xl bg-creme p-3 text-sm">
                  <span className="font-semibold">💌 {x.titre}</span>
                  <p className="mt-1 whitespace-pre-line italic">« {x.mot} »</p>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4">
            <Formulaire key="merci" action={direMerci.bind(null, jeton)} bouton="Enregistrer mon merci">
              <div>
                <label className="etiquette" htmlFor="merci">Un merci pour vos proches</label>
                <textarea id="merci" name="merci" rows={3} className="champ" defaultValue={liste.merci} maxLength={500} placeholder="Merci à tous, j'ai été gâté·e ! 🥰" />
                <p className="mt-1 text-sm text-doux">Il s&apos;affiche en haut de la liste partagée, pour tous ceux qui ont le lien.</p>
              </div>
            </Formulaire>
          </div>
        </section>
      ) : (
        !liste.pourAutre &&
        liste.surprise && (
          <details className="carte">
            <summary className="cursor-pointer font-titre text-xl font-semibold">🎉 La fête est passée ?</summary>
            <p className="my-3 text-sm text-doux">
              Découvrez ce qui avait été réservé et les mots laissés par vos proches, puis dites-leur merci.
              {liste.date ? " Cela se fera tout seul le lendemain de la date de la liste." : ""}
            </p>
            <BoutonAction
              action={revelerApresFete.bind(null, jeton)}
              confirmation="Lever la surprise ? Vous verrez ce qui a été réservé. C'est définitif."
              className="bouton w-full"
            >
              Oui, lever la surprise
            </BoutonAction>
          </details>
        )
      )}

      <details className="carte border-cerise/30">
        <summary className="cursor-pointer font-titre text-xl font-semibold text-cerise">Supprimer la liste</summary>
        <p className="my-3 text-sm text-doux">Toutes les idées sont effacées, et le lien partagé ne mènera plus nulle part.</p>
        <SupprimerListe jetonProprio={jeton} />
      </details>

      <p className="text-center text-xs text-doux">Ce lien est personnel : ne le partagez pas, il permet de modifier votre liste.</p>
    </main>
  );
}
