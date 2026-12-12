import assert from "node:assert/strict";
import { test } from "node:test";

import { prochainNumero } from "./manches";

test("une manche supprimée est remplacée à sa place", () => {
  assert.equal(prochainNumero([]), 1);
  assert.equal(prochainNumero([1, 2, 3]), 4);
  assert.equal(prochainNumero([2, 3]), 1, "la manche 1 supprimée revient en première");
  assert.equal(prochainNumero([1, 3]), 2);
});

import { sujetsPossibles, SUGGESTIONS, typeManche } from "./manches";

test("indice sur un tiers : ni l'auteur, ni la personne qui le reçoit", () => {
  const g = ["A", "B", "C", "D"].map((id) => ({ id }));
  assert.deepEqual(sujetsPossibles(g, "A", "B").map((p) => p.id), ["C", "D"]);
  assert.deepEqual(sujetsPossibles(g.slice(0, 3), "A", "B").map((p) => p.id), ["C"]);
  assert.deepEqual(sujetsPossibles(g.slice(0, 2), "A", "B"), [], "à deux, personne : impossible");
});

test("suggestions : trois sortes, tiers en tête, thèmes uniques", () => {
  assert.equal(new Set(SUGGESTIONS.map((s) => s.theme)).size, SUGGESTIONS.length);
  assert.equal(SUGGESTIONS[0].type, "tiers");
  assert.ok(SUGGESTIONS.filter((s) => s.type === "tiers").every((s) => s.aide.includes("n'est ni vous, ni la personne")));
  assert.equal(typeManche("n'importe quoi"), "libre");
});
