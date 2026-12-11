/** Les manches d'indices : des thèmes pour aider chacun à écrire un indice sur lui, sans se trahir. */
export type ThemeManche = { theme: string; aide: string };

export const THEMES: ThemeManche[] = [
  { theme: "Un souvenir en commun", aide: "Un lieu, une soirée, une anecdote… sans citer de nom." },
  { theme: "Une manie ou une habitude", aide: "Ce que vous faites toujours (ou jamais), ce qui vous fait rire ou râler." },
  { theme: "Un talent caché", aide: "Un truc que vous savez faire et que peu de gens savent." },
  { theme: "Un goût", aide: "Un plat, un film, une musique, une série que vous adorez." },
  { theme: "Un voyage ou un endroit", aide: "Un pays, une ville, un lieu qui compte pour vous." },
  { theme: "Une phrase qu'on vous attribue", aide: "Celle que tout le monde vous a déjà entendu dire." },
  { theme: "Un indice facile", aide: "Pour que ça devienne évident… ou presque !" },
  { theme: "Un défaut, avec humour", aide: "Un petit travers dont vous riez vous-même." },
];

/** Les trois manches d'une soirée type : apéro, repas, dessert. */
export const MANCHES_TYPES: ThemeManche[] = [THEMES[0], THEMES[1], THEMES[6]];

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
