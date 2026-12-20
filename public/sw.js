// Service worker: deixa o site abrir sem internet. Veja docs/frontend.md ("Sem internet").
// Com rede, a página vem sempre do servidor; a cópia só entra quando ele não responde.
// Para desligar numa emergência, publique no lugar deste arquivo um que chame
// self.registration.unregister() e apague os caches "aniq-*".

const SHELL = "aniq-shell"; // a última página completa, o manifesto dela e os arquivos soltos
const ASSETS = "aniq-assets"; // /assets/*, com o hash no nome: nunca mudam
const MEDIA = "aniq-media"; // fontes e imagens da API
const PAGE_WAIT = 6000;
const PATIENT_WAIT = 30000; // ao trocar uma cópia antiga pela versão nova (src/pwa/version.js)
const MEDIA_MAX = 300;
const DAY = 86400000;
const LOOSE = ["/favicon.ico", "/logo192.png", "/logo512.png", "/aniquimator-emblem.svg", "/manifest.json"];
const MATCH = { ignoreVary: true };

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

const isHtml = (res) => (res.headers.get("content-type") || "").includes("text/html");

/* ---------- Respostas ---------- */

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const own = url.origin === self.location.origin;
  if (own && request.mode === "navigate" && (url.pathname === "/" || url.pathname === "/index.html")) e.respondWith(page(request));
  else if (own && url.pathname.startsWith("/assets/")) e.respondWith(asset(request));
  else if (own && LOOSE.includes(url.pathname)) e.respondWith(loose(request, url.pathname));
  else if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com" || url.pathname.startsWith("/api/img/")) e.respondWith(media(e, url));
});

let patientUntil = 0;
async function page(request) {
  const wait = Date.now() < patientUntil ? PATIENT_WAIT : PAGE_WAIT;
  const shell = await caches.open(SHELL);
  const copy = await shell.match("/", MATCH);
  // Sem os arquivos dela (o navegador pode apagar parte do cache), a cópia abriria em branco.
  const entry = copy && (await shell.match("/offline.json", MATCH).then((r) => r?.json()).catch(() => null))?.entry;
  if (!entry || !(await (await caches.open(ASSETS)).match(`/${entry}`, MATCH))) return fetch(request);
  const net = fetch(request);
  net.catch(() => {});
  try {
    const res = await Promise.race([net, new Promise((_, no) => setTimeout(() => no(new Error("demorou")), wait))]);
    return res.status >= 500 ? marked(copy) : res;
  } catch {
    return marked(copy);
  }
}

/** A cópia leva uma marca, para a página saber que veio dela (src/pwa/version.js). */
async function marked(copy) {
  try {
    const html = (await copy.clone().text()).replace("<head>", '<head><meta name="aniq-copy" content="1">');
    return new Response(html, { status: 200, headers: copy.headers });
  } catch {
    return copy;
  }
}

async function asset(request) {
  const cache = await caches.open(ASSETS);
  const path = new URL(request.url).pathname;
  let res = await cache.match(path, MATCH);
  if (!res) {
    // O pedido de um trecho (sons) não pode ir para o cache como se fosse o arquivo inteiro.
    if (request.headers.has("range")) return fetch(request);
    res = await fetch(request);
    // Arquivo de uma versão antiga: o servidor devolve a página inicial no lugar.
    if (res.ok && !isHtml(res)) cache.put(path, res.clone()).catch(() => {});
  }
  return request.headers.has("range") ? slice(request, res) : res;
}

/** O Safari só toca um som se receber o trecho que pediu. */
async function slice(request, res) {
  const m = /bytes=(\d+)-(\d*)/.exec(request.headers.get("range"));
  if (!m) return res;
  const data = await res.arrayBuffer();
  const from = Number(m[1]);
  const to = Math.min(m[2] ? Number(m[2]) : Infinity, data.byteLength - 1);
  if (from > to) return new Response(null, { status: 416 });
  return new Response(data.slice(from, to + 1), {
    status: 206,
    headers: { "Content-Type": res.headers.get("content-type") || "", "Content-Range": `bytes ${from}-${to}/${data.byteLength}`, "Accept-Ranges": "bytes" },
  });
}

