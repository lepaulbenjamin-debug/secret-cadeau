# Mettre Qui Offre en ligne

Coût : **0 €** (offres gratuites Neon et Vercel) + le nom de domaine (~10 €/an).
Comptez 15 minutes pour les étapes 1 et 2, 10 minutes pour l'étape 3.

---

## 1. La base de données — Neon

1. Sur <https://console.neon.tech>, **New Project**.
2. Nom : `quioffre`. Région : **AWS Europe Central 1 (Frankfurt)** — ne se change plus ensuite.
3. Une fois créé, bouton **Connect** : copiez l'adresse qui commence par `postgresql://…`
   (gardez-la de côté, c'est un mot de passe).

## 2. Le site — Vercel

1. Sur <https://vercel.com/new>, importez le dépôt GitHub **`secret-cadeau`**.
   (Si Vercel ne le voit pas : *Adjust GitHub App Permissions* → autoriser ce dépôt.)
2. Nom du projet : `quioffre`.
3. Déroulez **Environment Variables** et ajoutez :
   - Nom : `DATABASE_URL` — Valeur : l'adresse Neon de l'étape 1.
4. **Deploy**. Au premier déploiement, la base est créée automatiquement (migrations).
5. Le site répond sur `https://quioffre.vercel.app` (ou un nom proche que Vercel affiche).
   Créez un groupe pour essayer.

⚠️ La variable doit être réservée à l'environnement **Production** (c'est le cas si
vous l'ajoutez à l'import ; sinon *Settings → Environment Variables*, décochez
*Preview*). Sans cela, chaque branche poussée sur GitHub lirait les vrais groupes.

> Facultatif, pour essayer une branche avant de la fusionner : dans Neon, créez une
> branche `apercu` et mettez son adresse dans `DATABASE_URL_APERCU`, environnement
> **Preview** uniquement.

## 3. Le nom de domaine — `quioffre.fr`

1. Achetez `quioffre.fr` chez OVH (le `.com` en plus si vous voulez le protéger).
2. Dans Vercel : projet `quioffre` → **Settings → Domains** → ajoutez `quioffre.fr`.
   Vercel ajoute `www.quioffre.fr` et fait **rediriger `quioffre.fr` vers `www.quioffre.fr`** : gardez ce réglage.
   ⚠️ C'est `www.quioffre.fr` qui est l'adresse principale : l'application mobile
   (`capacitor.config.ts`) et les aperçus de liens (`layout.tsx`) sont réglés dessus.
   Si un jour vous inversez dans Vercel, changez-les aussi.
3. Vercel affiche les enregistrements DNS à créer (un `A` pour `quioffre.fr`, un `CNAME`
   pour `www`). Dans OVH : **Noms de domaine → quioffre.fr → Zone DNS → Ajouter une entrée**,
   recopiez exactement les valeurs données par Vercel, et supprimez les anciennes entrées
   `A` / `CNAME` d'OVH pour ces mêmes noms.
4. Attendez quelques minutes à quelques heures : Vercel passe au vert et installe le HTTPS tout seul.

## 4. Les liens affiliés Amazon (facultatif)

