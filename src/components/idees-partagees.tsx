"use client";

import { ExternalLink } from "lucide-react";
import { useSyncExternalStore, useTransition } from "react";

import { annulerReservation, reserverIdee } from "@/app/actions-listes";

import { estProprioDe, jetonAppareil } from "./memoire";
import { EnteteRubrique, MarquesIdee } from "./souhait";
import { euros } from "@/lib/format";

export type IdeePartagee = {
  id: string;
  titre: string;
  url: string;
  affilie: boolean;
  domaine: string;
  image: string;
  prix: number | null;
  note: string;
  coupDeCoeur: boolean;
  occasionOk: boolean;
  entete: string | null;
  /** Réservé par quelqu'un (on ne sait jamais qui). */
  reserve: boolean;
};

const CLE_MIENNES = "quioffre:reservations";

function lireMiennes(): string[] {
  try {
    return JSON.parse(localStorage.getItem(CLE_MIENNES) ?? "[]");
  } catch {
    return [];
  }
}
function ecrireMiennes(ids: string[]) {
  try {
    localStorage.setItem(CLE_MIENNES, JSON.stringify(ids.slice(-200)));
  } catch {}
  window.dispatchEvent(new Event("quioffre:reservations"));
}
const abonner = (f: () => void) => {
  window.addEventListener("quioffre:reservations", f);
  window.addEventListener("storage", f);
  return () => {
    window.removeEventListener("quioffre:reservations", f);
    window.removeEventListener("storage", f);
  };
};
let cache = { brut: "", ids: [] as string[] };
const miennesInstantane = () => {
  const brut = JSON.stringify(lireMiennes());
  if (brut !== cache.brut) cache = { brut, ids: JSON.parse(brut) };
  return cache.ids;
};
const VIDE: string[] = [];

/** « Je ne suis pas Zoé » : retenu sur l'appareil, pour cette liste. */
const clePasProprio = (j: string) => `quioffre:pas-proprio:${j}`;
function lirePasProprio(j: string): boolean {
  try {
    return localStorage.getItem(clePasProprio(j)) === "1";
  } catch {
    return false;
  }
}

/**
 * Les idées d'une liste vues par les proches, avec « Je m'en occupe ».
 *
 * Sur l'appareil de la personne fêtée (qui a le lien propriétaire de cette
 * liste), les réservations sont masquées : elle peut regarder la page partagée
 * sans gâcher sa surprise.
 */
