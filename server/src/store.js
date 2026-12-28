// Acesso ao Postgres. Uma tabela genérica de documentos (como o Firestore),
// com dono, exclusão lógica e um número de sequência para sincronizar mudanças.

export const SCHEMA_SQL = `
CREATE SEQUENCE IF NOT EXISTS docs_seq;

CREATE TABLE IF NOT EXISTS users (
  uid TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  picture TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS docs (
  collection TEXT NOT NULL,
  id TEXT NOT NULL,
  owner_uid TEXT NOT NULL,
  data JSONB NOT NULL,
  deleted BOOLEAN NOT NULL DEFAULT false,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  seq BIGINT NOT NULL DEFAULT nextval('docs_seq'),
  PRIMARY KEY (collection, id)
);

CREATE INDEX IF NOT EXISTS docs_seq_idx ON docs (seq);
CREATE INDEX IF NOT EXISTS docs_owner_idx ON docs (owner_uid);

-- Grupos (mesas de RPG): quem é membro vê as fichas que os outros
-- membros colocaram no grupo (campo "groups" do documento).
CREATE TABLE IF NOT EXISTS groups (
  id TEXT PRIMARY KEY,
  owner_uid TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  theme TEXT,
  invite_code TEXT NOT NULL UNIQUE,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS group_members (
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  uid TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'player',
  joined_at BIGINT NOT NULL,
  PRIMARY KEY (group_id, uid)
);
CREATE INDEX IF NOT EXISTS group_members_uid_idx ON group_members (uid);

-- Chat do grupo: to_uid NULL = conversa da mesa; senão, conversa particular.
CREATE TABLE IF NOT EXISTS group_messages (
  id BIGSERIAL PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  from_uid TEXT NOT NULL,
  to_uid TEXT,
  text TEXT NOT NULL,
  created_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS group_messages_thread_idx ON group_messages (group_id, id);

-- Convites por e-mail para quem ainda não entrou no site: viram
-- participação automaticamente no primeiro login com esse e-mail.
CREATE TABLE IF NOT EXISTS group_invites (
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  invited_by TEXT NOT NULL,
  created_at BIGINT NOT NULL,
  PRIMARY KEY (group_id, email)
);
CREATE INDEX IF NOT EXISTS group_invites_email_idx ON group_invites (email);
CREATE INDEX IF NOT EXISTS users_email_idx ON users (lower(email));

-- Imagem do grupo, efeitos aplicados entre personagens e presença (online).
ALTER TABLE groups ADD COLUMN IF NOT EXISTS image TEXT;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS effects JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen BIGINT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS display_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS discord_id TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS discord_name TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS discord_code TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS discord_code_expires BIGINT;
-- Personagens que a pessoa tem no DRolling (o bot manda): [{ id, name, color, image }].
ALTER TABLE users ADD COLUMN IF NOT EXISTS drolling_chars JSONB;
-- O que vai para o Discord nas rolagens: { connected, character, picture, mention, dice, text }.
ALTER TABLE users ADD COLUMN IF NOT EXISTS discord_prefs JSONB;
ALTER TABLE users ADD COLUMN IF NOT EXISTS prefs JSONB;
ALTER TABLE users ADD COLUMN IF NOT EXISTS prefs_at BIGINT;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS discord_webhook TEXT;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS hide_statuses BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS features JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS moments JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS discord_code TEXT;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS discord_code_expires BIGINT;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS discord_token_hash TEXT;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS discord_channel JSONB;
-- Links úteis da mesa: [{ id, title, url, note }], só o mestre edita.
ALTER TABLE groups ADD COLUMN IF NOT EXISTS links JSONB NOT NULL DEFAULT '[]'::jsonb;
-- Convite do servidor do Discord: { code, name, icon, expiresAt }.
ALTER TABLE groups ADD COLUMN IF NOT EXISTS discord_server JSONB;
-- Convite da campanha do Roll20: { id, code, name }.
ALTER TABLE groups ADD COLUMN IF NOT EXISTS roll20 JSONB;
-- Playlist da mesa no Spotify: { type, id }.
ALTER TABLE groups ADD COLUMN IF NOT EXISTS spotify JSONB;
-- Playlist (ou vídeo) da mesa no YouTube: { type, id }.
ALTER TABLE groups ADD COLUMN IF NOT EXISTS youtube JSONB;
-- Imagem quadrada de perfil da mesa (a coluna image é o banner).
ALTER TABLE groups ADD COLUMN IF NOT EXISTS avatar TEXT;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS rules JSONB NOT NULL DEFAULT '{}'::jsonb;
-- NPCs que o mestre pôs no grupo: [{ id, npcId, name, alias, note, status, shown }].
ALTER TABLE groups ADD COLUMN IF NOT EXISTS npcs JSONB;
-- Categorias desses NPCs, na ordem do mestre: [{ name, hidden }].
ALTER TABLE groups ADD COLUMN IF NOT EXISTS npc_cats JSONB;
-- O que o link de convite exige: 'link', 'password' ou 'approval'. join_pass é só o resumo da senha.
ALTER TABLE groups ADD COLUMN IF NOT EXISTS join_mode TEXT NOT NULL DEFAULT 'link';
ALTER TABLE groups ADD COLUMN IF NOT EXISTS join_pass TEXT;
CREATE TABLE IF NOT EXISTS group_requests (
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  uid TEXT NOT NULL,
  denied BOOLEAN NOT NULL DEFAULT false,
  created_at BIGINT NOT NULL,
  PRIMARY KEY (group_id, uid)
);
-- Combate que o mestre abriu para a mesa (só o que os jogadores podem ver).
ALTER TABLE groups ADD COLUMN IF NOT EXISTS battle JSONB;
`;

