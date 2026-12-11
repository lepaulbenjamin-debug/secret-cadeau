import assert from "node:assert/strict";
import { test } from "node:test";

import { prochainNumero } from "./manches";

test("une manche supprimée est remplacée à sa place", () => {
  assert.equal(prochainNumero([]), 1);
  assert.equal(prochainNumero([1, 2, 3]), 4);
  assert.equal(prochainNumero([2, 3]), 1, "la manche 1 supprimée revient en première");
  assert.equal(prochainNumero([1, 3]), 2);
});
