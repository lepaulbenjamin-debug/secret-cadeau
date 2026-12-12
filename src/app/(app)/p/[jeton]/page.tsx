import { CalendarDays, Gift, MessageCircleQuestion, Pencil, Trash2, Users, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import {
  ajouterSouhait,
  basculerReservation,
  changerNomDeCode,
  modifierCoordonnees,
  modifierSouhait,
  ecrireIndiceManche,
  envoyerIndice,
  poserQuestion,
  repondreQuestion,
  retirerIndice,
  pronostiquer,
  retirerQuestion,
  supprimerSouhait,
} from "@/app/actions";
import { viderListe } from "@/app/actions-import";
import { basculerReservationListe, detacherListe } from "@/app/actions-rattacher";
import { BoutonAction } from "@/components/bouton-action";
import { ChampsSouhait } from "@/components/champs-souhait";
import { ChoisirListe } from "@/components/choisir-liste";
import { CompteAReboursRevelation } from "@/components/compte-a-rebours-revelation";
import { champsFiche, FicheCadeaux } from "@/components/fiche-cadeaux";
import { CopierLien } from "@/components/copier-lien";
import { OuvrirSiAncre } from "@/components/ouvrir-si-ancre";
import { Formulaire } from "@/components/formulaire";
import { ImportListe } from "@/components/import-liste";
import { InstallerApp } from "@/components/installer-app";
import { LienListeExterne } from "@/components/lien-liste-externe";
import { QuitterGroupe } from "@/components/quitter-groupe";
import { Revelation } from "@/components/revelation";
import { RattacherCompte } from "@/components/rattacher-compte";
import { SeSouvenir } from "@/components/se-souvenir";
import { TransfererIdees } from "@/components/transferer-idees";
import { Souhait, type SouhaitAffiche } from "@/components/souhait";
import { LienRetour } from "@/components/lien-retour";
import { assurerNomsDeCode, nomVisible, participantOu404 } from "@/lib/acces";
import { compteCourant } from "@/lib/compte/session";
import { compteARebours, dateHeureLongue, dateLongue } from "@/lib/format";
import { champsIdeeListe, marqueParticipant } from "@/lib/liste-rattachee";
import { melangerStable, sujetsPossibles, typeManche } from "@/lib/manches";
import { bilanPronostics, revelationFaite } from "@/lib/revelation";
import { titreListe } from "@/lib/occasions";
import { ordonner } from "@/lib/idees";
import { prisma } from "@/lib/prisma";

/**
 * L'import d'une liste (actions-import.ts) lit une page par idée pour trouver le
 * lien de la boutique : une vingtaine de secondes pour une liste de 20 idées.
 * Les actions serveur héritent de la durée maximale de la page qui les appelle.
 */
export const maxDuration = 60;

export async function generateMetadata({ params }: { params: Promise<{ jeton: string }> }): Promise<Metadata> {
  const { jeton } = await params;
  // Installée depuis cette page, l'application s'ouvre sur cet espace (voir lib/manifeste.ts).
  return { title: "Mon espace", robots: { index: false, follow: false }, manifest: `/p/${jeton}/manifest.webmanifest` };
}

const champsSouhait = { id: true, titre: true, lien: true, image: true, prix: true, note: true, coupDeCoeur: true, occasionOk: true, rubrique: true, reserveParId: true } as const;

export default async function EspacePerso({
  params,
  searchParams,
}: {
  params: Promise<{ jeton: string }>;
  searchParams: Promise<{ bienvenue?: string; lien?: string; titre?: string }>;
}) {
  const { jeton } = await params;
  const { bienvenue, lien: lienRecu, titre: titreRecu } = await searchParams;
  const moi = await participantOu404(jeton);
  const groupe = moi.groupe;

  if (!moi.ouvertLe) await prisma.participant.update({ where: { id: moi.id }, data: { ouvertLe: new Date() } });

  const anonyme = groupe.nomsDeCode;
  await assurerNomsDeCode(groupe.id);
  const monNomDeCode =
    moi.nomDeCode || (await prisma.participant.findUnique({ where: { id: moi.id }, select: { nomDeCode: true } }))!.nomDeCode;

  const [mesSouhaits, autres, recues, posees] = await Promise.all([
    // Ma liste : sans `reserveParId`, je ne dois pas savoir ce qu'on m'offre.
    prisma.souhait.findMany({
      where: { participantId: moi.id },
      orderBy: { creeLe: "asc" },
      select: { id: true, titre: true, lien: true, image: true, prix: true, note: true, coupDeCoeur: true, occasionOk: true, rubrique: true },
    }),
    // ⚠️ Ni `jeton` ni `destinataireId` des autres : ce sont leurs secrets.
    prisma.participant.findMany({
      where: { groupeId: groupe.id, id: { not: moi.id } },
      orderBy: { prenom: "asc" },
      select: {
        id: true,
        prenom: true,
        nomDeCode: true,
        listeExterne: true,
        // Sa fiche cadeaux (compte rattaché) : jamais l'adresse ni le nom du compte.
        compte: { select: champsFiche },
        souhaits: { orderBy: { creeLe: "asc" }, select: champsSouhait },
        // Sa liste de cadeaux rattachée : ses idées s'ajoutent, en direct. Jamais son titre (prénom, en mode mystère).
        liste: { select: { idees: { orderBy: { creeLe: "asc" }, select: champsIdeeListe } } },
      },
    }),
    // ⚠️ Un indice de manche n'est lu qu'une fois la manche LANCÉE par l'organisateur.
    prisma.question.findMany({
      where: { destinataireId: moi.id, OR: [{ mancheId: null }, { manche: { lanceeLe: { not: null } } }] },
      orderBy: { creeLe: "asc" },
      include: { manche: { select: { numero: true, theme: true } }, sujet: { select: { id: true, prenom: true, nomDeCode: true } } },
    }),
    prisma.question.findMany({ where: { pereId: moi.id }, orderBy: { creeLe: "asc" } }),
  ]);

  // Ma liste rattachée (sans les réservations : je ne dois pas savoir ce qu'on m'offre),
  // et les listes que je pourrais rattacher, trouvées dans mon compte.
  const compte = await compteCourant();
  const [maListe, listesDuCompte] = await Promise.all([
    moi.listeId
      ? prisma.liste.findUnique({
          where: { id: moi.listeId },
          select: { jetonProprio: true, prenom: true, occasion: true, idees: { orderBy: { creeLe: "asc" }, select: { id: true, titre: true, lien: true, image: true, prix: true, note: true, coupDeCoeur: true, occasionOk: true, rubrique: true } } },
        })
      : null,
    compte && !moi.listeId
      ? prisma.liste.findMany({
          where: { OR: [{ compteId: compte.id }, { emailProprio: { equals: compte.email, mode: "insensitive" } }] },
          select: { jetonProprio: true, prenom: true, occasion: true },
          orderBy: { creeLe: "desc" },
          take: 20,
        })
      : [],
  ]);
  const monTotal = mesSouhaits.length + (maListe?.idees.length ?? 0);
  const maMarque = marqueParticipant(moi.id);

  // Questions (avec réponse) et indices (sans) partagent la même table.
  const questionsRecues = recues.filter((q) => !q.indice);
  const indicesRecus = recues.filter((q) => q.indice);
  const questionsPosees = posees.filter((q) => !q.indice);
  const indicesEnvoyes = posees.filter((q) => q.indice && !q.mancheId);

  // 🧩 Les manches du groupe, mes indices pour chacune, et le mur (tous les indices, sans nom).
  const manches = moi.destinataireId ? await prisma.manche.findMany({ where: { groupeId: groupe.id }, orderBy: { numero: "asc" } }) : [];
  const monIndiceDeManche = new Map(posees.filter((q) => q.mancheId).map((q) => [q.mancheId!, { texte: q.texte, sujetId: q.sujetId }]));
  const murOuvert = Boolean(moi.destinataireId) && (Boolean(groupe.murOuvertLe) || revelationFaite(groupe));
  const mur = murOuvert
    ? await prisma.question.findMany({
        // Le texte, la manche, qui l'a REÇU et de qui il parle. ⚠️ Jamais l'auteur (hors « est-ce le mien ? ») :
        // avec le destinataire, il dévoilerait tout le tirage.
        where: { indice: true, pere: { groupeId: groupe.id }, OR: [{ mancheId: null }, { manche: { lanceeLe: { not: null } } }] },
        select: {
          id: true,
          texte: true,
          pereId: true,
          manche: { select: { numero: true, theme: true } },
          destinataire: { select: { id: true, prenom: true, nomDeCode: true } },
          sujet: { select: { prenom: true, nomDeCode: true } },
        },
      })
    : [];

  const destinataire = autres.find((p) => p.id === moi.destinataireId) ?? null;
  // En mode mystère, les autres ne sont que des noms de code — triés comme tels,
  // pour que l'ordre alphabétique des vrais prénoms ne trahisse rien.
  // Tout le groupe, y compris la personne tirée, SANS AUCUNE MARQUE : quelqu'un qui
  // regarde l'écran par-dessus l'épaule ne doit pas pouvoir la repérer.
  const restants = [...autres]
    .sort((a, b) => nomVisible(a, anonyme).localeCompare(nomVisible(b, anonyme), "fr"));
  const rebours = groupe.dateEchange ? compteARebours(groupe.dateEchange) : null;

  // 🔮🎉 Pronostic et révélation. ⚠️ Le Père Noël n'est LU qu'une fois la révélation faite, côté serveur.
  const revelation = revelationFaite(groupe);
  const monPere =
    revelation && moi.destinataireId
      ? await prisma.participant.findFirst({ where: { groupeId: groupe.id, destinataireId: moi.id }, select: { id: true, prenom: true, nomDeCode: true } })
      : null;
  const bilan = revelation
    ? bilanPronostics(await prisma.participant.findMany({ where: { groupeId: groupe.id }, select: { id: true, destinataireId: true, pronosticId: true } }))
    : null;
  const monPronostic = autres.find((p) => p.id === moi.pronosticId) ?? null;

  const pied = (s: SouhaitAffiche & { reserveParId: string | null }) => {
    const parMoi = s.reserveParId === moi.id;
    if (s.reserveParId && !parMoi) return <span className="text-sm text-doux">🎁 Déjà réservé</span>;
    return (
      <BoutonAction
        action={basculerReservation.bind(null, jeton, s.id)}
        className={parMoi ? "bouton !min-h-8 !px-3 text-sm" : "bouton bouton-discret !min-h-8 !px-3 text-sm"}
      >
        {parMoi ? "✓ Je m'en occupe — annuler" : "Je m'en occupe"}
      </BoutonAction>
    );
  };


  /** Une idée d'une liste rattachée : même réservation que sur le lien partagé de la liste, anonyme. */
  const piedListe = (i: { id: string; jetonReserve: string }) => {
    const parMoi = i.jetonReserve === maMarque;
    if (i.jetonReserve && !parMoi) return <span className="text-sm text-doux">🎁 Déjà réservé</span>;
    return (
      <BoutonAction
        action={basculerReservationListe.bind(null, jeton, i.id)}
        className={parMoi ? "bouton !min-h-8 !px-3 text-sm" : "bouton bouton-discret !min-h-8 !px-3 text-sm"}
      >
        {parMoi ? "✓ Je m'en occupe — annuler" : "Je m'en occupe"}
      </BoutonAction>
    );
  };
  type Personne = (typeof autres)[number];
  const nbIdees = (p: Personne) => p.souhaits.length + (p.liste?.idees.length ?? 0);
  const toutesSesIdees = (p: Personne) => (
    <>
      {ordonner(p.souhaits).map((s) => (
        <Souhait key={s.id} s={s} barre={Boolean(s.reserveParId && s.reserveParId !== moi.id)} pied={pied(s)} />
      ))}
      {ordonner(p.liste?.idees ?? []).map((i) => (
        <Souhait key={i.id} s={i} barre={Boolean(i.jetonReserve && i.jetonReserve !== maMarque)} pied={piedListe(i)} />
      ))}
    </>
  );
  return (
    <main className="space-y-6 pt-6">
      <SeSouvenir type="perso" jeton={jeton} groupe={groupe.nom} prenom={moi.prenom} />

      <header>
        <LienRetour />
        <h1 className="mt-4 font-titre text-3xl font-bold">Bonjour {moi.prenom} 👋</h1>
        <p className="text-lg">{groupe.nom}</p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-doux">
          {groupe.dateEchange && (
            <span className="inline-flex items-center gap-1"><CalendarDays size={15} /> {dateLongue(groupe.dateEchange)}{rebours && ` · ${rebours}`}</span>
          )}
          {groupe.budget && <span className="inline-flex items-center gap-1"><Wallet size={15} /> {groupe.budget} € environ</span>}
        </div>
        {groupe.message && <p className="carte mt-4 !py-3 text-sm italic">« {groupe.message} »</p>}
      </header>

      <RattacherCompte sorte="perso" jeton={jeton} compteId={moi.compteId} email={moi.email} chemin={`/p/${jeton}`} />

      {anonyme && (
        <section className="carte text-center">
          <p className="text-sm font-semibold tracking-wide text-cerise uppercase">🕵️ Mode mystère</p>
          <p className="mt-1 text-sm text-doux">Pour les autres, vous êtes</p>
          <p className="font-titre text-2xl font-bold">{monNomDeCode}</p>
          <p className="mt-2 text-sm text-doux">
            Retenez-le : le jour J, votre cadeau portera ce nom. Votre Père Noël ne sait pas qui vous êtes, il choisira
            uniquement d&apos;après votre liste.
          </p>
          {!groupe.tirageLe && (
            <div className="mt-3">
              <BoutonAction action={changerNomDeCode.bind(null, jeton)} className="bouton bouton-discret !min-h-9 text-sm">
                🎲 Tirer un autre nom de code
              </BoutonAction>
            </div>
          )}
        </section>
      )}

      <InstallerApp jeton={jeton} clePublique={process.env.VAPID_PUBLIC_KEY ?? ""} />

      {bienvenue && (
        <div className="carte border-or/50 bg-[color-mix(in_oklab,var(--or)_10%,var(--carte))]">
          <p className="font-semibold">🎉 Vous êtes inscrit·e !</p>
          <p className="mt-1 text-sm">
            Cette page est <strong>votre espace personnel</strong> : vous y découvrirez à qui vous offrez après le tirage.
            Elle est retenue sur cet appareil ; gardez aussi le lien pour l&apos;ouvrir ailleurs.
          </p>
          <div className="mt-3"><CopierLien chemin={`/p/${jeton}`} libelle="Copier mon lien" /></div>
        </div>
      )}

      {/* Ma personne */}
      {destinataire ? (
        <section className="space-y-4">
          {moi.tirageAjusteLe && (
            <p role="status" className="rounded-2xl bg-or/20 p-4 text-sm">
              🔄 <strong>Votre tirage a changé</strong> le {dateLongue(moi.tirageAjusteLe)} : l&apos;organisateur l&apos;a ajusté (un
              désistement ou un échange), et vous offrez maintenant à quelqu&apos;un d&apos;autre. Ouvrez le paquet pour le découvrir.
            </p>
          )}
          <Revelation prenom={nomVisible(destinataire, anonyme)} mystere={anonyme} />

          <div className="carte">
            <h2 className="flex items-center gap-2 font-titre text-xl font-semibold"><Gift size={20} /> Ses idées</h2>
            {/* En mode mystère, une liste tenue ailleurs porte souvent le nom de son auteur : on ne la montre pas. */}
            {!anonyme && <LienListeExterne lien={destinataire.listeExterne} />}
            {!anonyme && <FicheCadeaux fiche={destinataire.compte} />}
            {nbIdees(destinataire) ? (
              <ul className="mt-2 divide-y divide-trait">{toutesSesIdees(destinataire)}</ul>
            ) : (
              <p className="mt-2 text-sm text-doux">Pas encore d&apos;idée sur sa liste. Posez-lui une question ci-dessous !</p>
            )}
          </div>

          <div className="carte">
            <h2 className="flex items-center gap-2 font-titre text-xl font-semibold"><MessageCircleQuestion size={20} /> Lui poser une question</h2>
            <p className="mt-1 text-sm text-doux">Votre question arrive sans votre nom. Sa réponse s&apos;affiche ici.</p>
            {questionsPosees.length > 0 && (
              <ul className="mt-3 space-y-2">
                {questionsPosees.map((q) => (
                  <li key={q.id} className="rounded-xl bg-creme p-3 text-sm">
                    <div className="flex items-start gap-2">
                      <p className="min-w-0 flex-1 font-medium">{q.texte}</p>
                      <BoutonAction action={retirerQuestion.bind(null, jeton, q.id)} confirmation="Retirer cette question ? Elle disparaît aussi de son espace." className="shrink-0 text-doux underline">
                        Retirer
                      </BoutonAction>
                    </div>
                    <p className={q.reponse ? "mt-1 text-sapin" : "mt-1 text-doux italic"}>{q.reponse ? `↳ ${q.reponse}` : "En attente de réponse…"}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3">
              <Formulaire action={poserQuestion.bind(null, jeton)} bouton="Envoyer anonymement" vider>
                <textarea name="texte" rows={2} className="champ" maxLength={400} placeholder="Tu préfères le thé ou le café ?" aria-label="Votre question" />
              </Formulaire>
            </div>
          </div>

          {manches.length > 0 && !revelationFaite(groupe) && (
            <div className="carte space-y-3">
              <h2 className="font-titre text-xl font-semibold">🧩 Mes indices par manche</h2>
              <p className="text-sm text-doux">
                L&apos;organisateur lance les manches pendant la soirée : à chaque lancement, la personne que vous avez tirée
                reçoit votre indice, sans votre nom. Écrivez-les à l&apos;avance.
              </p>
              {manches.map((m) => (
                <div key={m.id} className="rounded-xl bg-creme p-3">
                  <p className="font-semibold">Manche {m.numero} · {m.theme}</p>
                  {m.aide && <p className="text-sm text-doux">{m.aide}</p>}
                  {m.lanceeLe ? (
                    <p className="mt-2 text-sm">
                      {monIndiceDeManche.has(m.id) ? (
                        <>✓ Lancée, votre indice est parti : « {monIndiceDeManche.get(m.id)!.texte} »</>
                      ) : (
                        <span className="text-doux">Lancée sans indice de votre part.</span>
                      )}
                    </p>
                  ) : (
                    <div className="mt-2">
                      <Formulaire key={m.id} action={ecrireIndiceManche.bind(null, jeton, m.id)} bouton={monIndiceDeManche.has(m.id) ? "Modifier mon indice" : "Enregistrer mon indice"} boutonClass="bouton bouton-discret !min-h-9 text-sm" className="space-y-2">
                        {typeManche(m.type) === "tiers" && moi.destinataireId && (
                          <div>
                            <label className="etiquette" htmlFor={`sujet-${m.id}`}>Cet indice parle de…</label>
                            <select id={`sujet-${m.id}`} name="sujet" className="champ" defaultValue={monIndiceDeManche.get(m.id)?.sujetId ?? ""} required>
                              <option value="" disabled>Choisir quelqu&apos;un du groupe</option>
                              {sujetsPossibles(autres, moi.id, moi.destinataireId)
                                .sort((a, b) => nomVisible(a, anonyme).localeCompare(nomVisible(b, anonyme), "fr"))
                                .map((x) => (
                                  <option key={x.id} value={x.id}>{nomVisible(x, anonyme)}</option>
                                ))}
                            </select>
                            <p className="mt-1 text-xs text-doux">Ni vous, ni la personne à qui vous offrez : elle recevra cet indice et saura que cette personne n&apos;est pas son Père Noël.</p>
                          </div>
                        )}
                        <textarea name="texte" rows={2} className="champ" maxLength={200} defaultValue={monIndiceDeManche.get(m.id)?.texte ?? ""} placeholder={typeManche(m.type) === "tiers" ? "Un détail marrant sur cette personne…" : "Un indice sur vous, sans vous trahir…"} aria-label={`Votre indice pour la manche ${m.numero}`} />
                      </Formulaire>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="carte">
            <h2 className="font-titre text-xl font-semibold">🎅 Lui glisser un indice</h2>
            <p className="mt-1 text-sm text-doux">
              Faites monter le suspense avant l&apos;échange : un indice sur vous, sans votre nom. « On s&apos;est rencontrés en
              2015 », « J&apos;ai un chat roux »…
            </p>
            {indicesEnvoyes.length > 0 && (
              <ul className="mt-3 space-y-2">
                {indicesEnvoyes.map((q) => (
                  <li key={q.id} className="flex items-start gap-2 rounded-xl bg-creme p-3 text-sm">
                    <p className="min-w-0 flex-1">{q.texte}</p>
                    <BoutonAction action={retirerIndice.bind(null, jeton, q.id)} confirmation="Retirer cet indice ?" className="shrink-0 text-doux underline">
                      Retirer
                    </BoutonAction>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3">
              <Formulaire key="indice" action={envoyerIndice.bind(null, jeton)} bouton="Envoyer l'indice" vider>
                <input name="texte" className="champ" maxLength={200} placeholder="Je bois mon café sans sucre…" aria-label="Votre indice" />
              </Formulaire>
            </div>
          </div>
        </section>
      ) : (
        <section className="carte text-center">
          <Gift size={40} className="mx-auto text-cerise" />
          <p className="mt-2 font-titre text-lg font-semibold">Le tirage n&apos;a pas encore eu lieu</p>
          <p className="text-sm text-doux">Revenez sur ce lien quand l&apos;organisateur l&apos;aura lancé. En attendant, remplissez votre liste !</p>
        </section>
      )}

      {/* 🔮 Pronostic et 🎉 révélation */}
      {moi.destinataireId &&
        (revelation ? (
          <section className="carte space-y-3 text-center">
            <h2 className="font-titre text-xl font-semibold">🎉 La révélation</h2>
            {monPere ? (
              <>
                <p className="text-sm text-doux">Votre Père Noël secret, c&apos;était…</p>
                <p className="apparition font-titre text-4xl font-bold text-cerise">{monPere.prenom}</p>
                {anonyme && monPere.nomDeCode && <p className="text-sm text-doux">alias {monPere.nomDeCode}</p>}
                {moi.pronosticId ? (
                  monPere.id === moi.pronosticId ? (
                    <p className="rounded-xl bg-sapin-clair p-3 font-semibold text-sapin">🎯 Bravo, vous l&apos;aviez deviné !</p>
                  ) : (
                    <p className="rounded-xl bg-creme p-3 text-sm">
                      Vous pensiez que c&apos;était {monPronostic ? <strong>{monPronostic.prenom}</strong> : "quelqu'un d'autre"}. Raté, mais bien joué 😄
                    </p>
                  )
                ) : (
                  <p className="text-sm text-doux">Vous n&apos;aviez pas fait de pronostic.</p>
                )}
              </>
            ) : (
              <p className="text-sm text-doux">Votre tirage a été ajusté : on ne peut pas révéler votre Père Noël.</p>
            )}
            {bilan && bilan.pronostics > 0 && (
              <p className="text-sm text-doux">
                Dans le groupe, {bilan.justes} personne{bilan.justes > 1 ? "s" : ""} sur {bilan.pronostics} ayant pronostiqué {bilan.justes > 1 ? "ont" : "a"} deviné juste.
              </p>
            )}
          </section>
        ) : (
          <section className="carte space-y-3">
            <h2 className="font-titre text-xl font-semibold">🔮 Qui est votre Père Noël secret ?</h2>
            <p className="text-sm text-doux">
              Faites votre pronostic : à la révélation, vous saurez si vous aviez deviné. Personne ne voit votre choix.
            </p>
            {groupe.reveleLe && (
              <div className="rounded-xl bg-creme p-3 text-center">
                <p className="text-sm text-doux">La révélation a lieu le {dateHeureLongue(groupe.reveleLe)}, dans</p>
                <CompteAReboursRevelation cible={groupe.reveleLe.toISOString()} grand />
              </div>
            )}
            <Formulaire action={pronostiquer.bind(null, jeton)} bouton={monPronostic ? "Changer mon pronostic" : "Valider mon pronostic"}>
              <div>
                <label className="etiquette" htmlFor="pronostic">Je pense que c&apos;est…</label>
                <select id="pronostic" name="pronostic" className="champ" defaultValue={moi.pronosticId ?? ""}>
                  <option value="">Je ne sais pas</option>
                  {restants.map((p) => (
                    <option key={p.id} value={p.id}>{nomVisible(p, anonyme)}</option>
                  ))}
                </select>
              </div>
            </Formulaire>
            {monPronostic && <p className="text-sm font-medium text-sapin">✓ Votre pronostic : {nomVisible(monPronostic, anonyme)}</p>}
          </section>
        ))}

      {/* Indices reçus */}
      {indicesRecus.length > 0 && (
        <section className="carte">
          <h2 className="font-titre text-xl font-semibold">🎅 Les indices de votre Père Noël secret</h2>
          <p className="mt-1 text-sm text-doux">Qui se cache derrière ? Réponse le jour de l&apos;échange…</p>
          <ol className="mt-3 space-y-2">
            {indicesRecus.map((q, n) => (
              <li key={q.id} className="rounded-xl bg-creme p-3 text-sm">
                <span className="font-semibold text-cerise">{q.manche ? `Manche ${q.manche.numero} · ${q.manche.theme} :` : `Indice n° ${n + 1} :`}</span>
                {q.sujet && <span className="font-semibold"> (à propos de {nomVisible(q.sujet, anonyme)})</span>} {q.texte}
                {q.sujet && (
                  <span className="mt-1 block text-xs font-medium text-sapin">
                    👉 {nomVisible(q.sujet, anonyme)} n&apos;a pas écrit cet indice : ce n&apos;est donc pas votre Père Noël.
                  </span>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* 🧩 Le mur d'indices : tous les indices du groupe, sans nom */}
      {murOuvert && mur.length > 0 && (
        <section className="carte space-y-3">
          <h2 className="font-titre text-xl font-semibold">🧩 Le mur d&apos;indices</h2>
          <p className="text-sm text-doux">
            Tous les indices du groupe, avec la personne qui les a reçus, mais jamais leur auteur. Qui a écrit quoi ? Discutez,
            soupçonnez, éliminez : celui qui a écrit un indice sur quelqu&apos;un d&apos;autre n&apos;est ni cette personne, ni celle qui le reçoit.
          </p>
          {[...new Map(mur.map((q) => [q.manche ? `${q.manche.numero}` : "libre", q.manche ? `Manche ${q.manche.numero} · ${q.manche.theme}` : "Indices libres"])).entries()]
            .sort(([a], [b]) => (a === "libre" ? 99 : Number(a)) - (b === "libre" ? 99 : Number(b)))
            .map(([cle, titre]) => (
              <div key={cle}>
                <h3 className="mb-1 text-xs font-semibold tracking-wide text-doux uppercase">{titre}</h3>
                <ul className="space-y-2">
                  {melangerStable(mur.filter((q) => (q.manche ? `${q.manche.numero}` : "libre") === cle)).map((q) => (
                    <li key={q.id} className="rounded-xl bg-creme p-3 text-sm">
                      <span className="block text-xs font-semibold text-doux">
                        Reçu par {q.destinataire.id === moi.id ? "vous" : nomVisible(q.destinataire, anonyme)}
                        {q.sujet && <> · à propos de {nomVisible(q.sujet, anonyme)}</>}
                      </span>
                      « {q.texte} »
                      {q.pereId === moi.id && <span className="ml-2 text-xs font-medium text-sapin">✍️ Le vôtre</span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
        </section>
      )}

      {/* Questions reçues */}
      {questionsRecues.length > 0 && (
        <section className="carte">
          <h2 className="font-titre text-xl font-semibold">🤫 Votre Père Noël secret demande…</h2>
          <ul className="mt-3 space-y-3">
            {questionsRecues.map((q) => (
              <li key={q.id} className="rounded-xl bg-creme p-3">
                <p className="font-medium">{q.texte}</p>
                <div className="mt-2">
                  <Formulaire
                    action={repondreQuestion.bind(null, jeton, q.id)}
                    bouton={q.reponse ? "Modifier ma réponse" : "Répondre"}
                    boutonClass="bouton bouton-discret !min-h-9 text-sm"
                    className="space-y-2"
                  >
                    <input name="reponse" className="champ" defaultValue={q.reponse} maxLength={400} aria-label="Votre réponse" />
                  </Formulaire>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Ma liste */}
      <section className="carte">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-titre text-xl font-semibold">Ma liste d&apos;envies</h2>
          {mesSouhaits.length > 1 && (
            <BoutonAction
              action={viderListe.bind(null, jeton)}
              confirmation={`Retirer les ${mesSouhaits.length} idées de votre liste ? C'est définitif.`}
              className="shrink-0 text-sm font-medium text-cerise underline"
            >
              Tout retirer
            </BoutonAction>
          )}
        </div>
        <p className="mt-1 text-sm text-doux">Tout le groupe la voit. Vous ne saurez jamais ce qui a été réservé : surprise garantie.</p>
        {anonyme && monTotal === 0 && (
          <p role="alert" className="mt-3 rounded-xl bg-cerise-clair p-3 text-sm font-medium text-cerise">
            Obligatoire en mode mystère : sans liste, votre Père Noël n&apos;a aucune idée de qui vous êtes… ni de ce qui
            vous ferait plaisir !
          </p>
        )}
        {mesSouhaits.length > 0 && (
          <ul className="mt-2 divide-y divide-trait">
            {ordonner(mesSouhaits).map((s) => (
              <Souhait
                key={s.id}
                s={s}
                pied={
                  <div className="flex items-start gap-2">
                    <details className="flex-1">
                      <summary className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-sapin"><Pencil size={13} /> Modifier</summary>
                      <div className="mt-3">
                        <Formulaire key={`modif-${s.id}`} action={modifierSouhait.bind(null, jeton, s.id)} bouton="Enregistrer">
                          <ChampsSouhait v={s} id={s.id} jeton={jeton} />
                        </Formulaire>
                      </div>
                    </details>
                    <BoutonAction
                      action={supprimerSouhait.bind(null, jeton, s.id)}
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
          <Formulaire key="ajout" action={ajouterSouhait.bind(null, jeton)} bouton="Ajouter à ma liste" vider>
            <ChampsSouhait id="nouveau" jeton={jeton} v={lienRecu ? { lien: lienRecu.slice(0, 1000), titre: titreRecu?.slice(0, 120) } : undefined} auto={Boolean(lienRecu)} />
          </Formulaire>
        </div>
        <ImportListe jeton={jeton} listeExterne={moi.listeExterne} mystere={anonyme} />

        {maListe ? (
          <div className="mt-4 space-y-2 rounded-2xl border border-trait p-4 text-sm">
            <p className="font-semibold">🔗 Liste rattachée : {titreListe(maListe)}</p>
            <p className="text-doux">
              {maListe.idees.length === 0
                ? "Elle est vide pour l'instant : ce que vous y ajouterez s'affichera ici pour votre Père Noël secret."
                : maListe.idees.length === 1
                  ? "Son idée s'ajoute à celles-ci pour votre Père Noël secret, et reste à jour quand vous modifiez la liste."
                  : `Ses ${maListe.idees.length} idées s'ajoutent à celles-ci pour votre Père Noël secret, et restent à jour quand vous la modifiez.`}
            </p>
            {maListe.idees.length > 0 && (
              <ul className="divide-y divide-trait">
                {ordonner(maListe.idees).map((i) => (
                  <Souhait key={i.id} s={i} />
                ))}
              </ul>
            )}
            {/* Toujours présent : après le transfert il n'y a plus d'idée ici, mais le message de confirmation doit rester. */}
            <TransfererIdees jeton={jeton} nombre={mesSouhaits.length} titre={titreListe(maListe)} />
            <div className="flex flex-wrap items-center gap-4">
              <Link href={`/ma-liste/${maListe.jetonProprio}`} className="font-medium text-sapin underline">Modifier cette liste</Link>
              <BoutonAction
                action={detacherListe.bind(null, jeton)}
                confirmation="Détacher cette liste du tirage ? Ses idées ne s'afficheront plus ici (la liste elle-même ne change pas)."
                className="font-medium text-cerise underline"
              >
                Détacher
              </BoutonAction>
            </div>
          </div>
        ) : (
          <ChoisirListe jeton={jeton} duCompte={listesDuCompte.map((l) => ({ jetonProprio: l.jetonProprio, titre: titreListe(l) }))} />
        )}
      </section>

      {/* Mes coordonnées */}
      <details id="rappels" className="carte">
        <summary className="cursor-pointer font-titre text-xl font-semibold">Mes coordonnées et rappels</summary>
        <OuvrirSiAncre id="rappels" />
        <InstallerApp jeton={jeton} clePublique={process.env.VAPID_PUBLIC_KEY ?? ""} compact />
        <p className="mt-2 text-sm text-doux">
          Visibles uniquement par l&apos;organisateur. Avec un e-mail, vous recevez votre lien au moment du tirage et un
          rappel une semaine puis la veille de l&apos;échange.
        </p>
        <div className="mt-3">
          <Formulaire key="coordonnees" action={modifierCoordonnees.bind(null, jeton)} bouton="Enregistrer">
            <div>
              <label className="etiquette" htmlFor="email">E-mail</label>
              <input id="email" name="email" type="email" className="champ" defaultValue={moi.email} maxLength={120} autoComplete="email" />
            </div>
            <div>
              <label className="etiquette" htmlFor="telephone">Téléphone</label>
              <input id="telephone" name="telephone" type="tel" className="champ" defaultValue={moi.telephone} maxLength={30} autoComplete="tel" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="rappelsEmail" defaultChecked={moi.rappelsEmail} className="size-4 accent-[var(--sapin)]" />
              Recevoir les rappels par e-mail
            </label>
          </Formulaire>
        </div>
      </details>

      {/* Les autres listes */}
      {restants.length > 0 && (
        <section className="carte">
          <h2 className="flex items-center gap-2 font-titre text-xl font-semibold"><Users size={20} /> Les listes du groupe</h2>
          <p className="mt-1 text-sm text-doux">Les listes de tout le groupe : pour un cadeau en plus, ou pour piocher des idées.</p>
          <div className="mt-3 divide-y divide-trait">
            {restants.map((p) => (
              <details key={p.id} className="py-2">
                <summary className="cursor-pointer py-1 font-semibold">
                  {nomVisible(p, anonyme)} <span className="font-normal text-doux">· {nbIdees(p)} idée{nbIdees(p) > 1 ? "s" : ""}</span>
                </summary>
                {!anonyme && p.listeExterne && <div className="pb-2"><LienListeExterne lien={p.listeExterne} /></div>}
                {!anonyme && <FicheCadeaux fiche={p.compte} />}
                {nbIdees(p) ? (
                  <ul className="divide-y divide-trait">{toutesSesIdees(p)}</ul>
                ) : (
                  <p className="pb-2 text-sm text-doux">Liste vide pour l&apos;instant.</p>
                )}
              </details>
            ))}
          </div>
        </section>
      )}

      {!groupe.tirageLe && (
        <details className="carte border-cerise/30">
          <summary className="cursor-pointer font-titre text-xl font-semibold text-cerise">Quitter ce groupe</summary>
          <p className="my-3 text-sm text-doux">
            Vous ne participez plus ? Votre espace et votre liste d&apos;envies de ce groupe sont effacés. Possible tant que le
            tirage n&apos;est pas fait.
          </p>
          <QuitterGroupe jeton={jeton} groupe={groupe.nom} />
        </details>
      )}

      <p className="text-center text-xs text-doux">Ce lien est personnel : ne le transférez pas, il dévoilerait votre tirage.</p>
    </main>
  );
}