// Coleções que só o dono vê, a não ser que a ficha esteja num grupo seu.
export const SHAREABLE = ["player-personal", "npc-personal"];
// Coleções que só o dono vê, sempre.
export const OWNER_ONLY = ["encounters", "rolls-prepared", "pc-folders", "gm-tools"];
// Coleções públicas para quem está logado (o rolador compartilhado separa por "scope").
export const PUBLIC_READ = ["rolls"];
// Únicas coleções que a API aceita gravar. Uma coleção nova precisa entrar numa das listas
// acima: sem isso, qualquer conta poderia guardar dados públicos com um nome inventado.
export const COLLECTIONS = [...SHAREABLE, ...OWNER_ONLY, ...PUBLIC_READ];

// Fases de um NPC (data.forms) no documento de alias d; lista vazia se não houver.
const FORMS = `CASE WHEN jsonb_typeof(d.data->'forms') = 'array' THEN d.data->'forms' ELSE '[]'::jsonb END`;

// Condição SQL "o usuário $n pode ver este documento" (alias d).
export function visibleSql(n) {
  // COALESCE: campo ausente vira NULL, e "NOT NULL" deixaria passar o que é dos outros.
  return `COALESCE((
    d.owner_uid = $${n}
    OR d.collection <> ALL (ARRAY['${[...SHAREABLE, ...OWNER_ONLY].join("','")}'])
    OR (d.collection = 'npc-personal' AND d.data->>'published' = 'true')
    OR (
      d.collection IN ('${SHAREABLE.join("','")}')
      AND jsonb_typeof(d.data->'groups') = 'array'
      AND d.data->'groups' ?| ARRAY(
        SELECT gm.group_id FROM group_members gm
        WHERE gm.uid = $${n}
          -- Fichas do grupo: só o dono (acima) e o mestre abrem. Os outros
          -- membros recebem apenas o resumo (roster) pela API de grupos.
          AND gm.role = 'master'
      )
    )
  ), false)`;
}

