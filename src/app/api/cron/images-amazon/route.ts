import { NextResponse } from "next/server";

import { completerImagesAmazon } from "@/lib/images-amazon";

export const maxDuration = 60;

/**
 * Tâche planifiée Vercel (voir vercel.json), chaque nuit : complète les images
 * des idées avec un lien Amazon. Protégée par CRON_SECRET, comme les rappels.
 */
export async function GET(requete: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || requete.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ erreur: "non autorisé" }, { status: 401 });
  }
  const bilan = await completerImagesAmazon();
  console.log("Images Amazon :", JSON.stringify(bilan));
  return NextResponse.json(bilan);
}
