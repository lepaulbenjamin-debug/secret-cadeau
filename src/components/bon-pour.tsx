"use client";

import { Printer } from "lucide-react";
import { useState } from "react";

/**
 * Un « bon pour » à imprimer : un cadeau sans objet (un dîner, une soirée de
 * baby-sitting, un coup de main). Rien n'est envoyé au serveur : tout reste dans la page.
 */
export function BonPour({ initial }: { initial: string }) {
  const [bon, setBon] = useState(initial);
  const [pour, setPour] = useState("");
  const [de, setDe] = useState("");
  const [validite, setValidite] = useState("");

  return (
    <div className="space-y-6">
      <form className="carte space-y-3 print:hidden" onSubmit={(e) => e.preventDefault()}>
        <div>
          <label className="etiquette" htmlFor="bon">Bon pour…</label>
          <input id="bon" className="champ" value={bon} onChange={(e) => setBon(e.target.value)} maxLength={120} placeholder="un dîner préparé par mes soins" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="etiquette" htmlFor="pour">Pour</label>
            <input id="pour" className="champ" value={pour} onChange={(e) => setPour(e.target.value)} maxLength={40} placeholder="Mamie Jo" />
          </div>
          <div>
            <label className="etiquette" htmlFor="de">De la part de</label>
            <input id="de" className="champ" value={de} onChange={(e) => setDe(e.target.value)} maxLength={40} placeholder="Léa" />
          </div>
        </div>
        <div>
          <label className="etiquette" htmlFor="validite">Valable <span className="font-normal text-doux">(facultatif)</span></label>
          <input id="validite" className="champ" value={validite} onChange={(e) => setValidite(e.target.value)} maxLength={60} placeholder="toute l'année 2027" />
        </div>
        <button type="button" className="bouton bouton-cerise w-full" onClick={() => window.print()}>
          <Printer size={16} aria-hidden /> Imprimer le bon
        </button>
      </form>

      <div id="bon-a-imprimer" className="mx-auto max-w-xl rounded-3xl border-4 border-dashed border-cerise bg-carte p-8 text-center print:border-black">
        <p className="text-sm font-semibold tracking-[0.3em] text-cerise uppercase print:text-black">🎁 Bon cadeau</p>
        {pour && <p className="mt-4 text-lg">Pour <strong>{pour}</strong></p>}
        <p className="mt-4 font-titre text-3xl leading-tight font-bold">Bon pour {bon || "…"}</p>
        {validite && <p className="mt-4 text-sm text-doux print:text-black">Valable {validite}</p>}
        {de && <p className="mt-6 text-lg">De la part de <strong>{de}</strong></p>}
      </div>
    </div>
  );
}
