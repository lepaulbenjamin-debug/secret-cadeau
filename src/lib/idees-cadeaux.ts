/**
 * Le conseiller d'idées cadeaux : un petit catalogue d'idées GÉNÉRIQUES (pas des
 * produits précis), matérielles ou non, et une recommandation en trois questions.
 * Les idées matérielles mènent à une recherche Amazon (identifiant posé à l'affichage).
 */
export type Profil = "femme" | "homme" | "ado" | "enfant" | "collegue" | "couple" | "aine";
export type Interet = "cuisine" | "lecture" | "sport" | "maison" | "bienetre" | "tech" | "jeux" | "voyage" | "creatif" | "jardin" | "musique" | "experience";

export const PROFILS: Record<Profil, string> = {
  femme: "Une femme",
  homme: "Un homme",
  ado: "Un ado",
  enfant: "Un enfant",
  collegue: "Un·e collègue",
  couple: "Un couple",
  aine: "Un grand-parent",
};
export const INTERETS: Record<Interet, string> = {
  cuisine: "Cuisine et gourmandise",
  lecture: "Lecture",
  sport: "Sport et plein air",
  maison: "Maison et déco",
  bienetre: "Bien-être",
  tech: "High-tech",
  jeux: "Jeux",
  voyage: "Voyage",
  creatif: "Loisirs créatifs",
  jardin: "Jardin et plantes",
  musique: "Musique",
  experience: "Expériences, sans objet",
};

export type Idee = {
  id: string;
  nom: string;
  pitch: string;
  /** Profils visés ; vide = tout le monde. */
  pour: Profil[];
  interets: Interet[];
  budget: 1 | 2 | 3;
  /** Mots-clés de recherche (idée matérielle) ; absent = cadeau non matériel. */
  recherche?: string;
  /** Cadeau « bon pour » : propose le bon à imprimer. */
  bon?: string;
};

const ADULTES: Profil[] = ["femme", "homme", "collegue", "couple", "aine"];
const i = (id: string, nom: string, pitch: string, pour: Profil[], interets: Interet[], budget: 1 | 2 | 3, recherche?: string, bon?: string): Idee => ({ id, nom, pitch, pour, interets, budget, recherche, bon });

