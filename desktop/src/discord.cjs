// Discord Rich Presence pelo canal local do próprio Discord (named pipe no
// Windows, socket no Linux/macOS). Sem dependências e sem nenhum token: só o
// Application ID, que é público. Se o Discord estiver fechado, tenta de novo.
const net = require("node:net");
const path = require("node:path");
const crypto = require("node:crypto");

const OP = { HANDSHAKE: 0, FRAME: 1, CLOSE: 2, PING: 3, PONG: 4 };
const RETRY_MS = 20000;
const MIN_GAP_MS = 4000; // o Discord aceita poucas trocas por minuto

/** Empacota uma mensagem: operação (4 bytes), tamanho (4 bytes) e JSON. */
function encode(op, data) {
  const body = Buffer.from(JSON.stringify(data));
  const head = Buffer.alloc(8);
  head.writeInt32LE(op, 0);
  head.writeInt32LE(body.length, 4);
  return Buffer.concat([head, body]);
}

/** Junta os pedaços que chegam e devolve as mensagens completas. */
function createDecoder() {
  let buf = Buffer.alloc(0);
  return (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    const out = [];
    while (buf.length >= 8) {
      const size = buf.readInt32LE(4);
      if (size < 0 || size > 1 << 20) throw new Error("Resposta inválida do Discord");
      if (buf.length < 8 + size) break;
      out.push({ op: buf.readInt32LE(0), data: JSON.parse(buf.subarray(8, 8 + size).toString("utf8") || "{}") });
      buf = buf.subarray(8 + size);
    }
    return out;
  };
}

function pipePath(i) {
  if (process.platform === "win32") return `\\\\?\\pipe\\discord-ipc-${i}`;
  const dir = process.env.XDG_RUNTIME_DIR || process.env.TMPDIR || process.env.TMP || "/tmp";
  return path.join(dir, `discord-ipc-${i}`);
}

/** Textos do Discord têm de 2 a 128 caracteres. */
function clip(text) {
  const s = String(text || "").replace(/\s+/g, " ").trim().slice(0, 128);
  return s.length >= 2 ? s : undefined;
}

/** Foto do personagem: só endereço https público e dentro do limite do Discord. */
function photo(url) {
  return typeof url === "string" && url.length <= 256 && /^https:\/\/[^\s"'<>]+$/.test(url) ? url : null;
}

/** [quantos, de quantos] da mesa, ou null. */
function partySize(p) {
  if (!Array.isArray(p) || p.length !== 2) return null;
  const [cur, max] = p.map((n) => Math.floor(Number(n)));
  return cur >= 1 && max >= cur && max <= 99 ? [cur, max] : null;
}

/** Convite: só o link de entrar numa mesa deste site. */
function inviteUrl(url, site) {
  return typeof url === "string" && url.length <= 256 && url.startsWith(`${site}/#/join/`) && /^[^\s"'<>]+$/.test(url) ? url : null;
}

function buildActivity({ details, state, image, imageText, since, party, partyId, invite }, { startedAt, site }) {
  const logo = `${site}/logo512.png`;
  const face = photo(image);
  // Começo da mesa ou do combate atual; sem isso, desde que o app abriu.
  const start = Number(since) > Date.now() - 86400000 && Number(since) <= Date.now() + 60000 ? Number(since) : startedAt;
  const size = partySize(party);
  const join = inviteUrl(invite, site);
  return {
    details: clip(details),
    state: clip(state),
    timestamps: { start },
    ...(size && { party: { id: String(partyId || "mesa").slice(0, 64), size } }),
    // Com foto, ela fica grande e a logo vira o selo no canto.
    assets: face ? { large_image: face, large_text: clip(imageText), small_image: logo, small_text: "Aniquimator" } : { large_image: logo, large_text: "Aniquimator" },
    buttons: join ? [{ label: "Pedir para entrar na mesa", url: join }, { label: "Abrir o Aniquimator", url: site }] : [{ label: "Abrir o Aniquimator", url: site }],
    instance: false,
  };
}

function createPresence({ site, startedAt = Date.now(), connect = (p) => net.createConnection(p), paths, onState = () => {} }) {
  const list = paths || Array.from({ length: 10 }, (_, i) => pipePath(i));
  let clientId = "";
  let enabled = false;
  let socket = null;
  let ready = false;
  let activity = null;
  let retry = null;
  let sendTimer = null;
  let lastSent = 0;
  let state = "off";

  const setState = (s) => {
    if (s !== state) onState((state = s));
  };
  const frame = (act) => encode(OP.FRAME, { cmd: "SET_ACTIVITY", args: { pid: process.pid, activity: act }, nonce: crypto.randomUUID() });

  function flush() {
    if (!ready || !socket || sendTimer) return;
    const wait = Math.max(0, lastSent + MIN_GAP_MS - Date.now());
    sendTimer = setTimeout(() => {
      sendTimer = null;
      if (!ready || !socket) return;
      lastSent = Date.now();
      socket.write(frame(activity ? buildActivity(activity, { startedAt, site }) : null));
    }, wait);
  }

  function drop(next = "waiting") {
    clearTimeout(sendTimer);
    sendTimer = null;
    ready = false;
    const s = socket;
    socket = null;
    if (s) s.destroy();
    clearTimeout(retry);
    retry = null;
    if (enabled && clientId) {
      setState(next);
      retry = setTimeout(() => open(0), RETRY_MS);
      retry.unref?.();
    } else setState(enabled ? "unconfigured" : "off");
  }

  function open(i) {
    if (!enabled || !clientId || socket) return;
    if (i >= list.length) return drop();
    const s = connect(list[i]);
    const decode = createDecoder();
    let connected = false;
    s.on("connect", () => {
      connected = true;
      socket = s;
      s.write(encode(OP.HANDSHAKE, { v: 1, client_id: clientId }));
    });
    s.on("data", (chunk) => {
      let messages;
      try {
        messages = decode(chunk);
      } catch {
        return drop();
      }
      for (const m of messages) {
        if (m.op === OP.PING) s.write(encode(OP.PONG, m.data));
        else if (m.op === OP.CLOSE) return drop("refused");
        else if (m.data?.evt === "READY") {
          ready = true;
          setState("connected");
          flush();
        }
      }
    });
    s.on("error", () => {
      if (!connected) open(i + 1);
    });
    s.on("close", () => {
      if (connected && socket === s) drop();
    });
  }

  return {
    get state() {
      return state;
    },
    configure({ clientId: id = clientId, enabled: on = enabled }) {
      const same = id === clientId && on === enabled;
      clientId = /^\d{15,22}$/.test(id) ? id : "";
      enabled = !!on;
      if (same && (socket || retry)) return;
      if (socket && ready) {
        // Limpa a atividade antes de desligar.
        try {
          socket.end(frame(null));
        } catch {
          /* o Discord já fechou */
        }
        socket = null;
        ready = false;
      }
      clearTimeout(retry);
      retry = null;
      if (enabled && clientId) {
        setState("waiting");
        open(0);
      } else setState(enabled ? "unconfigured" : "off");
    },
    setActivity(next) {
      activity = next;
      flush();
    },
    stop() {
      enabled = false;
      drop();
    },
  };
}

module.exports = { createPresence, encode, createDecoder, buildActivity, clip, partySize, inviteUrl, OP };
