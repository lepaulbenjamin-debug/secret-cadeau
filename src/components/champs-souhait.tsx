"use client";

import { Info, Loader2, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import { apercuLien } from "@/app/actions";
import { prixSaisi } from "@/lib/format";

/** Un lien Amazon, complet ou court (amzn.eu, a.co…). */
const AMAZON = /^(?:https?:\/\/)?(?:[\w-]+\.)*(?:amazon\.[a-z.]{2,6}|amzn\.(?:eu|to|com)|a\.co)(?:[/?#]|$)/i;

type Valeurs = { titre?: string; lien?: string; prix?: number | null; note?: string; image?: string; coupDeCoeur?: boolean; occasionOk?: boolean; rubrique?: string; aPlusieurs?: boolean };

/**
 * Les champs d'une idée de cadeau, partagés par l'ajout et la modification.
 *
 * Le lien vient en premier : on le colle, et le titre, l'image et le prix se
 * remplissent tout seuls quand le site les publie. Un champ déjà rempli par la
 * personne n'est jamais écrasé.
 */
export function ChampsSouhait({ v = {}, id, jeton, plusieurs = false, auto = false }: { v?: Valeurs; id: string; jeton: string; /** Proposer « cadeau à plusieurs » (listes de cadeaux). */ plusieurs?: boolean; /** Le lien vient d'être partagé depuis un autre site : chercher ses infos dès l'affichage. */ auto?: boolean }) {
  const [image, setImage] = useState(v.image ?? "");
  const [message, setMessage] = useState("");
  // Une explication plutôt qu'un succès : Amazon n'a rien donné (ou presque).
  const [explication, setExplication] = useState("");
  const [enCours, demarrer] = useTransition();
  const titre = useRef<HTMLInputElement>(null);
  const prix = useRef<HTMLInputElement>(null);
  const dernier = useRef(v.lien ?? "");
  const conteneur = useRef<HTMLDivElement>(null);

  // Après un ajout réussi, le formulaire est remis à zéro : l'image aussi.
  useEffect(() => {
    const form = conteneur.current?.closest("form");
    if (!form) return;
    const vider = () => {
      setImage(v.image ?? "");
      setMessage("");
      setExplication("");
      dernier.current = v.lien ?? "";
    };
    form.addEventListener("reset", vider);
    return () => form.removeEventListener("reset", vider);
  }, [v.image, v.lien]);

  const chercher = (lien: string) => {
    const l = lien.trim();
    if (!l || l === dernier.current || !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+/i.test(l)) return;
    dernier.current = l;
    setExplication("");
    demarrer(async () => {
      try {
        const a = await apercuLien(jeton, l);
        if (!a) return;
        const rempli: string[] = [];
        if (a.titre && titre.current && !titre.current.value.trim()) {
          titre.current.value = a.titre;
          rempli.push("le titre");
        }
        if (a.prix && prix.current && !prix.current.value.trim()) {
          prix.current.value = prixSaisi(a.prix);
          rempli.push("le prix");
        }
        if (a.image) {
          setImage(a.image);
          rempli.push("l'image");
        }
        setMessage(rempli.length ? `On a rempli ${rempli.join(", ").replace(/, ([^,]*)$/, " et $1")} — vérifiez !` : "");
        // ⚠️ Amazon interdit de lire ses pages : seule son API (pas encore ouverte au site) donne l'image et le prix.
        if (AMAZON.test(l) && !a.image && !a.prix) {
          setExplication(
            a.titre
              ? "Amazon ne permet pas encore de remplir l'image et le prix : ajoutez le prix à la main."
              : "Amazon ne permet pas encore le remplissage automatique : indiquez le nom et le prix.",
          );
        }
      } catch {
        setMessage("");
      }
    });
  };

  // Lien reçu par « Partager » ou par le bouton de favoris : on le complète tout de suite, une fois.
  const fait = useRef(false);
  useEffect(() => {
    if (!auto || fait.current || !v.lien) return;
    fait.current = true;
    dernier.current = "";
    chercher(v.lien);
    conteneur.current?.scrollIntoView({ block: "center" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- une seule fois, à l'arrivée
  }, []);

  return (
    <div ref={conteneur} className="space-y-3">
      <div>
        <label className="etiquette" htmlFor={`lien-${id}`}>Lien <span className="font-normal text-doux">(facultatif)</span></label>
        <div className="relative">
          <input
            id={`lien-${id}`}
            name="lien"
            className="champ pr-10"
            defaultValue={v.lien}
            inputMode="url"
            placeholder="Collez un lien Amazon, Fnac, Etsy…"
            onPaste={(e) => {
              const colle = e.clipboardData.getData("text");
              setTimeout(() => chercher(colle), 0);
            }}
            onBlur={(e) => chercher(e.target.value)}
          />
          {enCours && <Loader2 size={18} className="absolute top-1/2 right-3 -translate-y-1/2 animate-spin text-doux" aria-label="Recherche…" />}
        </div>
        {message && (
          <p className="mt-1 flex items-center gap-1 text-sm text-sapin">
            <Sparkles size={14} /> {message}
          </p>
        )}
        {explication && (
          <p className="mt-1 flex gap-1 text-sm text-doux">
            <Info size={14} className="mt-0.5 shrink-0" aria-hidden /> {explication}
          </p>
        )}
      </div>

      {image && (
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- image d'un site tiers, de n'importe quel domaine */}
          <img src={image} alt="" referrerPolicy="no-referrer" className="size-16 rounded-lg border border-trait bg-white object-contain" />
          <button type="button" onClick={() => setImage("")} className="inline-flex items-center gap-1 text-sm text-doux">
            <X size={14} /> Retirer l&apos;image
          </button>
        </div>
      )}
      <input type="hidden" name="image" value={image} />

      <div>
        <label className="etiquette" htmlFor={`titre-${id}`}>Idée de cadeau</label>
        <input ref={titre} id={`titre-${id}`} name="titre" className="champ" defaultValue={v.titre} required maxLength={120} placeholder="Un livre de recettes italiennes" />
      </div>
      <div className="grid grid-cols-[6rem_1fr] gap-3">
        <div>
          <label className="etiquette" htmlFor={`prix-${id}`}>Prix (€)</label>
          <input ref={prix} id={`prix-${id}`} name="prix" className="champ" defaultValue={prixSaisi(v.prix)} inputMode="decimal" placeholder="24,99" />
        </div>
        <div>
          <label className="etiquette" htmlFor={`note-${id}`}>Précision <span className="font-normal text-doux">(taille, couleur…)</span></label>
          <input id={`note-${id}`} name="note" className="champ" defaultValue={v.note} maxLength={300} />
        </div>
      </div>
      <div>
        <label className="etiquette" htmlFor={`rubrique-${id}`}>Rubrique <span className="font-normal text-doux">(facultatif, pour ranger la liste)</span></label>
        <input id={`rubrique-${id}`} name="rubrique" className="champ" defaultValue={v.rubrique} maxLength={30} list="rubriques-courantes" placeholder="Livres, Maison, Jeux…" />
        <datalist id="rubriques-courantes">
          {["Livres", "Jeux", "Maison", "Mode", "High-tech", "Beauté", "Sport", "Cuisine", "Sorties"].map((r) => <option key={r} value={r} />)}
        </datalist>
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="coupDeCoeur" defaultChecked={v.coupDeCoeur} className="size-4 accent-[var(--cerise)]" /> ❤️ Coup de cœur
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="occasionOk" defaultChecked={v.occasionOk} className="size-4 accent-[var(--sapin)]" /> ♻️ Occasion ou équivalent accepté
        </label>
        {plusieurs && (
          <label className="flex items-center gap-2">
            <input type="checkbox" name="aPlusieurs" defaultChecked={v.aPlusieurs} className="size-4 accent-[var(--sapin)]" /> 🤝 Cadeau à plusieurs
            <span className="text-doux">(indiquez le prix)</span>
          </label>
        )}
      </div>
    </div>
  );
}