export const IDEES: Idee[] = [
  // Cuisine et gourmandise
  i("coffret-the", "Un coffret de thés ou de cafés", "Une sélection à déguster : le cadeau gourmand qui ne s'entasse pas.", ADULTES, ["cuisine"], 1, "coffret thé dégustation"),
  i("chocolats", "Des chocolats d'artisan", "Un ballotin d'un bon chocolatier, à partager… ou pas.", [], ["cuisine"], 1, "coffret chocolats artisanaux"),
  i("livre-cuisine", "Un beau livre de cuisine", "Sur une cuisine qu'il ou elle aime : italienne, végétarienne, pâtisserie…", ADULTES, ["cuisine", "lecture"], 2, "livre de cuisine"),
  i("epices", "Un coffret d'épices du monde", "De quoi voyager depuis la cuisine, avec quelques recettes.", ADULTES, ["cuisine", "voyage"], 1, "coffret épices du monde"),
  i("cours-cuisine", "Un cours de cuisine", "Un atelier pâtisserie, sushis ou cuisine du monde, à vivre à deux.", ADULTES, ["cuisine", "experience"], 3, undefined, "un cours de cuisine"),
  i("machine-pates", "Une machine à pâtes", "Pour les amoureux de pâtes fraîches du dimanche.", ["femme", "homme", "couple"], ["cuisine"], 3, "machine à pâtes manuelle"),
  // Lecture
  i("roman", "Le roman dont tout le monde parle", "Un prix littéraire récent ou le dernier tome de sa série.", ADULTES, ["lecture"], 1, "roman prix littéraire"),
  i("bd", "Une belle bande dessinée", "Un roman graphique ou une intégrale : un cadeau qu'on garde.", ["femme", "homme", "ado", "collegue"], ["lecture"], 2, "roman graphique"),
  i("liseuse", "Une liseuse", "Des centaines de livres dans le sac : idéal pour les grands lecteurs.", ADULTES, ["lecture", "tech", "voyage"], 3, "liseuse"),
  i("abonnement-magazine", "Un abonnement à un magazine", "Un plaisir qui revient chaque mois dans la boîte aux lettres.", [], ["lecture", "experience"], 2, undefined, "un abonnement à ton magazine préféré"),
  i("lampe-lecture", "Une lampe de lecture", "À pince ou de chevet, pour lire sans réveiller la maison.", ADULTES, ["lecture", "maison"], 1, "lampe de lecture rechargeable"),
  i("livre-enfant", "Un bel album illustré", "Une histoire du soir à relire cent fois.", ["enfant"], ["lecture"], 1, "album jeunesse illustré"),
  // Sport et plein air
  i("gourde", "Une gourde isotherme", "Pour le sport, le bureau ou la randonnée : utile tous les jours.", [], ["sport", "voyage"], 1, "gourde isotherme inox"),
  i("sac-rando", "Un petit sac à dos de randonnée", "Léger et confortable, pour les sorties à la journée.", ["femme", "homme", "ado", "couple"], ["sport", "voyage"], 2, "sac à dos randonnée 20L"),
  i("tapis-yoga", "Un tapis de yoga", "Épais et antidérapant, pour le yoga ou le sport à la maison.", ["femme", "homme", "ado"], ["sport", "bienetre"], 2, "tapis de yoga antidérapant"),
  i("montre-sport", "Une montre de sport", "Pour suivre ses sorties course, vélo ou natation.", ["femme", "homme", "ado"], ["sport", "tech"], 3, "montre sport GPS"),
  i("sortie-sport", "Une sortie sportive à vivre", "Escalade, accrobranche, paddle, karting : un souvenir plutôt qu'un objet.", ["femme", "homme", "ado", "couple", "enfant"], ["sport", "experience"], 2, undefined, "une sortie accrobranche ensemble"),
  // Maison et déco
  i("bougie", "Une bougie parfumée", "Une valeur sûre, dans un joli pot à réutiliser.", ["femme", "homme", "collegue", "couple", "aine"], ["maison", "bienetre"], 1, "bougie parfumée cire végétale"),
  i("plaid", "Un plaid tout doux", "Pour les soirées canapé de l'hiver.", ADULTES, ["maison", "bienetre"], 2, "plaid polaire doux"),
  i("cadre-photo", "Un cadre avec une photo de vous", "Simple, personnel, et toujours touchant.", [], ["maison"], 1, "cadre photo bois"),
  i("affiche", "Une affiche ou une carte à gratter", "Une carte du monde à gratter, une affiche de sa ville…", ["femme", "homme", "ado", "couple"], ["maison", "voyage"], 2, "carte du monde à gratter"),
  i("mug", "Un mug ou une tasse isotherme", "Le classique du bureau, en version qui garde le café chaud.", ["collegue", "femme", "homme"], ["maison", "cuisine"], 1, "mug isotherme"),
  // Bien-être
  i("coffret-bain", "Un coffret de soins", "Savons, sels de bain, crème : un moment pour soi.", ["femme", "homme", "aine", "collegue"], ["bienetre"], 1, "coffret bain soins naturels"),
  i("massage", "Un massage ou un soin", "Une heure de détente offerte dans un institut ou un spa.", ADULTES, ["bienetre", "experience"], 3, undefined, "un massage d'une heure"),
  i("bouillotte", "Une bouillotte ou un coussin chauffant", "Le petit confort qui change les soirées d'hiver.", ["femme", "homme", "aine", "ado"], ["bienetre", "maison"], 1, "bouillotte graines de lin"),
  i("diffuseur", "Un diffuseur d'huiles essentielles", "Une ambiance apaisante à la maison.", ["femme", "homme", "couple"], ["bienetre", "maison"], 2, "diffuseur huiles essentielles"),
  // High-tech
  i("ecouteurs", "Des écouteurs sans fil", "Pour la musique, les podcasts et les appels.", ["femme", "homme", "ado", "collegue"], ["tech", "musique"], 2, "écouteurs sans fil bluetooth"),
  i("batterie", "Une batterie externe", "Le cadeau utile de ceux dont le téléphone est toujours à 5 %.", [], ["tech", "voyage"], 1, "batterie externe compacte"),
  i("enceinte", "Une enceinte Bluetooth", "Compacte et étanche, pour la cuisine comme pour la plage.", ["femme", "homme", "ado", "couple"], ["tech", "musique"], 2, "enceinte bluetooth étanche"),
  i("cadre-numerique", "Un cadre photo numérique", "Toute la famille y envoie ses photos : parfait pour des grands-parents.", ["aine", "couple"], ["tech", "maison"], 3, "cadre photo numérique wifi"),
  i("support-telephone", "Un chargeur sans fil ou un support de bureau", "Petit budget, utile tous les jours.", ["collegue", "femme", "homme", "ado"], ["tech"], 1, "chargeur sans fil support téléphone"),
  // Jeux
  i("jeu-societe", "Un jeu de société", "Notre conseiller en propose plus de 100, selon l'âge et le nombre de joueurs.", [], ["jeux"], 2, "jeu de société famille"),
  i("puzzle", "Un beau puzzle", "1 000 pièces pour les soirées d'hiver, ou un puzzle en bois.", ["femme", "homme", "aine", "couple", "ado"], ["jeux", "maison"], 1, "puzzle 1000 pièces"),
  i("lego", "Une boîte de construction", "Pour les enfants… et les adultes restés enfants.", ["enfant", "ado", "homme", "femme"], ["jeux", "creatif"], 2, "jeu de construction briques"),
  i("escape-game", "Une partie d'escape game", "Une heure d'énigmes en équipe : fous rires garantis.", ["ado", "femme", "homme", "couple", "collegue"], ["jeux", "experience"], 2, undefined, "une partie d'escape game"),
  // Voyage
  i("guide-voyage", "Un guide ou un beau livre de voyage", "Pour préparer le prochain départ, ou en rêver.", ADULTES, ["voyage", "lecture"], 2, "guide de voyage"),
  i("trousse", "Une trousse de toilette de voyage", "Bien pensée, elle sert pendant des années.", ["femme", "homme", "ado"], ["voyage"], 1, "trousse de toilette voyage"),
  i("week-end", "Une nuit ou un week-end ailleurs", "Une escapade à deux : le cadeau à plusieurs par excellence.", ["couple", "femme", "homme", "aine"], ["voyage", "experience"], 3, undefined, "un week-end en amoureux"),
  // Loisirs créatifs
  i("kit-creatif", "Un kit créatif", "Broderie, poterie, aquarelle, linogravure : tout est dans la boîte.", ["femme", "homme", "ado", "enfant"], ["creatif"], 2, "kit créatif adulte"),
  i("carnet", "Un beau carnet et un stylo", "Pour dessiner, écrire ou s'organiser.", [], ["creatif", "lecture"], 1, "carnet de notes rigide"),
  i("atelier", "Un atelier créatif", "Poterie, couture, bougies, cocktails : deux heures pour apprendre.", ADULTES, ["creatif", "experience"], 3, undefined, "un atelier poterie"),
  i("crayons", "Un coffret de feutres ou de crayons", "De belles couleurs pour les artistes en herbe.", ["enfant", "ado"], ["creatif"], 1, "coffret crayons de couleur"),
  // Jardin et plantes
  i("plante", "Une plante d'intérieur", "Facile à vivre, dans un joli cache-pot.", ADULTES, ["jardin", "maison"], 1, "plante d'intérieur facile"),
  i("kit-jardin", "Un kit de culture", "Aromatiques, champignons ou potager de balcon à faire pousser.", ["femme", "homme", "couple", "enfant", "aine"], ["jardin", "cuisine"], 1, "kit culture aromatiques"),
  i("outils-jardin", "De beaux outils de jardin", "Sécateur, plantoir, gants : pour les mains vertes.", ["femme", "homme", "aine"], ["jardin"], 2, "coffret outils de jardin"),
  // Musique
  i("vinyle", "Un vinyle de son artiste préféré", "Un bel objet, même pour ceux qui écoutent en streaming.", ["femme", "homme", "ado"], ["musique"], 2, "vinyle album"),
  i("concert", "Une place de concert ou de spectacle", "Un souvenir à vivre ensemble.", ["femme", "homme", "ado", "couple"], ["musique", "experience"], 3, undefined, "une place de concert"),
  i("instrument", "Un petit instrument", "Ukulélé, kalimba, harmonica : pour s'y mettre sans se ruiner.", ["ado", "enfant", "femme", "homme"], ["musique", "creatif"], 2, "ukulélé débutant"),
  // Non matériel, pour tous
  i("bon-diner", "Un « bon pour » un dîner maison", "Vous cuisinez, vous servez, vous faites la vaisselle.", [], ["experience", "cuisine"], 1, undefined, "un dîner préparé par mes soins"),
  i("bon-babysitting", "Un « bon pour » une soirée de baby-sitting", "Le cadeau rêvé des jeunes parents.", ["couple", "femme", "homme"], ["experience"], 1, undefined, "une soirée de baby-sitting"),
  i("bon-coup-de-main", "Un « bon pour » un coup de main", "Bricolage, jardin, déménagement : votre temps est un cadeau.", ["aine", "couple", "femme", "homme"], ["experience", "maison"], 1, undefined, "un après-midi de bricolage"),
  i("don", "Un don à une association", "À son nom, pour une cause qui lui tient à cœur.", ADULTES, ["experience"], 2, undefined, "un don à ton association préférée"),
  i("sortie-enfant", "Une journée rien que tous les deux", "Zoo, cinéma, piscine : du temps ensemble, le plus beau cadeau pour un enfant.", ["enfant", "ado"], ["experience"], 2, undefined, "une journée rien que nous deux"),
];

