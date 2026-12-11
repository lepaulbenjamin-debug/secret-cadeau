/**
 * Les messages des notifications web. Comme les e-mails : JAMAIS le nom de la
 * personne tirée (une notification s'affiche sur l'écran verrouillé).
 */
export type MessagePush = { titre: string; corps: string; url: string; etiquette?: string };

export function messageRappel(type: "tirage" | "j7" | "veille", groupe: string, jeton: string, jours: number | null): MessagePush {
  const url = `/p/${jeton}`;
  if (type === "tirage") return { titre: `🎁 ${groupe}`, corps: "Le tirage est fait ! Ouvrez votre espace pour découvrir à qui vous offrez.", url, etiquette: `tirage-${jeton}` };
  if (type === "veille") {
    return { titre: `🎁 ${groupe}`, corps: jours === 0 ? "C'est aujourd'hui ! Votre cadeau est prêt ?" : "C'est demain ! Votre cadeau est prêt ?", url, etiquette: `veille-${jeton}` };
  }
  return { titre: `🎄 ${groupe}`, corps: `L'échange approche${jours != null ? ` : dans ${jours} jours` : ""}. Revoyez la liste de la personne que vous avez tirée.`, url, etiquette: `j7-${jeton}` };
}

export function messageAjustement(groupe: string, jeton: string): MessagePush {
  return { titre: `🔄 ${groupe}`, corps: "Votre tirage a changé : ouvrez le paquet pour découvrir à qui vous offrez maintenant.", url: `/p/${jeton}`, etiquette: `ajustement-${jeton}` };
}

/** Une nouvelle idée chez la personne tirée. Sans son nom : l'écran verrouillé est visible de tous. */
export function messageNouvelleIdee(groupe: string, jeton: string, nombre: number): MessagePush {
  return {
    titre: `🎁 ${groupe}`,
    corps: nombre > 1 ? "Des nouvelles idées dans la liste de la personne que vous avez tirée." : "Une nouvelle idée dans la liste de la personne que vous avez tirée.",
    url: `/p/${jeton}`,
    etiquette: `idee-${jeton}`,
  };
}

export function messageQuestion(groupe: string, jeton: string): MessagePush {
  return { titre: `🤫 ${groupe}`, corps: "Votre Père Noël secret vous a posé une question.", url: `/p/${jeton}`, etiquette: `question-${jeton}` };
}

export function messageIndice(groupe: string, jeton: string): MessagePush {
  return { titre: `🎅 ${groupe}`, corps: "Votre Père Noël secret vous a laissé un indice…", url: `/p/${jeton}`, etiquette: `indice-${jeton}` };
}

export function messageRevelation(groupe: string, jeton: string): MessagePush {
  return { titre: `🎉 ${groupe}`, corps: "La révélation a commencé : découvrez qui était votre Père Noël secret !", url: `/p/${jeton}`, etiquette: `revelation-${jeton}` };
}

export function messageManche(groupe: string, jeton: string, numero: number): MessagePush {
  return { titre: `🧩 ${groupe}`, corps: `Manche ${numero} : un nouvel indice de votre Père Noël secret vous attend.`, url: `/p/${jeton}`, etiquette: `manche-${jeton}-${numero}` };
}

export function messageReponse(groupe: string, jeton: string): MessagePush {
  return { titre: `💬 ${groupe}`, corps: "La personne que vous avez tirée a répondu à votre question.", url: `/p/${jeton}`, etiquette: `reponse-${jeton}` };
}
