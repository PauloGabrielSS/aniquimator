// Rotas da API (Node puro, sem framework).
//
//   GET    /health                      -> status
//   POST   /api/auth/google             -> { credential } => { token, user }
//   GET    /api/me                      -> usuário logado + sequência atual
//   GET    /api/docs/:collection        -> todos os documentos da coleção
//   GET    /api/docs/:collection/:id    -> um documento
//   PUT    /api/docs/:collection/:id    -> grava (só o dono)
//   DELETE /api/docs/:collection/:id    -> exclui (só o dono)
//   GET    /api/changes?since=N         -> mudanças desde a sequência N
//   POST   /api/import                  -> { docs: [{collection,id,data}] }
//   GET    /api/export                  -> seus documentos

import { httpError } from "./auth.js";

const MAX_BODY = 15 * 1024 * 1024; // fichas podem ter imagens em base64
const NAME_RE = /^[A-Za-z0-9_.-]{1,100}$/;

function send(res, status, body, cors) {
  const payload = body === undefined ? "" : JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...cors,
  });
  res.end(payload);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(httpError(413, "Dados grandes demais."));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(httpError(400, "JSON inválido."));
      }
    });
    req.on("error", reject);
  });
}

function checkName(value, what) {
  if (!NAME_RE.test(value || "")) throw httpError(400, `${what} inválido.`);
  return value;
}

function cleanData(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw httpError(400, "O documento precisa ser um objeto.");
  }
  const copy = { ...data };
  delete copy.id; // o id fica na URL
  return copy;
}

export function createApp({ store, auth, allowedOrigin = "*", log = console }) {
  const cors = {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };

  function requireUser(req) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    const user = auth.readSession(token);
    if (!user) throw httpError(401, "Faça login novamente.");
    return user;
  }

  async function route(req, res) {
    const url = new URL(req.url, "http://localhost");
    const parts = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
    const method = req.method;

    if (method === "OPTIONS") return send(res, 204, undefined, cors);

    if (url.pathname === "/health" || url.pathname === "/") {
      return send(res, 200, { ok: true, service: "aniquimator-api" }, cors);
    }

    if (parts[0] !== "api") throw httpError(404, "Rota não encontrada.");

    // ---- Login ----
    if (parts[1] === "auth" && parts[2] === "google" && method === "POST") {
      const body = await readJson(req);
      const user = await auth.verifyGoogleCredential(body.credential);
      await store.upsertUser(user);
      return send(res, 200, { token: auth.createSession(user), user }, cors);
    }

    const user = requireUser(req);

    if (parts[1] === "me" && method === "GET") {
      return send(res, 200, { user, seq: await store.maxSeq() }, cors);
    }

    if (parts[1] === "docs") {
      const collection = checkName(parts[2], "Coleção");

      if (parts.length === 3 && method === "GET") {
        const seq = await store.maxSeq();
        const docs = await store.listCollection(collection);
        return send(res, 200, { seq, docs }, cors);
      }

      const id = checkName(parts[3], "Id");
      if (parts.length !== 4) throw httpError(404, "Rota não encontrada.");

      if (method === "GET") {
        const doc = await store.getDoc(collection, id);
        return send(res, 200, { doc: doc ? { id: doc.id, data: doc.data, seq: doc.seq } : null }, cors);
      }

      if (method === "PUT") {
        const body = await readJson(req);
        const result = await store.putDoc(collection, id, user.uid, cleanData(body.data));
        if (!result.ok) throw httpError(403, "Esta ficha pertence a outra pessoa.");
        return send(res, 200, { seq: result.seq }, cors);
      }

      if (method === "DELETE") {
        const result = await store.deleteDoc(collection, id, user.uid);
        if (!result.ok) throw httpError(403, "Esta ficha pertence a outra pessoa.");
        return send(res, 200, { seq: result.seq ?? null }, cors);
      }
    }

    if (parts[1] === "changes" && method === "GET") {
      const since = Math.max(0, Number(url.searchParams.get("since")) || 0);
      const limit = 500;
      const changes = await store.changesSince(since, limit);
      const seq = changes.length ? changes[changes.length - 1].seq : since;
      return send(res, 200, { seq, changes, more: changes.length === limit }, cors);
    }

    if (parts[1] === "import" && method === "POST") {
      const body = await readJson(req);
      const docs = Array.isArray(body.docs) ? body.docs : [];
      let imported = 0;
      let skipped = 0;
      for (const d of docs) {
        try {
          const data = cleanData(d.data);
          // Fichas importadas passam a ser de quem importou.
          if ("uid" in data) data.uid = user.uid;
          const r = await store.putDoc(checkName(d.collection, "Coleção"), checkName(String(d.id), "Id"), user.uid, data);
          r.ok ? imported++ : skipped++;
        } catch {
          skipped++;
        }
      }
      return send(res, 200, { imported, skipped }, cors);
    }

    if (parts[1] === "export" && method === "GET") {
      return send(res, 200, { user, docs: await store.exportMine(user.uid) }, cors);
    }

    throw httpError(404, "Rota não encontrada.");
  }

  return async function handler(req, res) {
    try {
      await route(req, res);
    } catch (err) {
      const status = err.status || 500;
      if (status >= 500) log.error(err);
      send(res, status, { error: status >= 500 ? "Erro interno no servidor." : err.message }, cors);
    }
  };
}
