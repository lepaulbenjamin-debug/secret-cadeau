import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { estAdmin, statistiques } from "@/lib/admin";
import { OCCASIONS, occasion } from "@/lib/occasions";

export const metadata: Metadata = { title: "Statistiques", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const nf = new Intl.NumberFormat("fr-FR");
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)} %` : "—");

function Chiffre({ titre, valeur, detail }: { titre: string; valeur: number | string; detail?: string }) {
  return (
    <div className="rounded-xl bg-creme p-3">
      <p className="text-sm text-doux">{titre}</p>
      <p className="font-titre text-2xl font-bold">{typeof valeur === "number" ? nf.format(valeur) : valeur}</p>
      {detail && <p className="text-xs text-doux">{detail}</p>}
    </div>
  );
}

function Carte({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="carte">
      <h2 className="font-titre text-xl font-semibold">{titre}</h2>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{children}</div>
    </section>
  );
}

/**
 * Page d'administration : des chiffres AGRÉGÉS seulement. Réservée aux comptes
 * de ADMIN_EMAILS ; pour tout autre visiteur, elle n'existe pas (404).
 */
export default async function Admin() {
  if (!(await estAdmin())) notFound();
  const s = await statistiques();
  const max = Math.max(1, ...s.jours.map((j) => j.groupes + j.listes));

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 pt-6 pb-16">
      <header>
        <Link href="/compte" className="text-sm text-doux">← Mon espace</Link>
        <h1 className="mt-4 font-titre text-3xl font-bold">Statistiques</h1>
        <p className="text-sm text-doux">Chiffres globaux, sans aucune donnée personnelle. Mis à jour à chaque ouverture.</p>
      </header>

      <Carte titre="🎁 Secret Santa">
        <Chiffre titre="Groupes" valeur={s.groupes.total} detail={`${s.groupes.sur7j} sur 7 jours · ${s.groupes.sur30j} sur 30 jours`} />
        <Chiffre titre="Tirages faits" valeur={s.groupes.tires} detail={pct(s.groupes.tires, s.groupes.total) + " des groupes"} />
        <Chiffre titre="Mode mystère" valeur={s.groupes.mysteres} detail={pct(s.groupes.mysteres, s.groupes.total) + " des groupes"} />
        <Chiffre titre="Participants" valeur={s.participants.total} detail={`${s.groupes.participantsMoyens.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} par groupe en moyenne`} />
        <Chiffre titre="Ont ouvert leur lien" valeur={s.participants.ontOuvert} detail={pct(s.participants.ontOuvert, s.participants.total)} />
        <Chiffre titre="Avec e-mail" valeur={s.participants.avecEmail} detail={pct(s.participants.avecEmail, s.participants.total)} />
      </Carte>

      <Carte titre="📝 Idées des tirages">
        <Chiffre titre="Idées notées" valeur={s.souhaits.total} detail={s.participants.total ? `${(s.souhaits.total / s.participants.total).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} par participant` : undefined} />
        <Chiffre titre="Avec un lien" valeur={s.souhaits.avecLien} detail={pct(s.souhaits.avecLien, s.souhaits.total)} />
        <Chiffre titre="Liens Amazon" valeur={s.souhaits.amazon} detail={`${s.souhaits.amazonSansImage} sans image`} />
        <Chiffre titre="Réservées" valeur={s.souhaits.reserves} detail={pct(s.souhaits.reserves, s.souhaits.total)} />
        <Chiffre titre="Listes rattachées" valeur={s.participants.listeRattachee} detail="tirages avec une liste commune" />
      </Carte>

      <Carte titre="🎂 Listes de cadeaux">
        <Chiffre titre="Listes" valeur={s.listes.total} detail={`${s.listes.sur30j} sur 30 jours`} />
        <Chiffre titre="Idées" valeur={s.listes.idees} detail={s.listes.total ? `${(s.listes.idees / s.listes.total).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} par liste` : undefined} />
        <Chiffre titre="Réservées" valeur={s.listes.ideesReservees} detail={pct(s.listes.ideesReservees, s.listes.idees)} />
        <Chiffre titre="Liens Amazon" valeur={s.listes.ideesAmazon} detail={`${s.listes.ideesAmazonSansImage} sans image`} />
        <Chiffre titre="Mode surprise" valeur={s.listes.surprise} detail={pct(s.listes.surprise, s.listes.total)} />
        <Chiffre titre="Pour quelqu'un d'autre" valeur={s.listes.pourAutre} detail={pct(s.listes.pourAutre, s.listes.total)} />
      </Carte>

      {s.listes.parOccasion.length > 0 && (
        <section className="carte">
          <h2 className="font-titre text-xl font-semibold">Listes par occasion</h2>
          <ul className="mt-3 space-y-2">
            {s.listes.parOccasion.map((o) => {
              const oc = OCCASIONS[occasion(o.occasion)];
              return (
                <li key={o.occasion} className="flex items-center gap-3 text-sm">
                  <span className="w-36 shrink-0">{oc.emoji} {oc.libelle}</span>
                  <span className="h-3 rounded-full bg-cerise" style={{ width: `${Math.max(4, (o.n / s.listes.total) * 100)}%` }} />
                  <span className="text-doux">{o.n}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Carte titre="👤 Comptes et engagement">
        <Chiffre titre="Comptes" valeur={s.comptes.total} detail={`${s.comptes.sur30j} sur 30 jours`} />
        <Chiffre titre="Sessions actives" valeur={s.comptes.sessionsActives} />
        <Chiffre titre="Notifications activées" valeur={s.engagement.abonnementsPush} detail="appareils abonnés" />
        <Chiffre titre="Questions anonymes" valeur={s.engagement.questions} />
        <Chiffre titre="E-mails de rappel" valeur={s.engagement.rappels} />
        <Chiffre titre="Exclusions" valeur={s.engagement.exclusions} />
      </Carte>

      <section className="carte">
        <h2 className="font-titre text-xl font-semibold">Créations sur 30 jours</h2>
        <p className="mt-1 flex flex-wrap gap-4 text-xs text-doux">
          <span><span className="mr-1 inline-block size-2.5 rounded-sm bg-sapin align-middle" /> Groupes</span>
          <span><span className="mr-1 inline-block size-2.5 rounded-sm bg-cerise align-middle" /> Listes</span>
        </p>
        <div className="mt-3 flex h-40 items-end gap-[3px]" role="img" aria-label="Groupes et listes créés chaque jour sur 30 jours">
          {s.jours.map((j) => (
            <div key={j.jour} className="flex flex-1 flex-col justify-end" title={`${j.jour} : ${j.groupes} groupe(s), ${j.listes} liste(s), ${j.participants} participant(s), ${j.comptes} compte(s)`}>
              <div className="rounded-t-sm bg-cerise" style={{ height: `${(j.listes / max) * 9}rem` }} />
              <div className="bg-sapin" style={{ height: `${(j.groupes / max) * 9}rem` }} />
            </div>
          ))}
        </div>
        <p className="mt-1 flex justify-between text-xs text-doux">
          <span>{s.jours[0].jour.slice(5).split("-").reverse().join("/")}</span>
          <span>aujourd&apos;hui</span>
        </p>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-doux">Détail jour par jour</summary>
          <table className="mt-2 w-full text-left text-sm">
            <thead className="text-doux"><tr><th>Jour</th><th>Groupes</th><th>Participants</th><th>Listes</th><th>Comptes</th></tr></thead>
            <tbody>
              {[...s.jours].reverse().map((j) => (
                <tr key={j.jour} className="border-t border-trait"><td>{j.jour.slice(5).split("-").reverse().join("/")}</td><td>{j.groupes}</td><td>{j.participants}</td><td>{j.listes}</td><td>{j.comptes}</td></tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>
    </main>
  );
}