export const SQL = {
  upsertUser: `
    INSERT INTO users (uid, email, name, picture)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (uid) DO UPDATE
      SET email = EXCLUDED.email, name = EXCLUDED.name,
          picture = EXCLUDED.picture, last_login = now()`,

  getProfile: `SELECT display_name, avatar, name, picture, discord_id, discord_name, drolling_chars, discord_prefs FROM users WHERE uid = $1`,
  setDrollingChars: `UPDATE users SET drolling_chars = $2::jsonb WHERE discord_id = $1 RETURNING uid`,
  setDiscordPrefs: `UPDATE users SET discord_prefs = $2::jsonb WHERE uid = $1`,
  getPrefs: `SELECT prefs, prefs_at FROM users WHERE uid = $1`,
  // Só grava se for mais nova que a guardada (dois aparelhos mudando ao mesmo tempo: vence a última).
  setPrefs: `UPDATE users SET prefs = $2::jsonb, prefs_at = $3 WHERE uid = $1 AND (prefs_at IS NULL OR prefs_at <= $3) RETURNING prefs_at`,
  setDiscordCode: `UPDATE users SET discord_code = $2, discord_code_expires = $3 WHERE uid = $1`,
  byDiscordCode: `SELECT uid, COALESCE(display_name, name) AS name FROM users WHERE discord_code = $1 AND discord_code_expires > $2`,
  uidByDiscordId: `SELECT uid FROM users WHERE discord_id = $1`,
  linkDiscordAccount: `UPDATE users SET discord_id = $2, discord_name = $3, discord_code = NULL, discord_code_expires = NULL WHERE uid = $1`,
  releaseDiscordId: `UPDATE users SET discord_id = NULL, discord_name = NULL WHERE discord_id = $1 AND uid <> $2`,
  unlinkDiscordAccount: `UPDATE users SET discord_id = NULL, discord_name = NULL WHERE uid = $1`,
  setProfile: `UPDATE users SET display_name = $2, avatar = $3 WHERE uid = $1`,

  maxSeq: `SELECT COALESCE(MAX(seq), 0)::bigint AS seq FROM docs`,

  listCollection: `
    SELECT d.id, d.data, d.seq, d.owner_uid FROM docs d
    WHERE d.collection = $1 AND NOT d.deleted AND ${visibleSql(2)}`,

  getVisibleDoc: `
    SELECT d.id, d.data, d.owner_uid, d.seq FROM docs d
    WHERE d.collection = $1 AND d.id = $2 AND NOT d.deleted AND ${visibleSql(3)}`,

  getDoc: `
    SELECT id, data, owner_uid, deleted, seq FROM docs
    WHERE collection = $1 AND id = $2`,

  // Grava se o documento é novo, se já é seu ou se tinha sido excluído.
  // Se pertence a outra pessoa, nenhuma linha volta (o servidor responde 403).
  // Tira um grupo da lista de grupos de uma ficha (usado pelo mestre ou pelo dono).
  removeDocGroup: `
    UPDATE docs SET
      data = jsonb_set(data, '{groups}', COALESCE(
        CASE WHEN jsonb_typeof(data->'groups') = 'array' THEN data->'groups' END, '[]'::jsonb) - $2::text),
      updated_at = $3,
      seq = nextval('docs_seq')
    WHERE collection = 'player-personal' AND id = $1 AND NOT deleted
    RETURNING seq`,

  // $6 = versão (seq) de onde a edição partiu; se a ficha já mudou depois disso, não grava.
  upsertDoc: `
    INSERT INTO docs (collection, id, owner_uid, data, deleted, created_at, updated_at, seq)
    VALUES ($1, $2, $3, $4::jsonb, false, $5, $5, nextval('docs_seq'))
    ON CONFLICT (collection, id) DO UPDATE
      SET data = EXCLUDED.data,
          owner_uid = EXCLUDED.owner_uid,
          deleted = false,
          updated_at = EXCLUDED.updated_at,
          seq = nextval('docs_seq')
      WHERE docs.deleted
         OR (docs.owner_uid = EXCLUDED.owner_uid AND ($6::bigint IS NULL OR docs.seq <= $6::bigint))
    RETURNING seq`,

  docOwner: `SELECT owner_uid FROM docs WHERE collection = $1 AND id = $2 AND NOT deleted`,

  // O mestre de um grupo em que a ficha está edita a ficha do jogador. Dono e
  // grupos ficam os que já estavam no banco, seja o que for que ele enviar.
  masterUpdate: `
    UPDATE docs d SET
      data = ($3::jsonb - 'uid' - 'groups') || jsonb_build_object('groups', d.data->'groups')
             || CASE WHEN d.data ? 'uid' THEN jsonb_build_object('uid', d.data->'uid') ELSE '{}'::jsonb END,
      updated_at = $5,
      seq = nextval('docs_seq')
    WHERE d.collection = 'player-personal' AND d.id = $1 AND NOT d.deleted
      AND d.seq <= $4::bigint
      AND jsonb_typeof(d.data->'groups') = 'array'
      AND d.data->'groups' ?| ARRAY(SELECT gm.group_id FROM group_members gm WHERE gm.uid = $2 AND gm.role = 'master')
    RETURNING seq, owner_uid, data->'groups' AS groups`,

  deleteDoc: `
    UPDATE docs
      SET deleted = true, data = '{}'::jsonb, updated_at = $4, seq = nextval('docs_seq')
    WHERE collection = $1 AND id = $2 AND owner_uid = $3 AND NOT deleted
    RETURNING seq`,

  // O que o usuário não pode ver chega como "excluído": assim uma ficha
  // retirada de um grupo some da tela de quem estava nele.
  changesSince: `
    SELECT d.collection, d.id, d.seq, d.owner_uid,
           (d.deleted OR NOT ${visibleSql(3)}) AS hidden,
           CASE WHEN d.deleted OR NOT ${visibleSql(3)} THEN NULL ELSE d.data END AS data
    FROM docs d
    WHERE d.seq > $1
    ORDER BY d.seq
    LIMIT $2`,

  // Tira um grupo do campo "groups" das fichas (ao sair / excluir o grupo).
  // $2 NULL = de todos os donos.
  unshareGroup: `
    UPDATE docs
      SET data = jsonb_set(data, '{groups}', (data->'groups') - $1::text),
          seq = nextval('docs_seq'),
          updated_at = $3
    WHERE NOT deleted
      AND jsonb_typeof(data->'groups') = 'array'
      AND data->'groups' ? $1::text
      AND ($2::text IS NULL OR owner_uid = $2::text)
    RETURNING id, seq`,

  exportMine: `
    SELECT collection, id, data, created_at, updated_at FROM docs
    WHERE owner_uid = $1 AND NOT deleted
    ORDER BY collection, id`,
};

