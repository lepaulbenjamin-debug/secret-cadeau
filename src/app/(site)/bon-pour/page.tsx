import type { Metadata } from "next";
import Link from "next/link";

import { BonPour } from "@/components/bon-pour";

export const metadata: Metadata = {
  title: "Bon cadeau à imprimer : créez un « bon pour » en une minute",
  description: "Créez et imprimez un bon cadeau personnalisé (« bon pour un dîner », « bon pour une soirée de baby-sitting »…) : gratuit, sans compte.",
  alternates: { canonical: "/bon-pour" },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ bon?: string }> }) {
  const { bon = "" } = await searchParams;
  return (
    <main className="mx-auto max-w-3xl px-4 pt-6">
      <div className="print:hidden">
        <h1 className="font-titre text-3xl font-bold sm:text-4xl">Créer un « bon pour » à imprimer</h1>
        <p className="mt-2 mb-6 text-doux">
          Un dîner, une soirée de baby-sitting, un coup de main, une sortie : le plus beau cadeau n&apos;est pas toujours un objet.
          Remplissez, imprimez, glissez sous le sapin. Rien n&apos;est enregistré. En panne d&apos;idée ? Voyez notre{" "}
          <Link href="/idees-cadeaux" className="underline">conseiller d&apos;idées cadeaux</Link>.
        </p>
      </div>
      <BonPour initial={bon.slice(0, 120)} />
    </main>
  );
}
