import type { Metadata } from "next";
import Link from "next/link";

import { ConseillerJeux } from "@/components/conseiller-jeux";
import { AppelAction, Article } from "@/components/site/article";
import { Faq } from "@/components/site/faq";
import { guide } from "@/lib/guides";
import { budgetTexte, GENRES, JEUX, joueursTexte, type Genre } from "@/lib/jeux";
import { infosJeux } from "@/lib/jeux-amazon";

const page = guide("/idees-cadeaux-jeux-de-societe");

export const metadata: Metadata = {
  title: page.titre,
  description: page.description,
  alternates: { canonical: page.chemin },
  openGraph: { title: page.titre, description: page.description, url: page.chemin, type: "article" },
};

/**
 * Images, fiches et notes viennent de l'API Amazon (tâche de nuit, jeux-amazon.ts) :
 * la page se reconstruit toutes les heures pour les suivre.
 */
export const revalidate = 3600;

export default async function Page() {
  // Les liens portent notre identifiant Partenaires : la fiche du jeu si on la connaît, une recherche sinon.
  const LIENS = await infosJeux();
  return (
    <Article
      page={page}
      resume={
        <p>
          Pour choisir un jeu de société à offrir, partez de quatre questions : qui va jouer (âge), à combien, combien de
          temps, et quel genre de partie (rire, réfléchir, coopérer ou enquêter). Répondez-y ci-dessous : notre conseiller
          vous propose les jeux qui conviennent, parmi plus de 100 valeurs sûres que l&apos;on retrouve dans toutes les ludothèques.
        </p>
      }
    >
      <ConseillerJeux infos={LIENS} />

      <h2>Nos jeux de société par genre</h2>
      <p>
        Âges et durées indiqués par les éditeurs ; budget indicatif. Les liens mènent à Amazon : si vous achetez par ce
        biais, Qui Offre touche une petite commission, sans rien changer au prix payé.
      </p>
      {(Object.entries(GENRES) as [Genre, string][]).map(([g, titre]) => (
        <section key={g}>
          <h3>{titre}</h3>
          <ul>
            {JEUX.filter((j) => j.genres[0] === g).map((j) => (
              <li key={j.id}>
                <a href={LIENS[j.id].url} target="_blank" rel={LIENS[j.id].affilie ? "sponsored noopener nofollow" : "noopener noreferrer nofollow"}>
                  <strong>{j.nom}</strong>
                </a>{" "}
                ({joueursTexte(j)}, dès {j.age} ans, {j.duree} min, {budgetTexte(j.budget)}{j.distinction ? `, ${j.distinction}` : ""}) : {j.pitch}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <AppelAction
        titre="Un jeu de société pour le Secret Santa ?"
        texte="C'est un cadeau idéal autour de 20 à 30 €. Organisez le tirage au sort en ligne, et chacun note ses envies dans sa liste."
      />

      <h2>Bien choisir un jeu de société à offrir</h2>
      <p>
        <strong>L&apos;âge indiqué sur la boîte</strong> est un minimum : un jeu « dès 8 ans » plaît souvent aux adultes,
        l&apos;inverse est plus rare. Pour une famille, visez l&apos;âge du plus jeune joueur régulier.
      </p>
      <p>
        <strong>Le nombre de joueurs</strong> compte plus que tout : un excellent jeu à deux restera dans le placard d&apos;une
        famille de cinq. Pensez à la configuration la plus fréquente, pas à la plus grande.
      </p>
      <p>
        <strong>Les jeux coopératifs</strong> (on gagne ou on perd tous ensemble) évitent les larmes des mauvais perdants et
        conviennent bien aux familles. <strong>Les jeux d&apos;ambiance</strong> sont faits pour les grandes tablées et les
        soirées entre amis.
      </p>
      <p>
        Pour éviter le doublon avec un jeu déjà dans la ludothèque, le plus simple reste une{" "}
        <Link href="/liste-de-cadeaux">liste de cadeaux partagée</Link> : chacun réserve ce qu&apos;il offre, en secret.
      </p>

      <Faq
        questions={[
          {
            q: "Quel jeu de société offrir à un enfant de 4 ans ?",
            r: "Des jeux courts et sans lecture : Le Verger (HABA), un jeu coopératif où l'on cueille les fruits avant le corbeau, Pique Plume pour la mémoire, ou Le Lynx pour l'observation. Comptez 15 minutes par partie.",
          },
          {
            q: "Quel jeu de société pour jouer à deux ?",
            r: "7 Wonders Duel pour la stratégie, Patchwork pour un casse-tête doux, ou Azul et Splendor qui fonctionnent très bien à deux. The Mind et Codenames ont aussi une variante à deux.",
          },
          {
            q: "Quel jeu de société pour une soirée entre amis ?",
            r: "Les jeux d'ambiance : Time's Up! Party, Codenames, Dixit, Concept ou Just One. Au-delà de huit joueurs, Les Loups-Garous de Thiercelieux et 6 qui prend ! restent excellents.",
          },
          {
            q: "Quel jeu de société offrir pour moins de 20 € ?",
            r: "Dobble, Skyjo, The Mind, Codenames, Love Letter, Hanabi ou 6 qui prend ! : petits formats, grandes parties. Parfaits pour un Secret Santa à petit budget.",
          },
          {
            q: "Quel jeu de société pour toute la famille ?",
            r: "Les Aventuriers du Rail, Carcassonne, Kingdomino, Dixit ou Just One se jouent dès 7 ou 8 ans et plaisent aussi aux adultes. Les jeux coopératifs comme Pandémie évitent les disputes.",
          },
        ]}
      />
    </Article>
  );
}
