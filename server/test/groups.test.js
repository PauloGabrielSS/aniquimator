import test from "node:test";
import assert from "node:assert/strict";
import { newInviteCode, newGroupId, normalizeCode, normalizeEmail, isEmail } from "../src/groups.js";
import { visibleSql } from "../src/store.js";

test("código de convite: 8 caracteres sem 0/O/1/I", () => {
  for (let i = 0; i < 200; i++) assert.match(newInviteCode(), /^[A-HJ-NP-Z2-9]{8}$/);
});

test("id de grupo é seguro para URL", () => {
  assert.match(newGroupId(), /^g[A-Za-z0-9_-]{12}$/);
});

test("normaliza código e e-mail", () => {
  assert.equal(normalizeCode(" abcd-ef23 "), "ABCDEF23");
  assert.equal(normalizeEmail("  Ana@Gmail.COM "), "ana@gmail.com");
  assert.equal(isEmail("ana@gmail.com"), true);
  assert.equal(isEmail("ana@"), false);
});

test("regra de visibilidade cobre fichas e NPCs publicados", () => {
  const sql = visibleSql(2);
  assert.match(sql, /owner_uid = \$2/);
  assert.match(sql, /published/);
  assert.match(sql, /player-personal/);
});
