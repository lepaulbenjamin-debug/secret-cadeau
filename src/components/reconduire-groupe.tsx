"use client";

import { Repeat } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { reconduireGroupe } from "@/app/actions";

import { garderLien } from "./memoire";

/** « Reconduire ce groupe » : une nouvelle édition avec les mêmes participants. */
export function ReconduireGroupe({ jetonAdmin, nom }: { jetonAdmin: string; nom: string }) {
  const [erreur, setErreur] = useState("");
  const [enCours, demarrer] = useTransition();
  const router = useRouter();
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={enCours}
        className="bouton w-full"
        onClick={() => {
          if (!confirm(`Créer une nouvelle édition de « ${nom} » avec les mêmes participants ? Cette édition-ci n'est pas modifiée.`)) return;
          demarrer(async () => {
            const r = await reconduireGroupe(jetonAdmin);
            if ("erreur" in r) return setErreur(r.erreur);
            garderLien({ type: "admin", jeton: r.jetonAdmin, groupe: r.nom });
            router.push(`/g/${r.jetonAdmin}?nouveau=1`);
          });
        }}
      >
        <Repeat size={16} aria-hidden /> {enCours ? "Un instant…" : "Créer la nouvelle édition"}
      </button>
      {erreur && <p role="alert" className="text-sm font-medium text-cerise">{erreur}</p>}
    </div>
  );
}
