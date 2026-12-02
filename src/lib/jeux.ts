/**
 * Le conseiller de jeux de société : un petit catalogue choisi à la main, et
 * une recommandation à partir de cinq réponses. Les données (joueurs, âge,
 * durée) sont celles indiquées par les éditeurs ; le budget est indicatif.
 *
 * Les liens mènent à une RECHERCHE Amazon sur le nom du jeu : aucune page
 * Amazon n'est lue (contrat Partenaires), l'identifiant d'affiliation est posé
 * à l'affichage par `lienAffiche`.
 */

export type Genre = "ambiance" | "strategie" | "cooperatif" | "enquete" | "rapidite" | "reflexion" | "mots";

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
  /** Un grand prix du jeu de société (fait public), s'il y en a un. */
  distinction?: string;
};

export const GENRES: Record<Genre, string> = {
  ambiance: "Rire et ambiance",
  strategie: "Stratégie",
  cooperatif: "Coopératif",
  enquete: "Enquête et mystère",
  rapidite: "Rapidité et adresse",
  reflexion: "Réflexion",
  mots: "Mots et culture générale",
};

export const JEUX: Jeu[] = [
  { id: "dobble", nom: "Dobble", joueurs: [2, 8], age: 6, duree: 15, genres: ["rapidite", "ambiance"], budget: 1, pitch: "Trouver plus vite que les autres le symbole commun à deux cartes. Se glisse dans une poche." },
  { id: "just-one", nom: "Just One", joueurs: [3, 7], age: 8, duree: 20, genres: ["cooperatif", "ambiance"], budget: 2, pitch: "Faire deviner un mot avec des indices d'un seul mot… en évitant les doublons, éliminés.", distinction: "Spiel des Jahres 2019" },
  { id: "codenames", nom: "Codenames", joueurs: [2, 8], age: 10, duree: 15, genres: ["ambiance", "reflexion"], budget: 1, pitch: "Deux équipes, un indice d'un mot pour faire trouver ses agents secrets parmi 25 noms de code.", distinction: "Spiel des Jahres 2016" },
  { id: "dixit", nom: "Dixit", joueurs: [3, 8], age: 8, duree: 30, genres: ["ambiance"], budget: 2, pitch: "De superbes cartes illustrées et un peu d'imagination : ni trop clair, ni trop obscur.", distinction: "Spiel des Jahres 2010" },
  { id: "aventuriers-du-rail", nom: "Les Aventuriers du Rail : Europe", joueurs: [2, 5], age: 8, duree: 60, genres: ["strategie"], budget: 3, pitch: "Relier les villes d'Europe en train : le classique pour passer de la famille à la stratégie." },
  { id: "catan", nom: "Catan", joueurs: [3, 4], age: 10, duree: 75, genres: ["strategie"], budget: 3, pitch: "Coloniser une île, échanger du bois contre du blé, et négocier âprement autour de la table.", distinction: "Spiel des Jahres 1995" },
  { id: "carcassonne", nom: "Carcassonne", joueurs: [2, 5], age: 7, duree: 35, genres: ["strategie", "reflexion"], budget: 2, pitch: "Poser des tuiles pour construire villes, routes et abbayes du Moyen Âge. Simple et malin.", distinction: "Spiel des Jahres 2001" },
  { id: "azul", nom: "Azul", joueurs: [2, 4], age: 8, duree: 40, genres: ["reflexion"], budget: 2, pitch: "Décorer un palais de jolis carreaux : des règles en cinq minutes, de vrais choix à chaque tour.", distinction: "Spiel des Jahres 2018" },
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
  { id: "verger", nom: "Le Verger (HABA)", joueurs: [1, 8], age: 3, duree: 15, genres: ["cooperatif"], budget: 2, pitch: "Cueillir les fruits avant que le corbeau n'arrive : le premier jeu coopératif des tout-petits.", distinction: "Kinderspiel des Jahres 1986" },
  { id: "pique-plume", nom: "Pique Plume", joueurs: [2, 4], age: 4, duree: 15, genres: ["reflexion"], budget: 1, pitch: "Un jeu de mémoire pour attraper les plumes des autres poules. Les enfants battent les adultes.", distinction: "Kinderspiel des Jahres 1998" },
  { id: "rhino-hero", nom: "Rhino Hero", joueurs: [2, 5], age: 5, duree: 15, genres: ["rapidite"], budget: 1, pitch: "Construire une tour de cartes toujours plus haute sans la faire tomber. Fous rires garantis." },
  { id: "lynx", nom: "Le Lynx", joueurs: [1, 6], age: 4, duree: 15, genres: ["rapidite"], budget: 2, pitch: "Repérer le premier l'image sur le grand plateau : l'œil de lynx, ça se travaille." },
  { id: "bandido", nom: "Bandido", joueurs: [1, 4], age: 6, duree: 15, genres: ["cooperatif", "reflexion"], budget: 1, pitch: "Bloquer tous les tunnels du bandit avant qu'il ne s'évade. Se joue aussi seul." },
  { id: "kingdomino", nom: "Kingdomino", joueurs: [2, 4], age: 8, duree: 15, genres: ["reflexion", "strategie"], budget: 2, pitch: "Un domino royal pour bâtir son royaume : la porte d'entrée idéale vers les jeux de stratégie.", distinction: "Spiel des Jahres 2017" },
  { id: "cortex-challenge", nom: "Cortex Challenge", joueurs: [2, 6], age: 8, duree: 15, genres: ["rapidite", "reflexion"], budget: 1, pitch: "Mémoire, logique, coordination, toucher : des défis éclair pour muscler ses neurones." },
  { id: "wingspan", nom: "Wingspan", joueurs: [1, 5], age: 10, duree: 60, genres: ["strategie"], budget: 3, pitch: "Attirer les oiseaux dans sa réserve : un jeu de stratégie superbe et apaisant.", distinction: "Kennerspiel des Jahres 2019" },
  { id: "terraforming-mars", nom: "Terraforming Mars", joueurs: [1, 5], age: 12, duree: 120, genres: ["strategie"], budget: 3, pitch: "Rendre Mars habitable, carte après carte : le cadeau des amateurs de longues parties." },
  { id: "cluedo", nom: "Cluedo", joueurs: [3, 6], age: 8, duree: 45, genres: ["enquete"], budget: 2, pitch: "Qui a tué, avec quelle arme, dans quelle pièce ? L'enquête culte en famille." },
  { id: "perudo", nom: "Perudo", joueurs: [2, 6], age: 8, duree: 30, genres: ["ambiance"], budget: 1, pitch: "Des dés cachés sous des gobelets et beaucoup de bluff : « dix cinq ! », « menteur ! »." },
  { id: "hanabi", nom: "Hanabi", joueurs: [2, 5], age: 8, duree: 25, genres: ["cooperatif", "reflexion"], budget: 1, pitch: "Tirer un feu d'artifice ensemble, en voyant les cartes des autres mais jamais les siennes.", distinction: "Spiel des Jahres 2013" },
  { id: "love-letter", nom: "Love Letter", joueurs: [2, 6], age: 10, duree: 20, genres: ["ambiance", "reflexion"], budget: 1, pitch: "Seize cartes, de la déduction et du bluff pour faire parvenir sa lettre à la princesse." },
  { id: "trio", nom: "Trio", joueurs: [3, 6], age: 7, duree: 15, genres: ["reflexion", "ambiance"], budget: 1, pitch: "Former des trios de cartes identiques en devinant ce que cachent les mains des autres." },
  { id: "concept", nom: "Concept", joueurs: [4, 12], age: 10, duree: 40, genres: ["ambiance", "reflexion"], budget: 2, pitch: "Faire deviner un mot uniquement avec des icônes universelles. Les grands groupes adorent." },
  { id: "jungle-speed", nom: "Jungle Speed", joueurs: [2, 10], age: 7, duree: 15, genres: ["rapidite", "ambiance"], budget: 1, pitch: "Attraper le totem le premier quand deux symboles se ressemblent. Bruyant à souhait." },
  { id: "sherlock-holmes", nom: "Sherlock Holmes Détective Conseil", joueurs: [1, 8], age: 14, duree: 90, genres: ["enquete", "cooperatif"], budget: 3, pitch: "Arpenter le Londres victorien, interroger, recouper : une vraie enquête à mener ensemble." },
  { id: "cascadia", nom: "Cascadia", joueurs: [1, 4], age: 10, duree: 45, genres: ["reflexion"], budget: 3, pitch: "Composer des paysages et y placer la faune du Nord-Ouest américain. Doux et très malin.", distinction: "Spiel des Jahres 2022" },
  { id: "taboo", nom: "Taboo", joueurs: [4, 10], age: 12, duree: 30, genres: ["ambiance", "mots"], budget: 2, pitch: "Faire deviner un mot sans prononcer les mots interdits, avant que le sablier ne s'écoule." },
  { id: "pictionary", nom: "Pictionary", joueurs: [3, 16], age: 8, duree: 45, genres: ["ambiance"], budget: 2, pitch: "Dessiner pour faire deviner, en équipes et contre la montre : le classique des soirées." },
  { id: "saboteur", nom: "Saboteur", joueurs: [3, 10], age: 8, duree: 30, genres: ["ambiance"], budget: 1, pitch: "Des nains creusent vers le trésor… mais un ou plusieurs saboteurs se cachent parmi eux." },
  { id: "so-clover", nom: "So Clover!", joueurs: [3, 6], age: 10, duree: 30, genres: ["cooperatif", "mots"], budget: 2, pitch: "Trouver des indices qui relient deux mots, puis reconstituer ensemble le trèfle du voisin." },
  { id: "wavelength", nom: "Wavelength", joueurs: [2, 12], age: 14, duree: 45, genres: ["ambiance"], budget: 3, pitch: "Deviner où se place l'idée de son équipe sur un cadran : chaud ou froid, culte ou ringard ?" },
  { id: "esquisse", nom: "Esquissé ?", joueurs: [4, 8], age: 12, duree: 30, genres: ["ambiance"], budget: 2, pitch: "Le téléphone arabe en dessins : on écrit, on dessine, on devine… et on rit beaucoup." },
  { id: "exploding-kittens", nom: "Exploding Kittens", joueurs: [2, 5], age: 7, duree: 15, genres: ["ambiance"], budget: 1, pitch: "Une roulette russe en cartes, avec des chatons explosifs et beaucoup d'humour décalé." },
  { id: "bang", nom: "Bang!", joueurs: [4, 7], age: 8, duree: 30, genres: ["ambiance"], budget: 1, pitch: "Shérif, adjoints, hors-la-loi et renégat s'affrontent dans un western de bluff." },
  { id: "skull", nom: "Skull", joueurs: [3, 6], age: 10, duree: 30, genres: ["ambiance"], budget: 1, pitch: "Des sous-bocks, des roses, un crâne et des enchères : le bluff à l'état pur." },
  { id: "coup", nom: "Coup", joueurs: [2, 6], age: 10, duree: 15, genres: ["ambiance"], budget: 1, pitch: "Deux personnages cachés, et le droit de mentir sur leur identité pour éliminer les autres." },
  { id: "ito", nom: "Ito", joueurs: [2, 10], age: 8, duree: 30, genres: ["cooperatif", "ambiance"], budget: 1, pitch: "Classer ses nombres secrets sans les dire, avec des phrases comme « un animal gros comme… »." },
  { id: "king-of-tokyo", nom: "King of Tokyo", joueurs: [2, 6], age: 8, duree: 30, genres: ["ambiance", "strategie"], budget: 2, pitch: "Des monstres géants se battent à coups de dés pour régner sur Tokyo." },
  { id: "top-ten", nom: "Top Ten", joueurs: [4, 9], age: 14, duree: 30, genres: ["ambiance", "cooperatif"], budget: 2, pitch: "Répondre à des thèmes loufoques avec la bonne intensité pour aider le capitaine à classer." },
  { id: "petits-meurtres", nom: "Petits Meurtres et Faits Divers", joueurs: [4, 6], age: 14, duree: 45, genres: ["ambiance", "enquete"], budget: 2, pitch: "Un inspecteur, des suspects, et chacun doit glisser ses mots imposés dans son alibi." },
  { id: "black-stories", nom: "Black Stories", joueurs: [2, 15], age: 12, duree: 20, genres: ["enquete", "ambiance"], budget: 1, pitch: "Des énigmes macabres à résoudre en posant des questions fermées. Idéal en voyage." },
  { id: "molkky", nom: "Mölkky", joueurs: [2, 12], age: 6, duree: 30, genres: ["rapidite", "ambiance"], budget: 2, pitch: "Le jeu de quilles finlandais en bois, à emporter au jardin, à la plage ou au parc." },
  { id: "jenga", nom: "Jenga", joueurs: [1, 8], age: 6, duree: 15, genres: ["rapidite"], budget: 1, pitch: "Retirer un bloc, le reposer en haut, sans faire tomber la tour. Simple et toujours tendu." },
  { id: "halli-galli", nom: "Halli Galli", joueurs: [2, 6], age: 6, duree: 15, genres: ["rapidite"], budget: 1, pitch: "Taper la sonnette dès qu'il y a exactement cinq fruits identiques sur la table." },
  { id: "speed-cups", nom: "Speed Cups", joueurs: [2, 4], age: 6, duree: 15, genres: ["rapidite"], budget: 1, pitch: "Empiler ou aligner ses gobelets de couleur comme sur la carte, avant les autres." },
  { id: "bazar-bizarre", nom: "Bazar Bizarre", joueurs: [2, 8], age: 8, duree: 20, genres: ["rapidite", "reflexion"], budget: 1, pitch: "Attraper le bon objet en un éclair… ou celui qui n'apparaît pas du tout sur la carte." },
  { id: "7-wonders", nom: "7 Wonders", joueurs: [3, 7], age: 10, duree: 30, genres: ["strategie"], budget: 3, pitch: "Développer sa civilisation en trois âges, en jouant tous en même temps. Jusqu'à sept joueurs.", distinction: "Kennerspiel des Jahres 2011" },
  { id: "takenoko", nom: "Takenoko", joueurs: [2, 4], age: 8, duree: 45, genres: ["strategie"], budget: 3, pitch: "Cultiver des bambous pour nourrir le panda de l'empereur, très gourmand et très mignon." },
  { id: "small-world", nom: "Small World", joueurs: [2, 5], age: 8, duree: 80, genres: ["strategie"], budget: 3, pitch: "Des peuples fantastiques se disputent un monde trop petit pour tous. Plein d'humour." },
  { id: "century", nom: "Century : la Route des Épices", joueurs: [2, 5], age: 8, duree: 40, genres: ["strategie"], budget: 2, pitch: "Échanger des épices le long de la route de la soie pour honorer les plus beaux contrats." },
  { id: "charlatans", nom: "Les Charlatans de Belcastel", joueurs: [2, 4], age: 10, duree: 45, genres: ["strategie"], budget: 3, pitch: "Piocher des ingrédients pour sa potion sans la faire exploser : du stop ou encore très malin.", distinction: "Kennerspiel des Jahres 2018" },
  { id: "chateaux-bourgogne", nom: "Les Châteaux de Bourgogne", joueurs: [2, 4], age: 12, duree: 90, genres: ["strategie"], budget: 3, pitch: "Développer son domaine en Bourgogne : un grand classique pour les joueurs réguliers." },
  { id: "everdell", nom: "Everdell", joueurs: [1, 4], age: 13, duree: 80, genres: ["strategie"], budget: 3, pitch: "Bâtir une cité d'animaux de la forêt au fil des saisons. Un matériel superbe." },
  { id: "agricola", nom: "Agricola", joueurs: [1, 4], age: 12, duree: 120, genres: ["strategie"], budget: 3, pitch: "Faire prospérer sa ferme au XVIIe siècle sans laisser sa famille mourir de faim." },
  { id: "dune-imperium", nom: "Dune : Imperium", joueurs: [1, 4], age: 14, duree: 120, genres: ["strategie"], budget: 3, pitch: "Intrigues, épices et batailles sur Arrakis : pour les amateurs de stratégie poussée." },
  { id: "ark-nova", nom: "Ark Nova", joueurs: [1, 4], age: 14, duree: 150, genres: ["strategie"], budget: 3, pitch: "Concevoir un zoo moderne et soutenir la protection des espèces. Riche et exigeant." },
  { id: "monopoly", nom: "Monopoly", joueurs: [2, 6], age: 8, duree: 90, genres: ["strategie"], budget: 2, pitch: "Acheter les rues, bâtir des hôtels et ruiner ses adversaires : l'indémodable des fêtes." },
  { id: "catan-junior", nom: "Catan Junior", joueurs: [2, 4], age: 6, duree: 30, genres: ["strategie"], budget: 2, pitch: "La version enfant de Catan, avec des pirates : des règles simples pour débuter." },
  { id: "premier-voyage", nom: "Les Aventuriers du Rail : Mon premier voyage", joueurs: [2, 4], age: 6, duree: 20, genres: ["strategie"], budget: 2, pitch: "Le célèbre jeu de trains, adapté aux enfants dès 6 ans." },
  { id: "jaipur", nom: "Jaipur", joueurs: [2, 2], age: 12, duree: 30, genres: ["strategie"], budget: 2, pitch: "Commercer sur les marchés de Jaipur pour devenir le marchand du maharadjah. À deux." },
  { id: "lost-cities", nom: "Lost Cities", joueurs: [2, 2], age: 10, duree: 30, genres: ["strategie"], budget: 2, pitch: "Monter des expéditions vers des cités perdues, sans trop s'engager. Un duel classique." },
  { id: "schotten-totten", nom: "Schotten Totten", joueurs: [2, 2], age: 8, duree: 20, genres: ["strategie"], budget: 1, pitch: "Revendiquer les bornes de la frontière avec les meilleures combinaisons. Petit prix, grand duel." },
  { id: "the-crew", nom: "The Crew", joueurs: [2, 5], age: 10, duree: 20, genres: ["cooperatif"], budget: 1, pitch: "Un jeu de plis coopératif en 50 missions vers la neuvième planète, sans parler.", distinction: "Kennerspiel des Jahres 2020" },
  { id: "ile-interdite", nom: "L'Île interdite", joueurs: [2, 4], age: 10, duree: 30, genres: ["cooperatif"], budget: 2, pitch: "Récupérer quatre trésors avant que l'île ne sombre : la meilleure entrée dans les jeux coopératifs." },
  { id: "spirit-island", nom: "Spirit Island", joueurs: [1, 4], age: 13, duree: 120, genres: ["cooperatif", "strategie"], budget: 3, pitch: "Incarner les esprits d'une île pour repousser les colons : un coopératif ambitieux." },
  { id: "andor", nom: "Les Légendes d'Andor", joueurs: [2, 4], age: 10, duree: 90, genres: ["cooperatif"], budget: 3, pitch: "Une aventure en équipe dans un royaume menacé, scénario après scénario." },
  { id: "codenames-duo", nom: "Codenames Duo", joueurs: [2, 4], age: 11, duree: 15, genres: ["cooperatif", "mots"], budget: 1, pitch: "La version coopérative de Codenames, pensée pour jouer à deux." },
  { id: "chasse-aux-monstres", nom: "La Chasse aux monstres", joueurs: [1, 4], age: 4, duree: 10, genres: ["cooperatif"], budget: 1, pitch: "Chasser les monstres de sous le lit avec son pyjama magique. Parfait pour rassurer les petits." },
  { id: "mon-premier-verger", nom: "Mon premier verger (HABA)", joueurs: [1, 4], age: 2, duree: 10, genres: ["cooperatif"], budget: 2, pitch: "Le Verger pour les tout-petits, dès 2 ans : de gros fruits en bois et un corbeau à battre." },
  { id: "mysterium-kids", nom: "Mysterium Kids", joueurs: [2, 6], age: 6, duree: 20, genres: ["cooperatif", "enquete"], budget: 2, pitch: "Un petit fantôme fait des bruits pour aider les enfants à retrouver le trésor." },
  { id: "micro-macro", nom: "MicroMacro : Crime City", joueurs: [1, 4], age: 12, duree: 30, genres: ["enquete", "cooperatif"], budget: 2, pitch: "Une immense carte dessinée et une loupe : retrouver les coupables dans la foule.", distinction: "Spiel des Jahres 2021" },
  { id: "chronicles-of-crime", nom: "Chronicles of Crime", joueurs: [1, 4], age: 12, duree: 90, genres: ["enquete", "cooperatif"], budget: 3, pitch: "Une enquête menée avec une appli : interroger, scanner les indices, reconstituer le crime." },
  { id: "exit", nom: "EXIT : le jeu", joueurs: [1, 4], age: 12, duree: 60, genres: ["enquete", "cooperatif"], budget: 1, pitch: "Un escape game en boîte, à résoudre une seule fois : on plie, on découpe, on cherche.", distinction: "Kennerspiel des Jahres 2017" },
  { id: "deckscape", nom: "Deckscape", joueurs: [1, 6], age: 12, duree: 60, genres: ["enquete", "cooperatif"], budget: 1, pitch: "Un escape game de poche en cartes, avec des énigmes variées et un petit prix." },
  { id: "scotland-yard", nom: "Scotland Yard", joueurs: [3, 6], age: 8, duree: 45, genres: ["enquete"], budget: 2, pitch: "Les détectives traquent Mister X dans Londres, qui ne se montre que de temps en temps." },
  { id: "sagrada", nom: "Sagrada", joueurs: [1, 4], age: 13, duree: 40, genres: ["reflexion"], budget: 3, pitch: "Composer un vitrail avec des dés colorés, en respectant ses contraintes. Magnifique." },
  { id: "santorini", nom: "Santorini", joueurs: [2, 4], age: 8, duree: 20, genres: ["reflexion"], budget: 2, pitch: "Bâtir et grimper sur les toits de Santorin : des règles en deux minutes, une vraie profondeur." },
  { id: "quoridor", nom: "Quoridor", joueurs: [2, 4], age: 8, duree: 15, genres: ["reflexion"], budget: 2, pitch: "Atteindre l'autre bord du plateau en plaçant des murs pour bloquer l'adversaire." },
  { id: "hive", nom: "Hive", joueurs: [2, 2], age: 9, duree: 20, genres: ["reflexion"], budget: 2, pitch: "Des échecs sans plateau avec des insectes : encercler la reine adverse." },
  { id: "echecs", nom: "Jeu d'échecs", joueurs: [2, 2], age: 6, duree: 30, genres: ["reflexion"], budget: 1, pitch: "Le jeu de réflexion par excellence, pour progresser toute une vie." },
  { id: "mastermind", nom: "Mastermind", joueurs: [2, 2], age: 8, duree: 20, genres: ["reflexion"], budget: 1, pitch: "Percer le code secret de couleurs en un minimum d'essais." },
  { id: "blokus", nom: "Blokus", joueurs: [2, 4], age: 7, duree: 20, genres: ["reflexion"], budget: 2, pitch: "Placer toutes ses pièces en ne touchant les siennes que par les coins. Très visuel." },
  { id: "qwirkle", nom: "Qwirkle", joueurs: [2, 4], age: 6, duree: 45, genres: ["reflexion"], budget: 2, pitch: "Aligner des tuiles par couleur ou par forme : un Scrabble des formes, pour toute la famille." },
  { id: "quarto", nom: "Quarto", joueurs: [2, 2], age: 8, duree: 15, genres: ["reflexion"], budget: 2, pitch: "Aligner quatre pièces avec un point commun… mais c'est l'adversaire qui choisit la vôtre." },
  { id: "labyrinthe", nom: "Labyrinthe (Ravensburger)", joueurs: [2, 4], age: 7, duree: 30, genres: ["reflexion"], budget: 2, pitch: "Faire coulisser les couloirs du labyrinthe pour atteindre ses trésors." },
  { id: "dragomino", nom: "Dragomino", joueurs: [2, 4], age: 5, duree: 15, genres: ["reflexion"], budget: 2, pitch: "Le petit frère de Kingdomino : des dominos pour découvrir des bébés dragons.", distinction: "Kinderspiel des Jahres 2021" },
  { id: "gobblet-gobblers", nom: "Gobblet Gobblers", joueurs: [2, 2], age: 5, duree: 10, genres: ["reflexion"], budget: 1, pitch: "Un morpion où les gros pions mangent les petits. Indispensable pour les petits stratèges." },
  { id: "puissance-4", nom: "Puissance 4", joueurs: [2, 2], age: 6, duree: 10, genres: ["reflexion"], budget: 1, pitch: "Aligner quatre jetons avant l'adversaire : un classique qui ne vieillit pas." },
  { id: "rush-hour", nom: "Rush Hour", joueurs: [1, 1], age: 8, duree: 15, genres: ["reflexion"], budget: 2, pitch: "Sortir la voiture rouge des embouteillages : 40 casse-têtes de plus en plus durs, en solo." },
  { id: "chaperon-rouge", nom: "Le Petit Chaperon Rouge (SmartGames)", joueurs: [1, 1], age: 4, duree: 10, genres: ["reflexion"], budget: 2, pitch: "Un casse-tête en solo pour les petits : tracer le chemin vers la maison de Mère-Grand." },
  { id: "qui-est-ce", nom: "Qui est-ce ?", joueurs: [2, 2], age: 6, duree: 15, genres: ["reflexion"], budget: 1, pitch: "Trouver le personnage de l'autre en posant les bonnes questions." },
  { id: "pyramide-animaux", nom: "Pyramide d'animaux (HABA)", joueurs: [2, 4], age: 4, duree: 15, genres: ["rapidite"], budget: 1, pitch: "Empiler des animaux en bois sans faire tout tomber. Une adresse folle, dès 4 ans." },
  { id: "croque-carotte", nom: "Croque Carotte", joueurs: [2, 4], age: 4, duree: 20, genres: ["ambiance"], budget: 2, pitch: "Faire avancer ses lapins vers la carotte, en évitant les trous qui s'ouvrent au hasard." },
  { id: "scrabble", nom: "Scrabble", joueurs: [2, 4], age: 10, duree: 90, genres: ["mots"], budget: 2, pitch: "Le jeu de lettres de référence, pour les amoureux des mots compte triple." },
  { id: "boggle", nom: "Boggle", joueurs: [1, 8], age: 8, duree: 15, genres: ["mots", "rapidite"], budget: 1, pitch: "Trouver un maximum de mots dans une grille de lettres en trois minutes." },
  { id: "tic-tac-boum", nom: "Tic Tac Boum", joueurs: [2, 12], age: 12, duree: 20, genres: ["mots", "ambiance"], budget: 2, pitch: "Trouver un mot avec la bonne syllabe avant que la bombe n'explose entre vos mains." },
  { id: "timeline", nom: "Timeline", joueurs: [2, 8], age: 8, duree: 15, genres: ["mots"], budget: 1, pitch: "Placer des inventions ou des événements au bon endroit dans la frise du temps." },
  { id: "trivial-pursuit", nom: "Trivial Pursuit", joueurs: [2, 6], age: 16, duree: 60, genres: ["mots"], budget: 3, pitch: "Le jeu de culture générale par excellence : six camemberts à remplir." },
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
/**
 * @param bienNotes les jeux notés 4 étoiles ou plus sur Amazon (voir jeux-amazon.ts).
 */
export function recommander(r: Reponses, catalogue: readonly Jeu[] = JEUX, max = 6, bienNotes: ReadonlySet<string> = new Set()): Suggestion[] {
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
    // À critères égaux, les jeux primés et bien notés par les clients passent devant.
    if (j.distinction) score += 1;
    if (bienNotes.has(j.id)) score += 1;
    return { jeu: j, score };
  });
  return notes.sort((a, b) => b.score - a.score || a.jeu.nom.localeCompare(b.jeu.nom, "fr")).slice(0, max);
}

export const lienRecherche = (j: Jeu) => `https://www.amazon.fr/s?k=${encodeURIComponent(`${j.nom} jeu de société`)}`;

export const budgetTexte = (b: Jeu["budget"]) => (b === 1 ? "moins de 20 €" : b === 2 ? "20 à 40 €" : "plus de 40 €");
export const joueursTexte = (j: Jeu) => (j.joueurs[0] === j.joueurs[1] ? `${j.joueurs[0]} joueurs` : `${j.joueurs[0]} à ${j.joueurs[1]} joueurs`);
