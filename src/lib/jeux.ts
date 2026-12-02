/**
 * Le conseiller de jeux de société : un petit catalogue choisi à la main, et
 * une recommandation à partir de cinq réponses. Les données (joueurs, âge,
 * durée) sont celles indiquées par les éditeurs ; le budget est indicatif.
 *
 * Les liens mènent à une RECHERCHE Amazon sur le nom du jeu : aucune page
 * Amazon n'est lue (contrat Partenaires), l'identifiant d'affiliation est posé
 * à l'affichage par `lienAffiche`.
 */

export type Genre = "ambiance" | "strategie" | "cooperatif" | "enquete" | "rapidite" | "reflexion";

export type Jeu = {
  id: string;
  nom: string;
  joueurs: [number, number];
  /** Âge minimum conseillé par l'éditeur. */
  age: number;
  /** Durée moyenne d'une partie, en minutes. */
  duree: number;
  genres: Genre[];
  /** 1 : moins de 20 €, 2 : de 20 à 40 €, 3 : plus de 40 € (indicatif). */
  budget: 1 | 2 | 3;
  pitch: string;
};

export const GENRES: Record<Genre, string> = {
  ambiance: "Rire et ambiance",
  strategie: "Stratégie",
  cooperatif: "Coopératif",
  enquete: "Enquête et mystère",
  rapidite: "Rapidité et réflexes",
  reflexion: "Réflexion",
};

