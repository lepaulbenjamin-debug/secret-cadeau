"use client";

import { useEffect } from "react";

import { garderLien, type LienGarde } from "./memoire";

/** Retient, sur cet appareil, le lien qu'on est en train de consulter. */
export function SeSouvenir(props: Omit<LienGarde, "vuLe">) {
  // ⚠️ `jetonPartage` aussi : c'est lui qui fait reconnaître l'appareil de la personne fêtée sur le lien
  // partagé (réservations masquées). Oublié, elle voyait tout en ouvrant sa liste depuis l'e-mail.
  const { type, jeton, groupe, prenom, jetonPartage } = props;
  useEffect(() => garderLien({ type, jeton, groupe, prenom, jetonPartage }), [type, jeton, groupe, prenom, jetonPartage]);
  return null;
}
