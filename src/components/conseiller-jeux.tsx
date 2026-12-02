"use client";

import { Award, Clock, ExternalLink, Star, Users, Wallet } from "lucide-react";
import { useState } from "react";

import { budgetTexte, GENRES, JEUX, joueursTexte, recommander, type Genre, type Reponses } from "@/lib/jeux";

type Infos = { url: string; affilie: boolean; image: string; bienNote: boolean };

const QUESTIONS: { cle: keyof Reponses; titre: string; choix: { valeur: Reponses[keyof Reponses]; libelle: string }[] }[] = [
  {
    cle: "pour",
    titre: "Pour qui ?",
    choix: [
      { valeur: "petit", libelle: "Un enfant de 3 à 6 ans" },
      { valeur: "enfant", libelle: "Un enfant de 7 à 11 ans" },
      { valeur: "ado", libelle: "Un ado" },
      { valeur: "adulte", libelle: "Des adultes" },
      { valeur: "famille", libelle: "Toute la famille" },
    ],
  },
  {
    cle: "joueurs",
    titre: "À combien jouera-t-on, le plus souvent ?",
    choix: [
      { valeur: 1, libelle: "Seul" },
      { valeur: 2, libelle: "À deux" },
      { valeur: 4, libelle: "3 ou 4" },
      { valeur: 6, libelle: "5 à 7" },
      { valeur: 8, libelle: "8 et plus" },
    ],
  },
  {
    cle: "genre",
    titre: "Quel genre de partie ?",
    choix: [...(Object.entries(GENRES) as [Genre, string][]).map(([valeur, libelle]) => ({ valeur, libelle })), { valeur: "tout", libelle: "Peu importe" }],
  },
  {
    cle: "duree",
    titre: "Combien de temps ?",
    choix: [
      { valeur: "court", libelle: "Moins de 20 min" },
      { valeur: "moyen", libelle: "20 à 45 min" },
      { valeur: "long", libelle: "Une vraie soirée" },
      { valeur: "tout", libelle: "Peu importe" },
    ],
  },
  {
    cle: "budget",
    titre: "Quel budget ?",
    choix: [
      { valeur: 1, libelle: "Moins de 20 €" },
      { valeur: 2, libelle: "Jusqu'à 40 €" },
      { valeur: 3, libelle: "Plus de 40 €" },
      { valeur: "tout", libelle: "Peu importe" },
    ],
  },
];

/** Cinq questions, des suggestions qui se mettent à jour à chaque réponse. */
export function ConseillerJeux({ infos }: { infos: Record<string, Infos> }) {
  const [r, setR] = useState<Reponses>({});
  const [nombre, setNombre] = useState(6);
  const bienNotes = new Set(Object.entries(infos).filter(([, i]) => i.bienNote).map(([id]) => id));
  const classees = recommander(r, JEUX, Infinity, bienNotes);
  // « Voir plus » n'étend qu'aux jeux qui restent pertinents (aucun critère franchement contredit).
  const pertinentes = classees.filter((x) => x.score >= 0);
  const toutes = pertinentes.length >= 6 ? pertinentes : classees.slice(0, 6);
  const suggestions = toutes.slice(0, nombre);
  const repondu = Object.keys(r).length;

  return (
    <div className="not-prose space-y-6">
      <div className="carte space-y-5">
        {QUESTIONS.map((q, i) => (
          <fieldset key={q.cle}>
            <legend className="mb-2 font-semibold">
              <span className="text-cerise">{i + 1}.</span> {q.titre}
            </legend>
            <div className="flex flex-wrap gap-2">
              {q.choix.map((c) => {
                const actif = r[q.cle] === c.valeur;
                return (
                  <label
                    key={String(c.valeur)}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium ${actif ? "border-sapin bg-sapin-clair text-sapin" : "border-trait"}`}
                  >
                    <input
                      type="radio"
                      name={q.cle}
                      className="sr-only"
                      checked={actif}
                      onChange={() => {
                        setR((x) => ({ ...x, [q.cle]: c.valeur }));
                        setNombre(6);
                      }}
                    />
                    {c.libelle}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
        {repondu > 0 && (
          <button type="button" className="text-sm text-doux underline" onClick={() => {
              setR({});
              setNombre(6);
            }}>
            Recommencer
          </button>
        )}
      </div>

      <section aria-live="polite" aria-labelledby="suggestions">
        <h2 id="suggestions" className="font-titre text-2xl font-bold">
          {repondu === 0 ? "Nos coups de cœur" : suggestions.length ? "Nos suggestions pour vous" : "Aucun jeu ne correspond"}
        </h2>
        {repondu === 0 && <p className="mt-1 text-sm text-doux">Répondez aux questions : la sélection s&apos;affine à chaque réponse.</p>}
        {repondu > 0 && suggestions.length === 0 && (
          <p className="mt-1 text-sm text-doux">Essayez un autre nombre de joueurs ou une autre tranche d&apos;âge.</p>
        )}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {suggestions.map(({ jeu }) => {
            const l = infos[jeu.id];
            return (
              <li key={jeu.id} className="carte flex flex-col gap-2">
                <div className="flex items-start gap-3">
                  {l?.image && (
                    // eslint-disable-next-line @next/next/no-img-element -- image servie par Amazon (API officielle), rafraîchie chaque nuit
                    <img src={l.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-20 shrink-0 rounded-lg border border-trait bg-white object-contain p-1" />
                  )}
                  <div className="min-w-0">
                    <p className="font-titre text-lg font-semibold">{jeu.nom}</p>
                    {jeu.distinction && (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-sapin"><Award size={13} aria-hidden /> {jeu.distinction}</p>
                    )}
                    {l?.bienNote && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-sapin"><Star size={13} aria-hidden /> Noté 4 étoiles et plus sur Amazon</p>
                    )}
                  </div>
                </div>
                <p className="text-sm">{jeu.pitch}</p>
                <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-doux">
                  <span className="inline-flex items-center gap-1"><Users size={13} aria-hidden /> {joueursTexte(jeu)}</span>
                  <span>dès {jeu.age} ans</span>
                  <span className="inline-flex items-center gap-1"><Clock size={13} aria-hidden /> {jeu.duree} min</span>
                  <span className="inline-flex items-center gap-1"><Wallet size={13} aria-hidden /> {budgetTexte(jeu.budget)}</span>
                </p>
                <p className="flex flex-wrap gap-1">
                  {jeu.genres.map((g) => (
                    <span key={g} className="rounded-full bg-creme px-2 py-0.5 text-xs">{GENRES[g]}</span>
                  ))}
                </p>
                {l && (
                  <a
                    href={l.url}
                    target="_blank"
                    rel={l.affilie ? "sponsored noopener nofollow" : "noopener noreferrer nofollow"}
                    className="bouton bouton-cerise mt-auto !min-h-10 text-sm"
                  >
                    Voir sur Amazon <ExternalLink size={14} aria-hidden />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
        {toutes.length > nombre && (
          <button type="button" className="bouton bouton-discret mt-4 w-full" onClick={() => setNombre((n) => n + 6)}>
            Voir plus de suggestions ({toutes.length - nombre} autre{toutes.length - nombre > 1 ? "s" : ""})
          </button>
        )}
      </section>
    </div>
  );
}
