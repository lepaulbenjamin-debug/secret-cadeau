import { ExternalLink } from "lucide-react";

import { lienAffiche } from "@/lib/affiliation";
import { domaine } from "@/lib/format";
import { euros } from "@/lib/format";

export type SouhaitAffiche = {
  id: string;
  titre: string;
  lien: string;
  image: string;
  prix: number | null;
  note: string;
  coupDeCoeur?: boolean;
  occasionOk?: boolean;
  /** Titre de rubrique à afficher au-dessus (voir lib/idees.ts). */
  entete?: string | null;
};

/** Les petites marques d'une idée : coup de cœur, occasion acceptée. */
export function MarquesIdee({ coupDeCoeur, occasionOk }: { coupDeCoeur?: boolean; occasionOk?: boolean }) {
  if (!coupDeCoeur && !occasionOk) return null;
  return (
    <p className="mt-1 flex flex-wrap gap-1.5 text-xs font-medium">
      {coupDeCoeur && <span className="rounded-full bg-cerise-clair px-2 py-0.5 text-cerise">❤️ Coup de cœur</span>}
      {occasionOk && <span className="rounded-full bg-sapin-clair px-2 py-0.5 text-sapin">♻️ Occasion ou équivalent accepté</span>}
    </p>
  );
}

export const EnteteRubrique = ({ titre }: { titre?: string | null }) =>
  titre ? <p className="mb-2 text-xs font-semibold tracking-wide text-doux uppercase">{titre}</p> : null;

/** L'affichage d'une idée ; les actions (réserver, modifier…) sont passées en `pied`. */
export function Souhait({ s, pied, barre = false }: { s: SouhaitAffiche; pied?: React.ReactNode; barre?: boolean }) {
  // Le lien affiché porte notre identifiant Partenaires quand c'est Amazon (voir affiliation.ts).
  const lien = s.lien ? lienAffiche(s.lien) : null;
  return (
    <li className="py-3">
      <EnteteRubrique titre={s.entete} />
      <div className="flex items-start gap-3">
        {s.image && (
          // eslint-disable-next-line @next/next/no-img-element -- image d'un site tiers, de n'importe quel domaine
          <img src={s.image} alt="" loading="lazy" referrerPolicy="no-referrer" className={`size-16 shrink-0 rounded-lg border border-trait bg-white object-contain ${barre ? "opacity-50" : ""}`} />
        )}
        <div className="min-w-0 flex-1">
          <p className={`font-semibold ${barre ? "text-doux line-through" : ""}`}>{s.titre}</p>
          {s.note && <p className="text-sm text-doux">{s.note}</p>}
          <MarquesIdee coupDeCoeur={s.coupDeCoeur} occasionOk={s.occasionOk} />
          {lien && (
            <a href={lien.url} target="_blank" rel={lien.affilie ? "sponsored noopener nofollow" : "noopener noreferrer nofollow"} className="mt-0.5 inline-flex items-center gap-1 text-sm font-medium text-sapin underline">
              {domaine(s.lien) || "Voir"} <ExternalLink size={13} />
            </a>
          )}
        </div>
        {s.prix != null && <span className="shrink-0 rounded-full bg-creme px-2.5 py-0.5 text-sm font-semibold">{euros(s.prix)}</span>}
      </div>
      {pied && <div className="mt-2">{pied}</div>}
    </li>
  );
}
