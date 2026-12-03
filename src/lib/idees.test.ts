import assert from "node:assert/strict";
import { test } from "node:test";

import { ordonner } from "./idees";

const i = (titre: string, rubrique = "", coupDeCoeur = false) => ({ titre, rubrique, coupDeCoeur });

test("sans rubrique : coups de cœur d'abord, ordre conservé, pas d'en-tête", () => {
  const r = ordonner([i("a"), i("b", "", true), i("c")]);
  assert.deepEqual(r.map((x) => x.titre), ["b", "a", "c"]);
  assert.ok(r.every((x) => x.entete === null));
});

test("rubriques : groupées, sans tenir compte de la casse, le reste à la fin", () => {
  const r = ordonner([i("seul"), i("roman", "Livres"), i("lampe", "Maison"), i("bd", "livres", true)]);
  assert.deepEqual(r.map((x) => x.titre), ["bd", "roman", "lampe", "seul"]);
  assert.deepEqual(r.map((x) => x.entete), ["Livres", null, "Maison", "Autres idées"]);
});
