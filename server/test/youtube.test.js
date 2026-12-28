import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanYoutube, youtubeItem } from "../src/youtube.js";

const list = "PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG";
const video = "dQw4w9WgXcQ";

test("aceita playlist e vídeo, em link ou código de incorporar", () => {
  for (const v of [`https://www.youtube.com/playlist?list=${list}`, ` youtube.com/playlist?list=${list}&si=abc `, `https://music.youtube.com/playlist?list=${list}`, `https://www.youtube.com/watch?v=${video}&list=${list}&index=2`, `https://m.youtube.com/playlist?list=${list}`, `<iframe width="560" src="https://www.youtube-nocookie.com/embed/videoseries?si=x&list=${list}" title="YouTube"></iframe>`])
    assert.deepEqual(youtubeItem(v), { type: "playlist", id: list }, v);
  for (const v of [`https://www.youtube.com/watch?v=${video}`, `https://youtu.be/${video}?si=x`, `https://www.youtube.com/embed/${video}`, `https://www.youtube.com/shorts/${video}`, `https://www.youtube.com/watch?v=${video}&list=RD${video}&start_radio=1`])
    assert.deepEqual(youtubeItem(v), { type: "video", id: video }, v);
  assert.deepEqual(cleanYoutube({ url: `https://youtube.com/playlist?list=${list}` }), { type: "playlist", id: list });
});

test("recusa o que não é do YouTube", () => {
  for (const v of ["", `https://youtube.com.golpe.com/playlist?list=${list}`, `https://golpe.com/youtube.com/playlist?list=${list}`, `javascript:alert(1)//youtube.com/playlist?list=${list}`, `https://www.youtube.com/playlist?list=curta`, `https://www.youtube.com/watch?v=${video}"onload=x`, `<iframe src="https://golpe.com/embed/videoseries?list=${list}">`]) assert.equal(youtubeItem(v), null, v);
  assert.throws(() => cleanYoutube({ url: "https://www.youtube.com/@canal" }), /playlist \(com list=…\)/);
  assert.throws(() => cleanYoutube({ url: "https://open.spotify.com/playlist/x" }), /Cole o link/);
});

test("a cópia do site é igual à do servidor", () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  const ours = read("../src/youtube.js");
  assert.ok(read("../../src/libs/youtube.js").includes(ours.slice(ours.indexOf("const LIST"))));
});
