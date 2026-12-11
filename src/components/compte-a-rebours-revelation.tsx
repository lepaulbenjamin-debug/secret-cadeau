"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { dureeTexte } from "@/lib/revelation";

const abonner = (f: () => void) => {
  const id = setInterval(f, 1000);
  return () => clearInterval(id);
};
const seconde = () => Math.floor(Date.now() / 1000);

/**
 * Le compte à rebours jusqu'à la révélation. À zéro, la page est rechargée
 * (toutes les 3 secondes, au cas où l'horloge de l'appareil avance sur celle du
 * serveur) jusqu'à ce que le serveur donne la révélation : c'est lui qui décide.
 */
export function CompteAReboursRevelation({ cible, grand = false }: { cible: string; grand?: boolean }) {
  const maintenant = useSyncExternalStore(abonner, seconde, () => null);
  const reste = maintenant == null ? null : new Date(cible).getTime() - maintenant * 1000;
  const router = useRouter();
  const termine = reste != null && reste <= 0;

  useEffect(() => {
    if (!termine) return;
    router.refresh();
    const id = setInterval(() => router.refresh(), 3000);
    return () => clearInterval(id);
  }, [termine, router]);

  if (reste == null) return <p className="font-titre text-3xl font-bold" aria-hidden>…</p>;
  return (
    <p className={`font-titre font-bold tabular-nums ${grand ? "text-4xl" : "text-2xl"}`} role="timer" aria-live="off">
      {termine ? "C'est l'heure… 🥁" : dureeTexte(reste)}
    </p>
  );
}