async function loose(request, path) {
  try {
    return await fetch(request);
  } catch (e) {
    const copy = await (await caches.open(SHELL)).match(path, MATCH);
    if (copy) return copy;
    throw e;
  }
}

async function media(event, url) {
  const cache = await caches.open(MEDIA);
  const copy = await cache.match(url.href, MATCH);
  const load = async () => {
    // Com CORS: sem ele a resposta é opaca, e o navegador conta vários MB por imagem.
    const res = await fetch(url.href, { mode: "cors", credentials: "omit" });
    if (res.ok) {
      await cache.put(url.href, res.clone()).catch(() => {});
      trim(cache);
    }
    return res;
  };
  // A folha das fontes pode mudar: usa a cópia e renova por trás. O resto não muda.
  if (copy) {
    if (url.hostname === "fonts.googleapis.com") event.waitUntil(load().catch(() => {}));
    return copy;
  }
  return load().catch(() => fetch(event.request));
}

async function trim(cache) {
  const keys = await cache.keys();
  const images = keys.filter((k) => new URL(k.url).pathname.startsWith("/api/img/"));
  await Promise.all(images.slice(0, Math.max(0, images.length - MEDIA_MAX)).map((k) => cache.delete(k)));
}

/* ---------- Guardar o site inteiro ---------- */

// A página pede isto depois de carregar. No máximo uma vez por dia, porque o
// plano gratuito do Render tem limite de tráfego.
let keeping = null;
self.addEventListener("message", (e) => {
  if (e.data?.type === "patient") patientUntil = Date.now() + PATIENT_WAIT;
  if (e.data?.type !== "keep") return;
  keeping = keeping || keepSite(e.data.fonts || []).catch(() => {}).finally(() => (keeping = null));
  e.waitUntil(keeping);
});

async function keepSite(fonts) {
  const shell = await caches.open(SHELL);
  const media = await caches.open(MEDIA);
  for (const url of fonts) {
    if (!/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url) || (await media.match(url, MATCH))) continue;
    const res = await fetch(url, { mode: "cors", credentials: "omit" }).catch(() => null);
    if (res?.ok) await media.put(url, res);
  }

  const before = await shell.match("/offline.json", MATCH).then((r) => r?.json()).catch(() => null);

  // A lista é pequena e diz qual é a versão publicada. Saiu versão nova: a cópia é
  // trocada já, senão uma rede lenta abriria o site antigo até o dia seguinte.
  const list = await fetch("/offline.json", { cache: "no-store" });
  if (!list.ok || isHtml(list)) return;
  const { entry, files } = await list.json();
  if (before && before.entry === entry && Date.now() - before.at < DAY) return;
  const html = await fetch("/", { cache: "no-store" });
  // No meio de uma publicação, a página e a lista podem ser de versões diferentes.
  if (!html.ok || !(await html.clone().text()).includes(entry)) return;

  const assets = await caches.open(ASSETS);
  const missing = [];
  for (const f of files) if (!(await assets.match(f, MATCH))) missing.push(f);
  const next = async () => {
    for (let f = missing.pop(); f; f = missing.pop()) {
      const res = await fetch(f);
      if (!res.ok || isHtml(res)) throw new Error(`Não veio: ${f}`);
      await assets.put(f, res);
    }
  };
  await Promise.all([next(), next(), next()]);
  await Promise.all(LOOSE.map((f) => fetch(f).then((r) => r.ok && shell.put(f, r)).catch(() => {})));

  // Só agora a versão nova passa a valer: a cópia está sempre completa.
  await shell.put("/", html);
  await shell.put("/offline.json", new Response(JSON.stringify({ entry, files, at: Date.now() }), { headers: { "Content-Type": "application/json" } }));
  // Guarda também os arquivos da versão anterior, para abas ainda abertas.
  const keep = new Set([...files, ...(before?.files || [])]);
  for (const k of await assets.keys()) if (!keep.has(new URL(k.url).pathname)) await assets.delete(k);
}