export const JEUX: Jeu[] = [
  { id: "dobble", nom: "Dobble", joueurs: [2, 8], age: 6, duree: 15, genres: ["rapidite", "ambiance"], budget: 1, pitch: "Trouver plus vite que les autres le symbole commun à deux cartes. Se glisse dans une poche." },
  { id: "just-one", nom: "Just One", joueurs: [3, 7], age: 8, duree: 20, genres: ["cooperatif", "ambiance"], budget: 2, pitch: "Faire deviner un mot avec des indices d'un seul mot… en évitant les doublons, éliminés." },
  { id: "codenames", nom: "Codenames", joueurs: [2, 8], age: 10, duree: 15, genres: ["ambiance", "reflexion"], budget: 1, pitch: "Deux équipes, un indice d'un mot pour faire trouver ses agents secrets parmi 25 noms de code." },
  { id: "dixit", nom: "Dixit", joueurs: [3, 8], age: 8, duree: 30, genres: ["ambiance"], budget: 2, pitch: "De superbes cartes illustrées et un peu d'imagination : ni trop clair, ni trop obscur." },
  { id: "aventuriers-du-rail", nom: "Les Aventuriers du Rail : Europe", joueurs: [2, 5], age: 8, duree: 60, genres: ["strategie"], budget: 3, pitch: "Relier les villes d'Europe en train : le classique pour passer de la famille à la stratégie." },
  { id: "catan", nom: "Catan", joueurs: [3, 4], age: 10, duree: 75, genres: ["strategie"], budget: 3, pitch: "Coloniser une île, échanger du bois contre du blé, et négocier âprement autour de la table." },
  { id: "carcassonne", nom: "Carcassonne", joueurs: [2, 5], age: 7, duree: 35, genres: ["strategie", "reflexion"], budget: 2, pitch: "Poser des tuiles pour construire villes, routes et abbayes du Moyen Âge. Simple et malin." },
  { id: "azul", nom: "Azul", joueurs: [2, 4], age: 8, duree: 40, genres: ["reflexion"], budget: 2, pitch: "Décorer un palais de jolis carreaux : des règles en cinq minutes, de vrais choix à chaque tour." },
  { id: "splendor", nom: "Splendor", joueurs: [2, 4], age: 10, duree: 30, genres: ["strategie"], budget: 2, pitch: "Collectionner des pierres précieuses pour bâtir un empire de joaillier. Fluide et addictif." },
  { id: "7-wonders-duel", nom: "7 Wonders Duel", joueurs: [2, 2], age: 10, duree: 30, genres: ["strategie"], budget: 2, pitch: "Le grand classique du jeu à deux : bâtir une civilisation plus vite que l'autre." },
  { id: "patchwork", nom: "Patchwork", joueurs: [2, 2], age: 8, duree: 30, genres: ["reflexion"], budget: 2, pitch: "Coudre le plus bel édredon avec des pièces de tissu : un casse-tête doux pour deux." },
  { id: "unlock", nom: "Unlock! (escape game)", joueurs: [1, 6], age: 10, duree: 60, genres: ["enquete", "cooperatif"], budget: 2, pitch: "Un escape game en cartes : fouiller, combiner, trouver les codes avant la fin du chrono." },
  { id: "mysterium", nom: "Mysterium", joueurs: [2, 7], age: 10, duree: 45, genres: ["enquete", "cooperatif"], budget: 3, pitch: "Un fantôme muet envoie des visions aux médiums pour résoudre le mystère de sa mort." },
  { id: "pandemie", nom: "Pandémie", joueurs: [2, 4], age: 8, duree: 45, genres: ["cooperatif", "strategie"], budget: 3, pitch: "Ensemble contre le jeu : enrayer quatre épidémies à travers le monde. Tendu jusqu'au bout." },
  { id: "the-mind", nom: "The Mind", joueurs: [2, 4], age: 8, duree: 20, genres: ["cooperatif"], budget: 1, pitch: "Poser ses cartes dans l'ordre… sans jamais se parler. Étonnant, et très vite addictif." },
  { id: "skyjo", nom: "Skyjo", joueurs: [2, 8], age: 8, duree: 30, genres: ["ambiance"], budget: 1, pitch: "Le jeu de cartes familial qui tourne en boucle : faire le moins de points possible." },
  { id: "uno", nom: "UNO", joueurs: [2, 10], age: 7, duree: 30, genres: ["ambiance", "rapidite"], budget: 1, pitch: "L'indémodable, pour toutes les générations. Et n'oubliez pas de dire « Uno ! »." },
  { id: "times-up", nom: "Time's Up! Party", joueurs: [4, 12], age: 12, duree: 45, genres: ["ambiance"], budget: 2, pitch: "Faire deviner des personnages en trois manches : en parlant, en un mot, puis en mimant." },
  { id: "loups-garous", nom: "Les Loups-Garous de Thiercelieux", joueurs: [8, 18], age: 10, duree: 30, genres: ["ambiance", "enquete"], budget: 1, pitch: "Bluff et accusations au village : qui sont les loups-garous cachés parmi vous ?" },
  { id: "6-qui-prend", nom: "6 qui prend !", joueurs: [2, 10], age: 8, duree: 45, genres: ["ambiance"], budget: 1, pitch: "Éviter de ramasser les têtes de bœuf : simple, rapide, et ça marche à dix." },
  { id: "verger", nom: "Le Verger (HABA)", joueurs: [1, 8], age: 3, duree: 15, genres: ["cooperatif"], budget: 2, pitch: "Cueillir les fruits avant que le corbeau n'arrive : le premier jeu coopératif des tout-petits." },
  { id: "pique-plume", nom: "Pique Plume", joueurs: [2, 4], age: 4, duree: 15, genres: ["reflexion"], budget: 1, pitch: "Un jeu de mémoire pour attraper les plumes des autres poules. Les enfants battent les adultes." },
  { id: "rhino-hero", nom: "Rhino Hero", joueurs: [2, 5], age: 5, duree: 15, genres: ["rapidite"], budget: 1, pitch: "Construire une tour de cartes toujours plus haute sans la faire tomber. Fous rires garantis." },
  { id: "lynx", nom: "Le Lynx", joueurs: [1, 6], age: 4, duree: 15, genres: ["rapidite"], budget: 2, pitch: "Repérer le premier l'image sur le grand plateau : l'œil de lynx, ça se travaille." },
  { id: "bandido", nom: "Bandido", joueurs: [1, 4], age: 6, duree: 15, genres: ["cooperatif", "reflexion"], budget: 1, pitch: "Bloquer tous les tunnels du bandit avant qu'il ne s'évade. Se joue aussi seul." },
  { id: "kingdomino", nom: "Kingdomino", joueurs: [2, 4], age: 8, duree: 15, genres: ["reflexion", "strategie"], budget: 2, pitch: "Un domino royal pour bâtir son royaume : la porte d'entrée idéale vers les jeux de stratégie." },
  { id: "cortex-challenge", nom: "Cortex Challenge", joueurs: [2, 6], age: 8, duree: 15, genres: ["rapidite", "reflexion"], budget: 1, pitch: "Mémoire, logique, coordination, toucher : des défis éclair pour muscler ses neurones." },
  { id: "wingspan", nom: "Wingspan", joueurs: [1, 5], age: 10, duree: 60, genres: ["strategie"], budget: 3, pitch: "Attirer les oiseaux dans sa réserve : un jeu de stratégie superbe et apaisant." },
  { id: "terraforming-mars", nom: "Terraforming Mars", joueurs: [1, 5], age: 12, duree: 120, genres: ["strategie"], budget: 3, pitch: "Rendre Mars habitable, carte après carte : le cadeau des amateurs de longues parties." },
  { id: "cluedo", nom: "Cluedo", joueurs: [3, 6], age: 8, duree: 45, genres: ["enquete"], budget: 2, pitch: "Qui a tué, avec quelle arme, dans quelle pièce ? L'enquête culte en famille." },
  { id: "perudo", nom: "Perudo", joueurs: [2, 6], age: 8, duree: 30, genres: ["ambiance"], budget: 1, pitch: "Des dés cachés sous des gobelets et beaucoup de bluff : « dix cinq ! », « menteur ! »." },
  { id: "hanabi", nom: "Hanabi", joueurs: [2, 5], age: 8, duree: 25, genres: ["cooperatif", "reflexion"], budget: 1, pitch: "Tirer un feu d'artifice ensemble, en voyant les cartes des autres mais jamais les siennes." },
  { id: "love-letter", nom: "Love Letter", joueurs: [2, 6], age: 10, duree: 20, genres: ["ambiance", "reflexion"], budget: 1, pitch: "Seize cartes, de la déduction et du bluff pour faire parvenir sa lettre à la princesse." },
  { id: "trio", nom: "Trio", joueurs: [3, 6], age: 7, duree: 15, genres: ["reflexion", "ambiance"], budget: 1, pitch: "Former des trios de cartes identiques en devinant ce que cachent les mains des autres." },
  { id: "concept", nom: "Concept", joueurs: [4, 12], age: 10, duree: 40, genres: ["ambiance", "reflexion"], budget: 2, pitch: "Faire deviner un mot uniquement avec des icônes universelles. Les grands groupes adorent." },
  { id: "jungle-speed", nom: "Jungle Speed", joueurs: [2, 10], age: 7, duree: 15, genres: ["rapidite", "ambiance"], budget: 1, pitch: "Attraper le totem le premier quand deux symboles se ressemblent. Bruyant à souhait." },
  { id: "sherlock-holmes", nom: "Sherlock Holmes Détective Conseil", joueurs: [1, 8], age: 14, duree: 90, genres: ["enquete", "cooperatif"], budget: 3, pitch: "Arpenter le Londres victorien, interroger, recouper : une vraie enquête à mener ensemble." },
  { id: "cascadia", nom: "Cascadia", joueurs: [1, 4], age: 10, duree: 45, genres: ["reflexion"], budget: 3, pitch: "Composer des paysages et y placer la faune du Nord-Ouest américain. Doux et très malin." },
];

