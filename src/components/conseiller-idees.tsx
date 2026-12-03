"use client";

import { ExternalLink, Printer } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { INTERETS, PROFILS, proposer, type Interet, type Profil, type ReponsesIdees } from "@/lib/idees-cadeaux";

type Lien = { url: string; affilie: boolean } | null;

const BUDGETS = [
  { valeur: 1 as const, libelle: "Moins de 20 €" },
  { valeur: 2 as const, libelle: "Jusqu'à 50 €" },
  { valeur: 3 as const, libelle: "Plus de 50 €" },
  { valeur: "tout" as const, libelle: "Peu importe" },
];

function Choix<T extends string | number>({ nom, titre, numero, choix, valeur, choisir }: { nom: string; titre: string; numero: number; choix: { valeur: T; libelle: string }[]; valeur: T | undefined; choisir: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">
        <span className="text-cerise">{numero}.</span> {titre}
      </legend>
      <div className="flex flex-wrap gap-2">
        {choix.map((c) => (
          <label key={String(c.valeur)} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-medium ${valeur === c.valeur ? "border-sapin bg-sapin-clair text-sapin" : "border-trait"}`}>
            <input type="radio" name={nom} className="sr-only" checked={valeur === c.valeur} onChange={() => choisir(c.valeur)} />
            {c.libelle}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Trois questions, des idées qui s'affinent à chaque réponse. */
export function ConseillerIdees({ liens, bons }: { liens: Record<string, Lien>; bons: Record<string, string | null> }) {
  const [r, setR] = useState<ReponsesIdees>({});
  const [nombre, setNombre] = useState(6);
  const classees = proposer(r);
  const pertinentes = classees.filter((x) => x.score >= 0);
  const toutes = pertinentes.length >= 6 ? pertinentes : classees.slice(0, 6);
  const maj = (p: Partial<ReponsesIdees>) => {
    setR((x) => ({ ...x, ...p }));
    setNombre(6);
  };

  return (
    <div className="not-prose space-y-6">
      <div className="carte space-y-5">
        <Choix nom="pour" numero={1} titre="Pour qui ?" valeur={r.pour} choisir={(v: Profil) => maj({ pour: v })} choix={(Object.entries(PROFILS) as [Profil, string][]).map(([valeur, libelle]) => ({ valeur, libelle }))} />
        <Choix
          nom="interet"
          numero={2}
          titre="Qu'est-ce qui lui plaît ?"
          valeur={r.interet}
          choisir={(v: Interet | "tout") => maj({ interet: v })}
          choix={[...(Object.entries(INTERETS) as [Interet, string][]).map(([valeur, libelle]) => ({ valeur, libelle })), { valeur: "tout" as const, libelle: "Je ne sais pas" }]}
        />
        <Choix nom="budget" numero={3} titre="Quel budget ?" valeur={r.budget} choisir={(v: 1 | 2 | 3 | "tout") => maj({ budget: v })} choix={BUDGETS} />
        {Object.keys(r).length > 0 && (
          <button type="button" className="text-sm text-doux underline" onClick={() => { setR({}); setNombre(6); }}>Recommencer</button>
        )}
      </div>

      <section aria-live="polite" aria-labelledby="idees-proposees">
        <h2 id="idees-proposees" className="font-titre text-2xl font-bold">{Object.keys(r).length ? "Nos idées pour vous" : "Quelques idées pour commencer"}</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {toutes.slice(0, nombre).map(({ idee }) => {
            const l = liens[idee.id];
            const bon = bons[idee.id];
            return (
              <li key={idee.id} className="carte flex flex-col gap-2">
                <p className="font-titre text-lg font-semibold">{idee.nom}</p>
                <p className="text-sm">{idee.pitch}</p>
                <p className="flex flex-wrap gap-1">
                  {idee.interets.map((g) => (
                    <span key={g} className="rounded-full bg-creme px-2 py-0.5 text-xs">{INTERETS[g]}</span>
                  ))}
                  <span className="rounded-full bg-creme px-2 py-0.5 text-xs">{idee.budget === 1 ? "moins de 20 €" : idee.budget === 2 ? "20 à 50 €" : "plus de 50 €"}</span>
                </p>
                {l ? (
                  <a href={l.url} target="_blank" rel={l.affilie ? "sponsored noopener nofollow" : "noopener noreferrer nofollow"} className="bouton bouton-cerise mt-auto !min-h-10 text-sm">
                    Voir des idées sur Amazon <ExternalLink size={14} aria-hidden />
                  </a>
                ) : bon ? (
                  <Link href={bon} className="bouton mt-auto !min-h-10 text-sm"><Printer size={14} aria-hidden /> Créer le bon à imprimer</Link>
                ) : null}
              </li>
            );
          })}
        </ul>
        {toutes.length > nombre && (
          <button type="button" className="bouton bouton-discret mt-4 w-full" onClick={() => setNombre((n) => n + 6)}>
            Voir plus d&apos;idées ({toutes.length - nombre} autre{toutes.length - nombre > 1 ? "s" : ""})
          </button>
        )}
      </section>
    </div>
  );
}