Quand quelqu'un colle un lien Amazon dans sa liste, le lien **affiché** porte votre
identifiant Partenaires (celui d'un tiers éventuel est remplacé). La base garde le
lien d'origine : changer d'identifiant vaut aussitôt pour toutes les listes.

1. Inscrivez-vous au programme **Partenaires Amazon** (<https://partenaires.amazon.fr>)
   et déclarez-y le site `quioffre.fr`. Vous obtenez un identifiant du type `quioffre-21`.
2. Dans Vercel → **Settings → Environment Variables**, ajoutez `AMAZON_TAG_FR` = votre
   identifiant (environnement **Production**), puis **Redeploy**.
3. Pour d'autres boutiques, une variable chacune : `AMAZON_TAG_DE`, `AMAZON_TAG_IT`,
   `AMAZON_TAG_ES`, `AMAZON_TAG_CO_UK`, `AMAZON_TAG_COM`… (un identifiant ne vaut que
   pour sa boutique).

La mention obligatoire « En tant que Partenaire Amazon, Qui Offre réalise un bénéfice
sur les achats remplissant les conditions requises » s'affiche alors en bas de chaque page.
Sans variable, rien ne change.

### Remplissage automatique des liens Amazon (Creators API)

Le contrat Partenaires interdit de lire les pages d'Amazon : titre, image et prix
d'un lien Amazon ne peuvent venir que de son API officielle, la **Creators API**
(qui remplace PA-API 5). Sans elle, seul le titre écrit dans l'adresse est repris.

1. Partenaires Amazon → menu **Outils** → **Creators API** → *Create Application*,
   puis *Create Credential*. Notez le **Credential ID**, le **Credential Secret**
   (affiché une seule fois) et la **Version** (`3.2` pour la France).
2. Vercel → *Environment Variables* (Production) :
   - `AMAZON_CREATORS_ID` = le Credential ID ;
   - `AMAZON_CREATORS_SECRET` = le Credential Secret ;
   - `AMAZON_CREATORS_VERSION` = la Version affichée avec les identifiants (`3.2` par défaut ;
     les premiers identifiants étaient en `2.2` pour l'Europe, également pris en charge).
3. **Redeploy**. `AMAZON_TAG_FR` doit aussi être renseigné : l'API l'exige.

Chaque nuit (3 h 40 UTC), la tâche `/api/cron/images-amazon` complète l'image des
idées qui ont un lien Amazon mais pas d'image, dans toutes les listes (par lots de
10, sans jamais lire les pages d'Amazon). Pour la lancer tout de suite : Vercel →
*Settings* → *Cron Jobs* → **Run** sur cette ligne. Le bilan s'écrit dans les
journaux (« Images Amazon : … »).

Chaque nuit aussi (4 h 10 UTC), `/api/cron/jeux-amazon` cherche chaque jeu du
conseiller de jeux de société sur Amazon (rayon « Jeux et Jouets ») : fiche, image,
et « noté 4 étoiles et plus ». Les données de plus d'un jour ne sont plus utilisées,
comme Amazon le demande. Lancement immédiat : *Cron Jobs* → **Run** ; bilan dans les
journaux (« Jeux Amazon : … »).

En cas d'échec, les journaux Vercel (*Logs*) contiennent une ligne « Amazon Creators API : »
qui dit quelle étape a échoué et ce qu'Amazon a répondu (sans aucun secret).

Amazon n'ouvre l'API qu'aux comptes Partenaires validés, ayant généré des ventes
récentes : tant qu'elle refuse, le site retombe sans bruit sur le titre de l'adresse.

⚠️ Revenus d'affiliation = usage commercial : l'offre gratuite de Vercel (Hobby) ne
l'autorise pas, il faut passer à l'offre Pro.

## 5. Les rappels par e-mail (Resend)

Les participants qui ont donné leur e-mail reçoivent leur lien au moment du tirage,
puis un rappel une semaine avant et la veille de l'échange. Sans ces réglages,
l'application marche, simplement sans e-mail.

1. Créez un compte sur <https://resend.com> (gratuit jusqu'à 3 000 e-mails/mois).
2. **Domains → Add Domain** → `quioffre.fr`, région **Ireland (eu-west-1)**.
   Resend affiche 3 ou 4 enregistrements DNS (MX et TXT pour `send`, TXT `resend._domainkey`).
   Ajoutez-les chez OVH (**Zone DNS → Ajouter une entrée**), puis **Verify** dans Resend.
   ⚠️ Ne touchez pas aux MX existants d'OVH sur `@` : ceux de Resend sont sur le sous-domaine `send`.
3. **API Keys → Create API Key** (permission *Sending access*), copiez la clé.
4. Dans Vercel → **Settings → Environment Variables** (Production) :
   - `RESEND_API_KEY` = la clé ;
   - `EMAIL_EXPEDITEUR` = `Qui Offre <rappels@quioffre.fr>` ;
   - `CRON_SECRET` = une longue chaîne aléatoire (Vercel l'utilise pour appeler la tâche planifiée ;
     sans elle, la tâche refuse de tourner).
5. **Redeploy**. La tâche part chaque matin vers 9 h (`vercel.json`) ; son bilan est dans
   Vercel → **Logs** (« Rappels : … »).

## 5 bis. Les notifications sur téléphone (Web Push)

Une fois Qui Offre installée sur l'écran d'accueil (la carte « Qui Offre sur votre
téléphone » explique comment, iPhone ou Android), chacun peut activer les
notifications : tirage fait, question de son Père Noël secret, réponse reçue, J-7,
veille, tirage modifié. Sur iPhone, il faut iOS 16.4 ou plus, et l'application installée.

Une seule fois, sur le Mac, dans le dossier du projet :

```bash
npx web-push generate-vapid-keys
```

Dans Vercel → **Settings → Environment Variables** (Production) :

- `VAPID_PUBLIC_KEY` = la « Public Key » affichée ;
- `VAPID_PRIVATE_KEY` = la « Private Key » (secrète : elle ne sert qu'ici) ;
- `VAPID_SUJET` = `mailto:contact@creawebconseil.fr`.

Puis **Redeploy**. Sans ces variables, le bouton « Activer les notifications »
n'apparaît pas ; l'installation, elle, reste proposée.

⚠️ Ne régénérez pas ces clés plus tard : tous les abonnements existants cesseraient
de recevoir quoi que ce soit.

## 5 ter. Les comptes : connexion avec Google (facultatif)

Les comptes sont facultatifs : les liens marchent sans. La connexion par e-mail (lien
+ code à 6 chiffres) marche dès que Resend est configuré (§ 5). Pour ajouter le
bouton « Continuer avec Google » :

1. https://console.cloud.google.com → créer un projet « Qui Offre » (pas celui de Petsitia).
2. *API et services* → **Écran de consentement OAuth** : type **Externe** ; nom
   « Qui Offre » ; e-mail d'assistance `contact@creawebconseil.fr` ; logo
   `public/icon-512.png` (facultatif) ; domaine autorisé `quioffre.fr` ; liens
   `https://www.quioffre.fr`, `https://www.quioffre.fr/confidentialite`,
   `https://www.quioffre.fr/mentions-legales`. Champs d'application : `openid`,
   `email`, `profile` uniquement (pas de validation Google nécessaire). Puis
   **Publier l'application** (sinon seuls les testeurs déclarés peuvent se connecter).
3. *Identifiants* → **Créer des identifiants** → **ID client OAuth** → type
   **Application Web** :
   - Origines JavaScript autorisées : `https://www.quioffre.fr`
   - URI de redirection autorisés : `https://www.quioffre.fr/api/connexion/google/retour`
4. Vercel → *Settings* → *Environment Variables* (Production) :
   - `GOOGLE_CLIENT_ID` = l'ID client ;
   - `GOOGLE_CLIENT_SECRET` = le code secret (ne le collez nulle part ailleurs).
5. **Redeploy**. Le bouton apparaît sur `/connexion` (jamais dans l'application des
   stores : Google y interdit la connexion).

Les tables `Compte`, `Session` et `JetonConnexion` se créent avec la migration
`20261111090000_comptes`, appliquée automatiquement au déploiement.

## 5 quater. La page de statistiques (`/admin`)

Des chiffres globaux sur l'application (groupes, participants, idées, listes,
comptes, créations par jour), sans aucune donnée personnelle. Le compte du
propriétaire y a accès d'office (reconnu par l'empreinte de son adresse, jamais écrite
en clair : le dépôt est public). Pour donner l'accès à d'autres :
Vercel → *Environment Variables* → `ADMIN_EMAILS` = l'adresse de votre compte Qui
Offre (plusieurs : séparées par des virgules), puis **Redeploy**. Connecté avec ce
compte, un bouton « Statistiques de l'application » apparaît dans « Mon espace ».
Pour tout autre visiteur, la page n'existe pas (404).

## 6. Le référencement

1. **Google Search Console** (<https://search.google.com/search-console>) : ajoutez la propriété
   *Domaine* `quioffre.fr` (un enregistrement TXT chez OVH), puis **Sitemaps** →
   `https://www.quioffre.fr/sitemap.xml`.
2. **Bing Webmaster Tools** (<https://www.bing.com/webmasters>) : importez depuis Search Console en
   un clic. Bing alimente aussi Copilot et la recherche de ChatGPT.
3. Rien d'autre à faire pour les assistants d'IA : `robots.txt` les autorise et `/llms.txt`
   leur résume le site.
4. Avant d'en parler autour de vous, complétez l'identité de l'éditeur dans `src/lib/editeur.ts`
   (mentions légales et confidentialité).

## 7. Sur téléphone, sans store

Ouvrez le site dans Safari ou Chrome → **Partager → Sur l'écran d'accueil**.

## 8. Les stores

Le Play Store : tout est dans [PLAY-STORE.md](PLAY-STORE.md) (clé, bundle construit par
GitHub Actions, fiche, déclarations, recette). L'App Store viendra ensuite, sur le
même modèle que Petsitia.

⚠️ L'identifiant `fr.quioffre.app` (dans `capacitor.config.ts`) ne doit plus changer après la première publication.
