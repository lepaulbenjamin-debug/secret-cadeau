/**
 * Titre, image et prix d'un produit Amazon par son API OFFICIELLE (Creators API,
 * qui remplace PA-API 5), la seule voie permise par le contrat Partenaires :
 * jamais la page produit elle-même.
 *
 * Variables (Partenaires → Outils → Creators API → identifiants) :
 *   AMAZON_CREATORS_ID, AMAZON_CREATORS_SECRET, et AMAZON_CREATORS_VERSION
 *   (« 3.2 » pour l'Europe, par défaut). Il faut aussi l'identifiant de la
 *   boutique (AMAZON_TAG_FR…) : l'API l'exige.
 * Sans elles, ou si Amazon refuse (compte pas encore éligible, quota), on
 * retombe sur le titre écrit dans l'adresse.
 */
import { asinDe, boutiqueAmazon, identifiant } from "./affiliation";

export type InfosAmazon = { titre: string; image: string; prix: number | null };

type Env = Record<string, string | undefined>;

/**
 * Deux générations d'identifiants : 3.x (serveur de connexion Amazon, JSON) et
 * 2.x (les premiers, via Cognito, formulaire, et « Version » dans l'en-tête).
 * La version est affichée à la création des identifiants.
 */
const JETON_V3: Record<string, string> = {
  "3.1": "https://api.amazon.com/auth/o2/token",
  "3.2": "https://api.amazon.co.uk/auth/o2/token",
  "3.3": "https://api.amazon.co.jp/auth/o2/token",
};
const JETON_V2: Record<string, string> = {
  "2.1": "https://creatorsapi.auth.us-east-1.amazoncognito.com/oauth2/token",
  "2.2": "https://creatorsapi.auth.eu-south-2.amazoncognito.com/oauth2/token",
  "2.3": "https://creatorsapi.auth.us-west-2.amazoncognito.com/oauth2/token",
};

const nettoyer = (v: string | undefined) => (v ?? "").trim().replace(/^v/i, "");
export const versionAmazon = (env: Env) => nettoyer(env.AMAZON_CREATORS_VERSION) || "3.2";

let jeton: { valeur: string; expire: number; version: string } | null = null;

/** Journal sans secret : l'étape qui a échoué et la réponse d'Amazon. */
const journal = (...m: unknown[]) => console.log("Amazon Creators API :", ...m);

async function jetonAcces(env: Env, fetcher: typeof fetch): Promise<string | null> {
  const version = versionAmazon(env);
  if (jeton && jeton.expire > Date.now() && jeton.version === version) return jeton.valeur;
  const id = (env.AMAZON_CREATORS_ID ?? "").trim();
  const secret = (env.AMAZON_CREATORS_SECRET ?? "").trim();
  const v2 = version.startsWith("2");
  const adresse = v2 ? JETON_V2[version] : JETON_V3[version];
  if (!adresse) {
    journal(`version « ${version} » inconnue (attendu 3.1, 3.2, 3.3, 2.1, 2.2 ou 2.3)`);
    return null;
  }
  const r = await fetcher(adresse, {
    method: "POST",
    headers: { "content-type": v2 ? "application/x-www-form-urlencoded" : "application/json" },
    signal: AbortSignal.timeout(6000),
    body: v2
      ? new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret, scope: "creatorsapi/default" }).toString()
      : JSON.stringify({ grant_type: "client_credentials", client_id: id, client_secret: secret, scope: "creatorsapi::default" }),
  });
  if (!r.ok) {
    journal(`jeton refusé (version ${version}) :`, r.status, (await r.text().catch(() => "")).slice(0, 200));
    return null;
  }
  const d = (await r.json()) as { access_token?: string; expires_in?: number };
  if (!d.access_token) {
    journal("jeton absent de la réponse");
    return null;
  }
  // Une heure de validité : on le garde, avec une marge.
  jeton = { valeur: d.access_token, expire: Date.now() + Math.max(60, (d.expires_in ?? 3600) - 120) * 1000, version };
  return jeton.valeur;
}

export const amazonApiConfiguree = (env: Env = process.env) => Boolean(env.AMAZON_CREATORS_ID?.trim() && env.AMAZON_CREATORS_SECRET?.trim());

type Noeud = Record<string, unknown>;
const en = (o: unknown, ...chemin: string[]): unknown =>
  chemin.reduce<unknown>((v, k) => (v && typeof v === "object" ? (v as Noeud)[k] : undefined), o);

/** Un montant : nombre, ou texte « 29,99 € » / « 29.99 » / « EUR 29.99 ». */
function montant(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : null;
  if (typeof v !== "string") return null;
  const t = v.replace(/[^\d,.]/g, "");
  const m = t.match(/^(.*?)[,.](\d{1,2})$/);
  const n = m ? Number(`${m[1].replace(/[,.]/g, "") || "0"}.${m[2]}`) : Number(t.replace(/[,.]/g, ""));
  return Number.isFinite(n) && n > 0 && n < 1_000_000 ? n : null;
}

