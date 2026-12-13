import { test } from "node:test";
import assert from "node:assert/strict";
import { createBotBridge, hashToken, newLinkCode } from "../src/bot.js";

test("código de vínculo tem 8 caracteres sem ambíguos", () => {
  const c = newLinkCode();
  assert.equal(c.length, 8);
  assert.doesNotMatch(c, /[01IO]/);
});

test("fila do bot entrega rolagens ao token certo e acorda o long poll", async () => {
  const groups = {
    groupByDiscordToken: async (h) => (h === hashToken("tok-a") ? { id: "g1", name: "Mesa" } : null),
  };
  const bot = createBotBridge({ groups });
  const empty = await bot.poll(["tok-a", "tok-x"], 0);
  assert.deepEqual(empty.rolls, []);
  assert.deepEqual(empty.invalid, ["tok-x"]);

  const pending = bot.poll(["tok-a"], 5000);
  setTimeout(() => bot.enqueue("g1", { title: "Teste" }), 30);
  const t0 = Date.now();
  const got = await pending;
  assert.ok(Date.now() - t0 < 2000);
  assert.equal(got.rolls.length, 1);
  assert.equal(got.rolls[0].token, "tok-a");
  assert.equal(got.rolls[0].roll.title, "Teste");
  assert.equal(bot.listening("g1"), true);

  const again = await bot.poll(["tok-a"], 0);
  assert.equal(again.rolls.length, 0);
});