const toNum = (v) => (v === null || v === undefined ? v : Number(v));

export function createStore(pool) {
  // Maior "seq" que este processo conhece. Começa vazio (null) e é preenchido
  // por maxSeq(); depois, toda gravação que devolve seq o atualiza. Com ele a
  // API responde "nada novo" sem ir ao banco.
  let seqHint = null;
  const q = async (text, params) => {
    const result = await pool.query(text, params);
    if (seqHint !== null && /\bseq\b/i.test(text) && /^\s*(INSERT|UPDATE|DELETE|WITH)/i.test(text)) {
      for (const r of result.rows || []) {
        const v = Number(r.seq);
        if (Number.isFinite(v) && v > seqHint) seqHint = v;
      }
    }
    return result;
  };

  return {
    async migrate() {
      await q(SCHEMA_SQL);
    },

    async ping() {
      await q("SELECT 1");
    },

    async upsertUser(user) {
      await q(SQL.upsertUser, [user.uid, user.email, user.name || null, user.picture || null]);
    },

    // Nome e foto escolhidos no Aniquimator (sobrepõem os da conta Google).
    async getProfile(uid) {
      const { rows } = await q(SQL.getProfile, [uid]);
      const r = rows[0] || {};
      return {
        name: r.display_name || r.name || null,
        picture: r.avatar || r.picture || null,
        custom: { name: r.display_name || null, picture: r.avatar || null },
        discord: r.discord_id ? { id: r.discord_id, name: r.discord_name || null } : null,
        drolling: Array.isArray(r.drolling_chars) ? r.drolling_chars : [],
        discordPrefs: cleanDiscordPrefs(r.discord_prefs),
      };
    },

    // Conta do Discord vinculada (para o DRolling usar o personagem da pessoa).
    async setDiscordCode(uid, code, expires) {
      await q(SQL.setDiscordCode, [uid, code, expires]);
    },
    async userByDiscordCode(code) {
      const { rows } = await q(SQL.byDiscordCode, [code, Date.now()]);
      return rows[0] || null;
    },
    async uidByDiscordId(discordId) {
      const { rows } = await q(SQL.uidByDiscordId, [discordId]);
      return rows[0]?.uid || null;
    },
    async linkDiscordAccount(uid, discordId, discordName) {
      // Um Discord fica ligado a uma conta só.
      await q(SQL.releaseDiscordId, [discordId, uid]);
      await q(SQL.linkDiscordAccount, [uid, discordId, discordName || null]);
    },
    /** O bot manda os personagens de quem tem este Discord. Devolve se havia conta ligada. */
    async setDrollingChars(discordId, chars) {
      const { rows } = await q(SQL.setDrollingChars, [discordId, JSON.stringify(chars)]);
      return rows.length > 0;
    },
    // Preferências do site (tema, acessibilidade...) guardadas na conta, para valerem em todo aparelho.
    async getPrefs(uid) {
      const { rows } = await q(SQL.getPrefs, [uid]);
      const r = rows[0] || {};
      return { prefs: r.prefs && typeof r.prefs === "object" ? r.prefs : {}, at: Number(r.prefs_at) || 0 };
    },
    async setPrefs(uid, prefs, at) {
      const { rows } = await q(SQL.setPrefs, [uid, JSON.stringify(prefs), at]);
      return rows.length > 0;
    },
    async setDiscordPrefs(uid, prefs) {
      await q(SQL.setDiscordPrefs, [uid, JSON.stringify(prefs)]);
    },
    async unlinkDiscordAccount(uid) {
      await q(SQL.unlinkDiscordAccount, [uid]);
    },

    async setProfile(uid, { name, picture }) {
      await q(SQL.setProfile, [uid, name || null, picture || null]);
    },

    async removeDocGroup(id, groupId) {
      const { rows } = await q(SQL.removeDocGroup, [id, groupId, Date.now()]);
      return rows.length ? { ok: true, seq: toNum(rows[0].seq) } : { ok: false };
    },

    async maxSeq() {
      const { rows } = await q(SQL.maxSeq);
      const seq = toNum(rows[0].seq);
      seqHint = Math.max(seqHint ?? 0, seq);
      return seq;
    },

    /** Maior seq conhecido por este processo (null = ainda não consultado). */
    seqHint() {
      return seqHint;
    },

    /** Imagem embutida (data URL) de um grupo, usuário ou personagem. */
    async getImage(kind, id) {
      // Retrato de uma fase do NPC: "<npc>~<fase>".
      if (kind === "npc" && id.includes("~")) {
        const [npc, form] = id.split("~");
        const { rows } = await q(
          `SELECT f->>'imgurl' AS img FROM docs d, jsonb_array_elements(${FORMS}) AS f
           WHERE d.collection = 'npc-personal' AND d.id = $1 AND f->>'id' = $2 AND NOT d.deleted`,
          [npc, form]
        );
        return rows[0]?.img || null;
      }
      const sql =
        kind === "group"
          ? `SELECT image AS img FROM groups WHERE id = $1`
          : kind === "groupicon"
          ? `SELECT avatar AS img FROM groups WHERE id = $1`
          : kind === "user"
          ? `SELECT COALESCE(avatar, picture) AS img FROM users WHERE uid = $1`
          : kind === "handout"
          ? `SELECT image AS img FROM group_handouts WHERE id = $1`
          : kind === "tablepic"
          ? `SELECT image AS img FROM group_pics WHERE id = $1`
          : kind === "npc"
          ? `SELECT data->>'imgurl' AS img FROM docs WHERE collection = 'npc-personal' AND id = $1 AND NOT deleted`
          : kind === "encbg"
          ? `SELECT data->'look'->>'bg' AS img FROM docs WHERE collection = 'encounters' AND id = $1 AND NOT deleted`
          : kind === "encimg"
          ? `SELECT data->'look'->>'img' AS img FROM docs WHERE collection = 'encounters' AND id = $1 AND NOT deleted`
          : kind === "charcover"
          ? `SELECT data->'info'->>'banner' AS img FROM docs WHERE collection = 'player-personal' AND id = $1 AND NOT deleted`
          : `SELECT data->'info'->>'imgurl' AS img FROM docs WHERE collection = 'player-personal' AND id = $1 AND NOT deleted`;
      const { rows } = await q(sql, [id]);
      return rows[0]?.img || null;
    },

    /** Retratos dos NPCs desta pessoa: { id: { hash, url, forms: { fase: { hash, url } } } }. */
    async npcImages(ids, uid) {
      if (!ids.length) return {};
      const { rows } = await q(
        `SELECT id, CASE WHEN data->>'imgurl' LIKE 'data:%' THEN left(md5(data->>'imgurl'), 16) END AS hash,
                CASE WHEN data->>'imgurl' LIKE 'https://%' THEN left(data->>'imgurl', 2000) END AS url,
                (SELECT jsonb_object_agg(f->>'id', jsonb_build_object(
                   'hash', CASE WHEN f->>'imgurl' LIKE 'data:%' THEN left(md5(f->>'imgurl'), 16) END,
                   'url', CASE WHEN f->>'imgurl' LIKE 'https://%' THEN left(f->>'imgurl', 2000) END))
                 FROM jsonb_array_elements(${FORMS}) AS f WHERE f->>'id' IS NOT NULL) AS forms
         FROM docs d WHERE collection = 'npc-personal' AND owner_uid = $2 AND id = ANY($1) AND NOT deleted`,
        [ids, uid]
      );
      return Object.fromEntries(rows.map((r) => [r.id, r]));
    },

    // Documentos da coleção que o usuário pode ver.
    async listCollection(collection, uid) {
      const { rows } = await q(SQL.listCollection, [collection, uid]);
      return rows.map((r) => ({ id: r.id, data: r.data, seq: toNum(r.seq), owner: r.owner_uid }));
    },

    // Um documento, sem filtro de visibilidade (uso interno).
    async getDoc(collection, id) {
      const { rows } = await q(SQL.getDoc, [collection, id]);
      const r = rows[0];
      if (!r || r.deleted) return null;
      return { id: r.id, data: r.data, owner: r.owner_uid, seq: toNum(r.seq) };
    },

    async getVisibleDoc(collection, id, uid) {
      const { rows } = await q(SQL.getVisibleDoc, [collection, id, uid]);
      const r = rows[0];
      return r ? { id: r.id, data: r.data, owner: r.owner_uid, seq: toNum(r.seq) } : null;
    },

    // Retorna { ok: true, seq } ou { ok: false } se o dono for outra pessoa ou
    // se a ficha mudou depois da versão `base`.
    async putDoc(collection, id, ownerUid, data, base = null) {
      const { rows } = await q(SQL.upsertDoc, [
        collection,
        id,
        ownerUid,
        JSON.stringify(data),
        Date.now(),
        base,
      ]);
      return rows.length ? { ok: true, seq: toNum(rows[0].seq) } : { ok: false };
    },

    async docOwner(collection, id) {
      const { rows } = await q(SQL.docOwner, [collection, id]);
      return rows[0]?.owner_uid ?? null;
    },

    // Mestre gravando a ficha de um jogador do grupo. { ok: false } se não pode ou se mudou.
    async putAsMaster(id, masterUid, data, base) {
      const { rows } = await q(SQL.masterUpdate, [id, masterUid, JSON.stringify(data), base ?? 0, Date.now()]);
      return rows.length ? { ok: true, seq: toNum(rows[0].seq), owner: rows[0].owner_uid, groups: rows[0].groups } : { ok: false };
    },

    // Retorna { ok: true } (inclusive se já não existia) ou { ok: false } se é de outra pessoa.
    async deleteDoc(collection, id, ownerUid) {
      const { rows } = await q(SQL.deleteDoc, [collection, id, ownerUid, Date.now()]);
      if (rows.length) return { ok: true, seq: toNum(rows[0].seq) };
      const existing = await this.getDoc(collection, id);
      return existing ? { ok: false } : { ok: true };
    },

    async changesSince(since, uid, limit = 500) {
      const { rows } = await q(SQL.changesSince, [since, limit, uid]);
      return rows.map((r) => ({
        collection: r.collection,
        id: r.id,
        data: r.hidden ? null : r.data,
        deleted: Boolean(r.hidden),
        owner: r.hidden ? undefined : r.owner_uid,
        seq: toNum(r.seq),
      }));
    },

    async exportMine(ownerUid) {
      const { rows } = await q(SQL.exportMine, [ownerUid]);
      return rows.map((r) => ({
        collection: r.collection,
        id: r.id,
        data: r.data,
        created_at: toNum(r.created_at),
        updated_at: toNum(r.updated_at),
      }));
    },
  };
}

