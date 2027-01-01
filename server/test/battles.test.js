import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { upsertPin, cleanAction, cleanBattle, createBattles } from "../src/battles.js";

test("só passa o que os jogadores podem ver", () => {
  const b = cleanBattle({
    title: "Ponte", round: 2, showHp: false, segredo: 1,
    npcs: [{ key: "k", npcId: "n1", name: "Lobo", state: "xx", hp: [10, 40], conds: ["slow", "outra"], turns: [1], notes: "fraqueza", mp: 9 }],
    clocks: [{ name: "Fuga", sections: 4, filled: 9, state: [] }],
    party: [{ id: "c1", acted: 1, groupId: "g1" }],
  });
  assert.deepEqual(JSON.parse(JSON.stringify(b)), {
    title: "Ponte", round: 2,
    npcs: [{ key: "k", npcId: "n1", name: "Lobo", state: "ok", conds: ["slow"], turns: [true] }],
    clocks: [{ name: "Fuga", sections: 4, filled: 4 }],
    party: [{ id: "c1", acted: true }],
    log: [],
  });
  assert.deepEqual(cleanBattle({ showHp: true, npcs: [{ hp: [10, 40] }] }).npcs[0].hp, [10, 40]);
});

test("ordem da rodada: só quem está no combate", () => {
  const b = cleanBattle({ npcs: [{ key: "k" }], party: [{ id: "c1" }], log: [{ pc: "c1" }, { npc: "escondido" }, { npc: "k", skip: true }, { pc: "outro" }, "lixo"] });
  assert.deepEqual(b.log, [{ pc: "c1" }, { npc: "k", skip: true }]);
});

test("grupos do combate: nomes curtos e só os lados que existem", () => {
  const b = cleanBattle({ groups: { pc: "Heróis da ponte", npc: "x".repeat(50) }, npcs: [{ key: "n1", g: "pc" }, { key: "n2", g: "outro" }], party: [{ id: "a", g: "npc" }, { id: "b", g: "pc" }] });
  assert.equal(b.groups.pc, "Heróis da ponte");
  assert.equal(b.groups.npc.length, 30);
  assert.deepEqual(b.npcs.map((n) => n.g), ["pc", undefined]);
  assert.deepEqual(b.party.map((m) => m.g), ["npc", undefined]);
  assert.equal(cleanBattle({}).groups, undefined);
});

test("a rodada guarda quando começou", async () => {
  let now = 1000;
  const b = createBattles({ saveBattle: async () => {}, loadBattles: async () => [] }, () => now);
  await b.put("g1", "e1", { round: 1 }, true);
  now = 5000;
  assert.equal((await b.put("g1", "e1", { round: 1 }, false)).roundAt, 1000, "mesma rodada");
  now = 9000;
  assert.equal((await b.put("g1", "e1", { round: 2 }, false)).roundAt, 9000, "rodada nova");
});

test("combate esquecido aberto some sozinho", async () => {
  let now = 1000;
  let db = null;
  const groups = { saveBattle: async (_g, b) => (db = b), loadBattles: async () => [{ id: "g1", battle: { encounterId: "e0", openedAt: 1, at: 1000, data: {} } }] };
  const b = createBattles(groups, () => now);
  assert.equal((await b.get("g1")).encounterId, "e0", "volta do banco quando a API reinicia");
  now += 13 * 60 * 60 * 1000;
  assert.equal(await b.get("g1"), null);
  assert.equal(db, null);
});

