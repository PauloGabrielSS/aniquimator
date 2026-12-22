const { test } = require("node:test");
const assert = require("node:assert/strict");
const net = require("node:net");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");
const { createPresence, createDecoder, encode, buildActivity, clip } = require("../src/discord.cjs");
const { contextItems } = require("../src/menu.cjs");
const { createLogin, codeFrom, linkFromArgs } = require("../src/login.cjs");

const ID = "123456789012345678";
const pipe = () => (process.platform === "win32" ? `\\\\?\\pipe\\aniq-test-${crypto.randomUUID()}` : path.join(os.tmpdir(), `aniq-${crypto.randomUUID()}.sock`));

test("mensagens partidas ao meio são remontadas", () => {
  const d = createDecoder();
  const b = Buffer.concat([encode(1, { a: 1 }), encode(1, { b: "é" })]);
  assert.deepEqual(d(b.subarray(0, 11)), []);
  assert.deepEqual(d(b.subarray(11)).map((m) => m.data), [{ a: 1 }, { b: "é" }]);
});

test("atividade respeita os limites do Discord", () => {
  assert.equal(clip("x"), undefined);
  assert.equal(clip("a".repeat(300)).length, 128);
  const a = buildActivity({ details: "Na ficha de Lia", state: "" }, { startedAt: 5, site: "https://s" });
  assert.equal(a.state, undefined);
  assert.equal(a.buttons[0].url, "https://s");
});

test("foto do personagem fica grande com a logo no canto; sem foto válida, só a logo", () => {
  const go = (image) => buildActivity({ details: "Na ficha de Lia", image, imageText: "Lia" }, { startedAt: 5, site: "https://s" }).assets;
  assert.deepEqual(go("https://api/x.webp"), { large_image: "https://api/x.webp", large_text: "Lia", small_image: "https://s/logo512.png", small_text: "Aniquimator" });
  for (const bad of ["", undefined, "http://a/x.png", "data:image/png;base64,AAAA", `https://a/${"x".repeat(300)}`]) assert.deepEqual(go(bad), { large_image: "https://s/logo512.png", large_text: "Aniquimator" });
});

test("conecta no Discord, envia a atividade e limpa ao desligar", async () => {
  const p = pipe();
  const got = [];
  const server = net.createServer((s) => {
    const d = createDecoder();
    s.on("data", (c) =>
      d(c).forEach((m) => {
        got.push(m);
        if (m.op === 0) s.write(encode(1, { cmd: "DISPATCH", evt: "READY" }));
      })
    );
    s.on("error", () => {});
  });
  await new Promise((r) => server.listen(p, r));
  // O primeiro canal não existe: precisa passar para o seguinte.
  const d = createPresence({ site: "https://s", paths: [pipe(), p] });
  d.setActivity({ details: "Em combate", state: "Fabula Ultima" });
  d.configure({ clientId: ID, enabled: true });
  const until = async (fn) => {
    for (let i = 0; i < 100 && !fn(); i++) await new Promise((r) => setTimeout(r, 20));
    assert.ok(fn());
  };
  await until(() => got.length === 2);
  assert.equal(got[0].data.client_id, ID);
  assert.equal(got[1].data.args.activity.details, "Em combate");
  assert.equal(d.state, "connected");
  d.configure({ enabled: false });
  await until(() => got.length === 3);
  assert.equal(got[2].data.args.activity, null);
  assert.equal(d.state, "off");
  d.stop();
  server.close();
});

test("sem Application ID não tenta conectar", () => {
  let tries = 0;
  const d = createPresence({ site: "https://s", connect: () => tries++ });
  d.configure({ clientId: "", enabled: true });
  assert.equal(tries, 0);
  assert.equal(d.state, "unconfigured");
});

