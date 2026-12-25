import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanCard, createFlashes } from "../src/flashes.js";

test("cartão: só campos conhecidos e com limite", () => {
  const c = cleanCard({ name: "Provocar", text: "x".repeat(5000), color: "red", targets: ["ally", "hack"], lvl: 99, extra: 1 });
  assert.equal(c.text.length, 2400);
  assert.equal(c.color, "");
  assert.deepEqual(c.targets, ["ally"]);
  assert.equal(c.lvl, 10);
  assert.equal("extra" in c, false);
  assert.throws(() => cleanCard({ name: " " }));
});

test("mostrar à mesa: chega para os outros, some depois de 45 s e tem intervalo", () => {
  let t = 1000;
  const f = createFlashes(() => t);
  f.add("g1", "ana", { name: "Provocar" });
  assert.equal(f.brief(["g1"], "bia").length, 1);
  assert.equal(f.brief(["g1"], "ana").length, 0, "quem mostrou não recebe");
  assert.equal(f.brief(["g2"], "bia").length, 0, "outra mesa não recebe");
  assert.throws(() => f.add("g1", "ana", { name: "Encorajar" }), /Espere/);
  t += 5000;
  f.add("g1", "ana", { name: "Encorajar" });
  assert.equal(f.brief(["g1"], "bia").length, 2);
  t += 46000;
  assert.equal(f.brief(["g1"], "bia").length, 0);
});

test("cartão de feitiço: tipo, ofensivo e fatos com limite", () => {
  const c = cleanCard({ kind: "spell", name: "Bola de Fogo", offensive: true, facts: [["PM", "10 × alvo"], ["Alvo", ""], ["x", "y"], 1, ["a", "b"], ["c", "d"], ["e", "f"], ["g", "h"]] });
  assert.equal(c.kind, "spell");
  assert.equal(c.offensive, true);
  assert.deepEqual(c.facts[0], ["PM", "10 × alvo"]);
  assert.equal(c.facts.length, 6);
  assert.equal(cleanCard({ kind: "hack", name: "x" }).kind, "skill");
});

test("personagem revelado: nome, apelido e só retrato válido", () => {
  const ok = cleanCard({ kind: "reveal", name: "Golem", sub: "capa azul", img: "data:image/webp;base64,AAAA", text: "x" });
  assert.deepEqual(ok, { kind: "reveal", name: "Golem", sub: "capa azul", by: "", img: "data:image/webp;base64,AAAA" });
  assert.equal(cleanCard({ kind: "reveal", name: "G", img: "javascript:alert(1)" }).img, "");
  assert.equal(cleanCard({ kind: "reveal", name: "G", img: "https://x.y/a.png" }).img, "https://x.y/a.png");
  assert.equal(cleanCard({ kind: "reveal", name: "G", img: "data:image/png;base64," + "A".repeat(170 * 1024) }).img, "");
  assert.throws(() => cleanCard({ kind: "reveal", name: " " }));
});