test("mestre abre, jogador acompanha, estranho não vê", async () => {
  const pcs = [
    { id: "c1", owner: "ana", data: { groups: ["g1"], statuses: { slow: true }, stats: { hp: { current: 5, max: 40 } } } },
    { id: "c2", owner: "ze", data: { groups: ["g1"], groupHidden: true } },
  ];
  const groups = {
    memberUids: async () => ["mestre", "ana", "bia"],
    hideStatuses: async () => ({ owner: "mestre", hide: false, features: { showVitals: false } }),
    charStates: async () => pcs,
    key: async (uid) => ({ key: "k", ids: uid === "x" ? [] : ["g1"] }),
    saveBattle: async () => {},
    seen: async () => {},
  };
  const store = { npcImages: async () => ({ n1: { hash: "0123456789abcdef" } }) };
  const auth = { readSession: (t) => (t ? { uid: t, name: t } : null) };
  const server = http.createServer(createApp({ store, groups, auth, chat: null, log: { error: console.error } }));
  await new Promise((r) => server.listen(0, r));
  const call = async (uid, method, path, body) => {
    const r = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method, headers: { Authorization: `Bearer ${uid}` }, body: body && JSON.stringify(body) });
    return { status: r.status, ...(await r.json()) };
  };
  const P = "/api/groups/g1/battle";
  const battle = { title: "Ponte", round: 1, npcs: [{ key: "k", npcId: "n1", name: "Lobo", state: "ok", turns: [false] }], party: [{ id: "c1" }, { id: "c2" }, { id: "fora" }], turn: { pc: "c2" }, zones: [{ id: "z", name: "Ponte", tokens: ["pc:c1", "pc:c2", "k"] }], board: { bg: "none", pins: [{ k: "pc:c1", x: 1, y: 1 }, { k: "pc:c2", x: 2, y: 2 }] } };
  try {
    assert.equal((await call("ana", "GET", P)).battle, null);
    assert.equal((await call("ana", "PUT", P, { encounterId: "e1", open: true, battle })).status, 403);
    assert.equal((await call("mestre", "PUT", P, { encounterId: "e1", battle })).status, 409, "atualizar não reabre");
    assert.equal((await call("mestre", "PUT", P, { encounterId: "e1", open: true, battle })).status, 200);
    assert.equal((await call("x", "GET", P)).status, 404);

    const a = await call("ana", "GET", P);
    assert.equal(a.battle.encounterId, undefined);
    assert.match(a.battle.npcs[0].img, /\/api\/img\/npc\/n1\/0123456789abcdef$/);
    assert.deepEqual(a.battle.party.map((m) => [m.id, m.mine]), [["c1", true]], "personagem oculto e de fora não aparecem");
    assert.ok(!JSON.stringify(a.battle).includes("c2"), "nem na vez, nas zonas ou no mapa");
    assert.deepEqual(a.battle.turn, { hidden: true });
    assert.deepEqual(a.battle.zones[0].tokens, ["pc:c1", "k"]);
    assert.deepEqual(a.battle.party[0].state.v.hp, [5, 40]);
    assert.equal((await call("ana", "GET", `${P}?v=${a.v}`)).same, true);
    const bia = await call("bia", "GET", P);
    assert.equal(bia.battle.party[0].state.v, undefined, "PV dos outros segue a regra do grupo");
    assert.deepEqual(bia.battle.party[0].state.c, ["slow"]);
    const m = await call("mestre", "GET", P);
    assert.equal(m.battle.party.length, 2);
    assert.deepEqual([m.battle.turn.pc, m.battle.board.pins.length], ["c2", 2]);

    const open = (await call("ana", "POST", "/api/presence", { state: "online" })).battles;
    assert.deepEqual(open.map((b) => [b.groupId, b.title, b.encounterId]), [["g1", "Ponte", "e1"]]);
    assert.deepEqual(open[0].chars, ["c1"], "indicador nos cartões: oculto e de fora não aparecem");
    assert.deepEqual((await call("mestre", "POST", "/api/presence", {})).battles[0].chars, ["c1", "c2"]);
    assert.deepEqual((await call("x", "POST", "/api/presence", {})).battles, []);

    // Prévia no topo da página da mesa: o mapa e os rostos, com as mesmas regras do combate.
    const [seen] = (await call("ana", "GET", "/api/groups/g1/battles")).battles;
    assert.deepEqual([seen.party, seen.turn], [["c1"], undefined]);
    assert.ok(!JSON.stringify(seen).includes("c2"), "personagem oculto não sai na prévia");
    const [own] = (await call("mestre", "GET", "/api/groups/g1/battles")).battles;
    assert.deepEqual([own.map.pins.length, own.turn], [2, { pc: "c2" }]);
    assert.equal((await call("mestre", "DELETE", `${P}?encounter=e2`)).ok, false, "outro encontro não encerra este");
    assert.equal((await call("mestre", "DELETE", `${P}?encounter=e1`)).ok, true);
    assert.equal((await call("ana", "GET", P)).battle, null);
  } finally {
    server.close();
  }
});

