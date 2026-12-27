import test from "node:test";
import assert from "node:assert/strict";
import { cleanBonds, fullFeatures, limitForPlayer } from "../src/features.js";
import { createCharStates } from "../src/charstate.js";

test("cleanBonds guarda só nome e sentimentos marcados, até 6", () => {
  const out = cleanBonds([
    { name: "  Nerea ", admiration: true, loyality: true, hatred: false, extra: "x" },
    { name: "" },
    null,
    ...Array.from({ length: 9 }, (_, i) => ({ name: "N" + i, affection: true })),
  ]);
  assert.equal(out.length, 6);
  assert.deepEqual(out[0], { name: "Nerea", admiration: true, loyality: true });
  assert.deepEqual(cleanBonds("lixo"), []);
});

test("Laços são privados até o mestre liberar", () => {
  const bonds = [{ name: "Vela", mistrust: true }];
  const group = (features) => ({ isOwner: false, features: fullFeatures(features), effects: [], members: [], characters: [{ id: "a", uid: "ana", name: "A", bonds, info: {}, classes: [] }, { id: "b", uid: "bia", name: "B", bonds, info: {}, classes: [] }] });
  const closed = limitForPlayer(group({}), "ana");
  assert.deepEqual(closed.characters[0].bonds, bonds, "o dono sempre vê os próprios");
  assert.equal(closed.characters[1].bonds, undefined, "o dos outros não");
  const open = limitForPlayer(group({ bondsShared: true }), "ana");
  assert.deepEqual(open.characters[1].bonds, bonds);
  assert.equal(fullFeatures({}).bondsShared, false);
});

test("mudar um Laço atualiza a lista de personagens da mesa", () => {
  const s = createCharStates();
  const sheet = (bonds) => ({ name: "Kaito", lvl: 5, groups: ["g1"], classes: [], info: { bonds } });
  s.saved("c", "ana", sheet([]));
  const v = s.rosterRev("g1");
  s.saved("c", "ana", sheet([{ name: "Nerea", affection: true }]));
  assert.notEqual(s.rosterRev("g1"), v);
});
