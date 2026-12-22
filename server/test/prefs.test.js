import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanPrefs } from "../src/store.js";

test("cleanPrefs: só chaves do Aniquimator com valor de texto", () => {
  assert.deepEqual(cleanPrefs({ "aniq.mode": "dark", "aniq:a11y:still": "1", "aniquimator.pcSort": "name", other: "x", "aniq.x": 3, "aniq.bad key": "y" }), {
    "aniq.mode": "dark",
    "aniq:a11y:still": "1",
    "aniquimator.pcSort": "name",
  });
  assert.deepEqual(cleanPrefs(null), {});
  assert.deepEqual(cleanPrefs(["a"]), {});
  assert.equal(Object.keys(cleanPrefs({ "aniq.big": "x".repeat(5000) })).length, 0);
});