test("login: só o app que abriu o navegador consegue concluir, uma vez", () => {
  let t = 0;
  const l = createLogin({ site: "https://s", now: () => t });
  const link = "aniquimator://login?code=" + "k".repeat(43);
  assert.equal(l.finish(link), null);
  const challenge = new URL(l.start().replace("/#", "")).searchParams.get("c");
  const r = l.finish(link);
  assert.equal(crypto.createHash("sha256").update(r.verifier).digest("base64url"), challenge);
  assert.equal(l.finish(link), null);
  l.start();
  t = 11 * 60 * 1000;
  assert.equal(l.finish(link), null);
});

test("links estranhos são ignorados", () => {
  for (const x of ["https://login?code=" + "k".repeat(43), "aniquimator://outro?code=" + "k".repeat(43), "aniquimator://login?code=<a>", "x"]) assert.equal(codeFrom(x), null);
  assert.ok(codeFrom("aniquimator://login/?code=" + "k".repeat(43)));
  assert.equal(linkFromArgs(["a.exe", "--x", "aniquimator://login?code=1"]), "aniquimator://login?code=1");
});

test("menu do botão direito", () => {
  const done = [];
  const on = new Proxy({}, { get: (_t, k) => (...a) => done.push([k, ...a]) });
  const labels = (p, s = {}) => contextItems(p, s, on).map((i) => i.label || "-");
  const plain = contextItems({ pageURL: "https://s/#/x" }, { canBack: true, online: true }, on);
  plain.find((i) => i.label === "Recarregar página").click();
  plain.find((i) => i.label === "Copiar link desta página").click();
  assert.deepEqual(done.map((d) => d[0]), ["reload", "copy"]);
  assert.equal(done[1][1], "https://s/#/x");
  assert.equal(plain[0].label, "Voltar"); // sem separador sobrando no começo
  assert.equal(plain.find((i) => i.label === "Avançar").enabled, false);
  assert.ok(labels({ isEditable: true, selectionText: "a" }).includes("Colar"));
  assert.ok(labels({ mediaType: "image", srcURL: "https://a/b.png" }).includes("Salvar imagem como…"));
  assert.ok(!labels({ linkURL: "javascript:alert(1)" }).includes("Abrir link no navegador"));
  assert.ok(!labels({}, { online: false }).includes("Copiar link desta página"));
});

const { cleanNotice, cleanRoute, badgeImage } = require("../src/notify.cjs");

test("Discord: tempo da mesa, quantos estão nela e convite só do site", () => {
  const now = Date.now();
  const a = buildActivity({ details: "Na mesa", since: now - 1000, party: [2, 5], partyId: "g1", invite: "https://s/#/join/ABCD" }, { startedAt: 5, site: "https://s" });
  assert.equal(a.timestamps.start, now - 1000);
  assert.deepEqual(a.party, { id: "g1", size: [2, 5] });
  assert.deepEqual(a.buttons.map((b) => b.url), ["https://s/#/join/ABCD", "https://s"]);
  assert.ok(a.buttons.every((b) => b.label.length <= 32));
  const b = buildActivity({ details: "x", since: now - 3 * 86400000, party: [6, 5], invite: "https://mal/#/join/A" }, { startedAt: 5, site: "https://s" });
  assert.equal(b.timestamps.start, 5);
  assert.equal(b.party, undefined);
  assert.equal(b.buttons.length, 1);
});

test("avisos do Windows: texto curto, foto só https e rota só do site", () => {
  assert.equal(cleanNotice({ title: "  " }), null);
  const n = cleanNotice({ key: "turn:g", title: "É a sua vez!", body: "x".repeat(400), picture: "javascript:1", flash: "sim" });
  assert.equal(n.body.length, 240);
  assert.equal(n.picture, "");
  assert.equal(n.flash, false);
  assert.equal(cleanNotice({ title: "a", picture: "https://a/b.png" }).picture, "https://a/b.png");
  assert.equal(cleanRoute("/battle/abc"), "/battle/abc");
  for (const bad of ["https://mal", "//mal", "javascript:1", "/a b", 5]) assert.equal(cleanRoute(bad), "");
  assert.ok(badgeImage("data:image/png;base64,AAAA"));
  assert.equal(badgeImage("data:image/svg+xml;base64,AAAA"), null);
});
