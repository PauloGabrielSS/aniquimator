import { test } from "node:test";
import assert from "node:assert/strict";
import { visibleSql } from "../src/store.js";

// Sem banco: confere a forma. Campo ausente na ficha dá NULL no SQL, e a lista de
// mudanças usa NOT (...): sem o COALESCE, NULL contaria como "pode ver".
test("a regra de quem vê nunca resulta em NULL", () => {
  assert.match(visibleSql(3), /^COALESCE\(\([\s\S]*\), false\)$/);
});