export type PourQui = "petit" | "enfant" | "ado" | "adulte" | "famille";
export type Reponses = {
  pour?: PourQui;
  joueurs?: 1 | 2 | 4 | 6 | 8;
  genre?: Genre | "tout";
  duree?: "court" | "moyen" | "long" | "tout";
  budget?: 1 | 2 | 3 | "tout";
};

/** L'âge le plus bas qu'il faut pouvoir accueillir. */
const AGE: Record<PourQui, number> = { petit: 4, enfant: 7, ado: 12, adulte: 99, famille: 7 };

export const accepteJoueurs = (j: Jeu, n: number) => j.joueurs[0] <= n && n <= j.joueurs[1];
const dureeOk = (j: Jeu, d: Reponses["duree"]) =>
  !d || d === "tout" || (d === "court" ? j.duree <= 20 : d === "moyen" ? j.duree > 15 && j.duree <= 45 : j.duree > 45);

export type Suggestion = { jeu: Jeu; score: number };

/**
 * Les jeux qui conviennent, du plus au moins adapté. Le nombre de joueurs et
 * l'âge sont des conditions ; le genre, la durée et le budget départagent.
 */
export function recommander(r: Reponses, catalogue: readonly Jeu[] = JEUX, max = 6): Suggestion[] {
  const ageMax = r.pour ? AGE[r.pour] : 99;
  const candidats = catalogue.filter((j) => j.age <= ageMax && (!r.joueurs || accepteJoueurs(j, r.joueurs)));
  const notes = candidats.map((j) => {
    let score = 0;
    if (r.genre && r.genre !== "tout") score += j.genres.includes(r.genre) ? (j.genres[0] === r.genre ? 5 : 3) : -2;
    if (r.duree && r.duree !== "tout") score += dureeOk(j, r.duree) ? 2 : -2;
    if (r.budget && r.budget !== "tout") score += j.budget <= r.budget ? 2 : -3;
    // Un jeu de tout-petits ne fait pas un cadeau d'adulte ; une soirée d'ados non plus.
    if ((r.pour === "adulte" || r.pour === "ado") && j.age <= 5) score -= 6;
    // Pour un adulte, les jeux plus riches passent devant à égalité.
    if (r.pour === "adulte" && j.age >= 10) score += 1;
    if (r.pour === "famille" && (j.genres.includes("ambiance") || j.genres.includes("cooperatif"))) score += 1;
    // Les petits apprécient les jeux faits pour leur âge.
    if (r.pour === "petit" && j.age <= 5) score += 3;
    return { jeu: j, score };
  });
  return notes.sort((a, b) => b.score - a.score || a.jeu.nom.localeCompare(b.jeu.nom, "fr")).slice(0, max);
}

export const lienRecherche = (j: Jeu) => `https://www.amazon.fr/s?k=${encodeURIComponent(`${j.nom} jeu de société`)}`;

export const budgetTexte = (b: Jeu["budget"]) => (b === 1 ? "moins de 20 €" : b === 2 ? "20 à 40 €" : "plus de 40 €");
export const joueursTexte = (j: Jeu) => (j.joueurs[0] === j.joueurs[1] ? `${j.joueurs[0]} joueurs` : `${j.joueurs[0]} à ${j.joueurs[1]} joueurs`);
