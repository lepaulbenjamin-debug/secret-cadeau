import type { Metadata } from "next";
import Link from "next/link";

import { ConseillerIdees } from "@/components/conseiller-idees";
import { AppelAction, Article } from "@/components/site/article";
import { Faq } from "@/components/site/faq";
import { lienAffiche } from "@/lib/affiliation";
import { guide } from "@/lib/guides";
import { IDEES, INTERETS, lienBon, rechercheAmazon, type Interet } from "@/lib/idees-cadeaux";

const page = guide("/idees-cadeaux");

export const metadata: Metadata = {
  title: page.titre,
  description: page.description,
  alternates: { canonical: page.chemin },
  openGraph: { title: page.titre, description: page.description, url: page.chemin, type: "article" },
};

const LIENS = Object.fromEntries(IDEES.map((x) => [x.id, rechercheAmazon(x) ? lienAffiche(rechercheAmazon(x)!) : null]));
const BONS = Object.fromEntries(IDEES.map((x) => [x.id, lienBon(x)]));

export default function Page() {
  return (
    <Article
      page={page}
      resume={
        <p>
          En panne d&apos;inspiration ? Dites-nous pour qui est le cadeau, ce qui lui plaît et votre budget : notre conseiller
          propose des idées qui tombent juste, y compris des cadeaux sans objet (une expérience, un « bon pour » à
          imprimer, un don à une association).
        </p>
      }
    >
      <ConseillerIdees liens={LIENS} bons={BONS} />

      <h2>Toutes nos idées de cadeaux, par centre d&apos;intérêt</h2>
      <p>
        Les liens mènent à Amazon : si vous achetez par ce biais, Qui Offre touche une petite commission, sans rien changer
        au prix payé.
      </p>
      {(Object.entries(INTERETS) as [Interet, string][]).map(([g, titre]) => (
        <section key={g}>
          <h3>{titre}</h3>
          <ul>
            {IDEES.filter((x) => x.interets[0] === g).map((x) => {
              const l = LIENS[x.id];
              return (
                <li key={x.id}>
                  {l ? (
                    <a href={l.url} target="_blank" rel={l.affilie ? "sponsored noopener nofollow" : "noopener noreferrer nofollow"}><strong>{x.nom}</strong></a>
                  ) : BONS[x.id] ? (
                    <Link href={BONS[x.id]!}><strong>{x.nom}</strong></Link>
                  ) : (
                    <strong>{x.nom}</strong>
                  )}{" "}
                  : {x.pitch}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <AppelAction
        titre="Le plus simple : demander !"
        texte="Créez une liste de cadeaux à partager, ou organisez un Secret Santa : chacun note ses envies, et les autres réservent sans doublon."
      />

      <h2>Offrir autre chose qu&apos;un objet</h2>
      <p>
        Une expérience à vivre, du temps passé ensemble ou un service rendu font souvent plus plaisir qu&apos;un objet de plus.
        Notre page <Link href="/bon-pour">« bon pour » à imprimer</Link> transforme une promesse en joli bon cadeau. Pour
        un jeu à partager, voyez le <Link href="/idees-cadeaux-jeux-de-societe">conseiller de jeux de société</Link> ; pour
        un Secret Santa, nos <Link href="/idees-cadeaux-secret-santa">idées par budget</Link>.
      </p>

      <Faq
        questions={[
          { q: "Quel cadeau offrir à quelqu'un qui a déjà tout ?", r: "Un cadeau sans objet : une expérience (atelier, massage, concert), du temps (un dîner maison, une journée ensemble) ou un don à une association en son nom. Un « bon pour » à imprimer rend la promesse concrète." },
          { q: "Quelle idée de cadeau à moins de 20 € ?", r: "Des chocolats d'artisan, un coffret de thés, une bougie parfumée, une gourde isotherme, un beau carnet, une plante d'intérieur ou un roman récent : de petits plaisirs qui servent vraiment." },
          { q: "Quel cadeau pour un ou une collègue ?", r: "Restez sur des valeurs sûres et neutres : un mug isotherme, un coffret gourmand, une plante de bureau, un chargeur sans fil ou un jeu de société rapide. Évitez le parfum et les vêtements." },
          { q: "Qu'est-ce qu'un « bon pour » ?", r: "Un bon cadeau fait maison : « bon pour un dîner », « bon pour une soirée de baby-sitting », « bon pour un coup de main ». Sur Qui Offre, vous le créez et l'imprimez gratuitement, sans compte." },
        ]}
      />
    </Article>
  );
}