test("pedidos dos jogadores e golpes do mestre: cada um só mexe no que é seu", async () => {
  const groups = {
    memberUids: async () => ["mestre", "ana", "ze"],
    hideStatuses: async () => ({ owner: "mestre", hide: false, features: {} }),
    charStates: async () => [{ id: "c1", owner: "ana", data: { groups: ["g1"] } }, { id: "c2", owner: "ze", data: { groups: ["g1"] } }],
    key: async () => ({ key: "k", ids: ["g1"] }),
    seen: async () => {},
    saveBattle: async () => {},
  };
  const server = http.createServer(createApp({ store: { npcImages: async () => ({}) }, groups, auth: { readSession: (t) => (t ? { uid: t } : null) }, chat: null, log: { error: console.error } }));
  await new Promise((r) => server.listen(0, r));
  const P = "/api/groups/g1/battle";
  const call = async (uid, method, path, body) => {
    const r = await fetch(`http://127.0.0.1:${server.address().port}${P}${path}`, { method, headers: { Authorization: `Bearer ${uid}` }, body: body && JSON.stringify(body) });
    return { status: r.status, ...(await r.json()) };
  };
  const battle = { title: "x", round: 1, npcs: [{ key: "k1", name: "Lobo" }], party: [{ id: "c1" }, { id: "c2" }] };
  try {
    const atk = { ref: "r1", charId: "c1", name: "Lia", kind: "attack", title: "Espada", total: 14, damage: 18, type: "fire", targets: ["k1", "escondido"] };
    assert.equal((await call("ana", "POST", "/actions", atk)).status, 409, "sem combate aberto");
    await call("mestre", "PUT", "", { encounterId: "e1", open: true, battle });
    const { action } = await call("ana", "POST", "/actions", atk);
    assert.deepEqual([action.targets, action.damage, action.status], [["k1"], 18, "pending"], "alvo que ela não vê é ignorado");
    assert.equal((await call("ze", "POST", "/actions", atk)).status, 403, "não ataca com o personagem dos outros");
    assert.equal((await call("ana", "POST", "/actions", { ...atk, damage: 20 })).action.id, action.id, "re-rolagem troca o pedido");
    assert.equal((await call("mestre", "GET", "")).battle.actions.length, 1);
    assert.equal((await call("ze", "GET", "")).battle.actions.length, 0);
    assert.equal((await call("ana", "POST", `/actions/${action.id}`, { status: "done" })).status, 404, "jogador não aprova o próprio golpe");
    assert.equal((await call("mestre", "POST", `/actions/${action.id}`, { status: "done", results: { k1: "hit" } })).status, 200);
    assert.equal((await call("mestre", "POST", `/actions/${action.id}`, { status: "done" })).status, 409, "não aplica duas vezes");
    assert.deepEqual((await call("ana", "GET", "")).battle.actions[0].results, { k1: "hit" });

    const t1 = await call("ana", "POST", "/actions", { charId: "c1", kind: "turn", title: "Fim do turno", ref: "turn-x" });
    await call("mestre", "POST", `/actions/${t1.action.id}`, { status: "done" });
    const t2 = await call("ana", "POST", "/actions", { charId: "c1", kind: "turn", title: "Fim do turno", ref: "turn-x" });
    assert.equal(t2.status, 201, "fim de turno repetido depois de respondido é um turno novo, não erro");
    assert.notEqual(t2.action.id, t1.action.id);
    await call("mestre", "PUT", "", { encounterId: "e1", battle });
    assert.deepEqual((await call("ze", "GET", "")).battle.party.map((m) => m.acted), [true, false], "publicar de novo não perde pedidos");

    assert.equal((await call("ana", "POST", "/hits", { charIds: ["c2"], amount: 5 })).status, 403);
    assert.equal((await call("mestre", "POST", "/hits", { charIds: ["c1"], amount: 0 })).status, 400);
    const { hits } = await call("mestre", "POST", "/hits", { charIds: ["c1", "c2", "fora"], amount: 12, type: "ice", conds: ["slow", "x"] });
    assert.deepEqual(hits.map((h) => [h.charId, h.conds]), [["c1", ["slow"]], ["c2", ["slow"]]]);
    assert.deepEqual((await call("ana", "GET", "")).battle.hits.map((h) => h.id), [hits[0].id]);
    assert.equal((await call("ze", "POST", `/hits/${hits[0].id}`, { status: "accepted" })).status, 404);
    assert.equal((await call("ana", "POST", `/hits/${hits[0].id}`, { status: "accepted", taken: "−6 PV" })).status, 200);
    assert.equal((await call("ana", "POST", `/hits/${hits[0].id}`, { status: "accepted" })).status, 409);
    assert.equal((await call("mestre", "GET", "")).battle.hits[0].taken, "−6 PV");
  } finally {
    server.close();
  }
});

