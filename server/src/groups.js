// Grupos (mesas de RPG). Quem cria é o mestre e dono do grupo.
// Membros veem as fichas que os outros colocaram no grupo; só o dono de
// cada ficha pode editá-la.

import { createSeen } from "./seen.js";
import { randomBytes, randomInt } from "node:crypto";
import { cleanBonds, fullFeatures, limitForPlayer } from "./features.js";
import { cleanMood, listOf, viewCats, viewEffects, viewNpcs } from "./group-npcs.js";
import { fullRules } from "./rules.js";

/**
 * Playlists de uma ficha ({ type, id } guardados por src/components/player/informations/EditPlayerMusic.jsx),
 * conferidas de novo: só tipo e id válidos saem (o endereço é montado pelo site). undefined sem nenhuma.
 */
/** Moldura do retrato (mesmas regras de src/libs/charLook.js, frameOf): estilo, cor e emblema conhecidos. */
const FRAME_STYLES = ["simple", "double", "glow", "ornate"];
const FRAME_EMBLEMS = ["crown", "laurel", "star", "sun", "moon", "flame", "heart", "shield", "swords", "skull", "dragon", "paw", "feather", "orb", "wings", "bat"];
export function cleanFrame(f) {
  if (!f || typeof f !== "object" || !FRAME_STYLES.includes(f.style)) return undefined;
  const color = /^#[0-9a-f]{6}$/i.test(String(f.color)) ? String(f.color).toLowerCase() : "#d4a017";
  return { style: f.style, color, emblem: FRAME_EMBLEMS.includes(f.emblem) ? f.emblem : undefined };
}

export function musicOf(spotify, youtube) {
  const sp = spotify && ["track", "playlist", "album"].includes(spotify.type) && /^[A-Za-z0-9]{22}$/.test(String(spotify.id)) ? { type: spotify.type, id: spotify.id } : undefined;
  const yt =
    youtube && ((youtube.type === "playlist" && /^[A-Za-z0-9_-]{12,64}$/.test(String(youtube.id))) || (youtube.type === "video" && /^[A-Za-z0-9_-]{11}$/.test(String(youtube.id))))
      ? { type: youtube.type, id: youtube.id }
      : undefined;
  return sp || yt ? { spotify: sp, youtube: yt } : undefined;
}

export const PALETTES = [
  "esmeralda",
  "safira",
  "neon",
  "musgo",
  "carmesim",
  "obscura",
  "ambar",
  "grafite",
];

export const LIMITS = {
  image: 600 * 1024, // data URL da imagem do grupo
  effects: 60,
  effectText: 800,
  name: 60,
  description: 500,
  ownedGroups: 30,
  members: 40,
  invites: 40,
  links: 30,
  linkUrl: 2000,
  linkTitle: 80,
  linkNote: 160,
};

/**
 * Links úteis que o mestre deixa para a mesa. Só http e https: um "javascript:"
 * rodaria no navegador de quem clicasse. Lança Error com a mensagem para a tela.
 */
export function cleanLinks(list) {
  if (!Array.isArray(list)) throw new Error("Lista de links inválida.");
  if (list.length > LIMITS.links) throw new Error(`Dá para guardar até ${LIMITS.links} links.`);
  const text = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
  const used = new Set();
  return list.map((l) => {
    let url;
    try {
      url = new URL(String(l?.url || "").trim());
    } catch {
      throw new Error("Endereço inválido. Ele deve começar com https://");
    }
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname) throw new Error("Só dá para usar links que começam com https:// ou http://");
    if (url.username || url.password) throw new Error("Não use links com usuário e senha no endereço.");
    if (url.href.length > LIMITS.linkUrl) throw new Error("Endereço longo demais.");
    let id = /^[\w-]{4,24}$/.test(l.id || "") ? l.id : "";
    if (!id || used.has(id)) id = randomBytes(6).toString("base64url");
    used.add(id);
    return { id, title: text(l.title, LIMITS.linkTitle) || url.hostname.replace(/^www\./, ""), url: url.href, note: text(l.note, LIMITS.linkNote) };
  });
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O, 1/I

