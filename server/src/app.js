// Rotas da API (Node puro, sem framework).
//
//   GET    /health                      -> status
//   POST   /api/auth/neon               -> { token } (JWT do Neon Auth) => { token, user }
//   POST   /api/auth/desktop            -> { challenge } (logado) => { code } de uso único para o app
//   POST   /api/auth/desktop/finish     -> { code, verifier } => { token, user }
//   GET    /api/me                      -> usuário logado + sequência atual
//   GET    /api/docs/:collection        -> todos os documentos da coleção
//   GET    /api/docs/:collection/:id    -> um documento
//   PUT    /api/docs/:collection/:id    -> { data, base? } grava (o dono; em personagens, também o mestre do grupo).
//                                          409 { doc } se a ficha mudou depois da versão "base"
//   DELETE /api/docs/:collection/:id    -> exclui (só o dono)
//   GET    /api/changes?since=N         -> mudanças desde a sequência N
//   POST   /api/import                  -> { docs: [{collection,id,data}] }
//   GET    /api/export                  -> seus documentos
//
//   GET    /api/groups                         -> seus grupos (com membros)
//   POST   /api/groups                         -> cria { name, description, theme }
//   PATCH  /api/groups/:id                     -> edita (só o mestre)
//   DELETE /api/groups/:id                     -> exclui (só o mestre)
//   POST   /api/groups/:id/code                -> gera novo código de convite (mestre)
//   GET    /api/groups/join/:code              -> prévia do grupo pelo código
//   POST   /api/groups/join/:code              -> { password? } entra no grupo ou pede para entrar; DELETE desiste do pedido
//   POST   /api/groups/:id/requests/:uid       -> { accept } responde a um pedido (mestre)
//   POST   /api/groups/:id/invites             -> { email } adiciona/convida (mestre)
//   DELETE /api/groups/:id/invites/:email      -> cancela convite (mestre)
//   DELETE /api/groups/:id/members/:uid        -> remove alguém (mestre) ou sai (você)
//   POST   /api/groups/:id/transfer            -> { uid } passa o posto de mestre
//   GET    /api/history/:ficha                -> versões anteriores da ficha (só o dono); POST guarda a atual
//   GET    /api/photo/:ficha                  -> { url } endereço público da foto (para o Discord), se você pode ver a ficha
//   POST   /api/views/:ficha                  -> avisa que está com a ficha aberta e recebe quem mais está
//   POST   /api/groups/:id/effects             -> { targetId, title, text, ... } efeito num personagem
//   POST   /api/groups/:id/moment              -> { kind: scene|rest|session, exp?: { ficha: n } } o mestre encerra para a mesa
//   GET    /api/groups/:id/table               -> relógios e o que o mestre mostra; /clocks e /handouts (mestre)
//   GET    /api/groups/:id/check               -> teste em grupo aberto (memória)
//   POST   /api/groups/:id/check[/support|/lead] -> chamar, apoiar, resolver; DELETE encerra
//   POST   /api/groups/:id/npcs                -> { npcIds } ou { name } põe NPCs no grupo; PATCH/DELETE /:npc (mestre)
//   GET    /api/groups/:id/classes             -> classes da mesa (jogadores: só as publicadas); POST cria, PUT/DELETE /:classe (mestre)
//   GET    /api/groups/:id/journal             -> diário da campanha; POST cria, PUT/DELETE /:entrada
//   GET    /api/groups/:id/battles             -> combates abertos da mesa (vários; até MAX_OPEN)
//   GET    /api/groups/:id/battle              -> um combate (?encounter=<id>; sem ele, o mexido por último; ?v= evita repetir)
//   PUT    /api/groups/:id/battle              -> { encounterId, open?, battle } (mestre)
//   DELETE /api/groups/:id/battle?encounter=   -> encerra (mestre)
//   POST   /api/groups/:id/battle/actions      -> { charId, kind, ... } pedido do jogador
//   POST   /api/groups/:id/battle/actions/:aid -> { status, results } resposta do mestre (ou cancelar, quem pediu)
//   POST   /api/groups/:id/battle/hits         -> { charIds, mode, amount, type, conds } golpe do mestre
//   POST   /api/groups/:id/battle/hits/:hid    -> { status, taken } resposta do dono do personagem
//   DELETE /api/groups/:id/effects/:effectId   -> remove efeito (quem aplicou, dono do alvo ou mestre)
//
// Privacidade: personagens e NPCs só aparecem para o dono e para quem está
// num grupo em que a ficha foi colocada (NPCs publicados aparecem para todos).
// Encontros e rolagens preparadas só para o dono.

import { createDesktopLogin } from "./desktop-login.js";
import { httpError } from "./auth.js";
import { SHAREABLE, cleanDiscordPrefs, cleanDrollingChars, cleanPrefs } from "./store.js";
import { FEATURE_DEFAULTS, cleanFeatures, fullFeatures } from "./features.js";
import { cleanRules } from "./rules.js";
import { LIMITS, PALETTES, cleanLinks, imgPath, isEmail, normalizeEmail } from "./groups.js";
import crypto from "node:crypto";
import { readJson, send } from "./http.js";
import { createLimits } from "./limits.js";
import { NAME_RE, checkCollection, checkName, cleanData, cleanImage, cleanText, cleanWebhook } from "./validate.js";
import { CHAT_LIMITS } from "./chat.js";
import { OFFER_LIMITS } from "./offers.js";
import { MAX_OPEN, cleanAction, cleanBattle, cleanHit, createBattles, upsertPin } from "./battles.js";
import { createPresence } from "./presence.js";
import { createViews } from "./views.js";
import { MOMENT_KINDS, addAward, endsAt } from "./moments.js";
import { CLASS_LIMITS, cleanClass } from "./classes.js";
import { JOIN_MODES, createTries, hashPass, passMatches } from "./join.js";
import { NPC_LIMITS, listOf, newNpc, patchNpc, publicName, catName, cleanCats, setCategory } from "./group-npcs.js";
import { cleanEntry } from "./journal.js";
import { readInvite } from "./discord-invite.js";
import { createMusicPreview } from "./music-preview.js";
import { cleanRoll20 } from "./roll20.js";
import { cleanSpotify } from "./spotify.js";
import { cleanYoutube } from "./youtube.js";
import { createChecks } from "./checks.js";
import { createFlashes } from "./flashes.js";
import { TABLE_LIMITS } from "./table.js";
import { createCharStates } from "./charstate.js";
import { createBotBridge, hashToken, newToken, newLinkCode } from "./bot.js";

// "Ver como jogador": o mestre pede um GET com ?as=player e recebe o que um jogador sem
// personagens na mesa receberia. Para os outros, o parâmetro não muda nada.
const PLAYER_VIEW = "~jogador";
const asPlayer = (req, master) => master && req.method === "GET" && new URL(req.url, "http://x").searchParams.get("as") === "player";

const rollLimiter = new Map(); // uid -> último envio (ms)
const npcQueue = new Map(); // grupo -> última gravação de NPCs, para uma não apagar a outra
const passTries = createTries(); // erros de senha ao entrar em grupo
const chatLimiter = new Map(); // uid -> última mensagem (ms)

