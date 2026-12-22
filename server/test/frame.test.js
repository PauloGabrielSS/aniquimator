import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanFrame } from "../src/groups.js";

test("cleanFrame: só estilo, cor e emblema conhecidos", () => {
  assert.equal(cleanFrame(null), undefined);
  assert.equal(cleanFrame({ style: "weird" }), undefined);
  assert.deepEqual(cleanFrame({ style: "glow", color: "#AABBCC", emblem: "crown", x: 1 }), { style: "glow", color: "#aabbcc", emblem: "crown" });
  assert.deepEqual(cleanFrame({ style: "simple", color: "red", emblem: "<b>" }), { style: "simple", color: "#d4a017", emblem: undefined });
});
