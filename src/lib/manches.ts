/**
 * Les manches d'indices. Trois sortes :
 *  - « soi » : un indice sur soi (« Une manie ou une habitude »)
 *  - « tiers » : un indice marrant sur QUELQU'UN D'AUTRE, ni soi ni la personne à qui l'on offre.
 *    Celui qui le reçoit en déduit que cette personne n'est pas son Père Noël : à force
 *    d'en parler, chacun élimine des suspects.
 *  - « libre » : sans contrainte.
 */
export type TypeManche = "soi" | "tiers" | "libre";
export type SuggestionManche = { theme: string; aide: string; type: TypeManche };

export const TYPES_MANCHE: Record<TypeManche, { libelle: string; emoji: string }> = {
  soi: { libelle: "Un indice sur soi", emoji: "🙋" },
  tiers: { libelle: "Un indice sur quelqu'un d'autre", emoji: "🕵️" },
  libre: { libelle: "Libre", emoji: "✍️" },
};

export const typeManche = (t: string): TypeManche => (t === "soi" || t === "tiers" ? t : "libre");

const TIERS = "Parlez d'une personne du groupe qui n'est ni vous, ni la personne à qui vous offrez. Celui qui reçoit votre indice saura que cette personne n'est pas son Père Noël : à vous de jouer avec ça !";

export const SUGGESTIONS: SuggestionManche[] = [
  { theme: "Un indice marrant sur quelqu'un d'autre", aide: `${TIERS} Un détail drôle ou une anecdote.`, type: "tiers" },
  { theme: "Le défaut adorable de quelqu'un d'autre", aide: `${TIERS} Un petit travers dont tout le monde rit.`, type: "tiers" },
  { theme: "Le talent caché de quelqu'un d'autre", aide: `${TIERS} Un truc qu'il ou elle sait faire et que peu de gens savent.`, type: "tiers" },
  { theme: "Un souvenir en commun", aide: "Un lieu, une soirée, une anecdote… sans citer de nom.", type: "soi" },
  { theme: "Une manie ou une habitude", aide: "Ce que vous faites toujours (ou jamais), ce qui vous fait rire ou râler.", type: "soi" },
  { theme: "Un talent caché", aide: "Un truc que vous savez faire et que peu de gens savent.", type: "soi" },
  { theme: "Un goût", aide: "Un plat, un film, une musique, une série que vous adorez.", type: "soi" },
  { theme: "Une phrase qu'on vous attribue", aide: "Celle que tout le monde vous a déjà entendu dire.", type: "soi" },
  { theme: "Un indice facile", aide: "Pour que ça devienne évident… ou presque !", type: "libre" },
];

export const MAX_MANCHES = 8;

/** Un ordre d'affichage qui ne dit rien de l'auteur (les identifiants sont triés par date de création). */
export function melangerStable<T extends { id: string }>(liste: readonly T[]): T[] {
  const h = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return [...liste].sort((a, b) => h(a.id) - h(b.id) || a.id.localeCompare(b.id));
}

/** Le premier numéro de manche libre : une manche supprimée est remplacée à sa place (« Manche 1 »), pas en fin de liste. */
export function prochainNumero(pris: readonly number[]): number {
  const p = new Set(pris);
  let n = 1;
  while (p.has(n)) n++;
  return n;
}

/**
 * Qui peut être le sujet d'un indice « sur quelqu'un d'autre » : tout le groupe sauf
 * son auteur et la personne à qui il offre (l'indice lui est destiné).
 */
export function sujetsPossibles<T extends { id: string }>(groupe: readonly T[], auteurId: string, destinataireId: string): T[] {
  return groupe.filter((p) => p.id !== auteurId && p.id !== destinataireId);
}