test("Estudo: cada nível só entrega os campos dele", () => {
  const full = { rank: "elite", species: "Beast", maxHp: 80, maxMp: 60, traits: "feroz", attrs: { dexterity: 10 }, def: 11, mdef: 9, affinities: { fire: "rs", ice: "zz" }, attacks: [{ name: "Mordida", a1: "dexterity", a2: "might", bonus: 2, damage: 10, type: "fire", segredo: 1 }], spells: [{ name: "Uivo", mp: 10 }], special: ["segredo"] };
  const at = (level) => JSON.parse(JSON.stringify(cleanBattle({ npcs: [{ name: "x", known: { ...full, level } }] }).npcs[0].known ?? null));
  assert.equal(at(0), null);
  assert.deepEqual(Object.keys(at(1)), ["level", "rank", "species", "maxHp", "maxMp"]);
  assert.deepEqual(at(2).affinities, { fire: "rs" });
  assert.equal(at(2).attacks, undefined);
  assert.deepEqual(at(3).attacks, [{ name: "Mordida", far: false, a1: "dexterity", a2: "might", bonus: 2, damage: 10, type: "fire" }]);
  assert.equal(at(3).special, undefined);
  assert.equal("dl" in cleanBattle({ init: { leader: "c1", dl: 12, rolls: [] } }).init, false, "a dificuldade da Iniciativa não vai para os jogadores");
});

test("zonas do combate: só fichas que estão no combate", async () => {
  const { cleanBattle } = await import("../src/battles.js");
  const b = cleanBattle({ party: [{ id: "c1" }], npcs: [{ key: "n1", name: "Lobo" }], zones: [{ id: "a", name: "Ponte", tokens: ["pc:c1", "n9", "pc:c1"] }, { name: "", tokens: ["n1"] }] });
  assert.deepEqual(b.zones, [{ id: "a", name: "Ponte", tokens: ["pc:c1"] }, { id: "z1", name: "Zona 2", tokens: ["n1"] }]);
  assert.equal(cleanBattle({}).zones, undefined);
});

test("vários combates na mesma mesa, cada um com os seus pedidos", async () => {
  let now = 1000;
  let db = null;
  const b = createBattles({ saveBattle: async (_g, v) => (db = v), loadBattles: async () => [] }, () => now);
  await b.put("g1", "e1", { round: 1, title: "A" }, true, "mestre");
  now = 2000;
  await b.put("g1", "e2", { round: 3, title: "B" }, true, "mestre");
  assert.deepEqual((await b.list("g1")).map((x) => x.encounterId), ["e1", "e2"], "abrir outro não toma o lugar");
  assert.equal((await b.get("g1")).encounterId, "e2", "sem encontro, o mexido por último");
  assert.equal((await b.get("g1", "e1")).data.title, "A");
  assert.deepEqual(Object.keys(db), ["e1", "e2"], "o banco guarda os dois");
  await b.edit("g1", "e1", (x) => x.actions.push({ id: "a1", status: "pending" }));
  assert.equal((await b.get("g1", "e1")).actions.length, 1);
  assert.equal((await b.get("g1", "e2")).actions.length, 0);
  for (let i = 3; i <= 6; i++) await b.put("g1", `e${i}`, { round: 1 }, true);
  assert.equal(await b.put("g1", "e7", { round: 1 }, true), false, "no máximo 6");
  assert.equal(await b.close("g1", "e2"), true);
  assert.equal((await b.list("g1")).length, 5);
  assert.equal(await b.close("g1"), true, "sem encontro, encerra todos");
  assert.equal(db, null);
});

test("o formato antigo do banco (um combate só) ainda é lido", async () => {
  const b = createBattles({ saveBattle: async () => {}, loadBattles: async () => [{ id: "g1", battle: { encounterId: "e0", openedAt: 1, at: Date.now(), data: { title: "Velho" } } }] });
  assert.equal((await b.get("g1", "e0")).data.title, "Velho");
});

test("cores, ícones dos grupos e ícone do combate só com nomes curtos", () => {
  const b = cleanBattle({ styles: { pc: { color: "sky", icon: "shield" }, npc: { color: "<b>", icon: "skull" } }, icon: "crown" });
  assert.deepEqual(b.styles, { pc: { color: "sky", icon: "shield" }, npc: { color: undefined, icon: "skull" } });
  assert.equal(b.icon, "crown");
  assert.equal(cleanBattle({ icon: "javascript:x" }).icon, undefined);
});

