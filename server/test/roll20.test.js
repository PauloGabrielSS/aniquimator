import test from "node:test";
import assert from "node:assert/strict";
import { cleanRoll20, roll20Invite } from "../src/roll20.js";

test("só aceita o convite de campanha do Roll20", () => {
  for (const v of ["https://app.roll20.net/join/1234567/AbC1_2", " app.roll20.net/join/1234567/AbC1_2/ ", "http://app.roll20.net/join/1234567/AbC1_2?x=1"]) assert.deepEqual(roll20Invite(v), { id: "1234567", code: "AbC1_2" }, v);
  for (const v of ["", "https://app.roll20.net/campaigns/details/1234567/x", "https://app.roll20.net.golpe.com/join/1/abc", "https://golpe.com/app.roll20.net/join/1/abc", "javascript:alert(1)//app.roll20.net/join/1/abc"]) assert.equal(roll20Invite(v), null, v);
});

test("guarda o nome que o mestre deu e explica o convite de e-mail", () => {
  const url = "https://app.roll20.net/join/12/abcdef";
  assert.deepEqual(cleanRoll20({ url, name: "  Mesa   de sexta " }), { id: "12", code: "abcdef", name: "Mesa de sexta" });
  assert.deepEqual(cleanRoll20({ url }), { id: "12", code: "abcdef" });
  assert.throws(() => cleanRoll20({ url: "https://app.roll20.net/join/accept_invite/12/abcdef" }), /uma pessoa/);
  assert.throws(() => cleanRoll20({ url: "https://site.com" }), /Roll20/);
});