export type ReponsesIdees = { pour?: Profil; interet?: Interet | "tout"; budget?: 1 | 2 | 3 | "tout" };

/** Les idées qui conviennent, de la plus à la moins adaptée. Le profil est une condition. */
export function proposer(r: ReponsesIdees, catalogue: readonly Idee[] = IDEES): { idee: Idee; score: number }[] {
  return catalogue
    .filter((x) => !r.pour || x.pour.length === 0 || x.pour.includes(r.pour))
    .map((x, n) => {
      let score = 0;
      if (r.interet && r.interet !== "tout") score += x.interets.includes(r.interet) ? (x.interets[0] === r.interet ? 5 : 3) : -3;
      if (r.budget && r.budget !== "tout") score += x.budget <= r.budget ? 2 : -3;
      // À profil précis, les idées pensées pour lui passent devant les idées « pour tous ».
      if (r.pour && x.pour.includes(r.pour)) score += 1;
      return { idee: x, score, n };
    })
    .sort((a, b) => b.score - a.score || a.n - b.n)
    .map(({ idee, score }) => ({ idee, score }));
}

export const rechercheAmazon = (x: Idee) => (x.recherche ? `https://www.amazon.fr/s?k=${encodeURIComponent(x.recherche)}` : null);
export const lienBon = (x: Idee) => (x.bon ? `/bon-pour?bon=${encodeURIComponent(x.bon)}` : null);
