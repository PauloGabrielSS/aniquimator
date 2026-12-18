import test from "node:test";
import assert from "node:assert/strict";
import { LIMITS, cleanLinks, newInviteCode, newGroupId, normalizeCode, normalizeEmail, isEmail } from "../src/groups.js";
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

test("links úteis: só http(s), com limites e nome automático", () => {
  const [a, b] = cleanLinks([
    { id: "abcd", title: "  Mapa   do reino ", url: " https://exemplo.com/mapa ", note: "x".repeat(500), extra: 1 },
    { id: "abcd", url: "http://www.site.com.br" },
  ]);
  assert.deepEqual([a.id, a.title, a.url, a.note.length, "extra" in a], ["abcd", "Mapa do reino", "https://exemplo.com/mapa", LIMITS.linkNote, false]);
  assert.equal(b.title, "site.com.br");
  assert.notEqual(b.id, "abcd");
  for (const url of ["javascript:alert(1)", "data:text/html,oi", "file:///etc/passwd", "exemplo.com", "", "https://ana:senha@exemplo.com", "https://e.com/" + "a".repeat(3000)]) {
    assert.throws(() => cleanLinks([{ url }]), undefined, url);
  }
  assert.throws(() => cleanLinks("oi"));
  assert.throws(() => cleanLinks(Array(LIMITS.links + 1).fill({ url: "https://e.com" })));
});
