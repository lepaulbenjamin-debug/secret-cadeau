import assert from "node:assert/strict";
import { test } from "node:test";

import { bilanPronostics, dateHeureParis, dureeTexte, revelationFaite, versChampParis } from "./revelation";

test("heure de Paris : hiver (UTC+1) et été (UTC+2)", () => {
  assert.equal(dateHeureParis("2026-12-24T20:00")!.toISOString(), "2026-12-24T19:00:00.000Z");
  assert.equal(dateHeureParis("2026-07-01T20:00")!.toISOString(), "2026-07-01T18:00:00.000Z");
  assert.equal(dateHeureParis("2026-03-29T12:00")!.toISOString(), "2026-03-29T10:00:00.000Z", "après le passage à l'heure d'été");
  assert.equal(dateHeureParis("n'importe quoi"), null);
});

test("aller-retour avec le champ datetime-local", () => {
  for (const v of ["2026-12-24T20:00", "2026-07-14T09:30", "2027-01-01T00:05"]) assert.equal(versChampParis(dateHeureParis(v)!), v);
});

test("durée et révélation", () => {
  assert.equal(dureeTexte(((2 * 24 + 3) * 3600 + 12 * 60 + 5) * 1000), "2 j 3 h 12 min 05 s");
  assert.equal(dureeTexte(65_000), "01 min 05 s");
  assert.equal(dureeTexte(-5), "00 s");
  const now = new Date("2026-12-24T19:00:00Z");
  assert.ok(!revelationFaite({ reveleLe: null }, now));
  assert.ok(!revelationFaite({ reveleLe: new Date("2026-12-24T19:00:01Z") }, now));
  assert.ok(revelationFaite({ reveleLe: new Date("2026-12-24T19:00:00Z") }, now));
});

test("bilan des pronostics : A→B, B→C, C→A ; A devine C (juste), B devine C (faux, c'est A), C sans pronostic", () => {
  // Le Père Noël de B est A, celui de C est B, celui de A est C.
  const b = bilanPronostics([
    { id: "A", destinataireId: "B", pronosticId: "C" },
    { id: "B", destinataireId: "C", pronosticId: "C" },
    { id: "C", destinataireId: "A", pronosticId: null },
  ]);
  assert.deepEqual(b, { participants: 3, pronostics: 2, justes: 1 });
});