/**
 * Le prix dans `offersV2`. La documentation ne détaille pas sa forme : on
 * essaie les chemins connus (price.money.amount, price.amount, displayAmount),
 * puis le premier « amount » trouvé dans la première offre.
 */
export function prixDe(offres: unknown): number | null {
  const listes = en(offres, "listings") ?? en(offres, "Listings");
  const premiere = Array.isArray(listes) ? listes[0] : null;
  if (!premiere) return null;
  for (const chemin of [
    ["price", "money", "amount"],
    ["price", "amount"],
    ["price", "money", "displayAmount"],
    ["price", "displayAmount"],
    ["Price", "Amount"],
    ["Price", "DisplayAmount"],
  ]) {
    const v = montant(en(premiere, ...chemin));
    if (v != null) return v;
  }
  // Dernier recours : le premier champ « amount » (sans tenir compte de la casse) dans l'offre.
  const pile: unknown[] = [premiere];
  while (pile.length) {
    const o = pile.shift();
    if (!o || typeof o !== "object") continue;
    for (const [k, v] of Object.entries(o as Noeud)) {
      if (/^amount$/i.test(k) && montant(v) != null) return montant(v);
      if (v && typeof v === "object") pile.push(v);
    }
  }
  return null;
}

/** Lit la réponse de getItems (les deux orthographes vues dans la documentation). */
export function lireArticle(d: unknown): InfosAmazon | null {
  const resultat = en(d, "itemsResult") ?? en(d, "itemResults") ?? en(d, "ItemsResult");
  const items = en(resultat, "items") ?? en(resultat, "Items");
  const item = Array.isArray(items) ? (items[0] as Noeud) : null;
  if (!item) return null;
  const titre = String(en(item, "itemInfo", "title", "displayValue") ?? "").trim();
  const image = String(
    en(item, "images", "primary", "large", "url") ?? en(item, "images", "primary", "medium", "url") ?? en(item, "images", "primary", "small", "url") ?? "",
  );
  const prix = prixDe(en(item, "offersV2") ?? en(item, "OffersV2") ?? en(item, "offers"));
  if (!titre) return null;
  return { titre: titre.slice(0, 120), image: image.startsWith("https://") ? image : "", prix };
}

export async function infosAmazon(lien: string, env: Env = process.env, fetcher: typeof fetch = fetch): Promise<InfosAmazon | null> {
  if (!amazonApiConfiguree(env)) return null;
  const boutique = boutiqueAmazon(lien);
  const asin = asinDe(lien);
  const tag = boutique && identifiant(boutique, env);
  if (!boutique || !asin || !tag) {
    journal(!asin ? "pas d'ASIN dans le lien" : `pas d'identifiant Partenaires pour amazon.${boutique}`);
    return null;
  }
  try {
    const acces = await jetonAcces(env, fetcher);
    if (!acces) return null;
    const version = versionAmazon(env);
    const marche = `www.amazon.${boutique}`;
    const r = await fetcher("https://creatorsapi.amazon/catalog/v1/getItems", {
      method: "POST",
      headers: {
        authorization: version.startsWith("2") ? `Bearer ${acces}, Version ${version}` : `Bearer ${acces}`,
        "content-type": "application/json",
        "x-marketplace": marche,
      },
      signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        itemIds: [asin],
        itemIdType: "ASIN",
        marketplace: marche,
        partnerTag: tag,
        resources: ["itemInfo.title", "images.primary.large", "offersV2.listings.price"],
      }),
    });
    if (r.status === 401) jeton = null;
    if (!r.ok) {
      journal(`getItems ${asin} refusé :`, r.status, (await r.text().catch(() => "")).slice(0, 300));
      return null;
    }
    const d = await r.json();
    const article = lireArticle(d);
    if (!article) journal(`getItems ${asin} : réponse sans titre lisible`, JSON.stringify(d).slice(0, 300));
    // Diagnostic : où est (ou n'est pas) le prix dans la réponse.
    else if (article.prix == null) {
      const item = (en(en(d, "itemsResult") ?? en(d, "itemResults"), "items") as unknown[] | undefined)?.[0];
      journal(`getItems ${asin} : prix absent`, JSON.stringify(en(item, "offersV2") ?? Object.keys((item as Noeud) ?? {})).slice(0, 400));
    }
    return article;
  } catch (e) {
    journal("erreur réseau :", (e as Error).message);
    return null;
  }
}