// Rolagem como o bot recebe (só dados simples e com tamanho limitado).
function cleanRoll(body, profile, user) {
  const s = (v, n) => (v == null ? undefined : String(v).slice(0, n));
  const pic = (v) => (typeof v === "string" && /^https:\/\//.test(v) && v.length < 1000 ? v : undefined);
  const prefs = profile?.discordPrefs || cleanDiscordPrefs();
  const linked = !!profile?.discord?.id && prefs.connected;
  return {
    character: s(body.character || "Personagem", 80),
    player: s(profile?.name || user.name || "Jogador", 60),
    playerPicture: pic(profile?.picture),
    // Conta ligada e conexão ativa: o bot usa o personagem do DRolling escolhido (ou o padrão dele).
    discordId: linked ? profile.discord.id : undefined,
    drollingCharacter: linked && prefs.character ? prefs.character : undefined,
    // O que a pessoa escolheu mostrar no Discord.
    show: { picture: prefs.picture, mention: prefs.mention, dice: prefs.dice, text: prefs.text },
    title: s(body.title || "Rolagem", 120),
    text: prefs.text ? s(body.text, 900) : undefined,
    dice: (prefs.dice && Array.isArray(body.dice) ? body.dice.slice(0, 6) : []).map((d) => ({
      attr: s(d.attr, 8) || "",
      size: Number(d.size) || 0,
      value: Number(d.value) || 0,
    })),
    total: s(body.total, 20),
    totalLabel: s(body.totalLabel, 40),
    extra: s(body.extra, 80),
    extraLabel: s(body.extraLabel, 40),
    critSuccess: Boolean(body.critSuccess),
    critFail: Boolean(body.critFail),
    at: Date.now(),
  };
}

// Monta a mensagem que aparece no Discord.
function discordPayload(body, playerName, prefs = cleanDiscordPrefs(), discordId) {
  const s = (v, n) => String(v ?? "").slice(0, n);
  const dice = prefs.dice && Array.isArray(body.dice) ? body.dice.slice(0, 6) : [];
  const diceTxt = dice
    .map((d) => `${s(d.attr, 8)} d${Number(d.size) || "?"} → **${Number(d.value) || 0}**`)
    .join("  ·  ");
  const lines = [];
  if (diceTxt) lines.push(diceTxt);
  if (body.text && prefs.text) lines.push(s(body.text, 900));
  const fields = [];
  if (body.total != null) fields.push({ name: s(body.totalLabel || "Total", 40), value: `**${s(body.total, 20)}**`, inline: true });
  if (body.extra != null) fields.push({ name: s(body.extraLabel || "Dano", 40), value: s(body.extra, 80), inline: true });
  const crit = body.critSuccess ? "✨ Crítico!" : body.critFail ? "💀 Falha crítica" : "";
  return {
    username: "DRolling",
    ...(prefs.mention && discordId ? { content: `<@${discordId}>`, allowed_mentions: { users: [discordId] } } : { allowed_mentions: { parse: [] } }),
    embeds: [
      {
        author: { name: s(prefs.picture ? `${body.character || "Personagem"}${playerName ? ` (${playerName})` : ""}` : playerName || "Jogador", 250) },
        title: s(`🎲 ${body.title || "Rolagem"}${crit ? ` — ${crit}` : ""}`, 250),
        description: lines.join("\n").slice(0, 2000) || undefined,
        fields,
        color: body.critSuccess ? 0xf59e0b : body.critFail ? 0xe11d48 : 0x7c3aed,
        timestamp: new Date().toISOString(),
        footer: { text: "Aniquimator" },
      },
    ],
  };
}

function cleanGroupFields(body) {
  const theme = body.theme == null || body.theme === "" ? null : String(body.theme);
  if (theme !== null && !PALETTES.includes(theme)) throw httpError(400, "Tema inválido.");
  return {
    name: cleanText(body.name, LIMITS.name, "o nome da mesa", true),
    description: cleanText(body.description, LIMITS.description, "A descrição"),
    theme,
  };
}

export function createApp({ store, groups, chat, offers, history, journal, classes, tables, shares, auth, allowedOrigin = "*", log = console, now = Date.now, limits = createLimits(), musicPreview = createMusicPreview() }) {
  const bot = createBotBridge({ groups });
  const desktopLogin = createDesktopLogin();
  const presence = createPresence();
  const views = createViews();
  const charStates = createCharStates();
  const battles = createBattles(groups);
  // Quem está com o combate da mesa aberto: cada leitura de um jogador marca a hora (só em memória).
  const watching = new Map(); // gid -> Map(uid -> ms)
  const WATCH_MS = 20000;
  const watchersOf = (gid) => {
    const m = watching.get(gid);
    if (!m) return [];
    const t = now();
    for (const [uid, at] of m) if (t - at > WATCH_MS) m.delete(uid);
    return [...m.keys()].sort();
  };
  const checks = createChecks();
  const flashes = createFlashes();
  /** Versões das mesas destes grupos. Da memória, depois da primeira leitura. */
  const tablesOf = async (ids) => {
    if (!tables || !ids?.length) return [];
    await tables.load();
    return tables.brief(ids);
  };
  const npcPics = new Map(); // grupo -> { sig, at, images } dos retratos do combate aberto
  // Imagem de perfil do combate para os jogadores (link https ou a guardada no encontro).
  const imgOfBattle = (b) => b.data.imgUrl || (b.imgHash ? abs(imgPath("encimg", b.encounterId, b.imgHash)) : undefined);
  const discordUids = new Map(); // discordId -> { id: uid, at } (rolagens do DRolling)
  // Memórias que valem enquanto nenhum grupo muda (groupsRev). A versão é lida
  // antes da consulta: se algo mudar no meio dela, a resposta já nasce vencida.
  // O prazo de 6 h é só uma garantia contra mudança feita por fora da API.
  const GROUP_CACHE_MS = 6 * 60 * 60 * 1000;
  const fresh = (hit) => hit && hit.rev === groupsRev && Date.now() - hit.at < GROUP_CACHE_MS;
  const hideCache = new Map(); // groupId -> { owner, hide, features, rev, at }
  async function groupHide(gid) {
    const hit = hideCache.get(gid);
    if (fresh(hit)) return hit;
    const rev = groupsRev;
    const r = (await groups.hideStatuses(gid)) || { owner: null, hide: false, features: FEATURE_DEFAULTS };
    const entry = { ...r, rev, at: Date.now() };
    hideCache.set(gid, entry);
    return entry;
  }
  // Personagem oculto: só o dono e o mestre sabem que está na luta.
  const inParty = (c, master, uid) => !!c && (master || !c.hidden || c.owner === uid);

  /** Combate sem o rastro de quem a pessoa não vê: ordem, vez, zonas e fichas no mapa. */
  function withoutHidden(data, seen) {
    const ok = (k) => !String(k).startsWith("pc:") || seen.has(String(k).slice(3));
    return {
      log: (data.log || []).filter((x) => !x.pc || seen.has(x.pc)),
      // Continua sendo a vez de alguém, só não diz de quem.
      ...(data.turn?.pc && !seen.has(data.turn.pc) && { turn: { hidden: true } }),
      ...(Array.isArray(data.zones) && { zones: data.zones.map((z) => ({ ...z, tokens: (z.tokens || []).filter(ok) })) }),
      ...(data.board && { board: { ...data.board, pins: (data.board.pins || []).filter((x) => ok(x.k)) } }),
    };
  }

  async function statesOf(gid, uid) {
    if (!charStates.isLoaded(gid) && groups.charStates) {
      (await groups.charStates(gid)).forEach((r) => charStates.put(r.id, r.owner, r.data));
      charStates.markLoaded(gid);
    }
    const { owner, hide, features } = await groupHide(gid);
    const master = owner === uid;
    const out = {};
    charStates.ofGroup(gid).forEach((c) => {
      if (c.hidden && !master && c.owner !== uid) return;
      const full = master || c.owner === uid;
      const { v, p, m, ...status } = c.state;
      const vitals = full || features?.showVitals;
      const state = { ...(hide && !full ? {} : status), ...(v && vitals ? { v } : {}), ...(p ? { p: vitals ? p : { n: p.n } } : {}), ...(m ? { m } : {}) };
      if (Object.keys(state).length) out[c.id] = state;
    });
    return { states: out, hidden: hide, seesPresence: master || features?.showPresence !== false };
  }
  // Conversas que o mestre desligou somem para os jogadores (com o mestre sempre pode).
  async function chatOff(gid, uid, peer) {
    const { owner, features } = await groupHide(gid);
    if (owner === uid || (peer && peer === owner)) return false;
    return peer ? features?.privateChat === false : features?.tableChat === false;
  }
  async function visibleThreads(threads, uid, gid) {
    const out = [];
    for (const t of threads) if (!(await chatOff(gid || t.groupId, uid, t.peer))) out.push(t);
    return out;
  }
  const imageCache = new Map(); // imagens já decodificadas (as mais recentes)

  // Contadores em memória para responder às consultas periódicas sem ir ao banco
  // quando nada mudou (deixa o Neon dormir).
  let groupsRev = 1; // muda a cada alteração em qualquer grupo
  const npcMoods = new Map(); // npcId -> emoção gravada por último (para avisar as mesas só quando muda)
  let npcMoodRev = 0; // entra na chave dos grupos: o site lê as mesas de novo quando uma emoção de NPC muda
  const keyCache = new Map(); // uid -> { rev, key }
  const chatLast = new Map(); // groupId -> id da última mensagem
  const chatRev = new Map(); // groupId -> versão (envio/remoção)
  const summaryCache = new Map(); // uid ou uid:grupo -> { sig, threads }
  const bumpChat = (gid, lastId) => {
    if (lastId) chatLast.set(gid, Math.max(chatLast.get(gid) || 0, lastId));
    chatRev.set(gid, (chatRev.get(gid) || 0) + 1);
  };
  async function ensureChatLast(gids) {
    const missing = gids.filter((g) => !chatLast.has(g));
    if (!missing.length) return;
    const found = await chat.lastIds(missing);
    missing.forEach((g) => {
      chatLast.set(g, found[g] || 0);
      if (!chatRev.has(g)) chatRev.set(g, 0);
    });
  }
  async function groupsKeyOf(uid) {
    const hit = keyCache.get(uid);
    if (hit && hit.rev === groupsRev) return hit;
    const rev = groupsRev;
    const { key, ids } = await groups.key(uid);
    const entry = { rev, key: npcMoodRev ? `${key}|${npcMoodRev}` : key, ids };
    keyCache.set(uid, entry);
    return entry;
  }
  const memberCache = new Map(); // groupId -> { uids, rev, at } (evita ir ao banco a cada consulta)
  async function membersOf(groupId) {
    const hit = memberCache.get(groupId);
    if (fresh(hit)) return hit.uids;
    const rev = groupsRev;
    const uids = await groups.memberUids(groupId);
    memberCache.set(groupId, { uids, rev, at: Date.now() });
    return uids;
  }
  // ALLOWED_ORIGIN: "*" (qualquer site) ou uma lista separada por vírgula. Com lista, a API devolve
  // a origem de quem pediu só se ela estiver na lista; os outros sites ficam sem resposta CORS.
  const origins = String(allowedOrigin || "*").split(",").map((o) => o.trim().replace(/\/$/, "")).filter(Boolean);
  const anyOrigin = !origins.length || origins.includes("*");
  const cors = {
    ...(anyOrigin ? { "Access-Control-Allow-Origin": "*" } : {}),
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin, Accept-Encoding",
  };
  const allowOrigin = (req, res) => {
    if (anyOrigin) return;
    const o = String(req.headers.origin || "");
    if (origins.includes(o)) res.setHeader("Access-Control-Allow-Origin", o);
  };

  function requireUser(req) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    const user = auth.readSession(token);
    if (!user) throw httpError(401, "Faça login novamente.");
    return user;
  }

  // Uma ficha só pode ser colocada em grupos dos quais o dono participa.
  async function withValidGroups(collection, data, uid) {
    if (!SHAREABLE.includes(collection) || !("groups" in data)) return data;
    if (!Array.isArray(data.groups)) {
      delete data.groups;
      return data;
    }
    const { ids } = await groups.key(uid);
    data.groups = [...new Set(data.groups.filter((g) => typeof g === "string" && ids.includes(g)))];
    return data;
  }

  const charOwner = new Map(); // ficha -> dono (para /api/offers sem ir ao banco)

  async function loadGroup(id, user, { owner = false } = {}) {
    checkName(id, "Mesa");
    const group = await groups.get(id);
    const role = group ? await groups.role(id, user.uid) : null;
    if (!group || !role) throw httpError(404, "Mesa não encontrada.");
    if (owner && group.owner_uid !== user.uid) {
      throw httpError(403, "Só o mestre da mesa pode fazer isso.");
    }
    return group;
  }

  // Imagens servidas à parte: o caminho /api/img/... vira um endereço completo da API.
  const API_BASE = (process.env.PUBLIC_API_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "");
  const abs = (u) => (typeof u === "string" && u.startsWith("/api/img/") ? API_BASE + u : u);
  const withPresence = (g) =>
    g && {
      ...g,
      image: abs(g.image),
      avatar: abs(g.avatar),
      members: (g.members || []).map((m) => ({ ...m, picture: abs(m.picture), presence: g.isOwner || g.features?.showPresence !== false ? presence.status(m.uid) : undefined })),
      characters: (g.characters || []).map((c) => (c.info?.imgurl || c.info?.banner ? { ...c, info: { ...c.info, imgurl: abs(c.info.imgurl), banner: abs(c.info.banner) } } : c)),
      npcs: (g.npcs || []).map((n) => ({ ...n, img: abs(n.img) })),
    };

  async function myGroup(id, uid, as = uid) {
    return withPresence((await groups.listForUser(uid, as)).find((g) => g.id === id) || null);
  }

  const watchCache = new Map(); // groupId -> { rev, at, name, chars }
  async function watchView(gid, since) {
    let hit = watchCache.get(gid);
    if (!hit || hit.rev !== groupsRev || Date.now() - hit.at > 5 * 60 * 1000) {
      const { owner } = await groupHide(gid);
      const g = owner ? await myGroup(gid, owner, PLAYER_VIEW) : null;
      hit = {
        rev: groupsRev,
        at: Date.now(),
        name: g?.name || "Mesa",
        chars: (g?.characters || []).filter((c) => !c.groupHidden).map((c) => ({ id: c.id, name: c.name, info: { imgurl: c.info?.imgurl } })),
      };
      watchCache.set(gid, hit);
      if (watchCache.size > 200) watchCache.delete(watchCache.keys().next().value);
    }
    const shown = new Set(hit.chars.map((c) => c.id));
    const b = await battles.get(gid);
    let battle = null;
    if (b) {
      const { states } = await statesOf(gid, PLAYER_VIEW);
      battle = { ...b.data, openedAt: b.openedAt, roundAt: b.roundAt, actions: [], hits: [], party: b.data.party.filter((m) => shown.has(m.id)).map((m) => ({ id: m.id, acted: !!m.acted, state: states[m.id] })), ...withoutHidden(b.data, shown) };
    }
    const t = tables ? await tables.get(gid, false, PLAYER_VIEW) : { handouts: [], clocks: [] };
    const table = {
      clocks: t.clocks,
      handouts: t.handouts.map(({ hash, url: u, ...h }) => ({ ...h, image: hash ? abs(imgPath("handout", h.id, hash)) : u || null })),
    };
    const out = { name: hit.name, chars: hit.chars, battle, table };
    const v = crypto.createHash("md5").update(JSON.stringify(out)).digest("hex").slice(0, 12);
    return since === v ? { same: true } : { ...out, v };
  }

  /** Contagem dos votos de quem age (só quando há votos ou é hora de votar). */
  function voteTally(b, gid, uid) {
    if (b.data.side !== "pc" || b.data.turn || b.data.init) return undefined;
    const owners = new Map(charStates.ofGroup(gid).map((c) => [c.id, c.owner]));
    const voters = new Set(b.data.party.map((m) => owners.get(m.id)).filter(Boolean));
    const count = {};
    for (const [v, t] of Object.entries(b.votes || {})) if (voters.has(v) && b.data.party.some((m) => m.id === t && !m.acted)) count[t] = (count[t] || 0) + 1;
    return { count, mine: b.votes?.[uid] || null, voters: voters.size, cast: Object.values(count).reduce((a, n) => a + n, 0) };
  }

  // Pedidos dos jogadores e golpes do mestre no combate aberto.
  async function battleAction(req, res, gid, what, itemId, method, user, master, eid) {
    if (method !== "POST" || !["actions", "hits", "vote"].includes(what)) throw httpError(404, "Rota não encontrada.");
    const b = await battles.get(gid, eid);
    if (!b) throw httpError(409, "Não há combate aberto nesta mesa.");
    const body = await readJson(req);
    await statesOf(gid, user.uid); // garante os personagens do grupo na memória
    // Voto em quem age na vez dos jogadores: quem tem personagem na luta vota num personagem que ainda não agiu.
    if (what === "vote") {
      const owners = new Map(charStates.ofGroup(gid).map((c) => [c.id, c.owner]));
      if (!b.data.party.some((m) => owners.get(m.id) === user.uid)) throw httpError(403, "Só quem tem personagem neste combate vota.");
      if (b.data.side !== "pc" || b.data.turn || b.data.init) throw httpError(409, "Agora não é hora de votar em quem age.");
      const target = body.target == null ? null : String(body.target);
      if (target && !b.data.party.some((m) => m.id === target && !m.acted)) throw httpError(400, "Esse personagem não pode agir agora.");
      await battles.edit(gid, b.encounterId, (x) => {
        x.votes ||= {};
        if (target) x.votes[user.uid] = target;
        else delete x.votes[user.uid];
      });
      return send(res, 200, { ok: true }, cors);
    }
    const inFight = (id) => b.data.party.some((m) => m.id === id) && charStates.ofGroup(gid).find((c) => c.id === id);
    const newId = () => crypto.randomBytes(6).toString("hex");
    const bySelf = (list) => list.filter((x) => x.uid === user.uid && x.status === "pending").length;

    if (what === "actions" && !itemId) {
      // Pedir para entrar: o personagem é da pessoa e da mesa, mas ainda não está no combate.
      const join = body.kind === "join";
      const charId = String(body.charId || "");
      const c = join ? charStates.ofGroup(gid).find((x) => x.id === charId) : inFight(charId);
      if (!c || c.owner !== user.uid) throw httpError(403, join ? "Esse personagem não é seu ou não está nesta mesa." : "Esse personagem não está na luta ou não é seu.");
      if (join && b.data.party.some((m) => m.id === charId)) throw httpError(409, "Esse personagem já está no combate.");
      const a = cleanAction(body, b.data.npcs.map((n) => n.key));
      if (a.kind === "move" && (!b.data.board || !a.pos)) throw httpError(409, "O mapa não está aberto para a mesa.");
      const out = await battles.edit(gid, b.encounterId, (x) => {
        // Re-rolou ou clicou duas vezes: troca o pedido que ainda espera.
        let old = a.ref ? x.actions.find((y) => y.ref === a.ref && y.uid === user.uid) : null;
        // Fim de turno (ou "tomar a ação") já respondido: é um turno novo, não um clique repetido.
        if (old && old.status !== "pending" && (a.kind === "turn" || a.kind === "claim" || a.kind === "move")) old = null;
        if (old && old.status !== "pending") return null;
        if (!old && bySelf(x.actions) >= 8) return false;
        const item = { ...a, id: old?.id || newId(), uid: user.uid, charId: c.id, name: cleanText(body.name, 80, "O nome") || "Personagem", at: Date.now(), status: "pending" };
        x.actions = old ? x.actions.map((y) => (y === old ? item : y)) : [...x.actions, item];
        // Mover a ficha no mapa vale na hora para a mesa; o mestre também recebe o movimento e o guarda no encontro.
        if (a.kind === "move" && x.data.board && a.pos) x.data.board.pins = upsertPin(x.data.board.pins || [], `pc:${c.id}`, a.pos);
        return item;
      });
      if (out === null) throw httpError(409, "O mestre já respondeu a este pedido.");
      if (out === false) throw httpError(429, "Espere o mestre responder aos pedidos anteriores.");
      return send(res, 201, { action: out }, cors);
    }
    if (what === "actions") {
      const status = ["done", "declined", "cancelled"].includes(body.status) ? body.status : null;
      if (!status) throw httpError(400, "Resposta inválida.");
      const out = await battles.edit(gid, b.encounterId, (x) => {
        const a = x.actions.find((y) => y.id === itemId);
        if (!a || (status === "cancelled" ? a.uid !== user.uid : !master)) return null;
        if (a.status !== "pending") return false;
        a.status = status;
        if (status !== "cancelled" && body.note) a.note = cleanText(body.note, 120, "A resposta");
        // O jogador só fica sabendo se acertou; o dano final revelaria afinidades.
        if (status === "done") a.results = Object.fromEntries(a.targets.map((k) => [k, body.results?.[k] === "hit" ? "hit" : "miss"]));
        return a;
      });
      if (out === null) throw httpError(404, "Pedido não encontrado.");
      if (out === false) throw httpError(409, "Este pedido já foi respondido.");
      return send(res, 200, { ok: true }, cors);
    }
    if (!itemId) {
      if (!master) throw httpError(403, "Só o mestre pode fazer isso.");
      const targets = [...new Set((Array.isArray(body.charIds) ? body.charIds : []).map(String))].slice(0, 40).map(inFight).filter(Boolean);
      if (!targets.length) throw httpError(400, "Escolha quem recebe.");
      const hit = cleanHit(body);
      if (!hit.amount && !hit.conds.length) throw httpError(400, "Informe um valor ou uma condição.");
      const out = await battles.edit(gid, b.encounterId, (x) => {
        const items = targets.map((c) => ({ ...hit, id: newId(), uid: c.owner, charId: c.id, at: Date.now(), status: "pending" }));
        x.hits.push(...items);
        return items;
      });
      return send(res, 201, { hits: out }, cors);
    }
    const status = ["accepted", "declined"].includes(body.status) ? body.status : null;
    if (!status && !(master && body.status === "cancelled")) throw httpError(400, "Resposta inválida.");
    const out = await battles.edit(gid, b.encounterId, (x) => {
      const h = x.hits.find((y) => y.id === itemId);
      if (!h || (status ? h.uid !== user.uid : !master)) return null;
      if (h.status !== "pending") return false;
      h.status = body.status;
      if (status === "accepted") h.taken = cleanText(body.taken, 80, "O resultado");
      return h;
    });
    if (out === null) throw httpError(404, "Não encontrado.");
    if (out === false) throw httpError(409, "Já foi respondido.");
    return send(res, 200, { ok: true }, cors);
  }

  async function groupRoutes(req, res, p, method, user) {
    // /api/groups
    if (p.length === 0) {
      if (method === "GET") return send(res, 200, { groups: (await groups.listForUser(user.uid)).map(withPresence) }, cors);
      if (method === "POST") {
        const fields = cleanGroupFields(await readJson(req));
        if ((await groups.countOwned(user.uid)) >= LIMITS.ownedGroups) {
          throw httpError(400, `Você pode criar até ${LIMITS.ownedGroups} mesas.`);
        }
        const id = await groups.create(user.uid, fields);
        return send(res, 201, { group: await myGroup(id, user.uid) }, cors);
      }
    }

    // /api/groups/join/:code
    if (p[0] === "join" && p.length === 2) {
      const preview = await groups.preview(p[1]);
      if (!preview) throw httpError(404, "Código de convite inválido ou trocado pelo mestre.");
      const already = Boolean(await groups.role(preview.id, user.uid));
      const asked = !already && preview.join === "approval" ? await groups.requestState(preview.id, user.uid) : null;
      if (method === "GET") return send(res, 200, { group: preview, member: already, asked }, cors);
      if (method === "DELETE") {
        await groups.cancelAsk(preview.id, user.uid);
        return send(res, 200, { ok: true }, cors);
      }
      if (method === "POST") {
        if (!already) {
          if ((await groups.countMembers(preview.id)) >= LIMITS.members) {
            throw httpError(400, "Esta mesa está cheia.");
          }
          if (preview.join === "password") {
            const key = `${preview.id}:${user.uid}`;
            if (passTries.blocked(key)) throw httpError(429, "Muitas tentativas. Espere 10 minutos ou peça a senha ao mestre.");
            passTries.count(key);
            if (!(await passMatches((await readJson(req)).password, await groups.joinPass(preview.id)))) throw httpError(403, "Senha errada. Confira com o mestre.");
            passTries.clear(key);
          }
          if (preview.join === "approval") {
            if (asked === "denied") throw httpError(403, "O mestre recusou o seu pedido. Fale com ele para entrar.");
            if (!asked && !(await groups.ask(preview.id, user.uid))) throw httpError(400, "Esta mesa tem pedidos demais esperando. Tente mais tarde.");
            return send(res, 200, { asked: "pending" }, cors);
          }
          await groups.join(preview.id, user.uid);
        }
        return send(res, 200, { group: await myGroup(preview.id, user.uid) }, cors);
      }
    }

    const id = p[0];

    // /api/groups/:id
    if (p.length === 1) {
      if (method === "GET") {
        const { owner_uid } = await loadGroup(id, user);
        return send(res, 200, { group: await myGroup(id, user.uid, asPlayer(req, owner_uid === user.uid) ? PLAYER_VIEW : user.uid) }, cors);
      }
      if (method === "PATCH") {
        const group = await loadGroup(id, user, { owner: true });
        const body = await readJson(req);
        const fields = cleanGroupFields({
          name: body.name ?? group.name,
          description: body.description ?? group.description,
          theme: "theme" in body ? body.theme : group.theme,
        });
        let links = null;
        if ("links" in body) {
          try {
            links = cleanLinks(body.links);
          } catch (e) {
            throw httpError(400, e.message);
          }
        }
        let server = null;
        if (body.discordInvite) {
          try {
            server = await readInvite(body.discordInvite);
          } catch (e) {
            throw httpError(400, e.message);
          }
        }
        let roll20 = null;
        if (body.roll20) {
          try {
            roll20 = cleanRoll20(body.roll20);
          } catch (e) {
            throw httpError(400, e.message);
          }
        }
        let spotify = null;
        if (body.spotify) {
          try {
            spotify = cleanSpotify(body.spotify);
          } catch (e) {
            throw httpError(400, e.message);
          }
        }
        let youtube = null;
        if (body.youtube) {
          try {
            youtube = cleanYoutube(body.youtube);
          } catch (e) {
            throw httpError(400, e.message);
          }
        }
        let join = null;
        if (body.join) {
          if (!JOIN_MODES.includes(body.join.mode)) throw httpError(400, "Forma de entrar desconhecida.");
          try {
            join = [body.join.mode, body.join.mode === "password" ? await hashPass(body.join.password) : null];
          } catch (e) {
            throw httpError(400, e.message);
          }
        }
        await groups.update(id, fields);
        if (join) await groups.setJoin(id, ...join);
        if ("discordInvite" in body) await groups.setDiscordServer(id, server);
        if ("roll20" in body) await groups.setRoll20(id, roll20);
        if ("spotify" in body) await groups.setSpotify(id, spotify);
        if ("youtube" in body) await groups.setYoutube(id, youtube);
        if (links) await groups.setLinks(id, links);
        // O link /api/img/... é a própria imagem já salva: não regrava.
        if ("image" in body && !String(body.image || "").includes("/api/img/")) await groups.setImage(id, cleanImage(body.image));
        if ("avatar" in body && !String(body.avatar || "").includes("/api/img/")) await groups.setAvatar(id, cleanImage(body.avatar));
        if ("discordWebhook" in body) await groups.setWebhook(id, cleanWebhook(body.discordWebhook));
        if ("hideStatuses" in body) {
          await groups.setHideStatuses(id, !!body.hideStatuses);
          hideCache.delete(id);
        }
        if (body.features) {
          await groups.setFeatures(id, cleanFeatures(body.features));
          hideCache.delete(id);
          bumpChat(id, 0);
        }
        if (body.rules) await groups.setRules(id, cleanRules(body.rules));
        return send(res, 200, { group: await myGroup(id, user.uid) }, cors);
      }
      if (method === "DELETE") {
        await loadGroup(id, user, { owner: true });
        await groups.remove(id);
        battles.forget(id);
        tables?.forget(id);
        return send(res, 200, { ok: true }, cors);
      }
    }

    // /api/groups/:id/code
    if (p[1] === "code" && p.length === 2 && method === "POST") {
      await loadGroup(id, user, { owner: true });
      await groups.clearDenied(id); // com o código novo, quem foi recusado pode pedir de novo
      return send(res, 200, { inviteCode: await groups.regenerateCode(id) }, cors);
    }

    // /api/groups/:id/invites[/:email]
    if (p[1] === "invites") {
      if (p.length === 2 && method === "POST") {
        await loadGroup(id, user, { owner: true });
        const email = normalizeEmail((await readJson(req)).email);
        if (!isEmail(email)) throw httpError(400, "E-mail inválido.");
        if ((await groups.countMembers(id)) >= LIMITS.members) {
          throw httpError(400, "Esta mesa está cheia.");
        }
        const result = await groups.inviteEmail(id, email, user.uid);
        if (result.status === "too-many") throw httpError(400, "Convites demais pendentes nesta mesa.");
        return send(res, 200, { ...result, group: await myGroup(id, user.uid) }, cors);
      }
      if (p.length === 3 && method === "DELETE") {
        await loadGroup(id, user, { owner: true });
        await groups.cancelInvite(id, normalizeEmail(p[2]));
        return send(res, 200, { group: await myGroup(id, user.uid) }, cors);
      }
    }

    // /api/groups/:id/requests/:uid  POST { accept } -> o mestre responde a quem pediu para entrar
    if (p[1] === "requests" && p.length === 3 && method === "POST") {
      await loadGroup(id, user, { owner: true });
      const { accept } = await readJson(req);
      if (accept === true) {
        if ((await groups.requestState(id, p[2])) !== "pending") throw httpError(404, "Este pedido não existe mais.");
        if ((await groups.countMembers(id)) >= LIMITS.members) throw httpError(400, "Esta mesa está cheia.");
        await groups.join(id, p[2]);
      } else if (!(await groups.denyAsk(id, p[2]))) throw httpError(404, "Este pedido não existe mais.");
      return send(res, 200, { group: await myGroup(id, user.uid) }, cors);
    }

    // /api/groups/:id/transfer
    if (p[1] === "transfer" && p.length === 2 && method === "POST") {
      const group = await loadGroup(id, user, { owner: true });
      const target = String((await readJson(req)).uid || "");
      if (!target || target === group.owner_uid) throw httpError(400, "Escolha outro membro.");
      if (!(await groups.role(id, target))) throw httpError(400, "Essa pessoa não está na mesa.");
      await groups.transfer(id, group.owner_uid, target);
      hideCache.delete(id);
      bumpChat(id, 0);
      return send(res, 200, { group: await myGroup(id, user.uid) }, cors);
    }

    // /api/groups/:id/effects[/:effectId]
    if (p[1] === "effects") {
      const group = await loadGroup(id, user);
      const list = Array.isArray(group.effects) ? group.effects : [];
      if (p.length === 2 && method === "POST") {
        const body = await readJson(req);
        const targetId = checkName(String(body.targetId || ""), "Personagem");
        const npc = listOf(group.npcs).find((n) => n.id === targetId && (n.shown || group.owner_uid === user.uid));
        const target = npc ? { name: publicName(npc), owner_uid: group.owner_uid } : await groups.charInGroup(targetId, id);
        if (!target) throw httpError(400, "Esse personagem não está na mesa.");
        if (group.owner_uid !== user.uid && target.owner_uid !== user.uid && !fullFeatures(group.features).applyEffects) {
          throw httpError(403, "O mestre desligou os efeitos entre personagens nesta mesa.");
        }
        if (list.length >= LIMITS.effects) throw httpError(400, "Efeitos demais ativos nesta mesa.");
        const effect = {
          id: "e" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          targetId,
          targetName: target.name || "Personagem",
          targetOwner: target.owner_uid,
          ...(npc && { npc: true }),
          fromUid: user.uid,
          fromName: cleanText(body.fromName, 80, "O nome de quem aplicou") || user.name || "Jogador",
          title: cleanText(body.title, 80, "O título", true),
          text: cleanText(body.text, LIMITS.effectText, "O efeito"),
          duration: cleanText(body.duration, 60, "A duração"),
          createdAt: Date.now(),
        };
        await groups.setEffects(id, [...list, effect]);
        return send(res, 201, { effect, group: await myGroup(id, user.uid) }, cors);
      }
      if (p.length === 3 && method === "DELETE") {
        const e = list.find((x) => x.id === p[2]);
        if (!e) return send(res, 200, { group: await myGroup(id, user.uid) }, cors);
        const allowed = e.fromUid === user.uid || e.targetOwner === user.uid || group.owner_uid === user.uid;
        if (!allowed) throw httpError(403, "Só quem aplicou, o dono do personagem ou o mestre podem remover.");
        await groups.setEffects(id, list.filter((x) => x.id !== p[2]));
        return send(res, 200, { group: await myGroup(id, user.uid) }, cors);
      }
    }

    // /api/groups/:id/npcs[/:npc]  -> o mestre põe NPCs no grupo e diz como cada um está.
    //   POST { npcIds } ou { name }; PATCH { status, shown, alias, note, name }; DELETE
    if (p[1] === "npcs" && p.length <= 3) {
      await loadGroup(id, user, { owner: true });
      const body = method === "DELETE" ? {} : await readJson(req);
      const run = async () => {
        const group = await groups.get(id); // lido de novo já na vez desta gravação
        const list = listOf(group.npcs);
        const cats = cleanCats(group.npc_cats, list);
        // A categoria continua existindo (e oculta, se for o caso) mesmo sem ninguém nela.
        const save = (npcs, effects = null, saved = cats) => {
          const all = cleanCats(saved, npcs);
          if (all.length > NPC_LIMITS.cats && all.length > cats.length) throw httpError(400, `Cabem até ${NPC_LIMITS.cats} categorias por mesa.`);
          return groups.setNpcs(id, npcs, effects, all);
        };
        if (p.length === 2 && method === "POST") {
          const ids = listOf(body.npcIds).map(String).filter((x) => NAME_RE.test(x) && !list.some((n) => n.npcId === x)).slice(0, NPC_LIMITS.npcs);
          const name = cleanText(body.name, NPC_LIMITS.name, "O nome");
          const add = name ? [{ name }] : ids.length ? await groups.ownNpcs(user.uid, ids) : [];
          if (!add.length) throw httpError(400, "Escolha um NPC seu que ainda não esteja na mesa.");
          if (list.length + add.length > NPC_LIMITS.npcs) throw httpError(400, `Cabem até ${NPC_LIMITS.npcs} NPCs por mesa.`);
          return save([...list, ...add.map(newNpc)]);
        }
        if (p.length === 2 && method === "PATCH") {
          const next = setCategory(list, cats, body);
          if (!next) throw httpError(400, "Dê um nome à categoria.");
          return save(next.npcs, null, next.cats);
        }
        const npc = p.length === 3 && list.find((n) => n.id === p[2]);
        if (!npc) throw httpError(404, "Este NPC não está mais na mesa.");
        if (method === "PATCH") return save(list.map((n) => (n === npc ? patchNpc(n, body.cat === undefined ? body : { ...body, cat: catName(cats, body.cat) }) : n)));
        if (method === "DELETE") return save(list.filter((n) => n !== npc), listOf(group.effects).filter((e) => e.targetId !== npc.id));
        throw httpError(404, "Rota não encontrada.");
      };
      const turn = (npcQueue.get(id) || Promise.resolve()).then(run, run);
      npcQueue.set(id, turn);
      try {
        await turn;
      } finally {
        if (npcQueue.get(id) === turn) npcQueue.delete(id);
      }
      return send(res, 200, { group: await myGroup(id, user.uid) }, cors);
    }

    // /api/groups/:id/moment  POST {kind} -> o mestre marca fim da cena, descanso ou fim
    // da sessão. Cada ficha se ajusta no aparelho do dono; aqui saem os efeitos do grupo.
    if (p[1] === "moment" && p.length === 2 && method === "POST") {
      const group = await loadGroup(id, user, { owner: true });
      const { kind, exp } = await readJson(req);
      if (!MOMENT_KINDS.includes(kind)) throw httpError(400, "Momento desconhecido.");
      const list = Array.isArray(group.effects) ? group.effects : [];
      const at = Date.now();
      const awards = kind === "session" ? addAward(group.moments, exp, at) : null;
      await groups.setMoment(id, { [kind]: at, ...(awards && { awards }) }, list.filter((e) => !endsAt(e.duration, kind)));
      return send(res, 200, { group: await myGroup(id, user.uid) }, cors);
    }

    // /api/groups/:id/classes[/:classe]  -> classes que o mestre cria para esta mesa
    if (p[1] === "classes" && p.length <= 3 && classes) {
      const group = await loadGroup(id, user);
      const master = group.owner_uid === user.uid;
      if (p.length === 2 && method === "GET") return send(res, 200, { classes: await classes.list(id, master && !asPlayer(req, master)) }, cors);
      if (!master) throw httpError(403, "Só o mestre da mesa pode fazer isso.");
      if (p.length === 3 && method === "DELETE") {
        await classes.remove(id, checkName(p[2], "Classe"));
        return send(res, 200, { ok: true }, cors);
      }
      if ((p.length === 2 && method === "POST") || (p.length === 3 && method === "PUT")) {
        const body = await readJson(req);
        let data;
        try {
          data = cleanClass(body);
        } catch (e) {
          throw httpError(400, e.message);
        }
        const saved = p.length === 2 ? await classes.create(id, data, body.published === true) : await classes.update(id, checkName(p[2], "Classe"), data, body.published === true);
        if (!saved) throw p.length === 2 ? httpError(400, `Cabem até ${CLASS_LIMITS.classes} classes por mesa. Exclua alguma.`) : httpError(404, "Esta classe não existe mais.");
        return send(res, 200, { class: saved }, cors);
      }
    }

    // /api/groups/:id/journal[/:entrada]  -> diário da campanha. O mestre escreve tudo;
    // os jogadores criam e mudam as próprias anotações, se o mestre deixar.
    if (p[1] === "journal" && p.length <= 3 && journal) {
      const group = await loadGroup(id, user);
      const master = group.owner_uid === user.uid;
      const f = fullFeatures(group.features);
      if (!master && !f.journal) throw httpError(403, "O mestre desligou o diário para os jogadores.");
      if (p.length === 2 && method === "GET") return send(res, 200, { entries: await journal.list(id, master && !asPlayer(req, master)) }, cors);
      if (!master && !f.journalWrite) throw httpError(403, "Só o mestre escreve neste diário.");
      const read = async () => {
        const body = await readJson(req);
        try {
          return [cleanEntry(body, master), body.base];
        } catch (e) {
          throw httpError(400, e.message);
        }
      };
      if (p.length === 2 && method === "POST") {
        const [entry] = await read();
        const made = await journal.create(id, user.uid, entry);
        if (!made) throw httpError(400, "O diário está cheio. Exclua alguma anotação antiga.");
        await groups.touch(id);
        return send(res, 201, { entry: made }, cors);
      }
      if (p.length === 3 && (method === "PUT" || method === "DELETE")) {
        const old = await journal.get(id, checkName(p[2], "Anotação"));
        // Para o jogador, segredo é como se não existisse.
        if (!old || (old.secret && !master)) throw httpError(404, "Anotação não encontrada.");
        if (!master && old.uid !== user.uid) throw httpError(403, "Só quem escreveu ou o mestre podem mudar esta anotação.");
        if (method === "DELETE") {
          await journal.remove(id, p[2]);
          await groups.touch(id);
          return send(res, 200, { ok: true }, cors);
        }
        const [entry, base] = await read();
        const saved = await journal.update(id, p[2], entry, base);
        if (!saved) throw httpError(409, "Outra pessoa mudou esta anotação. Copie o seu texto e abra de novo.");
        await groups.touch(id);
        return send(res, 200, { entry: saved }, cors);
      }
    }

    // /api/groups/:id/roll  -> manda a rolagem para o canal do Discord do grupo
    if (p[1] === "roll" && p.length === 2 && method === "POST") {
      const group = await loadGroup(id, user);
      if (group.owner_uid !== user.uid && !fullFeatures(group.features).discordRolls) throw httpError(403, "O mestre desligou as rolagens no Discord.");
      const state = await groups.discordState(id);
      const url = state.discord_webhook;
      if (!url && !state.discord_token_hash) throw httpError(400, "Esta mesa não tem canal do Discord configurado.");
      const last = rollLimiter.get(user.uid) || 0;
      if (Date.now() - last < 800) throw httpError(429, "Calma! Espere um instante entre as rolagens.");
      rollLimiter.set(user.uid, Date.now());
      const body = await readJson(req);
      const profile = await store.getProfile(user.uid).catch(() => ({}));
      if (state.discord_token_hash) {
        bot.enqueue(id, cleanRoll(body, profile, user));
        if (!url) return send(res, 200, { ok: true, bot: bot.listening(id) }, cors);
      }
      const r = await fetch(`${url}?wait=false`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(discordPayload(body, profile.name || user.name, profile.discordPrefs, profile.discord?.id)),
        signal: AbortSignal.timeout(8000),
      }).catch((e) => ({ ok: false, status: 0, e }));
      if (!r.ok) {
        if (r.status === 404 || r.status === 401) throw httpError(400, "O webhook do Discord desta mesa não existe mais. Peça ao mestre para trocar.");
        throw httpError(502, "O Discord não aceitou a rolagem agora.");
      }
      return send(res, 200, { ok: true }, cors);
    }

    // /api/groups/:id/discord/code  -> código para /aniquimator vincular (15 min)
    if (p[1] === "discord" && p[2] === "code" && p.length === 3 && method === "POST") {
      await loadGroup(id, user, { owner: true });
      const code = newLinkCode();
      await groups.setDiscordCode(id, code, Date.now() + 15 * 60 * 1000);
      return send(res, 200, { code, expiresIn: 15 * 60 }, cors);
    }

    // /api/groups/:id/discord  DELETE -> desvincula o canal do bot
    if (p[1] === "discord" && p.length === 2 && method === "DELETE") {
      await loadGroup(id, user, { owner: true });
      await groups.unlinkDiscord(id);
      bot.forget(id);
      return send(res, 200, { group: await myGroup(id, user.uid) }, cors);
    }

    // /api/groups/:id/chat            GET  ?with=<uid>&after=&before=   POST {text, to?}
    // /api/groups/:id/chat/summary    GET  -> última mensagem de cada conversa
    // /api/groups/:id/chat/:msgId     DELETE
    if (p[1] === "chat" && chat) {
      // Atalho: "tem mensagem nova depois de X?" respondido da memória.
      if (p.length === 2 && method === "GET") {
        const sp = new URL(req.url, "http://localhost").searchParams;
        const after = Math.max(0, Number(sp.get("after")) || 0);
        if (after && chatLast.has(id) && after >= chatLast.get(id) && (await membersOf(id)).includes(user.uid)) {
          return send(res, 200, { messages: [] }, cors);
        }
      }
      if (p.length === 3 && p[2] === "summary" && method === "GET" && (await membersOf(id)).includes(user.uid)) {
        await ensureChatLast([id]);
        const sig = `${chatRev.get(id) || 0}`;
        const hit = summaryCache.get(`${user.uid}:${id}`);
        if (hit && hit.sig === sig) return send(res, 200, { threads: hit.threads }, cors);
        const threads = await visibleThreads(await chat.summary(id, user.uid), user.uid, id);
        summaryCache.set(`${user.uid}:${id}`, { sig, threads });
        return send(res, 200, { threads }, cors);
      }
      const group = await loadGroup(id, user);
      if (p.length === 3 && p[2] === "summary" && method === "GET") {
        return send(res, 200, { threads: await visibleThreads(await chat.summary(id, user.uid), user.uid, id) }, cors);
      }
      if (p.length === 2 && method === "GET") {
        const url = new URL(req.url, "http://localhost");
        const peer = url.searchParams.get("with") || null;
        if (peer && !(await groups.role(id, peer))) throw httpError(404, "Essa pessoa não está na mesa.");
        if (await chatOff(id, user.uid, peer)) return send(res, 200, { messages: [] }, cors);
        await ensureChatLast([id]);
        const messages = await chat.list(id, user.uid, peer, {
          after: Math.max(0, Number(url.searchParams.get("after")) || 0),
          before: Math.max(0, Number(url.searchParams.get("before")) || 0),
        });
        return send(res, 200, { messages }, cors);
      }
      if (p.length === 2 && method === "POST") {
        const body = await readJson(req);
        const text = cleanText(body.text, CHAT_LIMITS.text, "A mensagem", true);
        const to = body.to ? String(body.to) : null;
        if (to === user.uid) throw httpError(400, "Escolha outra pessoa.");
        if (to && !(await groups.role(id, to))) throw httpError(400, "Essa pessoa não está na mesa.");
        if (await chatOff(id, user.uid, to)) throw httpError(403, to ? "O mestre desligou as conversas particulares entre jogadores." : "O mestre desligou o chat da mesa.");
        const last = chatLimiter.get(user.uid) || 0;
        if (Date.now() - last < 400) throw httpError(429, "Devagar! Espere um instante.");
        chatLimiter.set(user.uid, Date.now());
        const message = await chat.send(id, user.uid, to, text);
        bumpChat(id, message.id);
        return send(res, 201, { message }, cors);
      }
      if (p.length === 3 && method === "DELETE") {
        const ok = await chat.remove(id, Number(p[2]) || 0, user.uid, group.owner_uid === user.uid);
        if (!ok) throw httpError(403, "Você só pode apagar as suas mensagens.");
        bumpChat(id, 0);
        return send(res, 200, { ok: true }, cors);
      }
    }

    // /api/groups/:id/characters/:charId/remove  -> tira a ficha do grupo (dono da ficha ou mestre)
    if (p[1] === "characters" && p[3] === "remove" && p.length === 4 && method === "POST") {
      const group = await loadGroup(id, user);
      const charId = checkName(p[2], "Personagem");
      const ch = await groups.charInGroup(charId, id);
      if (!ch) return send(res, 200, { ok: true, group: await myGroup(id, user.uid) }, cors);
      if (ch.owner_uid !== user.uid && group.owner_uid !== user.uid) {
        throw httpError(403, "Só o dono do personagem ou o mestre podem tirá-lo da mesa.");
      }
      const result = await store.removeDocGroup(charId, id);
      const effects = Array.isArray(group.effects) ? group.effects : [];
      if (effects.some((e) => e.targetId === charId)) {
        await groups.setEffects(id, effects.filter((e) => e.targetId !== charId));
      }
      return send(res, 200, { ok: true, seq: result.seq ?? null, group: await myGroup(id, user.uid) }, cors);
    }

    // /api/groups/:id/rewards?since=  GET -> recompensas entregues (mestre, para o resumo da sessão)
    if (p[1] === "rewards" && p.length === 2 && method === "GET" && offers) {
      await loadGroup(id, user, { owner: true });
      const since = Math.max(0, Number(new URL(req.url, "http://localhost").searchParams.get("since")) || 0);
      return send(res, 200, { rewards: await offers.rewardsSince(id, since) }, cors);
    }

    // /api/groups/:id/offers  POST {fromCharId, toCharId, kind, item?, amount?}
    // Dar um item (o outro aceita) ou zênites para outro personagem do grupo.
    if (p[1] === "offers" && p.length === 2 && method === "POST" && offers) {
      const group = await loadGroup(id, user);
      const body = await readJson(req);
      // Sem personagem de origem: é o mestre entregando uma recompensa.
      const gift = !body.fromCharId && group.owner_uid === user.uid;
      const fromId = gift ? "" : checkName(String(body.fromCharId || ""), "Personagem");
      const toId = checkName(String(body.toCharId || ""), "Personagem");
      if (fromId === toId) throw httpError(400, "Escolha outro personagem.");
      const from = gift ? { owner_uid: user.uid, name: "O mestre" } : await groups.charInGroup(fromId, id);
      const to = await groups.charInGroup(toId, id);
      if (!from || from.owner_uid !== user.uid) throw httpError(403, "Esse personagem não é seu ou não está na mesa.");
      if (!to) throw httpError(404, "O outro personagem não está na mesa.");
      const kind = String(body.kind || "");
      const KINDS = ["weapon", "custom", "armor", "shield", "accessory", "item", "zenit", "heal"];
      if (!KINDS.includes(kind)) throw httpError(400, "Tipo inválido.");
      if (group.owner_uid !== user.uid && !fullFeatures(group.features)[kind === "zenit" ? "giveZenit" : kind === "heal" ? "applyEffects" : "giveItems"]) {
        throw httpError(403, kind === "zenit" ? "O mestre desligou a troca de zênites nesta mesa." : kind === "heal" ? "O mestre desligou os efeitos entre personagens nesta mesa." : "O mestre desligou a entrega de itens nesta mesa.");
      }
      let item = null;
      let amount = null;
      if (kind === "zenit") {
        amount = Math.floor(Number(body.amount));
        if (!Number.isFinite(amount) || amount <= 0 || amount > OFFER_LIMITS.maxZenit) throw httpError(400, "Quantidade de zênites inválida.");
      } else if (kind === "heal") {
        const pts = (v) => Math.min(9999, Math.max(0, Math.floor(Number(v) || 0)));
        const conds = ["slow", "dazed", "weak", "shaken", "enraged", "poisoned"].filter((c) => Array.isArray(body.item?.conds) && body.item.conds.includes(c));
        const crisisHp = pts(body.item?.crisisHp);
        item = { name: String(body.item?.name || "Cura").slice(0, 80), hp: pts(body.item?.hp), mp: pts(body.item?.mp), ...(crisisHp && { crisisHp }), ...(conds.length && { conds }) };
        if (!item.hp && !item.mp && !item.conds) throw httpError(400, "Cura vazia.");
      } else {
        item = body.item && typeof body.item === "object" ? body.item : null;
        if (!item || JSON.stringify(item).length > OFFER_LIMITS.itemBytes) throw httpError(400, "Item inválido.");
        delete item.isEquipped;
      }
      const made = await offers.create({
        groupId: id,
        fromChar: fromId,
        fromUid: user.uid,
        fromName: from.name,
        toChar: toId,
        toUid: to.owner_uid,
        toName: to.name,
        kind,
        item,
        amount,
      });
      if (made.error) throw httpError(429, made.error);
      return send(res, 201, { offer: made.offer }, cors);
    }

    // /api/groups/:id/members/:uid
    if (p[1] === "members" && p.length === 3 && method === "DELETE") {
      const group = await loadGroup(id, user);
      const target = p[2];
      const isSelf = target === user.uid;
      if (!isSelf && group.owner_uid !== user.uid) {
        throw httpError(403, "Só o mestre da mesa pode remover pessoas.");
      }
      if (target === group.owner_uid) {
        throw httpError(400, "O mestre não pode sair da própria mesa. Exclua a mesa se quiser encerrá-la.");
      }
      await groups.removeMember(id, target);
      return send(res, 200, { ok: true }, cors);
    }

    throw httpError(404, "Rota não encontrada.");
  }

  const SITE = anyOrigin ? "https://aniquimator.onrender.com" : origins[0];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  async function sendPreview(res, kind, token) {
    let title = "Aniquimator";
    let desc = "Fichas, NPCs e combates de Fabula Ultima.";
    let image = `${SITE}/aniquimator-og.webp`;
    let target = `${SITE}/`;
    if (kind === "s") {
      const hit = await shares.readFull(token);
      if (hit) {
        const p = hit.sheet;
        const classes = (Array.isArray(p.classes) ? p.classes : []).filter((c) => c?.name).map((c) => `${c.name}${c.lvl ? ` ${c.lvl}` : ""}`).slice(0, 4).join(" · ");
        title = `${p.name || "Personagem"} · Nível ${p.lvl ?? 5}`;
        desc = [p.info?.identity, classes].filter(Boolean).join(" — ").slice(0, 200) || "Ficha de personagem no Aniquimator.";
        const img = p.info?.imgurl;
        if (typeof img === "string" && /^https:\/\//.test(img)) image = img;
        else if (typeof img === "string" && /^data:image\/[a-z0-9.+-]+;base64,/i.test(img) && hit.charId && API_BASE) image = API_BASE + imgPath("char", hit.charId, crypto.createHash("md5").update(img).digest("hex").slice(0, 16));
        target = `${SITE}/#/ficha/${encodeURIComponent(token)}`;
      }
    } else {
      const gid = await shares.watchGroup(token);
      if (gid) {
        const w = await watchView(gid, null);
        title = `${w.name} · assistir à mesa`;
        desc = w.battle ? `Combate em andamento: ${w.battle.title || "rodada " + (w.battle.round || 1)}. Assista sem conta.` : "Acompanhe o combate e o que o mestre mostra à mesa, sem conta.";
        target = `${SITE}/#/assistir/${encodeURIComponent(token)}`;
      }
    }
    const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:site_name" content="Aniquimator">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${esc(image)}">
<meta property="og:url" content="${esc(target)}"><meta name="twitter:card" content="summary"><meta name="theme-color" content="#2f6b5b">
<meta http-equiv="refresh" content="0;url=${esc(target)}"><link rel="canonical" href="${esc(target)}"></head>
<body style="font:15px system-ui;padding:2rem">Abrindo <a href="${esc(target)}">${esc(title)}</a>…<script>location.replace(${JSON.stringify(target)})</script></body></html>`;
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" });
    res.end(html);
  }

  async function route(req, res) {
    const url = new URL(req.url, "http://localhost");
    const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
    const method = req.method;

    if (method === "OPTIONS") return send(res, 204, undefined, cors);

    if (url.pathname === "/health" || url.pathname === "/") {
      return send(res, 200, { ok: true, service: "aniquimator-api" }, cors);
    }

    // ---- Prévia de link (Discord, WhatsApp...): /s/:código (ficha) e /w/:código (espectador) ----
    // Os robôs que montam a prévia não rodam o site nem leem o "#/" do endereço:
    // esta página leva título, descrição e imagem, e manda as pessoas para o site.
    if ((parts[0] === "s" || parts[0] === "w") && parts.length === 2 && method === "GET" && shares) {
      return sendPreview(res, parts[0], parts[1]);
    }

    if (parts[0] !== "api") throw httpError(404, "Rota não encontrada.");

    // Limite de requisições (memória): 429 com Retry-After. Veja limits.js.
    const over = limits?.check(req, url.pathname);
    if (over) {
      log.warn?.(`Limite "${over.what}" atingido: ${method} ${url.pathname}`);
      return send(res, 429, { error: "Muitas requisições seguidas. Espere um pouco e tente de novo." }, { ...cors, "Retry-After": String(over.wait) });
    }

    // ---- Login ----
    if (parts[1] === "auth" && parts[2] === "neon" && method === "POST") {
      const body = await readJson(req);
      const user = await auth.verifyNeonToken(body.token);
      await store.upsertUser(user);
      const profile = await store.getProfile(user.uid);
      // O Neon Auth só entrega e-mails confirmados, então dá para aceitar os convites.
      const joined = await groups.acceptInvites(user.uid, user.email);
      if (joined?.length) groupsRev++;
      return send(
        res,
        200,
        { token: auth.createSession(user), user: { ...user, name: profile.name || user.name, picture: profile.picture || user.picture } },
        cors
      );
    }

    // ---- Login do app de computador (veja desktop-login.js) ----
    if (parts[1] === "auth" && parts[2] === "desktop" && method === "POST") {
      if (parts.length === 3) {
        const user = requireUser(req);
        const { challenge } = await readJson(req);
        return send(res, 200, { code: desktopLogin.issue(user, challenge) }, cors);
      }
      if (parts.length === 4 && parts[3] === "finish") {
        const { code, verifier } = await readJson(req);
        const user = desktopLogin.redeem(code, verifier);
        const profile = (await store.getProfile(user.uid)) || {};
        return send(res, 200, { token: auth.createSession(user), user: { ...user, name: profile.name || user.name, picture: profile.picture || user.picture } }, cors);
      }
    }

    // ---- Ficha pública (link só de leitura, sem login) ----
    if (parts[1] === "public" && parts[2] === "sheet" && parts.length === 4 && method === "GET" && shares) {
      const sheet = await shares.read(parts[3]);
      if (!sheet) throw httpError(404, "Este link não existe mais. Peça um novo ao dono da ficha.");
      return send(res, 200, { sheet }, { ...cors, "Cache-Control": "no-store" });
    }

    // ---- Espectador da mesa (link sem login): o combate aberto como um jogador vê ----
    // Consultado a cada poucos segundos: tudo sai da memória. O resumo da mesa
    // (nomes e retratos) só é lido de novo quando algum grupo muda.
    if (parts[1] === "public" && parts[2] === "watch" && parts.length === 4 && method === "GET" && shares) {
      const gid = await shares.watchGroup(parts[3]);
      if (!gid) throw httpError(404, "Este link não existe mais. Peça um novo ao mestre da mesa.");
      return send(res, 200, await watchView(gid, url.searchParams.get("v")), { ...cors, "Cache-Control": "no-store" });
    }

    // ---- Imagens (públicas, endereço com o hash do conteúdo → cache de 1 ano) ----
    if (parts[1] === "img" && parts.length === 5 && method === "GET") {
      const [, , kind, rawId, hash] = parts;
      const id = decodeURIComponent(rawId);
      if (!["group", "groupicon", "user", "char", "charcover", "npc", "handout", "tablepic", "encbg", "encimg"].includes(kind) || !/^[0-9a-f]{16}$/.test(hash) || id.length > 200) {
        throw httpError(404, "Imagem não encontrada.");
      }
      const cacheKey = `${kind}:${id}:${hash}`;
      let img = imageCache.get(cacheKey);
      if (!img) {
        const dataUrl = await store.getImage(kind, id);
        // Só imagens comuns: um SVG servido daqui rodaria scripts no endereço da API.
        const m = typeof dataUrl === "string" && dataUrl.match(/^data:(image\/(?:png|jpe?g|webp|gif|avif));base64,(.+)$/i);
        if (!m || crypto.createHash("md5").update(dataUrl).digest("hex").slice(0, 16) !== hash) {
          throw httpError(404, "Imagem não encontrada.");
        }
        img = { type: m[1], buf: Buffer.from(m[2], "base64") };
        imageCache.set(cacheKey, img);
        if (imageCache.size > 300) imageCache.delete(imageCache.keys().next().value);
      }
      res.writeHead(200, {
        "Content-Type": img.type,
        "Content-Length": img.buf.length,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        ...cors,
      });
      return res.end(img.buf);
    }

    // ---- Bot DRolling (autenticado pelo token de cada canal vinculado) ----
    if (parts[1] === "bot") {
      if (parts[2] === "link" && method === "POST") {
        const body = await readJson(req);
        const code = String(body.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
        if (code.length !== 8) throw httpError(400, "Código inválido.");
        const group = await groups.groupByDiscordCode(code);
        if (!group) throw httpError(404, "Código inválido ou expirado. Gere outro na mesa do Aniquimator.");
        const token = newToken();
        const channel = {
          guildId: String(body.guildId || "").slice(0, 32),
          guildName: String(body.guildName || "").slice(0, 100),
          channelId: String(body.channelId || "").slice(0, 32),
          channelName: String(body.channelName || "").slice(0, 100),
          linkedAt: Date.now(),
        };
        await groups.linkDiscord(group.id, hashToken(token), channel);
        groupsRev++;
        bot.forget(group.id);
        bot.remember(hashToken(token), group.id);
        return send(res, 200, { token, group: { id: group.id, name: group.name } }, cors);
      }
      if (parts[2] === "account" && method === "POST") {
        // Só o bot (com a chave secreta) pode dizer quem é a pessoa no Discord.
        const key = process.env.BOT_API_KEY || "";
        const given = String(req.headers["x-bot-key"] || "");
        if (!key) throw httpError(503, "Vínculo de contas desligado: falta BOT_API_KEY na API.");
        if (given.length !== key.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(key))) {
          throw httpError(401, "Chave do bot inválida.");
        }
        const body = await readJson(req);
        const code = String(body.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
        const discordId = String(body.discordId || "");
        if (code.length !== 8 || !/^\d{5,25}$/.test(discordId)) throw httpError(400, "Código inválido.");
        const target = await store.userByDiscordCode(code);
        if (!target) throw httpError(404, "Código inválido ou expirado. Gere outro em Meu perfil no Aniquimator.");
        await store.linkDiscordAccount(target.uid, discordId, String(body.discordName || "").slice(0, 60));
        return send(res, 200, { ok: true, name: target.name || "Jogador" }, cors);
      }
      if (parts[2] === "characters" && method === "POST") {
        // O bot manda a lista de personagens de uma pessoa (quando ela vincula ou muda algo no DRolling).
        const key = process.env.BOT_API_KEY || "";
        const given = String(req.headers["x-bot-key"] || "");
        if (!key) throw httpError(503, "Vínculo de contas desligado: falta BOT_API_KEY na API.");
        if (given.length !== key.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(key))) throw httpError(401, "Chave do bot inválida.");
        const body = await readJson(req);
        const discordId = String(body.discordId || "");
        if (!/^\d{5,25}$/.test(discordId)) throw httpError(400, "Discord inválido.");
        const linked = await store.setDrollingChars(discordId, cleanDrollingChars(body.characters));
        return send(res, 200, { ok: true, linked }, cors);
      }
      if (parts[2] === "roll" && method === "POST") {
        // Rolagem feita no Discord por quem vinculou a conta: vai para o pedido de combate
        // que espera "rolar no Discord". Sem pedido esperando, só responde matched: false.
        const key = process.env.BOT_API_KEY || "";
        const given = String(req.headers["x-bot-key"] || "");
        if (!key) throw httpError(503, "Vínculo de contas desligado: falta BOT_API_KEY na API.");
        if (given.length !== key.length || !crypto.timingSafeEqual(Buffer.from(given), Buffer.from(key))) throw httpError(401, "Chave do bot inválida.");
        const body = await readJson(req);
        const discordId = String(body.discordId || "");
        if (!/^\d{5,25}$/.test(discordId)) throw httpError(400, "Discord inválido.");
        let uid = discordUids.get(discordId);
        if (!uid || Date.now() - uid.at > 10 * 60 * 1000) {
          uid = { id: await store.uidByDiscordId(discordId), at: Date.now() };
          discordUids.set(discordId, uid);
        }
        if (!uid.id) return send(res, 200, { matched: false, linked: false }, cors);
        const n = (v, min, max) => Math.max(min, Math.min(max, Math.trunc(Number(v)) || 0));
        const dice = (Array.isArray(body.dice) ? body.dice : []).slice(0, 6).map((d) => ({ s: n(d?.sides, 2, 100), v: n(d?.value, 1, 100) }));
        const out = await battles.attachDiscordRoll(uid.id, { total: n(body.total, -99, 999), crit: body.crit === true, fumble: body.fumble === true, dice });
        return send(res, 200, out ? { matched: true, title: out.title } : { matched: false }, cors);
      }
      if (parts[2] === "poll" && method === "POST") {
        const body = await readJson(req);
        const tokens = (Array.isArray(body.tokens) ? body.tokens : []).filter((t) => typeof t === "string" && t.length < 100);
        const wait = Math.max(0, Math.min(Number(body.wait) || 0, 25)) * 1000;
        return send(res, 200, await bot.poll(tokens, wait), cors);
      }
      if (parts[2] === "unlink" && method === "POST") {
        const body = await readJson(req);
        const g = await groups.groupByDiscordToken(hashToken(String(body.token || "")));
        if (g) {
          await groups.unlinkDiscord(g.id);
          bot.forget(g.id);
          groupsRev++;
        }
        return send(res, 200, { ok: true }, cors);
      }
      throw httpError(404, "Rota não encontrada.");
    }

    const user = requireUser(req);

    groups.seen(user.uid);

    // /api/music/:provider/:type/:id  GET título e capa (oEmbed deles, só em memória)
    if (parts[1] === "music" && parts.length === 5 && method === "GET") {
      const found = await musicPreview(parts[2], parts[3], parts[4]);
      if (!found) throw httpError(404, "Música não encontrada.");
      return send(res, 200, found, cors);
    }

    // /api/presence  POST {state: online|away|offline}  -> batida do aparelho
    if (parts[1] === "presence" && parts.length === 2 && method === "POST") {
      presence.beat(user.uid, String((await readJson(req)).state || "online"));
      // De carona no sinal de presença: combates abertos nos grupos da pessoa.
      const open = [];
      if (await battles.any()) {
        for (const gid of (await groupsKeyOf(user.uid)).ids) {
          const list = await battles.list(gid);
          if (!list.length) continue;
          const master = (await groupHide(gid)).owner === user.uid;
          await statesOf(gid, user.uid); // garante os personagens em memória (vai ao banco só na primeira vez)
          const seen = new Map(charStates.ofGroup(gid).map((c) => [c.id, c]));
          for (const b of list)
            open.push({ groupId: gid, encounterId: b.encounterId, title: b.data.title, round: b.data.round, calm: b.data.calm, openedAt: b.openedAt, img: imgOfBattle(b), icon: b.data.icon, own: b.by ? b.by === user.uid : master, chars: (b.data.party || []).map((m) => m.id).filter((id) => inParty(seen.get(id), master, user.uid)) });
        }
      }
      return send(res, 200, { ok: true, battles: open }, cors);
    }

    // /api/groups/:id/watch  GET link de espectador, POST cria, DELETE desliga (só o mestre)
    if (parts[1] === "groups" && parts[3] === "watch" && parts.length === 4 && shares) {
      const gid = checkName(parts[2], "Mesa");
      if ((await groupHide(gid)).owner !== user.uid) throw httpError(403, "Só o mestre da mesa cria o link de espectador.");
      if (method === "GET") return send(res, 200, { token: await shares.watchToken(gid) }, cors);
      if (method === "POST") return send(res, 200, { token: await shares.watchCreate(gid) }, cors);
      if (method === "DELETE") {
        watchCache.delete(gid);
        return send(res, 200, { revoked: await shares.watchRevoke(gid) }, cors);
      }
    }

    // /api/share/:ficha  GET link atual, POST cria, DELETE desliga (só o dono)
    if (parts[1] === "share" && parts.length === 3 && shares) {
      const charId = checkName(decodeURIComponent(parts[2]), "Ficha");
      if (method === "GET") return send(res, 200, { token: await shares.get(charId, user.uid) }, cors);
      if (method === "POST") {
        const token = await shares.create(charId, user.uid);
        if (!token) throw httpError(404, "Só o dono da ficha cria o link.");
        return send(res, 200, { token }, cors);
      }
      if (method === "DELETE") return send(res, 200, { revoked: await shares.revoke(charId, user.uid) }, cors);
    }

    // /api/history/:ficha  GET ?before=id -> versões anteriores (só o dono)
    //                      POST           -> guarda a versão atual agora (antes de restaurar)
    if (parts[1] === "history" && parts.length === 3 && history) {
      const charId = checkName(parts[2], "Personagem");
      if (method === "GET") return send(res, 200, await history.list(charId, user.uid, Number(url.searchParams.get("before")) || null), cors);
      if (method === "POST") return send(res, 200, { kept: await history.keep(charId, user.uid, { force: true }) }, cors);
    }

    // /api/views/:ficha  POST {leave?} -> { viewers: [{ uid, name, isOwner }] }
    // "Estou com esta ficha aberta": devolve quem mais está. Só entra quem pode
    // abrir a ficha, e cada um só vê o dono e pessoas de um grupo em comum.
    if (parts[1] === "photo" && parts.length === 3 && method === "GET") {
      const charId = checkName(parts[2], "Personagem");
      const img = (await store.getVisibleDoc("player-personal", charId, user.uid))?.data?.info?.imgurl;
      let url = null;
      if (typeof img === "string" && /^https:\/\//.test(img)) url = img;
      else if (typeof img === "string" && /^data:image\/[a-z0-9.+-]+;base64,/i.test(img)) {
        url = abs(imgPath("char", charId, crypto.createHash("md5").update(img).digest("hex").slice(0, 16)));
      }
      return send(res, 200, { url }, cors);
    }

    if (parts[1] === "views" && parts.length === 3 && method === "POST") {
      const charId = checkName(parts[2], "Personagem");
      const body = await readJson(req);
      if (body.leave) {
        views.leave(charId, user.uid);
        return send(res, 200, { ok: true }, cors);
      }
      let me = views.access(charId, user.uid);
      if (!me) {
        const doc = await store.getVisibleDoc("player-personal", charId, user.uid);
        // Ficha nova que ainda não subiu, ou que a pessoa não pode abrir.
        if (!doc) return send(res, 200, { viewers: [] }, cors);
        const { ids } = await groupsKeyOf(user.uid);
        const profile = await store.getProfile(user.uid);
        const inGroups = Array.isArray(doc.data?.groups) ? doc.data.groups : [];
        me = { name: profile.name || user.name || "Jogador", owner: doc.owner === user.uid, groups: inGroups, gids: inGroups.filter((g) => ids.includes(g)) };
        views.allow(charId, user.uid, me);
      }
      views.beat(charId, user.uid, { ...me, editing: !me.owner && body.editing === true });
      const viewers = [];
      for (const v of views.live(charId)) {
        if (v.uid === user.uid) continue;
        for (const gid of v.gids.filter((g) => me.gids.includes(g))) {
          // O mestre sempre vê; os outros, se o grupo mostra quem está online.
          const { owner, features } = await groupHide(gid);
          if (owner === user.uid || features?.showPresence !== false) {
            viewers.push({ uid: v.uid, name: v.name, isOwner: v.owner, isMaster: owner === v.uid, ...(v.editing && { editing: true }) });
            break;
          }
        }
      }
      return send(res, 200, { viewers }, cors);
    }

    // /api/groups/:id/battle  -> combate aberto para a mesa. Fica fora de groupRoutes
    // porque muda a cada golpe e não deve fazer todo mundo recarregar os grupos.
    // /api/groups/:id/battles -> os combates abertos da mesa (para a aba Combates).
    if (parts[1] === "groups" && parts[3] === "battles" && parts.length === 4 && method === "GET") {
      const gid = checkName(parts[2], "Mesa");
      if (!(await membersOf(gid)).includes(user.uid)) {
        memberCache.delete(gid);
        throw httpError(404, "Mesa não encontrada.");
      }
      const master = (await groupHide(gid)).owner === user.uid;
      await statesOf(gid, user.uid);
      const chars = new Map(charStates.ofGroup(gid).map((c) => [c.id, c]));
      const list = (await battles.list(gid))
        .sort((a, b) => b.openedAt - a.openedAt)
        .map((b) => {
          const party = (b.data.party || []).filter((m) => inParty(chars.get(m.id), master, user.uid)).map((m) => m.id);
          // Prévia no topo da mesa: o mapa que a mesa vê, com os rostos de quem está nele, e de quem é a vez.
          const { board, turn } = { ...b.data, ...withoutHidden(b.data, new Set(party)) };
          const src = board?.bg === "url" ? board.url : board?.bg === "combat" ? b.data.bgUrl || (b.bgHash ? abs(imgPath("encbg", b.encounterId, b.bgHash)) : undefined) : undefined;
          const onMap = new Set((board?.pins || []).map((p) => p.k));
          return {
          id: b.encounterId,
          title: b.data.title,
          round: b.data.round,
          calm: b.data.calm,
          scenario: b.data.scenario,
          openedAt: b.openedAt,
          roundAt: b.roundAt,
          own: b.by ? b.by === user.uid : master,
          side: b.data.side,
          party,
          ...(board && {
            map: { src, img: board.img, tok: board.tok, pins: board.pins || [] },
            faces: Object.fromEntries((b.data.npcs || []).filter((n) => onMap.has(n.key)).map((n) => [n.key, { name: n.name, img: n.img }])),
          }),
          ...(turn?.pc && { turn: { pc: turn.pc } }),
          ...(turn?.npc && { turn: { npc: (b.data.npcs || []).find((n) => n.key === turn.npc)?.name } }),
          npcs: (b.data.npcs || []).length,
          watchers: watchersOf(`${gid}~${b.encounterId}`).length,
          img: imgOfBattle(b),
          icon: b.data.icon,
          };
        });
      return send(res, 200, { battles: list }, cors);
    }

    if (parts[1] === "groups" && parts[3] === "battle" && parts.length <= 6) {
      const gid = checkName(parts[2], "Mesa");
      if (!(await membersOf(gid)).includes(user.uid)) {
        memberCache.delete(gid);
        throw httpError(404, "Mesa não encontrada.");
      }
      const master = (await groupHide(gid)).owner === user.uid;
      // Qual combate: ?encounter=<id>; sem ele, o mexido por último (telas antigas e a TV).
      const eid = url.searchParams.get("encounter") || undefined;
      if (parts.length > 4) return battleAction(req, res, gid, parts[4], parts[5], method, user, master, eid);
      if (method === "GET") {
        const b = await battles.get(gid, eid);
        if (!b) return send(res, 200, { battle: null }, cors);
        const wkey = `${gid}~${b.encounterId}`;
        if (!master) {
          if (!watching.has(wkey)) watching.set(wkey, new Map());
          watching.get(wkey).set(user.uid, now());
        }
        const { states } = await statesOf(gid, user.uid);
        const chars = new Map(charStates.ofGroup(gid).map((c) => [c.id, c]));
        const party = b.data.party.filter((m) => inParty(chars.get(m.id), master, user.uid));
        const inView = new Set(party.map((m) => m.id));
        const battle = {
          ...b.data,
          openedAt: b.openedAt,
          roundAt: b.roundAt,
          // Personagem que esta pessoa não vê também sai da ordem, da vez, das zonas e do mapa.
          ...withoutHidden(b.data, inView),
          bg: b.data.bgUrl || (b.bgHash ? abs(imgPath("encbg", b.encounterId, b.bgHash)) : undefined),
          img: imgOfBattle(b),
          // Votos em quem age: a contagem por personagem, o voto da pessoa e quantos podem votar.
          votes: voteTally(b, gid, user.uid),
          // O id do encontro endereça o combate (pedidos, golpes); o encontro em si continua só do mestre.
          id: b.encounterId,
          encounterId: master ? b.encounterId : undefined,
          own: b.by ? b.by === user.uid : master,
          // Para o mestre: quem está com o combate aberto agora (uids; o nome vem da lista da mesa).
          watchers: master ? watchersOf(wkey) : undefined,
          // O mestre vê todos os pedidos e golpes; cada jogador, só os dele.
          actions: (b.actions || []).filter((a) => (master ? a.status === "pending" : a.uid === user.uid)).slice(-12),
          // Cada jogador recebe os golpes dele, inclusive os já respondidos (histórico da tela de combate).
          hits: (b.hits || []).filter((h) => master || h.uid === user.uid).slice(-12),
          party: party.map((m) => ({ ...m, acted: m.acted || (b.actions || []).some((a) => a.kind === "turn" && a.charId === m.id && a.status === "pending"), mine: chars.get(m.id).owner === user.uid, state: states[m.id] })),
        };
        const v = crypto.createHash("md5").update(JSON.stringify(battle)).digest("hex").slice(0, 12);
        return send(res, 200, url.searchParams.get("v") === v ? { same: true } : { battle, v }, cors);
      }
      if (!master) throw httpError(403, "Só o mestre pode abrir um combate para a mesa.");
      if (method === "PUT") {
        const body = await readJson(req);
        const encounterId = checkName(String(body.encounterId || ""), "Encontro");
        const data = cleanBattle(body.battle);
        const ids = [...new Set(data.npcs.map((n) => n.npcId).filter((x) => NAME_RE.test(x)))].sort();
        let pics = npcPics.get(gid);
        if (!pics || pics.sig !== ids.join() || Date.now() - pics.at > 60 * 1000) {
          pics = { sig: ids.join(), at: Date.now(), images: await store.npcImages(ids, user.uid) };
          npcPics.set(gid, pics);
        }
        data.npcs = data.npcs.map(({ npcId, ...n }) => {
          const p = pics.images[npcId];
          const own = n.form ? p?.forms?.[n.form] : null;
          if (own?.hash) return { ...n, img: abs(imgPath("npc", `${npcId}~${n.form}`, own.hash)) };
          if (own?.url) return { ...n, img: own.url };
          return { ...n, img: p?.hash ? abs(imgPath("npc", npcId, p.hash)) : p?.url || undefined };
        });
        // Fundo do combate guardado no encontro: lê a imagem só quando o sinal muda, e guarda o resumo para o link.
        const prev = await battles.get(gid, encounterId);
        // Movimentos dos jogadores que o mestre ainda não guardou não se perdem quando ele publica de novo.
        if (data.board) for (const a of prev?.actions || []) if (a.kind === "move" && a.status === "pending" && a.pos && data.party.some((m) => m.id === a.charId)) data.board.pins = upsertPin(data.board.pins, `pc:${a.charId}`, a.pos);
        let bgHash = prev?.data?.bgSig === data.bgSig ? prev?.bgHash : undefined;
        if (data.bgSig && !bgHash) {
          const img = await store.getImage("encbg", encounterId).catch(() => null);
          if (typeof img === "string" && img.startsWith("data:image/")) bgHash = crypto.createHash("md5").update(img).digest("hex").slice(0, 16);
        }
        let imgHash = prev?.data?.imgSig === data.imgSig ? prev?.imgHash : undefined;
        if (data.imgSig && !imgHash) {
          const img = await store.getImage("encimg", encounterId).catch(() => null);
          if (typeof img === "string" && img.startsWith("data:image/")) imgHash = crypto.createHash("md5").update(img).digest("hex").slice(0, 16);
        }
        const saved = await battles.put(gid, encounterId, data, body.open === true, user.uid);
        if (saved) Object.assign(saved, { bgHash: data.bgSig ? bgHash : undefined, imgHash: data.imgSig ? imgHash : undefined });
        if (saved === false) throw httpError(409, `Uma mesa pode ter até ${MAX_OPEN} combates abertos. Encerre um antes de abrir outro.`);
        if (!saved) throw httpError(409, "Este combate não está mais aberto para a mesa.");
        return send(res, 200, { ok: true, openedAt: saved.openedAt }, cors);
      }
      if (method === "DELETE") {
        if (eid) watching.delete(`${gid}~${eid}`);
        else for (const k of [...watching.keys()]) if (k.startsWith(`${gid}~`)) watching.delete(k);
        return send(res, 200, { ok: await battles.close(gid, eid) }, cors);
      }
    }

    // /api/groups/:id/table  -> relógios e o que o mestre mostra, fora do combate.
    // Também fora de groupRoutes: mexer num relógio não deve recarregar os grupos.
    //   GET; POST|PATCH|DELETE /clocks[/:rid], /handouts[/:hid], /shops[/:id], /goods[/:id], /wiki[/:id] e /maps[/:id]; PUT /next; POST|DELETE /call (mestre)
    //   POST /chest/deposit|take|zenit (quem está na mesa, com o baú ligado); DELETE /chest/:id (mestre)
    //   POST /buy, /rsvp e /roll (qualquer membro)
    //   POST /poll, /poll/close, /vote; DELETE /poll (enquete) · POST|DELETE /xcard, POST /safety, DELETE /safety/:id, PATCH /safety (mestre)
    //   POST /rolls (rolagem de um personagem seu)
    if (tables && parts[1] === "groups" && parts[3] === "table" && parts.length <= 6) {
      const gid = checkName(parts[2], "Mesa");
      if (!(await membersOf(gid)).includes(user.uid)) {
        memberCache.delete(gid);
        throw httpError(404, "Mesa não encontrada.");
      }
      const { owner, features } = await groupHide(gid);
      const master = owner === user.uid;
      const chestOn = features?.partyChest === true; // o baú é uma função que o mestre liga
      const rollsOn = features?.tableRolls === true;
      const pic = (p) => (p?.hash ? abs(imgPath("tablepic", p.id, p.hash)) : null);
      const table = async () => {
        const t = asPlayer(req, master) ? await tables.get(gid, false, PLAYER_VIEW, { chest: chestOn, rolls: rollsOn }) : await tables.get(gid, master, user.uid, { chest: chestOn, rolls: rollsOn });
        return {
          ...t,
          handouts: t.handouts.map(({ hash, url, ...h }) => ({ ...h, image: hash ? abs(imgPath("handout", h.id, hash)) : url || null })),
          wiki: t.wiki.map(({ pic: p, ...w }) => ({ ...w, image: pic(p) })),
          maps: t.maps.map(({ pic: p, ...m }) => ({ ...m, image: pic(p) })),
        };
      };
      if (parts.length === 4 && method === "GET") return send(res, 200, { table: await table() }, cors);
      const [, , , , what, item] = parts;
      const step = async (p) => {
        try {
          return await p;
        } catch (e) {
          throw e.status || e.code ? e : httpError(400, e.message);
        }
      };
      // Baú do grupo: quem está na mesa guarda e pega com um personagem seu; o mestre também.
      if (what === "chest") {
        if (!chestOn) throw httpError(403, "O mestre não ligou o baú do grupo nesta mesa.");
        if (method === "DELETE" && item) {
          if (!master) throw httpError(403, "Só o mestre tira itens do baú sem pegar.");
          if (!(await tables.discard(gid, item))) throw httpError(404, "Este item não está mais no baú.");
          return send(res, 200, { table: await table() }, cors);
        }
        if (method !== "POST" || !["deposit", "take", "zenit"].includes(item)) throw httpError(404, "Rota não encontrada.");
        const body = await readJson(req);
        let who = "Mestre";
        if (body.charId || !master) {
          await statesOf(gid, user.uid);
          const char = charStates.ofGroup(gid).find((c) => c.id === body.charId);
          if (!char || char.owner !== user.uid) throw httpError(403, "Use um personagem seu que esteja na mesa.");
          who = String(body.who || "Personagem"); // nome que a ficha mandou, como na compra da loja
        }
        if (item === "deposit") await step(tables.deposit(gid, who, body));
        if (item === "take") return send(res, 200, { taken: await step(tables.take(gid, who, body)), table: await table() }, cors);
        if (item === "zenit") await step(tables.zenit(gid, who, body.delta));
        return send(res, 200, { table: await table() }, cors);
      }
      // Enquete: o mestre sempre; os jogadores, com a função ligada. Todos votam.
      if (what === "poll" || what === "vote") {
        if (what === "vote" && method === "POST" && !item) {
          if (!(await step(tables.vote(gid, user.uid, await readJson(req))))) throw httpError(409, "Esta enquete já acabou.");
        } else if (what === "poll" && method === "POST" && !item) {
          if (features?.polls !== true) throw httpError(403, "As enquetes estão desligadas nesta mesa. O mestre liga em Funções.");
          await step(tables.startPoll(gid, user.uid, await readJson(req), master));
        } else if (what === "poll" && (method === "DELETE" || (method === "POST" && item === "close"))) {
          if (!(await step(tables.endPoll(gid, user.uid, master, method === "DELETE")))) throw httpError(404, "Não há enquete na mesa.");
        } else throw httpError(404, "Rota não encontrada.");
        return send(res, 200, { table: await table() }, cors);
      }
      // Ferramentas de segurança: carta X e linhas e véus, para qualquer um da mesa.
      if (what === "xcard" || what === "safety") {
        if (features?.safetyTools !== true) throw httpError(403, "As ferramentas de segurança estão desligadas nesta mesa. O mestre liga em Funções.");
        if (what === "xcard" && method === "POST" && !item) await tables.tapX(gid, user.uid);
        else if (what === "xcard" && method === "DELETE" && !item) await step(tables.clearX(gid, user.uid, master));
        else if (what === "safety" && method === "POST" && !item) await step(tables.addSafety(gid, user.uid, await readJson(req)));
        else if (what === "safety" && method === "DELETE" && item) {
          if (!(await step(tables.removeSafety(gid, user.uid, item, master)))) throw httpError(404, "Este tema já saiu da lista.");
        } else if (what === "safety" && method === "PATCH" && !item) {
          if (!master) throw httpError(403, "Só o mestre muda isso.");
          await step(tables.setSafety(gid, await readJson(req)));
        } else throw httpError(404, "Rota não encontrada.");
        return send(res, 200, { table: await table() }, cors);
      }
      // Rolagem feita numa ficha da mesa: entra no registro (só memória).
      if (what === "rolls" && method === "POST" && !item) {
        const body = await readJson(req);
        await statesOf(gid, user.uid);
        const char = charStates.ofGroup(gid).find((c) => c.id === body.charId);
        if (!char || char.owner !== user.uid) throw httpError(403, "Use um personagem seu que esteja na mesa.");
        if (!rollsOn) return send(res, 200, { ok: false }, cors); // registro desligado: nada é guardado
        await tables.addRoll(gid, { id: char.id, uid: user.uid, hidden: !!char.hidden, name: body.who }, body);
        return send(res, 200, { ok: true }, cors);
      }
      // O que os jogadores fazem: comprar, confirmar presença e rolar o teste pedido.
      if (method === "POST" && !item && ["buy", "rsvp", "roll"].includes(what)) {
        const body = await readJson(req);
        if (what === "rsvp") {
          if (!(await step(tables.answer(gid, user.uid, body.answer)))) throw httpError(409, "Não há sessão marcada.");
          return send(res, 200, { table: await table() }, cors);
        }
        if (what === "roll") {
          if (!(await step(tables.rollCall(gid, user.uid, body)))) throw httpError(409, "Este teste já acabou ou você já rolou.");
          return send(res, 200, { table: await table() }, cors);
        }
        await statesOf(gid, user.uid); // garante os personagens do grupo na memória
        const char = charStates.ofGroup(gid).find((c) => c.id === body.charId);
        if (!char || char.owner !== user.uid) throw httpError(403, "Só dá para comprar com um personagem seu que esteja na mesa.");
        const sold = await step(tables.buy(gid, { id: body.id, qty: body.qty, price: body.price, name: body.name }));
        return send(res, 200, { sold, table: await table() }, cors);
      }
      if (!master) throw httpError(403, "Só o mestre da mesa pode fazer isso.");
      // Wiki e mapas: só o mestre escreve. A imagem vem junto (data URL), ou null para tirar.
      if (what === "wiki" || what === "maps") {
        const body = method === "DELETE" ? {} : await readJson(req);
        const image = "image" in body && !String(body.image || "").includes("/api/img/") ? (body.image ? cleanImage(body.image) : null) : undefined;
        const wiki = what === "wiki";
        let ok;
        if (method === "POST" && !item) ok = await step(wiki ? tables.addPage(gid, body, image) : tables.addMap(gid, body, image));
        else if (method === "PATCH" && item) ok = await step(wiki ? tables.setPage(gid, item, body, image) : tables.setMap(gid, item, body, image));
        else if (method === "DELETE" && item) ok = await step(wiki ? tables.removePage(gid, item) : tables.removeMap(gid, item));
        else throw httpError(404, "Rota não encontrada.");
        if (!ok) throw httpError(404, "Isso não existe mais. A lista foi atualizada.");
        return send(res, 200, { id: typeof ok === "string" ? ok : undefined, table: await table() }, cors);
      }
      if (["shops", "goods", "next", "call"].includes(what)) {
        const body = method === "DELETE" ? {} : await readJson(req);
        let ok;
        if (what === "shops" && method === "POST" && !item) ok = await step(tables.addShop(gid, body));
        else if (what === "shops" && method === "PATCH" && item) ok = await step(tables.setShop(gid, item, body));
        else if (what === "shops" && method === "DELETE" && item) ok = await step(tables.removeShop(gid, item));
        else if (what === "goods" && method === "POST" && !item) ok = await step(tables.addGood(gid, body));
        else if (what === "goods" && method === "PATCH" && item) ok = await step(tables.setGood(gid, item, body));
        else if (what === "goods" && method === "DELETE" && item) ok = await step(tables.removeGood(gid, item));
        else if (what === "next" && method === "PUT" && !item) ok = await step(tables.setNext(gid, body));
        else if (what === "call" && method === "DELETE" && !item) ok = (await tables.closeCall(gid)) || true;
        else if (what === "call" && method === "POST" && !item) {
          const ids = [...new Set((Array.isArray(body.charIds) ? body.charIds : []).map(String))].filter((x) => NAME_RE.test(x)).slice(0, 12);
          const found = await Promise.all(ids.map((x) => groups.charInGroup(x, gid)));
          await statesOf(gid, user.uid);
          const hidden = new Set(charStates.ofGroup(gid).filter((c) => c.hidden).map((c) => c.id));
          const targets = found.flatMap((c, i) => (c ? [{ id: ids[i], uid: c.owner_uid, name: String(c.name || "Personagem").slice(0, 80), hidden: hidden.has(ids[i]) }] : []));
          ok = await step(tables.startCall(gid, body, targets));
        } else throw httpError(404, "Rota não encontrada.");
        if (!ok) throw httpError(404, "Isso não existe mais. A lista foi atualizada.");
        return send(res, 200, { table: await table() }, cors);
      }
      const clocks = what === "clocks";
      if (!clocks && what !== "handouts") throw httpError(404, "Rota não encontrada.");
      const body = method === "DELETE" ? {} : await readJson(req);
      const image = !clocks && method === "POST" ? cleanImage(body.image) : null;
      let done;
      try {
        if (method === "POST" && !item) done = await (clocks ? tables.addClock(gid, body) : tables.addHandout(gid, body, image));
        else if (method === "PATCH" && item) done = await (clocks ? tables.setClock(gid, item, body) : tables.setHandout(gid, item, body));
        else if (method === "DELETE" && item) done = await (clocks ? tables.removeClock(gid, item) : tables.removeHandout(gid, item));
        else throw httpError(404, "Rota não encontrada.");
      } catch (e) {
        throw e.status || e.code ? e : httpError(400, e.message);
      }
      if (!done && method === "POST") throw httpError(400, clocks ? `Dá para ter até ${TABLE_LIMITS.clocks} relógios. Tire algum antigo.` : `Dá para guardar até ${TABLE_LIMITS.handouts} itens. Exclua algum antigo.`);
      if (!done) throw httpError(404, "Isso não existe mais. A lista foi atualizada.");
      return send(res, 200, { table: await table() }, cors);
    }

    // /api/groups/:id/flash  POST -> "Mostrar à mesa" de uma habilidade (só memória).
    if (parts[1] === "groups" && parts[3] === "flash" && parts.length === 4 && method === "POST") {
      const gid = checkName(parts[2], "Mesa");
      if (!(await membersOf(gid)).includes(user.uid)) {
        memberCache.delete(gid);
        throw httpError(404, "Mesa não encontrada.");
      }
      let f;
      try {
        f = flashes.add(gid, user.uid, await readJson(req));
      } catch (e) {
        throw httpError(e.status || 400, e.message);
      }
      return send(res, 200, { id: f.id }, cors);
    }

    // /api/groups/:id/check  -> teste em grupo. Só memória, e fora de groupRoutes pelo
    // mesmo motivo do combate.
    if (parts[1] === "groups" && parts[3] === "check" && parts.length <= 5) {
      const gid = checkName(parts[2], "Mesa");
      if (!(await membersOf(gid)).includes(user.uid)) {
        memberCache.delete(gid);
        throw httpError(404, "Mesa não encontrada.");
      }
      const c = checks.get(gid);
      if (parts.length === 4 && method === "GET") return send(res, 200, { check: c }, cors);
      const { owner, features } = await groupHide(gid);
      const master = owner === user.uid;
      if (parts.length === 4 && method === "DELETE") {
        if (c && !master && ![c.by, c.leader.uid].includes(user.uid)) throw httpError(403, "Só quem chamou, o líder ou o mestre encerram o teste.");
        checks.close(gid);
        return send(res, 200, { check: null }, cors);
      }
      if (method === "POST") {
        const body = await readJson(req);
        const charId = checkName(String(body.charId || ""), "Personagem");
        const char = await groups.charInGroup(charId, gid);
        if (!char) throw httpError(404, "Esse personagem não está na mesa.");
        if (parts.length === 4) {
          if (!master && features?.groupChecks === false) throw httpError(403, "O mestre desligou os testes em grupo.");
          if (!master && char.owner_uid !== user.uid) throw httpError(403, "Chame o teste com um personagem seu.");
          let made;
          try {
            made = checks.start(gid, { uid: user.uid, leader: { uid: char.owner_uid, charId, name: char.name }, attrs: body.attrs, dl: body.dl, text: body.text, force: master });
          } catch (e) {
            throw httpError(400, e.message);
          }
          if (!made) throw httpError(409, "Já há um teste em grupo esperando o líder.");
          return send(res, 201, { check: made }, cors);
        }
        if (char.owner_uid !== user.uid) throw httpError(403, "Só dá para rolar com um personagem seu.");
        const step = parts[4] === "support" ? checks.support(gid, body.id, { uid: user.uid, charId, name: char.name }, body) : parts[4] === "lead" ? checks.lead(gid, body.id, user.uid, body) : undefined;
        if (step === undefined) throw httpError(404, "Rota não encontrada.");
        if (!step) throw httpError(409, "Este teste em grupo já terminou ou você já rolou.");
        return send(res, 200, { check: step }, cors);
      }
    }

    // /api/groups/:id/presence  GET -> { presence, last, states, v } (sem banco, com cache)
    // `v` muda quando a lista de grupos mudou (grupo editado, resumo de ficha, nome ou foto de alguém).
    if (parts[1] === "groups" && parts[3] === "presence" && parts.length === 4 && method === "GET") {
      const uids = await membersOf(parts[2]);
      if (!uids.includes(user.uid)) {
        memberCache.delete(parts[2]);
        throw httpError(404, "Mesa não encontrada.");
      }
      const { states, hidden, seesPresence } = await statesOf(parts[2], asPlayer(req, (await groupHide(parts[2])).owner === user.uid) ? PLAYER_VIEW : user.uid);
      const { key } = await groupsKeyOf(user.uid);
      const shown = seesPresence ? uids : [user.uid];
      return send(
        res,
        200,
        {
          presence: Object.fromEntries(shown.map((u) => [u, presence.status(u)])),
          last: Object.fromEntries(shown.map((u) => [u, presence.lastAt(u)]).filter(([, v]) => v)),
          states,
          statesHidden: hidden,
          v: `${key}|${charStates.rosterRev(parts[2])}`,
        },
        cors
      );
    }

    if (parts[1] === "me" && method === "GET") {
      const { key } = await groups.key(user.uid);
      return send(res, 200, { user, seq: await store.maxSeq(), groupsKey: key }, cors);
    }

    // /api/prefs  -> preferências do site (tema, acessibilidade, animações...) da conta
    if (parts[1] === "prefs" && parts.length === 2) {
      if (method === "GET") return send(res, 200, await store.getPrefs(user.uid), cors);
      if (method === "PUT") {
        const body = await readJson(req);
        const at = Math.min(Date.now() + 60_000, Math.max(0, Math.floor(Number(body.at) || 0)));
        const saved = await store.setPrefs(user.uid, cleanPrefs(body.prefs), at);
        // Se já havia uma versão mais nova (de outro aparelho), devolve ela para o site aplicar.
        return send(res, 200, saved ? { saved: true, at } : { saved: false, ...(await store.getPrefs(user.uid)) }, cors);
      }
    }

    // /api/profile  -> nome e foto da conta
    if (parts[1] === "profile" && parts.length === 2) {
      if (method === "GET") return send(res, 200, { profile: await store.getProfile(user.uid) }, cors);
      if (method === "PATCH") {
        const body = await readJson(req);
        const current = (await store.getProfile(user.uid)).custom;
        const name = "name" in body ? cleanText(body.name, 40, "O nome") || null : current.name;
        const keep = String(body.picture || "").includes("/api/img/");
        const picture = "picture" in body && !keep ? (body.picture ? cleanImage(body.picture) : null) : current.picture;
        if (picture && picture.length > 120 * 1024) throw httpError(400, "Foto grande demais.");
        if ("discordPrefs" in body) {
          await store.setDiscordPrefs(user.uid, cleanDiscordPrefs(body.discordPrefs));
          if (!("name" in body) && !("picture" in body)) return send(res, 200, { profile: await store.getProfile(user.uid) }, cors);
        }
        await store.setProfile(user.uid, { name, picture });
        charStates.bumpRoster((await groupsKeyOf(user.uid)).ids || []);
        return send(res, 200, { profile: await store.getProfile(user.uid) }, cors);
      }
    }

    // /api/profile/discord/code  -> código para /aniquimator conta (15 min)
    if (parts[1] === "profile" && parts[2] === "discord") {
      if (parts[3] === "code" && method === "POST") {
        const code = newLinkCode();
        await store.setDiscordCode(user.uid, code, Date.now() + 15 * 60 * 1000);
        return send(res, 200, { code, expiresIn: 15 * 60 }, cors);
      }
      if (parts.length === 3 && method === "DELETE") {
        await store.unlinkDiscordAccount(user.uid);
        return send(res, 200, { profile: await store.getProfile(user.uid) }, cors);
      }
    }

    if (parts[1] === "docs") {
      const collection = checkCollection(parts[2]);

      if (parts.length === 3 && method === "GET") {
        const seq = await store.maxSeq();
        const docs = await store.listCollection(collection, user.uid);
        return send(res, 200, { seq, docs }, cors);
      }

      const id = checkName(parts[3], "Id");
      if (parts.length !== 4) throw httpError(404, "Rota não encontrada.");

      if (method === "GET") {
        const doc = await store.getVisibleDoc(collection, id, user.uid);
        return send(
          res,
          200,
          { doc: doc ? { id: doc.id, data: doc.data, seq: doc.seq, owner: doc.owner } : null },
          cors
        );
      }

      if (method === "PUT") {
        const body = await readJson(req);
        const base = Number.isSafeInteger(body.base) && body.base > 0 ? body.base : null;
        // Não gravou: ou a ficha mudou (devolve a atual, para juntar as edições) ou não é de quem pediu.
        const refuse = async () => {
          const now = await store.getVisibleDoc(collection, id, user.uid);
          if (!now || (now.owner !== user.uid && collection !== "player-personal")) throw httpError(403, "Esta ficha pertence a outra pessoa.");
          return send(res, 409, { error: "A ficha mudou em outro aparelho.", doc: { data: now.data, seq: now.seq, owner: now.owner } }, cors);
        };
        if (collection === "player-personal") {
          const owner = charOwner.get(id) ?? (await store.docOwner(collection, id));
          if (owner) {
            if (charOwner.size > 5000) charOwner.clear();
            charOwner.set(id, owner);
          }
          if (owner && owner !== user.uid) {
            // Quem não é mestre para aqui, sem mexer no histórico do dono.
            if (!(await store.getVisibleDoc(collection, id, user.uid))) throw httpError(403, "Esta ficha pertence a outra pessoa.");
            const data = cleanData(body.data);
            if (history) await history.keep(id, owner).catch((e) => console.warn("Histórico:", e.message));
            const result = await store.putAsMaster(id, user.uid, data, base);
            if (!result.ok) return refuse();
            charStates.saved(id, result.owner, { ...data, groups: result.groups });
            return send(res, 200, { seq: result.seq }, cors);
          }
        }
        const data = await withValidGroups(collection, cleanData(body.data), user.uid);
        // Histórico: se falhar, a gravação da ficha continua valendo.
        if (history && collection === "player-personal") await history.keep(id, user.uid).catch((e) => console.warn("Histórico:", e.message));
        const result = await store.putDoc(collection, id, user.uid, data, base);
        if (!result.ok) return refuse();
        // Emoção ou música tema de NPC mudou: as mesas leem de novo (aparecem na lista de NPCs da mesa).
        if (collection === "npc-personal") {
          const sig = data?.mood || data?.spotify || data?.youtube ? JSON.stringify([data.mood, data.spotify, data.youtube]) : "null";
          if (npcMoods.has(id) ? npcMoods.get(id) !== sig : sig !== "null") {
            npcMoodRev++;
            groupsRev++;
          }
          npcMoods.set(id, sig);
        }
        if (collection === "player-personal") {
          charStates.saved(id, user.uid, data);
          if (views.access(id, user.uid) && String(views.access(id, user.uid).groups) !== String(data.groups || [])) views.forget(id);
        }
        return send(res, 200, { seq: result.seq }, cors);
      }

      if (method === "DELETE") {
        const result = await store.deleteDoc(collection, id, user.uid);
        if (!result.ok) throw httpError(403, "Esta ficha pertence a outra pessoa.");
        if (collection === "player-personal") {
          charOwner.delete(id);
          charStates.drop(id);
          views.forget(id);
          await history?.drop(id, user.uid).catch((e) => console.warn("Histórico:", e.message));
        }
        return send(res, 200, { seq: result.seq ?? null }, cors);
      }
    }

    if (parts[1] === "changes" && method === "GET") {
      const since = Math.max(0, Number(url.searchParams.get("since")) || 0);
      const limit = 500;
      // Nada novo desde a última consulta? Responde da memória, sem acordar o banco.
      const hint = store.seqHint ? store.seqHint() : null;
      const cachedKey = keyCache.get(user.uid);
      if (hint !== null && since >= hint && cachedKey && cachedKey.rev === groupsRev) {
        return send(res, 200, { seq: since, changes: [], more: false, groupsKey: cachedKey.key, checks: checks.brief(cachedKey.ids || []), flashes: flashes.brief(cachedKey.ids, user.uid), tables: await tablesOf(cachedKey.ids) }, cors);
      }
      const snapshot = hint ?? (await store.maxSeq());
      const changes = await store.changesSince(since, user.uid, limit);
      const more = changes.length === limit;
      const lastSeqSeen = changes.length ? changes[changes.length - 1].seq : since;
      const seq = more ? lastSeqSeen : Math.max(lastSeqSeen, Math.min(snapshot, (store.seqHint ? store.seqHint() : null) ?? snapshot), since);
      const { key, ids } = await groupsKeyOf(user.uid);
      return send(res, 200, { seq, changes, more, groupsKey: key, checks: checks.brief(ids || []), flashes: flashes.brief(ids, user.uid), tables: await tablesOf(ids) }, cors);
    }

    if (parts[1] === "import" && method === "POST") {
      const body = await readJson(req);
      const docs = Array.isArray(body.docs) ? body.docs : [];
      let imported = 0;
      let skipped = 0;
      for (const d of docs) {
        try {
          const collection = checkCollection(d.collection);
          const data = await withValidGroups(collection, cleanData(d.data), user.uid);
          // Fichas importadas passam a ser de quem importou.
          if ("uid" in data) data.uid = user.uid;
          const r = await store.putDoc(collection, checkName(String(d.id), "Id"), user.uid, data);
          if (r.ok && collection === "player-personal") charStates.saved(String(d.id), user.uid, data);
          r.ok ? imported++ : skipped++;
        } catch {
          skipped++;
        }
      }
      return send(res, 200, { imported, skipped }, cors);
    }

    // /api/chat/summary -> conversas de todos os meus grupos (sino de avisos)
    if (parts[1] === "chat" && parts[2] === "summary" && method === "GET" && chat) {
      const { ids, key: groupsKey } = await groupsKeyOf(user.uid);
      await ensureChatLast(ids);
      // Os avisos em pop-up também contam os presentes que esperam nas fichas.
      const gifts = (await offers?.forUser?.(user.uid)) || [];
      const sig = `${groupsRev}|` + ids.map((g) => `${g}:${chatRev.get(g) || 0}`).join(",");
      const hit = summaryCache.get(user.uid);
      if (hit && hit.sig === sig) return send(res, 200, { threads: hit.threads, gifts, groupsKey, checks: checks.brief(ids), tables: await tablesOf(ids) }, cors);
      const threads = await visibleThreads(await chat.summaryAll(user.uid), user.uid);
      summaryCache.set(user.uid, { sig, threads });
      return send(res, 200, { threads, gifts, groupsKey, checks: checks.brief(ids), tables: await tablesOf(ids) }, cors);
    }

    // /api/offers?charId=  GET  ·  /api/offers/:id/(accept|decline|cancel|returned)  POST
    if (parts[1] === "offers" && offers) {
      if (parts.length === 2 && method === "GET") {
        const charId = checkName(String(url.searchParams.get("charId") || ""), "Personagem");
        if (charOwner.get(charId) !== user.uid) {
          const docRow = await store.getDoc("player-personal", charId);
          if (!docRow || docRow.owner !== user.uid) throw httpError(404, "Personagem não encontrado.");
          if (charOwner.size > 5000) charOwner.clear();
          charOwner.set(charId, user.uid);
        }
        return send(res, 200, { offers: await offers.forChar(charId) }, cors);
      }
      if (parts.length === 4 && method === "POST") {
        const oid = Number(parts[2]) || 0;
        const step = {
          accept: ["pending", "accepted", "to"],
          decline: ["pending", "declined", "to"],
          cancel: ["pending", "cancelled", "from"],
          returned: ["declined", "returned", "from"],
        }[parts[3]];
        if (!step) throw httpError(404, "Rota não encontrada.");
        const offer = await offers.transition(oid, user.uid, step[0], step[1], step[2]);
        if (!offer) throw httpError(409, "Essa oferta já foi respondida.");
        return send(res, 200, { offer }, cors);
      }
    }

    if (parts[1] === "groups") {
      try {
        return await groupRoutes(req, res, parts.slice(2), method, user);
      } finally {
        // Também quando dá erro: parte da alteração pode ter sido gravada.
        if (method !== "GET") {
          groupsRev++;
          // Sair/excluir grupo mexe em fichas por fora do store: atualiza o seq conhecido.
          await store.maxSeq().catch(() => {});
        }
      }
    }

    if (parts[1] === "export" && method === "GET") {
      return send(res, 200, { user, docs: await store.exportMine(user.uid) }, cors);
    }

    throw httpError(404, "Rota não encontrada.");
  }

  return async function handler(req, res) {
    allowOrigin(req, res);
    try {
      await route(req, res);
    } catch (err) {
      const status = err.status || 500;
      if (status >= 500) log.error(err);
      send(res, status, { error: status >= 500 ? "Erro interno no servidor." : err.message }, cors);
    }
  };
}