export function IdeesPartagees({
  jetonPartage,
  idees,
  duCompte = VIDE,
  proprioConnecte = false,
  surprise = true,
  prenomFete = "",
  pourAutre = false,
}: {
  jetonPartage: string;
  idees: IdeePartagee[];
  /** Les idées réservées par le compte connecté (depuis n'importe quel appareil). */
  duCompte?: string[];
  /** La personne fêtée, reconnue par son compte : le serveur n'a même pas envoyé les réservations. */
  proprioConnecte?: boolean;
  /** Mode surprise : réservations cachées à qui n'a pas confirmé ne pas être la personne fêtée. */
  surprise?: boolean;
  prenomFete?: string;
  /** Liste tenue pour quelqu'un d'autre : l'appareil du créateur est celui d'un proche, pas de la personne fêtée. */
  pourAutre?: boolean;
}) {
  const appareilCreateur = useSyncExternalStore(() => () => {}, () => estProprioDe(jetonPartage), () => false);
  const proprioAppareil = surprise && !pourAutre && appareilCreateur;
  const proprio = proprioConnecte || proprioAppareil;
  const pasProprioRetenu = useSyncExternalStore(abonner, () => lirePasProprio(jetonPartage), () => false);
  const miennesIci = useSyncExternalStore(abonner, () => miennesInstantane().some((id) => idees.some((i) => i.id === id)), () => false);
  // Voilé : en mode surprise, tant que la personne n'a pas dit « je ne suis pas Zoé »
  // (ou déjà réservé ici, depuis cet appareil ou ce compte).
  const voile = surprise && !proprio && !pasProprioRetenu && !miennesIci && duCompte.length === 0 && !(pourAutre && appareilCreateur);
  const miennes = useSyncExternalStore(abonner, miennesInstantane, () => VIDE);
  const [enCours, demarrer] = useTransition();

  /** « Je ne suis pas Zoé » : retenu sur cet appareil, les réservations deviennent visibles. */
  const leverVoile = () => {
    try {
      localStorage.setItem(clePasProprio(jetonPartage), "1");
    } catch {}
    window.dispatchEvent(new Event("quioffre:reservations"));
  };

  const reserver = (id: string) =>
    demarrer(async () => {
      // Réserver, c'est dire qu'on n'est pas la personne fêtée : le voile se lève.
      if (voile) leverVoile();
      const r = await reserverIdee(jetonPartage, id, jetonAppareil());
      if (r && "erreur" in r) return alert(r.erreur);
      ecrireMiennes([...lireMiennes(), id]);
    });

  const annuler = (id: string) =>
    demarrer(async () => {
      const r = await annulerReservation(jetonPartage, id, jetonAppareil());
      if (r && "erreur" in r) return alert(r.erreur);
      ecrireMiennes(lireMiennes().filter((x) => x !== id));
    });

  return (
    <>
      {proprio && (
        <p className="mb-3 rounded-xl bg-or/20 p-3 text-sm">
          🙈 C&apos;est votre liste : les réservations sont masquées sur cet appareil, pour garder la surprise.
        </p>
      )}
      {voile && (
        <div className="mb-3 space-y-2 rounded-xl bg-or/20 p-3 text-sm">
          <p>
            🤫 <strong>Mode surprise</strong> : ce qui est déjà réservé est caché, pour que {prenomFete || "la personne fêtée"} ne le
            découvre pas en ouvrant ce lien. Touchez « Je m&apos;en occupe » sur un cadeau, ou affichez d&apos;abord ce qui est pris.
          </p>
          <button
            type="button"
            className="bouton !min-h-9 text-sm"
            onClick={leverVoile}
          >
            Je ne suis pas {prenomFete || "la personne fêtée"} : voir ce qui est réservé
          </button>
        </div>
      )}
      <ul className="divide-y divide-trait">
        {idees.map((s) => {
          const reservee = !proprio && !voile && s.reserve;
          const parMoi = reservee && (miennes.includes(s.id) || duCompte.includes(s.id));
          return (
            <li key={s.id} className="py-3">
              <EnteteRubrique titre={s.entete} />
              <div className="flex items-start gap-3">
                {s.image && (
                  // eslint-disable-next-line @next/next/no-img-element -- image d'un site tiers, de n'importe quel domaine
                  <img src={s.image} alt="" loading="lazy" referrerPolicy="no-referrer" className={`size-16 shrink-0 rounded-lg border border-trait bg-white object-contain ${reservee && !parMoi ? "opacity-50" : ""}`} />
                )}
                <div className="min-w-0 flex-1">
                  <p className={`font-semibold ${reservee && !parMoi ? "text-doux line-through" : ""}`}>{s.titre}</p>
                  {s.note && <p className="text-sm text-doux">{s.note}</p>}
                  <MarquesIdee coupDeCoeur={s.coupDeCoeur} occasionOk={s.occasionOk} />
                  {s.url && (
                    <a href={s.url} target="_blank" rel={s.affilie ? "sponsored noopener nofollow" : "noopener noreferrer nofollow"} className="mt-0.5 inline-flex items-center gap-1 text-sm font-medium text-sapin underline">
                      {s.domaine || "Voir"} <ExternalLink size={13} />
                    </a>
                  )}
                </div>
                {s.prix != null && <span className="shrink-0 rounded-full bg-creme px-2.5 py-0.5 text-sm font-semibold">{euros(s.prix)}</span>}
              </div>
              {!proprio && (
                <div className="mt-2">
                  {parMoi ? (
                    <button type="button" disabled={enCours} onClick={() => annuler(s.id)} className="bouton !min-h-8 !px-3 text-sm">
                      ✓ Je m&apos;en occupe — annuler
                    </button>
                  ) : reservee ? (
                    <span className="text-sm text-doux">🎁 Déjà réservé</span>
                  ) : (
                    <button
                      type="button"
                      disabled={enCours}
                      className="bouton bouton-discret !min-h-8 !px-3 text-sm"
                      onClick={() => reserver(s.id)}
                    >
                      Je m&apos;en occupe
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!proprio && !voile && idees.every((i) => i.reserve) && <p className="mt-3 text-sm font-medium text-sapin">Toutes les idées sont réservées 🎉</p>}
      {!proprio && !voile && (
        <p className="mt-3 text-xs text-doux">
          {surprise
            ? "Réservation anonyme : les autres voient seulement « Déjà réservé », jamais qui s'en occupe. La personne fêtée ne voit rien (mode surprise)."
            : "Réservation anonyme : les autres, et la personne fêtée, voient seulement « Réservé », jamais qui s'en occupe."}
        </p>
      )}
    </>
  );
}
