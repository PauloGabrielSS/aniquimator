import test from "node:test";
import assert from "node:assert/strict";
import { createMusicPreview } from "../src/music-preview.js";

const track = "4uLU6hMCjMI75M1A2tKUQC";
const video = "dQw4w9WgXcQ";
const make = (reply) => {
  const asked = [];
  let t = 0;
  const preview = createMusicPreview({ now: () => t, fetchImpl: async (url) => (asked.push(url), reply(url)) });
  return { preview, asked, pass: (ms) => (t += ms) };
};
const ok = (body) => async () => ({ ok: true, json: async () => body });

test("título e capa, com a resposta guardada por um dia", async () => {
  const { preview, asked, pass } = make(ok({ title: "Tema", author_name: "Canal", thumbnail_url: `https://i.ytimg.com/vi/${video}/hqdefault.jpg` }));
  const want = { title: "Tema", by: "Canal", image: `https://i.ytimg.com/vi/${video}/mqdefault.jpg` };
  assert.deepEqual(await preview("youtube", "video", video), want);
  assert.deepEqual(await preview("youtube", "video", video), want);
  assert.equal(asked.length, 1);
  assert.equal(asked[0], `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${video}`)}`);
  pass(86_400_001);
  await preview("youtube", "video", video);
  assert.equal(asked.length, 2);
});

test("só pergunta por itens válidos e só aceita imagem dos servidores deles", async () => {
  const { preview, asked } = make(ok({ title: "x", thumbnail_url: "https://golpe.com/scdn.co/a.jpg" }));
  for (const a of [["spotify", "artist", track], ["spotify", "track", "../x"], ["youtube", "video", "curto"], ["outro", "video", video], ["constructor", "track", track]]) assert.equal(await preview(...a), null);
  assert.equal(asked.length, 0);
  assert.equal((await preview("spotify", "track", track)).image, undefined);
  assert.equal((await make(ok({ thumbnail_url: "https://image-cdn-ak.spotifycdn.com/image/ab" })).preview("spotify", "track", track)).image, "https://image-cdn-ak.spotifycdn.com/image/ab");
});

test("sem resposta, devolve vazio e tenta de novo depois", async () => {
  const { preview, asked, pass } = make(async () => { throw new Error("rede"); });
  assert.deepEqual(await preview("spotify", "track", track), {});
  await preview("spotify", "track", track);
  assert.equal(asked.length, 1);
  pass(600_001);
  await preview("spotify", "track", track);
  assert.equal(asked.length, 2);
});
