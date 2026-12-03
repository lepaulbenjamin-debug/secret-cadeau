/**
 * L'ordre d'affichage d'une liste d'idées : par rubrique (dans l'ordre où elles
 * apparaissent, les idées sans rubrique à la fin), et dans chaque rubrique les
 * coups de cœur d'abord. `entete` porte le titre de rubrique à afficher
 * au-dessus de la première idée de chaque groupe (rien si la liste n'a aucune rubrique).
 */
export function ordonner<T extends { rubrique: string; coupDeCoeur: boolean }>(idees: readonly T[]): (T & { entete: string | null })[] {
  const cle = (r: string) => r.trim().toLowerCase();
  // La première orthographe saisie fait le titre (« Livres », pas « livres »).
  const vues = new Map<string, string>();
  for (const i of idees) if (i.rubrique.trim() && !vues.has(cle(i.rubrique))) vues.set(cle(i.rubrique), i.rubrique.trim());
  const rubriques = [...vues.entries()];
  const rang = new Map(rubriques.map(([c], n) => [c, n]));
  const place = (i: T) => rang.get(cle(i.rubrique)) ?? rubriques.length;
  const triees = idees
    .map((i, n) => ({ i, n }))
    .sort((a, b) => place(a.i) - place(b.i) || Number(b.i.coupDeCoeur) - Number(a.i.coupDeCoeur) || a.n - b.n)
    .map(({ i }) => i);
  let precedente: number | null = null;
  return triees.map((i) => {
    const p = place(i);
    const entete = rubriques.length && p !== precedente ? (rubriques[p]?.[1] ?? "Autres idées") : null;
    precedente = p;
    return { ...i, entete };
  });
}