test("pedir para entrar no combate é um pedido aceito pela limpeza", () => {
  assert.equal(cleanAction({ kind: "join", title: "Quer entrar no combate" }).kind, "join");
});

test("votos de quem age somem quando a vez, o lado ou a rodada mudam", async () => {
  const b = createBattles({ saveBattle: async () => {}, loadBattles: async () => [] });
  await b.put("g1", "e1", { round: 1, side: "pc" }, true);
  await b.edit("g1", "e1", (x) => (x.votes = { ana: "c1" }));
  await b.put("g1", "e1", { round: 1, side: "pc" }, false);
  assert.deepEqual((await b.get("g1", "e1")).votes, { ana: "c1" }, "mesma vez: ficam");
  await b.put("g1", "e1", { round: 1, side: "pc", turn: { pc: "c1" } }, false);
  assert.deepEqual((await b.get("g1", "e1")).votes, {}, "alguém pegou a vez: zera");
});

test("relógio sem as seções só leva o nome e a porcentagem", () => {
  const b = cleanBattle({ clocks: [{ name: "Ritual", vague: true, pct: 140, sections: 8, filled: 3 }] });
  assert.deepEqual(b.clocks, [{ vague: true }]);
});

test("mapa de zonas: posição de cada zona em %", () => {
  const b = cleanBattle({ party: [{ id: "c1" }], zones: [{ id: "z1", name: "Ponte", tokens: ["pc:c1"], box: { x: -5, y: 20, w: 300, h: "x" } }, { id: "z2", tokens: [] }] });
  assert.deepEqual(b.zones[0].box, { x: 0, y: 20, w: 100, h: 25 });
  assert.equal(b.zones[1].box, undefined);
});

test("rolagem do Discord entra no pedido que espera", async () => {
  const { createBattles, cleanAction } = await import("../src/battles.js");
  assert.equal(cleanAction({ discord: true, total: 5 }).discord, undefined, "com resultado, não espera");
  assert.equal(cleanAction({ discord: true }).discord, true);
  let saved = null; // eslint-disable-line no-unused-vars
  const groups = { loadBattles: async () => [], saveBattle: async (gid, v) => (saved = v) };
  const b = createBattles(groups, () => 1000);
  await b.put("g1", "e1", { round: 1, npcs: [], party: [] }, true, "mestre");
  await b.edit("g1", "e1", (x) => x.actions.push({ id: "a1", uid: "ana", status: "pending", discord: true, title: "Teste", at: 900 }));
  assert.equal(await b.attachDiscordRoll("bia", { total: 9 }), null, "de outra pessoa não entra");
  const out = await b.attachDiscordRoll("ana", { total: 14, crit: true, dice: [{ s: 8, v: 6 }, { s: 10, v: 8 }] });
  assert.deepEqual(out, { groupId: "g1", encounterId: "e1", title: "Teste" });
  const a = (await b.get("g1", "e1")).actions[0];
  assert.equal(a.total, 14);
  assert.equal(a.discord, "rolled");
  assert.equal(await b.attachDiscordRoll("ana", { total: 3 }), null, "não troca um resultado já recebido");
});

test("o mapa temporário só guarda posições de fichas do combate, dentro do quadro", () => {
  const b = cleanBattle({
    party: [{ id: "c1" }],
    npcs: [{ key: "n1", name: "Lobo" }],
    board: { bg: "url", url: "javascript:x", pins: [{ k: "pc:c1", x: 120, y: -5 }, { k: "pc:c1", x: 1, y: 1 }, { k: "n9", x: 5, y: 5 }, { k: "n1", x: 33.33, y: "x" }] },
  });
  assert.deepEqual(b.board, { bg: "none", pins: [{ k: "pc:c1", x: 100, y: 0 }, { k: "n1", x: 33.3, y: 0 }] });
  assert.equal(cleanBattle({}).board, undefined);
  // Tamanho dos tokens: o da cena e o de cada um, dentro dos limites; mover não perde o tamanho.
  const sized = cleanBattle({ npcs: [{ key: "n1", name: "A" }], board: { bg: "none", tok: 99, pins: [{ k: "n1", x: 1, y: 1, s: 2 }] } }).board;
  assert.deepEqual([sized.tok, sized.pins[0].s], [12, 2]);
  assert.deepEqual(upsertPin(sized.pins, "n1", { x: 5, y: 5 }), [{ k: "n1", x: 5, y: 5, s: 2 }]);
  assert.equal(cleanBattle({ board: { bg: "url", url: "https://x.test/a.png", pins: [] } }).board.url, "https://x.test/a.png");
});

