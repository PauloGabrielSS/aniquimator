import { test } from "node:test";
import assert from "node:assert/strict";
import { musicOf } from "../src/groups.js";

test("musicOf: só playlists válidas saem para a mesa", () => {
  assert.equal(musicOf(null, null), undefined);
  assert.deepEqual(musicOf({ type: "playlist", id: "37i9dQZF1DXcBWIGoYBM5M", extra: "x" }, null), { spotify: { type: "playlist", id: "37i9dQZF1DXcBWIGoYBM5M" }, youtube: undefined });
  assert.deepEqual(musicOf(null, { type: "video", id: "dQw4w9WgXcQ" }), { spotify: undefined, youtube: { type: "video", id: "dQw4w9WgXcQ" } });
  assert.equal(musicOf({ type: "track", id: "37i9dQZF1DXcBWIGoYBM5M" }, { type: "playlist", id: "<script>" }), undefined);
});
