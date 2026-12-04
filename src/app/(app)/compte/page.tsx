import { CalendarDays, ArrowLeft, Cake, Crown, Gift, LogOut, Plus, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { deconnecter, enregistrerFiche, supprimerCompte } from "@/app/actions-compte";
import { BoutonAction } from "@/components/bouton-action";
import { Formulaire } from "@/components/formulaire";
import { LiensAppareil } from "@/components/liens-appareil";
import { estAdmin } from "@/lib/admin";
import { monEspace } from "@/lib/compte/espace";
import { compteCourant } from "@/lib/compte/session";
import { compteARebours, dateLongue } from "@/lib/format";
import { titreListe } from "@/lib/occasions";

export const metadata: Metadata = { title: "Mon espace", robots: { index: false, follow: false } };

function Ligne({ href, titre, detail, icone }: { href: string; titre: string; detail: string; icone: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-creme">
        <span className="shrink-0 text-cerise" aria-hidden>{icone}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{titre}</span>
          <span className="block text-sm text-doux">{detail}</span>
        </span>
      </Link>
    </li>
  );
}

const quand = (d: Date | null) => (d ? compteARebours(d) ?? dateLongue(d) : null);

export default async function MonEspace() {
  const moi = await compteCourant();
  if (!moi) redirect("/connexion?suite=/compte");
  const e = await monEspace(moi);
  const connus = [...e.participations.map((p) => p.jeton), ...e.organisations.map((o) => o.jetonAdmin), ...e.listes.map((l) => l.jetonProprio)];
  const vide = connus.length + e.reservations.length + e.suivis.length === 0;

  return (
    <main className="space-y-6 pt-6">
      <header>
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-doux"><ArrowLeft size={16} /> Accueil</Link>
        <h1 className="mt-4 font-titre text-3xl font-bold">Mon espace</h1>
        <p className="mt-1 break-all text-doux">{moi.nom ? `${moi.nom} · ` : ""}{moi.email}</p>
      </header>

      <LiensAppareil connus={connus} />

      {vide && (
        <section className="carte space-y-2">
          <p>Rien pour l&apos;instant. Créez un groupe ou une liste : connecté, ils s&apos;ajoutent ici tout seuls.</p>
          <p className="text-sm text-doux">Vous avez déjà un lien ? Ouvrez-le et touchez « Ajouter à mon compte ».</p>
        </section>
      )}

      {e.participations.length > 0 && (
        <section className="carte">
          <h2 className="flex items-center gap-2 font-titre text-xl font-semibold"><Gift size={20} className="text-cerise" aria-hidden /> Je participe</h2>
          <p className="mt-1 text-sm text-doux">Vos espaces de Secret Santa : votre tirage, votre liste d&apos;envies.</p>
          <ul className="mt-2 divide-y divide-trait">
            {e.participations.map((p) => (
              <Ligne
                key={p.jeton}
                href={`/p/${p.jeton}`}
                icone={<Gift size={20} />}
                titre={p.groupe.nom}
                detail={[`Espace de ${p.prenom}`, p.tire ? "tirage fait" : "en attente du tirage", quand(p.groupe.dateEchange)].filter(Boolean).join(" · ")}
              />
            ))}
          </ul>
        </section>
      )}

      {e.organisations.length > 0 && (
        <section className="carte">
          <h2 className="flex items-center gap-2 font-titre text-xl font-semibold"><Crown size={20} className="text-cerise" aria-hidden /> J&apos;organise</h2>
          <p className="mt-1 text-sm text-doux">Les groupes dont vous êtes l&apos;organisateur : participants, invitations, tirage.</p>
          <ul className="mt-2 divide-y divide-trait">
            {e.organisations.map((o) => (
              <Ligne
                key={o.jetonAdmin}
                href={`/g/${o.jetonAdmin}`}
                icone={<Crown size={20} />}
                titre={o.nom}
                detail={[`${o._count.participants} participant${o._count.participants > 1 ? "s" : ""}`, o.tirageLe ? "tirage fait" : "tirage à lancer", quand(o.dateEchange)].filter(Boolean).join(" · ")}
              />
            ))}
          </ul>
        </section>
      )}

      {e.listes.length > 0 && (
        <section className="carte">
          <h2 className="font-titre text-xl font-semibold">Mes listes</h2>
          <ul className="mt-2 divide-y divide-trait">
            {e.listes.map((l) => (
              <Ligne
                key={l.jetonProprio}
                href={`/ma-liste/${l.jetonProprio}`}
                icone={<Cake size={20} />}
                titre={titreListe(l)}
                detail={[`${l._count.idees} idée${l._count.idees > 1 ? "s" : ""}`, quand(l.date)].filter(Boolean).join(" · ")}
              />
            ))}
          </ul>
        </section>
      )}

      {e.suivis.length > 0 && (
        <section className="carte">
          <h2 className="flex items-center gap-2 font-titre text-xl font-semibold"><CalendarDays size={20} className="text-cerise" aria-hidden /> Les fêtes de mes proches</h2>
          <p className="mt-1 text-sm text-doux">Les listes que vous suivez. Un e-mail vous prévient trois semaines avant la date.</p>
          <ul className="mt-2 divide-y divide-trait">
            {e.suivis.map((l) => (
              <Ligne
                key={l.jetonPartage}
                href={`/liste/${l.jetonPartage}`}
                icone={<CalendarDays size={20} />}
                titre={titreListe(l)}
                detail={l.date ? [dateLongue(l.date), compteARebours(l.date)].filter(Boolean).join(" · ") : "Pas de date indiquée"}
              />
            ))}
          </ul>
        </section>
      )}

      {e.reservations.length > 0 && (
        <section className="carte">
          <h2 className="font-titre text-xl font-semibold">Mes réservations</h2>
          <ul className="mt-2 divide-y divide-trait">
            {e.reservations.map((r) => (
              <Ligne
                key={r.id}
                href={`/liste/${r.liste.jetonPartage}`}
                icone={<ShoppingBag size={20} />}
                titre={r.titre}
                detail={[titreListe(r.liste), quand(r.liste.date)].filter(Boolean).join(" · ")}
              />
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        <Link href="/nouveau" className="bouton bouton-cerise"><Plus size={16} aria-hidden /> Organiser un tirage</Link>
        <Link href="/liste/nouvelle" className="bouton bouton-discret"><Plus size={16} aria-hidden /> Créer une liste</Link>
      </div>

      {(await estAdmin()) && (
        <Link href="/admin" className="bouton bouton-discret w-full">📊 Statistiques de l&apos;application</Link>
      )}

      <Link href="/ajouter" className="block text-sm text-doux underline">💡 Ajouter une idée depuis n&apos;importe quel site (partage Android, bouton de favoris)</Link>

      <details className="carte" id="fiche">
        <summary className="cursor-pointer font-titre text-xl font-semibold">📇 Ma fiche cadeaux</summary>
        <p className="my-3 text-sm text-doux">
          Remplie une fois, elle s&apos;affiche pour ceux qui vous offrent un cadeau, dans tous vos tirages et vos listes
          rattachés à ce compte (sauf en mode mystère, où elle pourrait vous trahir).
        </p>
        <Formulaire action={enregistrerFiche} bouton="Enregistrer ma fiche">
          <div>
            <label className="etiquette" htmlFor="tailles">📏 Tailles et pointures</label>
            <input id="tailles" name="tailles" className="champ" defaultValue={moi.ficheTailles} maxLength={300} placeholder="Haut M, pantalon 40, chaussures 42" />
          </div>
          <div>
            <label className="etiquette" htmlFor="aime">💚 J&apos;aime</label>
            <textarea id="aime" name="aime" rows={2} className="champ" defaultValue={moi.ficheAime} maxLength={300} placeholder="Le thé, la BD, le bleu, la randonnée…" />
          </div>
          <div>
            <label className="etiquette" htmlFor="evite">🚫 À éviter</label>
            <textarea id="evite" name="evite" rows={2} className="champ" defaultValue={moi.ficheEvite} maxLength={300} placeholder="Allergie aux noix, pas de parfum, pas de bougies…" />
          </div>
          <div>
            <label className="etiquette" htmlFor="deja">📦 J&apos;ai déjà</label>
            <textarea id="deja" name="deja" rows={2} className="champ" defaultValue={moi.ficheDeja} maxLength={300} placeholder="Une liseuse, une enceinte, trois écharpes…" />
          </div>
        </Formulaire>
      </details>

      <section className="space-y-3 border-t border-trait pt-6 text-sm">
        <form action={deconnecter}>
          <button type="submit" className="inline-flex items-center gap-2 font-medium underline"><LogOut size={16} aria-hidden /> Me déconnecter</button>
        </form>
        <BoutonAction
          action={supprimerCompte}
          className="text-doux underline"
          confirmation="Supprimer votre compte ? Vos groupes et vos listes restent accessibles par leurs liens ; seul le regroupement dans « Mon espace » disparaît."
        >
          Supprimer mon compte
        </BoutonAction>
      </section>
    </main>
  );
}