/** Preferências das rolagens no Discord, sempre completas (o que falta vale ligado). */
/**
 * Preferências do site vindas do navegador: só chaves do Aniquimator (aniq. / aniq: / aniquimator.)
 * com valor de texto. Limites: 120 chaves, 4.000 caracteres por valor, 48 KB no total.
 */
export function cleanPrefs(p) {
  const out = {};
  if (!p || typeof p !== "object" || Array.isArray(p)) return out;
  let size = 0;
  for (const [k, v] of Object.entries(p).slice(0, 120)) {
    if (!/^(aniq[.:]|aniquimator\.)[A-Za-z0-9.:_-]{1,60}$/.test(k) || typeof v !== "string" || v.length > 4000) continue;
    size += k.length + v.length;
    if (size > 48 * 1024) break;
    out[k] = v;
  }
  return out;
}

export function cleanDiscordPrefs(p) {
  const v = p && typeof p === "object" ? p : {};
  const on = (k) => v[k] !== false;
  return {
    connected: on("connected"), // DRolling usa a conta e o personagem escolhido
    character: typeof v.character === "string" && v.character ? v.character.slice(0, 64) : null,
    picture: on("picture"), // foto e nome do personagem
    mention: on("mention"), // marcar a pessoa
    dice: on("dice"), // cada dado
    text: on("text"), // texto da ação
  };
}

/** Lista de personagens que o bot manda, limpa. */
export function cleanDrollingChars(list) {
  const s = (x, n) => (x == null ? "" : String(x).slice(0, n));
  const img = (x) => (typeof x === "string" && /^https:\/\//.test(x) && x.length < 1000 ? x : null);
  return (Array.isArray(list) ? list : [])
    .slice(0, 50)
    .map((c) => ({ id: s(c?.id, 64), name: s(c?.name, 80), color: /^#?[0-9a-f]{6}$/i.test(String(c?.color || "")) ? `#${String(c.color).replace("#", "")}` : null, image: img(c?.image) }))
    .filter((c) => c.id && c.name);
}