/** Chaque article d'une réponse getItems, par ASIN. */
export function lireArticles(d: unknown): Map<string, InfosAmazon> {
  const resultat = en(d, "itemsResult") ?? en(d, "itemResults") ?? en(d, "ItemsResult");
  const items = en(resultat, "items") ?? en(resultat, "Items");
  const sortie = new Map<string, InfosAmazon>();
  if (!Array.isArray(items)) return sortie;
  for (const item of items) {
    const asin = String(en(item, "asin") ?? en(item, "ASIN") ?? "").toUpperCase();
    const a = lireArticle({ itemsResult: { items: [item] } });
    if (asin && a) sortie.set(asin, a);
  }
  return sortie;
}

/**
 * Jusqu'à 10 ASIN d'une même boutique en un seul appel (limite de getItems).
 * Sert à compléter les idées déjà enregistrées (voir images-amazon.ts).
 */
export async function infosAmazonLot(
  boutique: string,
  asins: string[],
  env: Env = process.env,
  fetcher: typeof fetch = fetch,
): Promise<Map<string, InfosAmazon> | null> {
  const tag = identifiant(boutique, env);
  if (!amazonApiConfiguree(env) || !tag || !asins.length) return null;
  try {
    const acces = await jetonAcces(env, fetcher);
    if (!acces) return null;
    const version = versionAmazon(env);
    const marche = `www.amazon.${boutique}`;
    const r = await fetcher("https://creatorsapi.amazon/catalog/v1/getItems", {
      method: "POST",
      headers: {
        authorization: version.startsWith("2") ? `Bearer ${acces}, Version ${version}` : `Bearer ${acces}`,
        "content-type": "application/json",
        "x-marketplace": marche,
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        itemIds: asins.slice(0, 10),
        itemIdType: "ASIN",
        marketplace: marche,
        partnerTag: tag,
        resources: ["itemInfo.title", "images.primary.large"],
      }),
    });
    if (r.status === 401) jeton = null;
    if (!r.ok) {
      journal(`getItems (lot de ${asins.length}) refusé :`, r.status, (await r.text().catch(() => "")).slice(0, 300));
      return null;
    }
    return lireArticles(await r.json());
  } catch (e) {
    journal("erreur réseau :", (e as Error).message);
    return null;
  }
}

export type ResultatRecherche = { asin: string; titre: string; image: string };

/**
 * SearchItems : chercher des produits par mots-clés (rayon « Jeux et Jouets »
 * pour les jeux de société). `minNote` (1 à 4) ne garde que les produits notés
 * au moins autant d'étoiles par les clients : l'API ne donne pas la note
 * elle-même. `null` si l'API refuse ou n'est pas configurée.
 */
export async function rechercherAmazon(
  motsCles: string,
  o: { boutique?: string; rayon?: string; nombre?: number; minNote?: number } = {},
  env: Env = process.env,
  fetcher: typeof fetch = fetch,
): Promise<ResultatRecherche[] | null> {
  const boutique = o.boutique ?? "fr";
  const tag = identifiant(boutique, env);
  if (!amazonApiConfiguree(env) || !tag) return null;
  try {
    const acces = await jetonAcces(env, fetcher);
    if (!acces) return null;
    const version = versionAmazon(env);
    const marche = `www.amazon.${boutique}`;
    const r = await fetcher("https://creatorsapi.amazon/catalog/v1/searchItems", {
      method: "POST",
      headers: {
        authorization: version.startsWith("2") ? `Bearer ${acces}, Version ${version}` : `Bearer ${acces}`,
        "content-type": "application/json",
        "x-marketplace": marche,
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        keywords: motsCles,
        searchIndex: o.rayon ?? "ToysAndGames",
        itemCount: Math.min(10, Math.max(1, o.nombre ?? 3)),
        marketplace: marche,
        partnerTag: tag,
        resources: ["itemInfo.title", "images.primary.large"],
        ...(o.minNote ? { minReviewsRating: o.minNote } : {}),
      }),
    });
    if (r.status === 401) jeton = null;
    if (!r.ok) {
      journal(`searchItems « ${motsCles} » refusé :`, r.status, (await r.text().catch(() => "")).slice(0, 300));
      return null;
    }
    const d = await r.json();
    const items = en(en(d, "searchResult") ?? en(d, "SearchResult"), "items") ?? en(en(d, "searchResult") ?? en(d, "SearchResult"), "Items");
    if (!Array.isArray(items)) return [];
    return items
      .map((it) => {
        const a = lireArticle({ itemsResult: { items: [it] } });
        return { asin: String(en(it, "asin") ?? en(it, "ASIN") ?? "").toUpperCase(), titre: a?.titre ?? "", image: a?.image ?? "" };
      })
      .filter((x) => x.asin);
  } catch (e) {
    journal("erreur réseau :", (e as Error).message);
    return null;
  }
}
