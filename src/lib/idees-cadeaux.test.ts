import assert from "node:assert/strict";
import { test } from "node:test";

import { IDEES, INTERETS, PROFILS, proposer } from "./idees-cadeaux";

test("catalogue d'idées cohérent", () => {
  assert.equal(new Set(IDEES.map((x) => x.id)).size, IDEES.length);
  assert.ok(IDEES.length >= 50);
  for (const x of IDEES) assert.ok(Boolean(x.recherche) !== Boolean(x.bon) || (!x.recherche && !x.bon), x.id);
  for (const k of Object.keys(INTERETS)) assert.ok(IDEES.filter((x) => x.interets.includes(k as never)).length >= 3, k);
  for (const p of Object.keys(PROFILS)) assert.ok(proposer({ pour: p as never }).length >= 8, p);
});

test("le profil est une condition, l'intérêt et le budget départagent", () => {
  const enfant = proposer({ pour: "enfant" });
  assert.ok(enfant.every((s) => s.idee.pour.length === 0 || s.idee.pour.includes("enfant")));
  const r = proposer({ pour: "couple", interet: "experience", budget: 1 }).slice(0, 3);
  assert.ok(r.every((s) => s.idee.interets.includes("experience") && s.idee.budget === 1 && !s.idee.recherche));
});
