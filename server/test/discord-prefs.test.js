import test from "node:test";
import assert from "node:assert/strict";
import { cleanDiscordPrefs, cleanDrollingChars } from "../src/store.js";

test("preferências do Discord: o que falta vale ligado", () => {
  assert.deepEqual(cleanDiscordPrefs(), { connected: true, character: null, picture: true, mention: true, dice: true, text: true });
  assert.deepEqual(cleanDiscordPrefs({ connected: false, character: "abc", dice: false }), { connected: false, character: "abc", picture: true, mention: true, dice: false, text: true });
});

test("personagens do DRolling: limpa nomes, cores e imagens", () => {
  const out = cleanDrollingChars([{ id: 7, name: "Blaze", color: "d6e7ff", image: "https://x/y.png" }, { id: "", name: "x" }, { id: "2", name: "Ayla", color: "red", image: "javascript:1" }]);
  assert.deepEqual(out, [{ id: "7", name: "Blaze", color: "#d6e7ff", image: "https://x/y.png" }, { id: "2", name: "Ayla", color: null, image: null }]);
});
