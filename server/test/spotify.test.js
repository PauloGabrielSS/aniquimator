import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanSpotify, spotifyItem } from "../src/spotify.js";

const id = "37i9dQZF1DX0XUsuxWHRQd";

test("aceita música, playlist e álbum, em link, URI ou código de incorporar", () => {
  for (const v of [`https://open.spotify.com/playlist/${id}`, ` open.spotify.com/playlist/${id}?si=abc `, `https://open.spotify.com/intl-pt/playlist/${id}`, `https://open.spotify.com/embed/playlist/${id}?utm_source=generator`, `spotify:playlist:${id}`, `<iframe style="border-radius:12px" src="https://open.spotify.com/embed/playlist/${id}?utm_source=generator" width="100%"></iframe>`])
    assert.deepEqual(spotifyItem(v), { type: "playlist", id }, v);
  assert.deepEqual(cleanSpotify({ url: `https://open.spotify.com/album/${id}` }), { type: "album", id });
  assert.deepEqual(cleanSpotify({ url: `https://open.spotify.com/intl-pt/track/${id}?si=x` }), { type: "track", id });
});

test("recusa o que não é música do Spotify", () => {
  for (const v of ["", `https://open.spotify.com.golpe.com/playlist/${id}`, `https://golpe.com/open.spotify.com/playlist/${id}`, `javascript:alert(1)//open.spotify.com/playlist/${id}`, `https://open.spotify.com/playlist/${id}"onload=x`, "https://open.spotify.com/playlist/curto", `<iframe src="https://golpe.com/embed/playlist/${id}">`]) assert.equal(spotifyItem(v), null, v);
  assert.throws(() => cleanSpotify({ url: `https://open.spotify.com/artist/${id}` }), /playlist ou de um álbum/);
  assert.throws(() => cleanSpotify({ url: "https://spotify.link/AbC" }), /link curto/);
  assert.throws(() => cleanSpotify({ url: "https://youtube.com/x" }), /Cole o link/);
});

test("a cópia do site é igual à do servidor", () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  const ours = read("../src/spotify.js");
  assert.ok(read("../../src/libs/spotify.js").includes(ours.slice(ours.indexOf("const ID"))));
});
