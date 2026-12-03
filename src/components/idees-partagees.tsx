"use client";

import { ExternalLink } from "lucide-react";
import { useState, useSyncExternalStore, useTransition } from "react";

import { annulerReservation, laisserMot, participer, reserverIdee, retirerParticipation } from "@/app/actions-listes";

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
  /** Cadeau à plusieurs : total déjà promis par les proches (null : cadeau classique). */
  collecte: number | null;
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

/* Mes participations aux cadeaux à plusieurs, retenues sur l'appareil : { idée: montant }. */
const CLE_PARTS = "quioffre:participations";
function lireParts(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(CLE_PARTS) ?? "{}");
  } catch {
    return {};
  }
}
function ecrireParts(p: Record<string, number>) {
  try {
    localStorage.setItem(CLE_PARTS, JSON.stringify(p));
  } catch {}
  window.dispatchEvent(new Event("quioffre:reservations"));
}
let cacheParts = { brut: "", parts: {} as Record<string, number> };
const partsInstantane = () => {
  const brut = JSON.stringify(lireParts());
  if (brut !== cacheParts.brut) cacheParts = { brut, parts: JSON.parse(brut) };
  return cacheParts.parts;
};
const AUCUNE: Record<string, number> = {};

/** 💌 Un mot joint à sa réservation : la personne fêtée ne le lira qu'après la fête. */
function MotReservation({ jetonPartage, id }: { jetonPartage: string; id: string }) {
  const cle = `quioffre:mot:${id}`;
  const retenu = useSyncExternalStore(abonner, () => {
    try {
      return localStorage.getItem(cle) ?? "";
    } catch {
      return "";
    }
  }, () => "");
  const [ouvert, setOuvert] = useState(false);
  const [mot, setMot] = useState("");
  const [enCours, demarrer] = useTransition();
  if (!ouvert) {
    return (
      <button type="button" className="block text-sm text-doux underline" onClick={() => { setMot(retenu); setOuvert(true); }}>
        {retenu ? "💌 Mot enregistré — modifier" : "💌 Laisser un mot (lu après la fête)"}
      </button>
    );
  }
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        demarrer(async () => {
          const r = await laisserMot(jetonPartage, id, mot, jetonAppareil());
          if (r && "erreur" in r) return alert(r.erreur);
          try {
            localStorage.setItem(cle, mot.trim());
          } catch {}
          window.dispatchEvent(new Event("quioffre:reservations"));
          setOuvert(false);
        });
      }}
    >
      <textarea autoFocus value={mot} onChange={(e) => setMot(e.target.value)} rows={2} maxLength={300} className="champ" placeholder="Joyeux anniversaire ! Signé : Tom 😉" aria-label="Votre mot" />
      <p className="text-xs text-doux">Anonyme : signez si vous voulez être reconnu·e.</p>
      <button type="submit" disabled={enCours} className="bouton !min-h-9 !px-3 text-sm">{enCours ? "Un instant…" : "Enregistrer le mot"}</button>
    </form>
  );
}

/** Un cadeau à plusieurs : la jauge, « Je participe », et le retrait de sa participation. */
function Collecte({ jetonPartage, id, prix, total, voile, auClic }: { jetonPartage: string; id: string; prix: number; total: number; voile: boolean; auClic: () => void }) {
  const parts = useSyncExternalStore(abonner, partsInstantane, () => AUCUNE);
  const mienne = parts[id] ?? 0;
  const [ouvert, setOuvert] = useState(false);
  const [montant, setMontant] = useState("");
  const [enCours, demarrer] = useTransition();
  const manque = Math.max(0, Math.round((prix - total) * 100) / 100);
  const complet = manque <= 0;

  const envoyer = () =>
    demarrer(async () => {
      const r = await participer(jetonPartage, id, montant, jetonAppareil());
      if ("erreur" in r) return alert(r.erreur);
      ecrireParts({ ...lireParts(), [id]: r.montant });
      setOuvert(false);
      setMontant("");
    });
  const retirer = () =>
    demarrer(async () => {
      const r = await retirerParticipation(jetonPartage, id, jetonAppareil());
      if (r && "erreur" in r) return alert(r.erreur);
      const reste = { ...lireParts() };
      delete reste[id];
      ecrireParts(reste);
    });

  return (
    <div className="space-y-2 rounded-xl bg-creme p-3 text-sm">
      <p className="font-semibold">🤝 Cadeau à plusieurs</p>
      {!voile && (
        <>
          <div className="h-2 overflow-hidden rounded-full bg-trait" role="progressbar" aria-valuemin={0} aria-valuemax={prix} aria-valuenow={Math.min(total, prix)}>
            <div className="h-full rounded-full bg-sapin" style={{ width: `${Math.min(100, (total / prix) * 100)}%` }} />
          </div>
          <p className="text-doux">{complet ? "🎉 Entièrement financé" : `${euros(total)} réunis sur ${euros(prix)} · il manque ${euros(manque)}`}</p>
        </>
      )}
      {mienne > 0 ? (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-medium text-sapin">✓ Vous participez pour {euros(mienne)}</span>
          <button type="button" disabled={enCours} onClick={retirer} className="text-doux underline">Retirer ma participation</button>
        </p>
      ) : ouvert ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (montant.trim()) envoyer();
          }}
        >
          <input autoFocus value={montant} onChange={(e) => setMontant(e.target.value)} inputMode="decimal" maxLength={8} placeholder="20" aria-label="Montant de votre participation, en euros" className="champ !w-24 !py-1.5" />
          <span>€</span>
          <button type="submit" disabled={enCours || !montant.trim()} className="bouton !min-h-9 !px-3 text-sm">Valider</button>
        </form>
      ) : (
        !complet && (
          <button
            type="button"
            className="bouton bouton-discret !min-h-8 !px-3 text-sm"
            onClick={() => {
              auClic();
              setOuvert(true);
            }}
          >
            Je participe
          </button>
        )
      )}
      <p className="text-xs text-doux">Anonyme. Aucun paiement ici : chacun règle sa part entre proches.</p>
    </div>
  );
}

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
                  {s.collecte != null && s.prix != null ? (
                    <Collecte jetonPartage={jetonPartage} id={s.id} prix={s.prix} total={s.collecte} voile={voile} auClic={() => voile && leverVoile()} />
                  ) : parMoi ? (
                    <div className="space-y-2">
                      <button type="button" disabled={enCours} onClick={() => annuler(s.id)} className="bouton !min-h-8 !px-3 text-sm">
                        ✓ Je m&apos;en occupe — annuler
                      </button>
                      <MotReservation jetonPartage={jetonPartage} id={s.id} />
                    </div>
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