export function newInviteCode() {
  let code = "";
  for (let i = 0; i < 8; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

export const newGroupId = () => "g" + randomBytes(9).toString("base64url");

export const normalizeCode = (code) =>
  String(code || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

export const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

export const isEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;

const SQL = {
  myGroups: `
    SELECT g.id, g.owner_uid, g.name, g.description, g.theme, g.invite_code,
           g.created_at, g.updated_at,
           CASE WHEN g.image LIKE 'data:%' THEN NULL ELSE g.image END AS image,
           CASE WHEN g.image LIKE 'data:%' THEN left(md5(g.image), 16) END AS image_hash,
           CASE WHEN g.avatar LIKE 'data:%' THEN NULL ELSE g.avatar END AS avatar,
           CASE WHEN g.avatar LIKE 'data:%' THEN left(md5(g.avatar), 16) END AS avatar_hash,
           g.effects, g.discord_webhook, g.hide_statuses, g.features, g.moments, g.links, g.discord_server, g.roll20, g.spotify, g.youtube, g.rules, g.classes_rev, g.join_mode, g.npcs, g.npc_cats,
           g.discord_token_hash IS NOT NULL AS discord_bot, g.discord_channel, m.role
    FROM groups g JOIN group_members m ON m.group_id = g.id AND m.uid = $1
    ORDER BY lower(g.name), g.id`,

  membersOfMyGroups: `
    SELECT m.group_id, m.uid, m.role, m.joined_at,
           COALESCE(u.display_name, u.name) AS name, u.email,
           CASE WHEN COALESCE(u.avatar, u.picture) LIKE 'data:%' THEN NULL ELSE COALESCE(u.avatar, u.picture) END AS picture,
           CASE WHEN COALESCE(u.avatar, u.picture) LIKE 'data:%' THEN left(md5(COALESCE(u.avatar, u.picture)), 16) END AS picture_hash,
           u.last_seen
    FROM group_members m LEFT JOIN users u ON u.uid = m.uid
    WHERE m.group_id IN (SELECT group_id FROM group_members WHERE uid = $1)
    ORDER BY m.joined_at`,

  // Resumo dos personagens dos meus grupos (sem a ficha): nome, retrato, nível, classes.
  rosterOfMyGroups: `
    SELECT d.id, d.owner_uid, g.gid AS group_id,
           d.data->>'name' AS name,
           CASE WHEN d.data->'info'->>'imgurl' LIKE 'data:%' THEN NULL ELSE d.data->'info'->>'imgurl' END AS img,
           CASE WHEN d.data->'info'->>'imgurl' LIKE 'data:%' THEN left(md5(d.data->'info'->>'imgurl'), 16) END AS img_hash,
           d.data->'info'->>'identity' AS identity,
           d.data->'info'->>'age' AS age,
           d.data->'info'->>'height' AS height,
           d.data->'info'->>'weight' AS weight,
           d.data->'lvl' AS lvl,
           d.data->'classes' AS classes,
           CASE WHEN d.data->'sheetPrefs'->>'hideMusic' = 'true' THEN NULL ELSE d.data->'spotify' END AS spotify,
           CASE WHEN d.data->'sheetPrefs'->>'hideMusic' = 'true' THEN NULL ELSE d.data->'youtube' END AS youtube,
           d.data->'portraitFrame' AS frame,
           d.data->'info'->'bonds' AS bonds,
           CASE WHEN d.data->'info'->>'banner' LIKE 'data:%' THEN NULL ELSE d.data->'info'->>'banner' END AS banner,
           CASE WHEN d.data->'info'->>'banner' LIKE 'data:%' THEN left(md5(d.data->'info'->>'banner'), 16) END AS banner_hash,
           d.data->>'themeStyle' AS theme_style, d.data->>'palette' AS palette,
           COALESCE(d.data->>'groupHidden', 'false') = 'true' AS hidden
    FROM docs d
    CROSS JOIN LATERAL jsonb_array_elements_text(
      CASE WHEN jsonb_typeof(d.data->'groups') = 'array' THEN d.data->'groups' ELSE '[]'::jsonb END
    ) AS g(gid)
    WHERE d.collection = 'player-personal' AND NOT d.deleted
      -- Cópia de sessão vencida (src/libs/sessionCopy.js) some da mesa mesmo antes de o dono apagá-la.
      AND NOT (COALESCE(d.data->>'tempUntil', '') ~ '^[0-9]{1,15}$' AND (d.data->>'tempUntil')::bigint < extract(epoch from now()) * 1000)
      AND g.gid IN (SELECT group_id FROM group_members WHERE uid = $1)`,

  requestsOfMyGroups: `
    SELECT r.group_id, r.uid, r.created_at, COALESCE(u.display_name, u.name) AS name, u.email,
           CASE WHEN COALESCE(u.avatar, u.picture) LIKE 'data:%' THEN NULL ELSE COALESCE(u.avatar, u.picture) END AS picture
    FROM group_requests r JOIN groups g ON g.id = r.group_id LEFT JOIN users u ON u.uid = r.uid
    WHERE g.owner_uid = $1 AND NOT r.denied
    ORDER BY r.created_at`,

  npcDocs: `
    SELECT id, data->>'name' AS name, data->'mood' AS mood, data->'spotify' AS spotify, data->'youtube' AS youtube,
           CASE WHEN data->>'imgurl' LIKE 'data:%' THEN left(md5(data->>'imgurl'), 16) END AS hash,
           CASE WHEN data->>'imgurl' LIKE 'https://%' THEN left(data->>'imgurl', 2000) END AS url
    FROM docs WHERE collection = 'npc-personal' AND id = ANY($1) AND NOT deleted`,

  invitesOfMyGroups: `
    SELECT i.group_id, i.email, i.created_at
    FROM group_invites i JOIN groups g ON g.id = i.group_id
    WHERE g.owner_uid = $1
    ORDER BY i.created_at`,

  get: `SELECT id, owner_uid, name, description, theme, invite_code, updated_at, image, effects, features, moments, npcs, npc_cats FROM groups WHERE id = $1`,

  setAvatar: `UPDATE groups SET avatar = $2, updated_at = $3 WHERE id = $1 RETURNING id`,
  setImage: `UPDATE groups SET image = $2, updated_at = $3 WHERE id = $1 RETURNING id`,
  setLinks: `UPDATE groups SET links = $2::jsonb, updated_at = $3 WHERE id = $1 RETURNING id`,
  setRules: `UPDATE groups SET rules = rules || $2::jsonb, updated_at = $3 WHERE id = $1 RETURNING id`,
  setDiscordServer: `UPDATE groups SET discord_server = $2::jsonb, updated_at = $3 WHERE id = $1 RETURNING id`,
  setSpotify: `UPDATE groups SET spotify = $2::jsonb, updated_at = $3 WHERE id = $1 RETURNING id`,
  setYoutube: `UPDATE groups SET youtube = $2::jsonb, updated_at = $3 WHERE id = $1 RETURNING id`,
  setRoll20: `UPDATE groups SET roll20 = $2::jsonb, updated_at = $3 WHERE id = $1 RETURNING id`,
  setHideStatuses: `UPDATE groups SET hide_statuses = $2, updated_at = $3 WHERE id = $1 RETURNING id`,
  hideStatuses: `SELECT owner_uid, hide_statuses, features FROM groups WHERE id = $1`,
  setFeatures: `UPDATE groups SET features = features || $2::jsonb, updated_at = $3 WHERE id = $1 RETURNING id`,
  // Estado (condições e efeitos em si mesmo) das fichas do grupo, para os ícones.
  charStates: `
    SELECT d.id, d.owner_uid, d.data->'groups' AS groups, d.data->'statuses' AS statuses,
           d.data->'stats' AS stats, d.data->'selfEffects' AS self_effects, d.data->'classes' AS classes,
           CASE WHEN d.data->'sheetPrefs'->>'hideMood' = 'true' THEN NULL ELSE d.data->'mood' END AS mood,
           COALESCE(d.data->>'groupHidden', 'false') = 'true' AS hidden
    FROM docs d
    WHERE d.collection = 'player-personal' AND NOT d.deleted
      AND jsonb_typeof(d.data->'groups') = 'array' AND d.data->'groups' ? $1`,
  // Não mexe em updated_at: muda a toda hora e não é dado do grupo.
  saveBattle: `UPDATE groups SET battle = $2::jsonb WHERE id = $1`,
  loadBattles: `SELECT id, battle FROM groups WHERE battle IS NOT NULL`,
  setMoment: `UPDATE groups SET moments = moments || $2::jsonb, effects = $3::jsonb, updated_at = $4 WHERE id = $1 RETURNING id`,
  setEffects: `UPDATE groups SET effects = $2::jsonb, updated_at = $3 WHERE id = $1 RETURNING id`,
  setOwner: `UPDATE groups SET owner_uid = $2, updated_at = $3 WHERE id = $1 RETURNING id`,
  setRole: `UPDATE group_members SET role = $3 WHERE group_id = $1 AND uid = $2 RETURNING uid`,
  setDiscordCode: `UPDATE groups SET discord_code = $2, discord_code_expires = $3 WHERE id = $1`,
  byDiscordCode: `SELECT id, name FROM groups WHERE discord_code = $1 AND discord_code_expires > $2`,
  linkDiscord: `UPDATE groups SET discord_code = NULL, discord_code_expires = NULL,
                  discord_token_hash = $2, discord_channel = $3::jsonb, updated_at = $4 WHERE id = $1`,
  unlinkDiscord: `UPDATE groups SET discord_token_hash = NULL, discord_channel = NULL, updated_at = $2 WHERE id = $1`,
  byDiscordToken: `SELECT id, name FROM groups WHERE discord_token_hash = $1`,
  discordState: `SELECT discord_webhook, discord_token_hash, discord_channel FROM groups WHERE id = $1`,
  setWebhook: `UPDATE groups SET discord_webhook = $2, updated_at = $3 WHERE id = $1`,
  getWebhook: `SELECT discord_webhook FROM groups WHERE id = $1`,

  memberUids: `SELECT uid FROM group_members WHERE group_id = $1`,

  charInGroup: `
    SELECT owner_uid, data->>'name' AS name FROM docs
    WHERE collection = 'player-personal' AND id = $1 AND NOT deleted
      AND jsonb_typeof(data->'groups') = 'array' AND data->'groups' ? $2::text`,

  byCode: `
    SELECT g.id, g.name, g.description, g.theme, g.join_mode, COALESCE(u.display_name, u.name) AS owner_name,
           (SELECT count(*) FROM group_members m WHERE m.group_id = g.id)::int AS members
    FROM groups g LEFT JOIN users u ON u.uid = g.owner_uid
    WHERE g.invite_code = $1`,

  role: `SELECT role FROM group_members WHERE group_id = $1 AND uid = $2`,

  countOwned: `SELECT count(*)::int AS n FROM groups WHERE owner_uid = $1`,
  countMembers: `SELECT count(*)::int AS n FROM group_members WHERE group_id = $1`,
  countInvites: `SELECT count(*)::int AS n FROM group_invites WHERE group_id = $1`,

  insert: `
    INSERT INTO groups (id, owner_uid, name, description, theme, invite_code, created_at, updated_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $7)
    RETURNING id`,

  update: `
    UPDATE groups SET name = $2, description = $3, theme = $4, updated_at = $5
    WHERE id = $1 RETURNING id`,

  setCode: `UPDATE groups SET invite_code = $2, updated_at = $3 WHERE id = $1 RETURNING invite_code`,

  touch: `UPDATE groups SET updated_at = $2 WHERE id = $1 RETURNING id`,

  remove: `DELETE FROM groups WHERE id = $1 RETURNING id`,

  addMember: `
    INSERT INTO group_members (group_id, uid, role, joined_at)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (group_id, uid) DO NOTHING
    RETURNING uid`,

  removeMember: `DELETE FROM group_members WHERE group_id = $1 AND uid = $2 RETURNING uid`,

  userByEmail: `SELECT uid FROM users WHERE lower(email) = $1 LIMIT 1`,

  addInvite: `
    INSERT INTO group_invites (group_id, email, invited_by, created_at)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (group_id, email) DO NOTHING
    RETURNING email`,

  removeInvite: `DELETE FROM group_invites WHERE group_id = $1 AND email = $2 RETURNING email`,

  acceptInvites: `
    INSERT INTO group_members (group_id, uid, role, joined_at)
    SELECT group_id, $1, 'player', $3 FROM group_invites WHERE email = $2
    ON CONFLICT (group_id, uid) DO NOTHING
    RETURNING group_id`,

  clearInvites: `DELETE FROM group_invites WHERE email = $1 RETURNING group_id`,

  // Muda sempre que o usuário entra/sai de um grupo ou um grupo dele é editado.
  key: `
    SELECT COALESCE(string_agg(g.id || ':' || g.updated_at, ',' ORDER BY g.id), '') AS key,
           COALESCE(string_agg(g.id, ',' ORDER BY g.id), '') AS ids
    FROM groups g JOIN group_members m ON m.group_id = g.id
    WHERE m.uid = $1`,
};

/** Caminho da imagem servida à parte (o app completa com o endereço da API). */
export const imgPath = (kind, id, hash) => `/api/img/${kind}/${encodeURIComponent(id)}/${hash}`;

export function createGroupStore(pool, docsSql, seen = createSeen(pool)) {
  const q = (text, params) => pool.query(text, params);
  const now = () => Date.now();

  const touch = (groupId) => q(SQL.touch, [groupId, now()]);
  const unshare = (groupId, ownerUid = null) =>
    q(docsSql.unshareGroup, [groupId, ownerUid, now()]);

  return {
    /** Os grupos de `uid`. `as` monta a resposta como outra pessoa a veria ("Ver como jogador"). */
    async listForUser(uid, as = uid) {
      const [{ rows: groups }, { rows: members }, { rows: invites }, { rows: roster }] = await Promise.all([
        q(SQL.myGroups, [uid]),
        q(SQL.membersOfMyGroups, [uid]),
        q(SQL.invitesOfMyGroups, [uid]),
        q(SQL.rosterOfMyGroups, [uid]),
      ]);
      // Só quem mestra um grupo com autorização tem pedidos para ver.
      const requests = groups.some((g) => g.owner_uid === uid && g.join_mode === "approval") ? (await q(SQL.requestsOfMyGroups, [uid])).rows : [];
      // Nome e retrato dos NPCs vêm das fichas; sem NPC no grupo, não há consulta.
      const npcIds = [...new Set(groups.flatMap((g) => listOf(g.npcs).filter((n) => n.npcId && (n.shown || g.owner_uid === uid)).map((n) => n.npcId)))];
      const npcDocs = npcIds.length ? Object.fromEntries((await q(SQL.npcDocs, [npcIds])).rows.map((r) => [r.id, { name: r.name, img: r.hash ? imgPath("npc", r.id, r.hash) : r.url || undefined, mood: cleanMood(r.mood), music: musicOf(r.spotify, r.youtube) }])) : {};
      return groups.map((g) => {
        const isOwner = g.owner_uid === as;
        const npcs = viewNpcs(g.npcs, npcDocs, isOwner, g.npc_cats);
        return limitForPlayer({
          id: g.id,
          name: g.name,
          description: g.description,
          theme: g.theme,
          ownerUid: g.owner_uid,
          role: as === uid ? g.role : "player",
          isOwner,
          // Só o mestre vê o código e os e-mails (para gerenciar convites).
          inviteCode: isOwner ? g.invite_code : null,
          joinMode: isOwner ? g.join_mode || "link" : undefined,
          requests: isOwner
            ? requests.filter((r) => r.group_id === g.id).map((r) => ({ uid: r.uid, name: r.name || (r.email ? r.email.split("@")[0] : "Jogador"), email: r.email || undefined, picture: r.picture || undefined, at: Number(r.created_at) }))
            : undefined,
          // Imagens enviadas (base64) viram um link curto com cache (/api/img/...).
          image: g.image_hash ? imgPath("group", g.id, g.image_hash) : g.image || null, // banner
          avatar: g.avatar_hash ? imgPath("groupicon", g.id, g.avatar_hash) : g.avatar || null, // quadrada
          // O link do webhook é segredo: só o mestre vê; os outros só sabem se está ligado.
          discord: Boolean(g.discord_webhook || g.discord_bot),
          // Canal ligado pelo bot DRolling (/aniquimator vincular): servidor e canal.
          discordBot: g.discord_bot ? g.discord_channel || {} : null,
          discordWebhook: isOwner ? g.discord_webhook || "" : undefined,
          effects: viewEffects(Array.isArray(g.effects) ? g.effects : [], g.npcs, npcs, isOwner),
          npcs,
          npcCats: viewCats(g.npc_cats, g.npcs, npcs, isOwner),
          // Ícones de status dos personagens visíveis a todos, salvo se o mestre esconder.
          hideStatuses: !!g.hide_statuses,
          features: fullFeatures(g.features),
          rules: fullRules(g.rules),
          // Classes da mesa: só a versão; a lista vem de /classes quando o site precisa.
          classesRev: Number(g.classes_rev) || 0,
          // Última vez que o mestre marcou fim da cena, descanso e fim da sessão.
          moments: g.moments || {},
          links: Array.isArray(g.links) ? g.links : [],
          discordServer: g.discord_server || null,
          roll20: g.roll20 || null,
          spotify: g.spotify || null,
          youtube: g.youtube || null,
          createdAt: Number(g.created_at),
          updatedAt: Number(g.updated_at),
          members: members
            .filter((m) => m.group_id === g.id)
            .map((m) => ({
              uid: m.uid,
              role: m.role,
              name: m.name || (m.email ? m.email.split("@")[0] : "Jogador"),
              picture: m.picture_hash ? imgPath("user", m.uid, m.picture_hash) : m.picture || null,
              email: isOwner ? m.email : undefined,
              joinedAt: Number(m.joined_at),
              lastSeen: Math.max(Number(m.last_seen) || 0, seen.at(m.uid)) || null,
            })),
          // Personagens do grupo (resumo). Ocultos: só para o dono e o mestre.
          characters: roster
            .filter((c) => c.group_id === g.id && (!c.hidden || isOwner || c.owner_uid === as))
            .map((c) => ({
              id: c.id,
              uid: c.owner_uid,
              name: String(c.name || "Sem nome").slice(0, 80),
              lvl: Number(c.lvl) || undefined,
              info: {
                imgurl: c.img_hash ? imgPath("char", c.id, c.img_hash) : c.img && c.img.length < 2000 ? c.img : undefined,
                // Capa da ficha: fundo discreto do card na mesa.
                banner: c.banner_hash ? imgPath("charcover", c.id, c.banner_hash) : c.banner && c.banner.length < 2000 ? c.banner : undefined,
                identity: c.identity || undefined,
                age: c.age ? String(c.age).slice(0, 20) : undefined,
                height: c.height ? String(c.height).slice(0, 20) : undefined,
                weight: c.weight ? String(c.weight).slice(0, 20) : undefined,
              },
              // Nível de cada classe: só o dono e o mestre veem.
              classes: Array.isArray(c.classes)
                ? c.classes
                    .filter((k) => k && k.name)
                    .map((k) => ({
                      name: String(k.name),
                      lvl: isOwner || c.owner_uid === as ? Number(k.lvl) || undefined : undefined,
                    }))
                : [],
              // Playlists do personagem: aparecem para a mesa ao tocar no personagem.
              music: musicOf(c.spotify, c.youtube),
              portraitFrame: cleanFrame(c.frame),
              // Laços: o site esconde dos jogadores até o mestre liberar (limitForPlayer).
              bonds: cleanBonds(c.bonds),
              // Tema e paleta da ficha: fundo discreto do card na mesa (o site confere o nome).
              themeStyle: /^[a-z]{2,20}$/.test(c.theme_style || "") ? c.theme_style : undefined,
              palette: /^(#[0-9a-f]{6}|[a-z]{2,20})$/i.test(c.palette || "") ? c.palette : undefined,
              groupHidden: !!c.hidden,
            })),
          invites: isOwner
            ? invites.filter((i) => i.group_id === g.id).map((i) => i.email)
            : [],
        }, as);
      });
    },

    async get(groupId) {
      const { rows } = await q(SQL.get, [groupId]);
      return rows[0] || null;
    },

    /** Avisa os aparelhos dos membros de que algo do grupo mudou. */
    touch,

    async role(groupId, uid) {
      const { rows } = await q(SQL.role, [groupId, uid]);
      return rows[0]?.role || null;
    },

    async preview(code) {
      const { rows } = await q(SQL.byCode, [normalizeCode(code)]);
      const r = rows[0];
      return r
        ? {
            id: r.id,
            name: r.name,
            description: r.description,
            theme: r.theme,
            ownerName: r.owner_name || "Mestre",
            members: Number(r.members),
            join: r.join_mode || "link",
          }
        : null;
    },

    async countOwned(uid) {
      const { rows } = await q(SQL.countOwned, [uid]);
      return Number(rows[0].n);
    },

    async create(uid, { name, description, theme }) {
      const id = newGroupId();
      const t = now();
      for (let attempt = 0; ; attempt++) {
        try {
          await q(SQL.insert, [id, uid, name, description, theme, newInviteCode(), t]);
          break;
        } catch (e) {
          // Código de convite repetido (muito raro): tenta outro.
          if (e.code === "23505" && attempt < 4) continue;
          throw e;
        }
      }
      await q(SQL.addMember, [id, uid, "master", t]);
      return id;
    },

    async update(groupId, { name, description, theme }) {
      await q(SQL.update, [groupId, name, description, theme, now()]);
    },

    async regenerateCode(groupId) {
      for (let attempt = 0; ; attempt++) {
        try {
          const { rows } = await q(SQL.setCode, [groupId, newInviteCode(), now()]);
          return rows[0]?.invite_code;
        } catch (e) {
          if (e.code === "23505" && attempt < 4) continue;
          throw e;
        }
      }
    },

    async remove(groupId) {
      await unshare(groupId, null);
      await q(SQL.remove, [groupId]);
    },

    async countMembers(groupId) {
      const { rows } = await q(SQL.countMembers, [groupId]);
      return Number(rows[0].n);
    },

    async join(groupId, uid) {
      const { rows } = await q(SQL.addMember, [groupId, uid, "player", now()]);
      await q(`DELETE FROM group_requests WHERE group_id = $1 AND uid = $2`, [groupId, uid]);
      if (rows.length) await touch(groupId);
      return rows.length > 0;
    },

    /** Forma de entrar pelo link. Sem autorização, os pedidos abertos deixam de valer. */
    async setJoin(groupId, mode, pass = null) {
      await q(`UPDATE groups SET join_mode = $2, join_pass = $3, updated_at = $4 WHERE id = $1`, [groupId, mode, mode === "password" ? pass : null, now()]);
      if (mode !== "approval") await q(`DELETE FROM group_requests WHERE group_id = $1`, [groupId]);
    },
    async joinPass(groupId) {
      const { rows } = await q(`SELECT join_pass FROM groups WHERE id = $1`, [groupId]);
      return rows[0]?.join_pass || null;
    },
    /** "pending", "denied" ou null. */
    async requestState(groupId, uid) {
      const { rows } = await q(`SELECT denied FROM group_requests WHERE group_id = $1 AND uid = $2`, [groupId, uid]);
      return rows[0] ? (rows[0].denied ? "denied" : "pending") : null;
    },
    /** false = há pedidos demais esperando. */
    async ask(groupId, uid) {
      const { rows } = await q(
        `INSERT INTO group_requests (group_id, uid, created_at) SELECT $1, $2, $3
         WHERE (SELECT count(*) FROM group_requests WHERE group_id = $1 AND NOT denied) < ${LIMITS.invites}
         ON CONFLICT (group_id, uid) DO NOTHING RETURNING uid`,
        [groupId, uid, now()]
      );
      if (rows.length) await touch(groupId);
      return rows.length > 0;
    },
    async cancelAsk(groupId, uid) {
      const { rows } = await q(`DELETE FROM group_requests WHERE group_id = $1 AND uid = $2 AND NOT denied RETURNING uid`, [groupId, uid]);
      if (rows.length) await touch(groupId);
    },
    /** A recusa fica guardada: a pessoa só pede de novo com um código novo. */
    async denyAsk(groupId, uid) {
      const { rows } = await q(`UPDATE group_requests SET denied = true WHERE group_id = $1 AND uid = $2 AND NOT denied RETURNING uid`, [groupId, uid]);
      if (rows.length) await touch(groupId);
      return rows.length > 0;
    },
    clearDenied: (groupId) => q(`DELETE FROM group_requests WHERE group_id = $1 AND denied`, [groupId]),

    async removeMember(groupId, uid) {
      const { rows } = await q(SQL.removeMember, [groupId, uid]);
      if (rows.length) {
        await unshare(groupId, uid);
        await touch(groupId);
      }
      return rows.length > 0;
    },

    // Adiciona quem já tem conta; guarda convite para quem ainda não tem.
    async inviteEmail(groupId, email, invitedBy) {
      const { rows } = await q(SQL.userByEmail, [email]);
      if (rows[0]) {
        const added = await this.join(groupId, rows[0].uid);
        return { status: added ? "added" : "already-member" };
      }
      const { rows: count } = await q(SQL.countInvites, [groupId]);
      if (Number(count[0].n) >= LIMITS.invites) return { status: "too-many" };
      const r = await q(SQL.addInvite, [groupId, email, invitedBy, now()]);
      if (r.rows.length) await touch(groupId);
      return { status: r.rows.length ? "invited" : "already-invited" };
    },

    async cancelInvite(groupId, email) {
      const { rows } = await q(SQL.removeInvite, [groupId, email]);
      if (rows.length) await touch(groupId);
      return rows.length > 0;
    },

    // No login: convites pendentes para este e-mail viram participação.
    async acceptInvites(uid, email) {
      const e = normalizeEmail(email);
      if (!e) return [];
      const { rows } = await q(SQL.acceptInvites, [uid, e, now()]);
      await q(SQL.clearInvites, [e]);
      for (const r of rows) await touch(r.group_id);
      return rows.map((r) => r.group_id);
    },

    async setLinks(groupId, links) {
      await q(SQL.setLinks, [groupId, JSON.stringify(links), now()]);
    },

    async setDiscordServer(groupId, server) {
      await q(SQL.setDiscordServer, [groupId, server ? JSON.stringify(server) : null, now()]);
    },

    async setRoll20(groupId, campaign) {
      await q(SQL.setRoll20, [groupId, campaign ? JSON.stringify(campaign) : null, now()]);
    },

    async setSpotify(groupId, item) {
      await q(SQL.setSpotify, [groupId, item ? JSON.stringify(item) : null, now()]);
    },

    async setYoutube(groupId, item) {
      await q(SQL.setYoutube, [groupId, item ? JSON.stringify(item) : null, now()]);
    },

    async setHideStatuses(groupId, hide) {
      await q(SQL.setHideStatuses, [groupId, !!hide, now()]);
    },
    async hideStatuses(groupId) {
      const { rows } = await q(SQL.hideStatuses, [groupId]);
      return rows[0] ? { owner: rows[0].owner_uid, hide: !!rows[0].hide_statuses, features: fullFeatures(rows[0].features) } : null;
    },
    async setFeatures(groupId, features) {
      await q(SQL.setFeatures, [groupId, JSON.stringify(features), now()]);
    },
    async setRules(groupId, rules) {
      await q(SQL.setRules, [groupId, JSON.stringify(rules), now()]);
    },
    async charStates(groupId) {
      const { rows } = await q(SQL.charStates, [groupId]);
      return rows.map((r) => ({
        id: r.id,
        owner: r.owner_uid,
        data: { groups: r.groups, stats: r.stats, statuses: r.statuses, selfEffects: r.self_effects, classes: r.classes, mood: r.mood, groupHidden: r.hidden },
      }));
    },

    async setAvatar(groupId, avatar) {
      await q(SQL.setAvatar, [groupId, avatar, now()]);
    },

    async setImage(groupId, image) {
      await q(SQL.setImage, [groupId, image, now()]);
    },

    // O mestre passa o grupo para outro membro (que vira o novo mestre).
    async transfer(groupId, fromUid, toUid) {
      await q(SQL.setRole, [groupId, toUid, "master"]);
      await q(SQL.setRole, [groupId, fromUid, "player"]);
      await q(SQL.setOwner, [groupId, toUid, now()]);
    },

    async setDiscordCode(groupId, code, expires) {
      await q(SQL.setDiscordCode, [groupId, code, expires]);
    },
    async groupByDiscordCode(code) {
      const { rows } = await q(SQL.byDiscordCode, [code, now()]);
      return rows[0] || null;
    },
    async linkDiscord(groupId, tokenHash, channel) {
      await q(SQL.linkDiscord, [groupId, tokenHash, JSON.stringify(channel), now()]);
    },
    async unlinkDiscord(groupId) {
      await q(SQL.unlinkDiscord, [groupId, now()]);
    },
    async groupByDiscordToken(tokenHash) {
      const { rows } = await q(SQL.byDiscordToken, [tokenHash]);
      return rows[0] || null;
    },
    async discordState(groupId) {
      const { rows } = await q(SQL.discordState, [groupId]);
      return rows[0] || {};
    },

    async setWebhook(groupId, url) {
      await q(SQL.setWebhook, [groupId, url || null, now()]);
    },

    async getWebhook(groupId) {
      const { rows } = await q(SQL.getWebhook, [groupId]);
      return rows[0]?.discord_webhook || null;
    },

    async memberUids(groupId) {
      const { rows } = await q(SQL.memberUids, [groupId]);
      return rows.map((r) => r.uid);
    },

    async charInGroup(charId, groupId) {
      const { rows } = await q(SQL.charInGroup, [charId, groupId]);
      return rows[0] || null;
    },

    async setMoment(groupId, moment, effects) {
      await q(SQL.setMoment, [groupId, JSON.stringify(moment), JSON.stringify(effects), now()]);
    },

    async saveBattle(groupId, battle) {
      await q(SQL.saveBattle, [groupId, battle ? JSON.stringify(battle) : null]);
    },

    async loadBattles() {
      return (await q(SQL.loadBattles)).rows;
    },

    /** NPCs da pessoa, para pôr no grupo: [{ id, name }]. */
    async ownNpcs(uid, ids) {
      const { rows } = await q(`SELECT id, data->>'name' AS name FROM docs WHERE collection = 'npc-personal' AND owner_uid = $1 AND id = ANY($2) AND NOT deleted`, [uid, ids]);
      return rows;
    },
    async setNpcs(groupId, npcs, effects = null, cats = null) {
      await q(`UPDATE groups SET npcs = $2::jsonb, effects = COALESCE($3::jsonb, effects), npc_cats = COALESCE($5::jsonb, npc_cats), updated_at = $4 WHERE id = $1`, [groupId, JSON.stringify(npcs), effects && JSON.stringify(effects), now(), cats && JSON.stringify(cats)]);
    },

    async setEffects(groupId, effects) {
      await q(SQL.setEffects, [groupId, JSON.stringify(effects), now()]);
    },

    /** "Visto por último": só memória; `seen.js` grava de carona em outras consultas. */
    seen(uid) {
      seen.mark(uid);
    },

    async key(uid) {
      const { rows } = await q(SQL.key, [uid]);
      return { key: rows[0]?.key || "", ids: rows[0]?.ids ? rows[0].ids.split(",") : [] };
    },
  };
}
