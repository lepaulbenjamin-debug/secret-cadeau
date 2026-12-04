"use client";

import { Gift, Cake } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore } from "react";

import { lireLiens } from "./memoire";

export type Destination = { sorte: "perso" | "liste"; jeton: string; titre: string };

let cache = { brut: "", liste: [] as Destination[] };
const deLAppareil = () => {
  const liste = lireLiens()
    .filter((l) => (l.type === "perso" && !l.pourAutre) || l.type === "liste-proprio")
    .map((l) => ({ sorte: l.type === "perso" ? ("perso" as const) : ("liste" as const), jeton: l.jeton, titre: l.groupe }));
  const brut = JSON.stringify(liste);
  if (brut !== cache.brut) cache = { brut, liste };
  return cache.liste;
};
const VIDE: Destination[] = [];

/** Où ranger le lien reçu : mes listes de cadeaux et mes espaces de tirage (compte et appareil). */
export function ChoisirDestination({ lien, titre, duCompte }: { lien: string; titre: string; duCompte: Destination[] }) {
  const appareil = useSyncExternalStore(() => () => {}, deLAppareil, () => VIDE);
  const toutes = [...duCompte, ...appareil.filter((a) => !duCompte.some((c) => c.jeton === a.jeton))];
  const q = `?lien=${encodeURIComponent(lien)}${titre ? `&titre=${encodeURIComponent(titre)}` : ""}`;
  if (!toutes.length) {
    return (
      <p className="carte text-sm">
        Aucune liste trouvée sur cet appareil. <Link href="/liste/nouvelle" className="underline">Créez une liste de cadeaux</Link>, ou{" "}
        <Link href={`/connexion?suite=${encodeURIComponent(`/ajouter${q.replace("?lien=", "?url=")}`)}`} className="underline">connectez-vous</Link> pour retrouver les vôtres.
      </p>
    );
  }
  return (
    <ul className="carte divide-y divide-trait">
      {toutes.map((d) => (
        <li key={d.jeton}>
          <Link href={`${d.sorte === "liste" ? "/ma-liste" : "/p"}/${d.jeton}${q}`} className="flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-creme">
            <span className="shrink-0 text-cerise" aria-hidden>{d.sorte === "liste" ? <Cake size={20} /> : <Gift size={20} />}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{d.titre}</span>
              <span className="block text-sm text-doux">{d.sorte === "liste" ? "Ma liste de cadeaux" : "Ma liste d'envies du tirage"}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Le bouton de favoris : glissé dans la barre du navigateur, il envoie la page
 * ouverte (adresse et titre, rien d'autre) vers /ajouter.
 * ⚠️ React refuse les adresses « javascript: » dans le JSX : on la pose après coup.
 */
export function BoutonFavoris({ site }: { site: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    ref.current?.setAttribute(
      "href",
      `javascript:(function(){location.href='${site}/ajouter?url='+encodeURIComponent(location.href)+'&title='+encodeURIComponent(document.title)})()`,
    );
  }, [site]);
  return (
    <a ref={ref} href="/ajouter" onClick={(e) => e.preventDefault()} className="bouton bouton-cerise cursor-grab" title="Glissez-moi dans la barre de favoris">
      🎁 Ajouter à Qui Offre
    </a>
  );
}
