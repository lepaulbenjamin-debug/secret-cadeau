import { NextResponse } from "next/server";

import { rafraichirJeuxAmazon } from "@/lib/jeux-amazon";

/** Deux recherches par jeu, une par seconde : quelques minutes pour tout le catalogue. */
export const maxDuration = 300;

/** Tâche planifiée Vercel (voir vercel.json), chaque nuit. Protégée par CRON_SECRET. */
export async function GET(requete: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || requete.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ erreur: "non autorisé" }, { status: 401 });
  }
  const bilan = await rafraichirJeuxAmazon();
  console.log("Jeux Amazon :", JSON.stringify(bilan));
  return NextResponse.json(bilan);
}
