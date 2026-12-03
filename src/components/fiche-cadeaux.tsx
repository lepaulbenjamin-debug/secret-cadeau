export type Fiche = { ficheTailles: string; ficheAime: string; ficheEvite: string; ficheDeja: string };

export const ficheVide = (f?: Fiche | null) => !f || !(f.ficheTailles || f.ficheAime || f.ficheEvite || f.ficheDeja);
export const champsFiche = { ficheTailles: true, ficheAime: true, ficheEvite: true, ficheDeja: true } as const;

/** La fiche cadeaux d'une personne, pour ceux qui lui offrent : tailles, goûts, à éviter, déjà là. */
export function FicheCadeaux({ fiche, titre = "Sa fiche cadeaux" }: { fiche?: Fiche | null; titre?: string }) {
  if (ficheVide(fiche)) return null;
  const lignes = [
    ["📏 Tailles", fiche!.ficheTailles],
    ["💚 Aime", fiche!.ficheAime],
    ["🚫 À éviter", fiche!.ficheEvite],
    ["📦 A déjà", fiche!.ficheDeja],
  ].filter(([, v]) => v);
  return (
    <div className="my-3 rounded-xl bg-creme p-3 text-sm">
      <p className="font-semibold">📇 {titre}</p>
      <dl className="mt-1 space-y-1">
        {lignes.map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="w-24 shrink-0 text-doux">{k}</dt>
            <dd className="min-w-0 flex-1 whitespace-pre-line">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
