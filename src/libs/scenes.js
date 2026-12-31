// Cenas do mapa do combate. `enc.board` é a cena que o mestre está vendo e editando; as outras esperam em
// `enc.scenes`. Cada cena: { id, name, n, bg, url, img, pins, tok }. `enc.focus` é o id da cena em foco, a que a
// mesa vê: o mestre prepara uma sem tirar a mesa da outra. `shown` (mostrar à mesa) é do combate, não da cena.
import { fieldMode } from "./liveBattle";

export const MAX_SCENES = 12;
const newId = () => crypto.randomUUID().slice(0, 8);
const named = (b, n = 1) => ({ ...b, id: b?.id || "cena-1", name: b?.name || `Cena ${n}`, n: b?.n || n });

/** Há um mapa em uso: imagem, fundo ou fichas já postas. */
export const hasMap = (board) => !!board && ((!!board.bg && board.bg !== "none") || (board.pins || []).length > 0);
const image = (s) => !!s?.bg && s.bg !== "none";
/**
 * O combate usa mapa com imagem (em qualquer cena: trocar para uma ainda vazia não tira a HUD). Sem nenhuma imagem,
 * ou com o mapa escondido da mesa, a tela volta aos blocos.
 */
export const mapOn = (enc) => fieldMode(enc) === "board" && enc.board?.shown !== false && [enc.board, ...(enc.scenes || [])].some(image);

/** Id da cena em foco (a que a mesa vê). Sem escolha, ou se ela não existe mais, é a que o mestre está vendo. */
export function focusId(enc) {
  const cur = enc.board?.id || "cena-1";
  return enc.focus && (enc.focus === cur || (enc.scenes || []).some((s) => s.id === enc.focus)) ? enc.focus : cur;
}
/** A cena em foco, com o `shown` do combate. */
export function focusScene(enc) {
  const id = focusId(enc);
  const other = enc.board?.id === id ? null : (enc.scenes || []).find((s) => s.id === id);
  return other ? { ...other, shown: enc.board?.shown } : enc.board;
}
/** Mudança que põe `k` em `pos` na cena que a mesa vê (o dono moveu a própria ficha). */
export function moveOnFocus(enc, k, pos) {
  const at = (s) => ({ ...s, pins: movePin(s.pins, k, pos) });
  const id = focusId(enc);
  return (enc.scenes || []).some((s) => s.id === id) ? { scenes: enc.scenes.map((s) => (s.id === id ? at(s) : s)) } : { board: at(enc.board || {}) };
}

/** Todas as cenas, na ordem em que foram criadas; `active` marca a que o mestre está vendo e `focus`, a que a mesa vê. */
export const listScenes = (enc) =>
  [{ ...named(enc.board || {}), active: true }, ...(enc.scenes || []).map((s) => named(s))]
    .sort((a, b) => a.n - b.n)
    .map((s) => (s.id === focusId(enc) ? { ...s, focus: true } : s));

const rest = ({ shown: _s, ...scene }) => scene;
/** Mudança que abre a cena `id` para o mestre ver e editar. O que a mesa vê não muda. */
export function switchScene(enc, id) {
  const next = (enc.scenes || []).find((s) => s.id === id);
  if (!next) return {};
  return { focus: focusId(enc), board: { ...next, shown: !!enc.board?.shown }, scenes: [...enc.scenes.filter((s) => s.id !== id), rest(named(enc.board || {}))] };
}
/** Cena nova, vazia e fora de foco: o mestre prepara sem a mesa ver. */
export function addScene(enc, name) {
  const all = listScenes(enc);
  if (all.length >= MAX_SCENES) return {};
  const n = Math.max(...all.map((s) => s.n)) + 1;
  const cur = named(enc.board || {});
  return {
    focus: focusId(enc),
    board: { id: newId(), name: String(name || "").trim().slice(0, 40) || `Cena ${n}`, n, bg: "none", pins: [], ...(cur.tok && { tok: cur.tok }), shown: !!cur.shown },
    scenes: [...(enc.scenes || []), rest(cur)],
  };
}
export function renameScene(enc, id, name) {
  const clean = String(name || "").trim().slice(0, 40);
  if (!clean) return {};
  const cur = named(enc.board || {});
  return cur.id === id ? { board: { ...cur, name: clean } } : { scenes: (enc.scenes || []).map((s) => (s.id === id ? { ...s, name: clean } : s)) };
}
/** Exclui a cena. A que estava em foco passa o foco para a que fica aberta; a única não sai. */
export function removeScene(enc, id) {
  const cur = named(enc.board || {});
  if (cur.id !== id) return { ...(focusId(enc) === id && { focus: cur.id }), scenes: (enc.scenes || []).filter((s) => s.id !== id) };
  const all = listScenes(enc);
  if (all.length < 2) return {};
  const i = all.findIndex((s) => s.id === id);
  const p = switchScene({ ...enc, board: cur }, (all[i + 1] || all[i - 1]).id);
  return { ...p, ...(focusId(enc) === id && { focus: p.board.id }), scenes: p.scenes.filter((s) => s.id !== id) };
}

