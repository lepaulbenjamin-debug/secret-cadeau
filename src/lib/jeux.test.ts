import assert from "node:assert/strict";
import { test } from "node:test";

import { JEUX, accepteJoueurs, recommander } from "./jeux";

test("catalogue cohérent", () => {
  const ids = new Set(JEUX.map((j) => j.id));
  assert.equal(ids.size, JEUX.length, "identifiants uniques");
  for (const j of JEUX) {
    assert.ok(j.joueurs[0] >= 1 && j.joueurs[0] <= j.joueurs[1], j.nom);
    assert.ok(j.genres.length > 0 && j.pitch.length > 20, j.nom);
  }
});

test("conditions : nombre de joueurs et âge", () => {
  for (const s of recommander({ pour: "petit", joueurs: 2 }, JEUX, 50)) {
    assert.ok(s.jeu.age <= 4 && accepteJoueurs(s.jeu, 2), s.jeu.nom);
  }
  for (const s of recommander({ joueurs: 8 }, JEUX, 50)) assert.ok(accepteJoueurs(s.jeu, 8), s.jeu.nom);
  assert.ok(recommander({ joueurs: 1 }).every((s) => s.jeu.joueurs[0] === 1));
});

test("à deux, stratégie : les jeux pour deux en tête", () => {
  const r = recommander({ pour: "adulte", joueurs: 2, genre: "strategie" });
  assert.equal(r[0].jeu.id, "7-wonders-duel");
});

test("adultes, soirée à 8, ambiance, petit budget : pas de jeu pour tout-petits", () => {
  const r = recommander({ pour: "adulte", joueurs: 8, genre: "ambiance", budget: 1 });
  assert.ok(r.length >= 3);
  assert.ok(r.every((s) => s.jeu.age > 5));
  assert.ok(r.slice(0, 3).every((s) => s.jeu.genres.includes("ambiance") && s.jeu.budget === 1));
});

test("sans réponse : six suggestions", () => {
  assert.equal(recommander({}).length, 6);
});

test("catalogue étoffé : plus de 100 jeux, chaque genre bien fourni", () => {
  assert.ok(JEUX.length >= 100);
  for (const g of ["ambiance", "strategie", "cooperatif", "enquete", "rapidite", "reflexion", "mots"] as const) {
    assert.ok(JEUX.filter((j) => j.genres.includes(g)).length >= 8, g);
  }
  const r = recommander({ pour: "adulte", joueurs: 4, genre: "mots" });
  assert.ok(r.slice(0, 3).every((s) => s.jeu.genres.includes("mots")));
  assert.ok(recommander({ pour: "petit", joueurs: 1 }, JEUX, 50).every((s) => s.jeu.age <= 4 && s.jeu.joueurs[0] === 1));
});
