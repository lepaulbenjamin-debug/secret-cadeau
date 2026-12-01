"use client";

import { useState } from "react";

/**
 * « Pour qui est cette liste ? » À soi : surprise totale. À quelqu'un d'autre
 * (un enfant, des mariés…) : le créateur suit les réservations et réserve aussi.
 */
export function ChoixPourQui({ pourAutre: initial = false }: { pourAutre?: boolean }) {
  const [pourAutre, setPourAutre] = useState(initial);
  return (
    <fieldset className="space-y-2">
      <legend className="etiquette">Pour qui est cette liste ?</legend>
      <div className="grid grid-cols-2 gap-2">
        {[
          { valeur: false, libelle: "C'est pour moi" },
          { valeur: true, libelle: "Pour quelqu'un d'autre" },
        ].map((o) => (
          <label
            key={o.libelle}
            className={`cursor-pointer rounded-xl border px-3 py-2.5 text-center text-sm font-semibold ${
              pourAutre === o.valeur ? "border-sapin bg-sapin-clair text-sapin" : "border-trait"
            }`}
          >
            <input type="radio" name="pour" value={o.valeur ? "autre" : "moi"} className="sr-only" checked={pourAutre === o.valeur} onChange={() => setPourAutre(o.valeur)} />
            {o.libelle}
          </label>
        ))}
      </div>
      <p className="text-sm text-doux">
        {pourAutre
          ? "Votre enfant, des mariés, un proche… Vous voyez ce qui est réservé (jamais par qui) et pouvez réserver vous aussi."
          : "Vous ne verrez pas ce qu'on vous réserve : la surprise est pour vous."}
      </p>
    </fieldset>
  );
}