/* ---------- Posições ---------- */
/** Duas fileiras (o botão "Pôr todos"): adversários em cima, grupo embaixo. */
export function autoPins(allies, enemies) {
  const row = (list, y) => list.map((w, i) => ({ k: w.key, y, x: 50 + (i - (list.length - 1) / 2) * Math.min(12, 80 / list.length) }));
  return [...row(enemies, 36), ...row(allies, 62)];
}
/** As posições guardadas mais uma automática para quem ainda não está no mapa. `tokens`: [{ key, side }]. */
export function placeAll(saved = [], tokens) {
  const auto = autoPins(tokens.filter((t) => t.side === "pc"), tokens.filter((t) => t.side !== "pc"));
  return [...saved, ...auto.filter((a) => !saved.some((p) => p.k === a.k))];
}
/** Põe `k` em (x, y) sem perder o tamanho que o mestre deu. */
export const movePin = (pins = [], k, pos) => [...pins.filter((p) => p.k !== k), { ...pins.find((p) => p.k === k), k, x: pos.x, y: pos.y }].slice(-70);

/* ---------- Tamanho ---------- */
/** Tamanho dos tokens da cena: % da largura do mapa. */
export const TOKEN_SIZES = [[3, "Pequeno"], [4, "Médio"], [6, "Grande"]];
export const TOKEN_SCALES = [[1, "Normal"], [1.5, "Grande"], [2, "Enorme"], [3, "Colossal"]];
/**
 * Lado do token na tela, em px. É fixo em relação ao mapa: com 100% de zoom ocupa `tok`% da
 * largura dele, e cresce ou encolhe junto. Nunca fica menor do que dá para tocar.
 */
export const tokenPx = (mapWidth, zoom, tok = 4, scale = 1) => Math.round(Math.max(26, Math.min(320, (mapWidth * zoom * tok * scale) / 100)));

/**
 * Câmera ({ x, y, k }) que mostra todos os `pins` numa área livre da tela, sem passar de 100%. `areas`: as folgas
 * possíveis ({ top, bottom, left, right }), como "acima das cartas" ou "entre as cartas e as ações"; vale a que
 * deixar o mapa maior. Se não couberem nem no menor zoom, centraliza a ficha `focus`.
 */
export function frameAll(pins, { focus, view, world, areas = [{}], minK, tok = 4 }) {
  const free = areas.map(({ top = 0, bottom = 0, left = 0, right = 0 }) => ({ x: left, y: top, w: Math.max(80, view.width - left - right), h: Math.max(80, view.height - top - bottom) }));
  const put = (f, cx, cy, k) => ({ k, x: f.x + f.w / 2 - cx * k, y: f.y + f.h / 2 - cy * k });
  if (!pins.length) return put(free[0], world.w / 2, world.h / 2, 1);
  const box = pins.reduce(
    (b, p) => {
      const r = (tok / 200) * (p.s || 1) * world.w + 14; // metade do token, com folga para o nome
      const [x, y] = [(p.x / 100) * world.w, (p.y / 100) * world.h];
      return { x0: Math.min(b.x0, x - r), x1: Math.max(b.x1, x + r), y0: Math.min(b.y0, y - r), y1: Math.max(b.y1, y + r + 12) };
    },
    { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }
  );
  const zoom = (f) => Math.min(1, f.w / (box.x1 - box.x0), f.h / (box.y1 - box.y0));
  const best = free.reduce((a, f) => (zoom(f) > zoom(a) ? f : a));
  const me = pins.find((p) => p.k === focus);
  if (zoom(best) < minK && me) return put(best, (me.x / 100) * world.w, (me.y / 100) * world.h, Math.max(minK, 0.8));
  return put(best, (box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2, Math.max(minK, zoom(best)));
}