test("mover a ficha no mapa: o pedido guarda só a posição, dentro do quadro", async () => {
  const { upsertPin } = await import("../src/battles.js");
  assert.deepEqual(cleanAction({ kind: "move", pos: { x: 140, y: -3 } }).pos, { x: 100, y: 0 });
  assert.equal(cleanAction({ kind: "move" }).pos, undefined);
  assert.equal(cleanAction({ kind: "note", pos: { x: 5, y: 5 } }).pos, undefined, "outro tipo de pedido não leva posição");
  assert.equal(cleanAction({ kind: "move" }).kind, "move");
  const pins = upsertPin([{ k: "pc:a", x: 1, y: 1 }, { k: "n1", x: 2, y: 2 }], "pc:a", { x: 40.04, y: 60 });
  assert.deepEqual(pins, [{ k: "n1", x: 2, y: 2 }, { k: "pc:a", x: 40, y: 60 }]);
  assert.equal(upsertPin(Array.from({ length: 70 }, (_, i) => ({ k: `n${i}`, x: 0, y: 0 })), "pc:z", { x: 1, y: 1 }).length, 70);
});

test("enquadramento da imagem do mapa: só valores válidos, padrão não é guardado", async () => {
  const { cleanMapImg } = await import("../src/battles.js");
  assert.equal(cleanMapImg({ fit: "cover", x: 50, y: 50, zoom: 1, rot: 0 }), undefined);
  assert.deepEqual(cleanMapImg({ fit: "contain", x: 120, y: -3, zoom: 9, rot: -90, flipX: true, flipY: "sim" }), { fit: "contain", x: 100, y: 0, zoom: 4, rot: 270, flipX: true, flipY: false });
  assert.equal(cleanMapImg({ rot: 450 }).rot, 90);
  const b = cleanBattle({ party: [], npcs: [], board: { bg: "combat", pins: [], img: { zoom: 2 } } });
  assert.equal(b.board.img.zoom, 2);
  assert.equal(cleanBattle({ party: [], npcs: [], board: { bg: "none", pins: [] } }).board.img, undefined);
});

test("cena sem combate: a marca passa e ela dura entre as sessões", async () => {
  assert.equal(cleanBattle({ calm: true }).calm, true);
  assert.equal("calm" in cleanBattle({ calm: "sim" }), false);
  let now = 1;
  const b = createBattles({ saveBattle: async () => {}, loadBattles: async () => [] }, () => now);
  await b.put("g", "luta", cleanBattle({}), true, "m");
  await b.put("g", "cena", cleanBattle({ calm: true }), true, "m");
  now += 7 * 24 * 60 * 60 * 1000;
  assert.deepEqual((await b.list("g")).map((x) => x.encounterId), ["cena"]);
});

test("o cenário da mesa não fecha sozinho, e o combate que começa nele conta como novo", async () => {
  let now = 1000;
  const b = createBattles({ saveBattle: async () => {}, loadBattles: async () => [] }, () => now);
  await b.put("g", "c", cleanBattle({ calm: true, scenario: true }), true, "m");
  now += 200 * 24 * 60 * 60 * 1000;
  assert.equal((await b.list("g")).length, 1);
  const fight = await b.put("g", "c", cleanBattle({ scenario: true }), false, "m");
  assert.equal(fight.openedAt, now);
  now += 5000;
  assert.equal((await b.put("g", "c", cleanBattle({ calm: true, scenario: true }), false, "m")).openedAt, fight.openedAt);
});

test("condições e PM do pedido: só o que existe, e nada quando vazio", () => {
  const a = cleanAction({ kind: "attack", title: "x", conds: ["slow", "voando", "slow"], mploss: 20, targets: ["n"] }, ["n"]);
  assert.deepEqual([a.conds, a.mploss], [["slow"], 20]);
  const b = cleanAction({ kind: "attack", title: "x", conds: "slow", mploss: "" }, []);
  assert.deepEqual([b.conds, b.mploss], [undefined, undefined]);
});
