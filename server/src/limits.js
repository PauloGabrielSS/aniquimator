// Limite de requisições, só em memória (nada vai ao banco). Protege o plano gratuito de uma
// conta, script ou página travada em loop. Os números são folgados: o site normal, com várias
// abas abertas e as consultas periódicas, fica bem abaixo deles.
//
// Chave de quem pede: a sessão (cabeçalho Authorization) quando há; sem ela, o IP (no Render,
// o primeiro endereço de X-Forwarded-For).

import crypto from "node:crypto";

// [método, caminho, limite, janela em ms, nome]. A primeira regra que casar vale, além do limite geral.
export const RULES = [
  ["POST", /^\/api\/auth\/neon$/, 20, 60_000, "login"],
  ["POST", /^\/api\/auth\/desktop(\/finish)?$/, 20, 60_000, "login do app"],
  ["POST", /^\/api\/import$/, 10, 60_000, "importação"],
  ["POST", /^\/api\/groups$/, 10, 3_600_000, "criar mesas"],
  ["POST", /^\/api\/groups\/[^/]+\/invites$/, 40, 3_600_000, "convites"],
  ["POST", /^\/api\/groups\/join\/[^/]+$/, 20, 600_000, "entrar em mesas"],
  ["POST", /^\/api\/share\//, 30, 3_600_000, "links públicos"],
  ["GET", /^\/api\/music\//, 60, 60_000, "prévias de música"],
  ["PUT", /^\/api\/docs\//, 600, 60_000, "gravações"],
];
// Geral, por pessoa: as consultas periódicas de várias abas somam algumas centenas por minuto.
export const GENERAL = [1500, 60_000];

export function whoAsks(req) {
  const auth = String(req.headers.authorization || "");
  if (auth.startsWith("Bearer ")) return "s:" + crypto.createHash("sha256").update(auth.slice(7)).digest("base64url").slice(0, 22);
  const fwd = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return "ip:" + (fwd || req.socket?.remoteAddress || "?");
}

export function createLimits({ now = () => Date.now(), rules = RULES, general = GENERAL } = {}) {
  const hits = new Map(); // chave -> { start, count }
  let sweptAt = now();

  function count(key, limit, windowMs) {
    const t = now();
    let h = hits.get(key);
    if (!h || t - h.start >= windowMs) {
      h = { start: t, count: 0, windowMs };
      hits.set(key, h);
    }
    h.count++;
    return h.count > limit ? Math.ceil((h.start + windowMs - t) / 1000) : 0;
  }

  // Limpa janelas vencidas de vez em quando, para o mapa não crescer.
  function sweep() {
    const t = now();
    if (t - sweptAt < 60_000) return;
    sweptAt = t;
    for (const [k, h] of hits) if (t - h.start >= h.windowMs) hits.delete(k);
  }

  /** Segundos para esperar se passou do limite, ou 0. `what` diz qual limite. */
  function check(req, pathname) {
    sweep();
    const who = whoAsks(req);
    const rule = rules.find(([m, re]) => m === req.method && re.test(pathname));
    if (rule) {
      const wait = count(`${rule[4]}|${who}`, rule[2], rule[3]);
      if (wait) return { wait, what: rule[4] };
    }
    const wait = count(`*|${who}`, general[0], general[1]);
    return wait ? { wait, what: "geral" } : null;
  }

  return { check, size: () => hits.size };
}
