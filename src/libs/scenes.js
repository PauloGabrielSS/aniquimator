// Cenas do mapa do combate. A cena em foco é `enc.board` (é ela que vai para a mesa); as outras
// esperam em `enc.scenes`. Cada cena: { id, name, n, bg, url, img, pins, tok }. `shown` (mostrar à
// mesa) é do combate, não da cena: trocar o foco troca o que a mesa vê.
import { fieldMode } from "./liveBattle";

export const MAX_SCENES = 12;
const newId = () => crypto.randomUUID().slice(0, 8);
const named = (b, n = 1) => ({ ...b, id: b?.id || "cena-1", name: b?.name || `Cena ${n}`, n: b?.n || n });

/** Há um mapa em uso: imagem, fundo ou fichas já postas. */
export const hasMap = (board) => !!board && ((!!board.bg && board.bg !== "none") || (board.pins || []).length > 0);
const image = (s) => !!s?.bg && s.bg !== "none";
/** O combate usa mapa com imagem (em qualquer cena: trocar para uma ainda vazia não tira a HUD). */
export const mapOn = (enc) => fieldMode(enc) === "board" && [enc.board, ...(enc.scenes || [])].some(image);

/** Todas as cenas, na ordem em que foram criadas; `active` marca a que está em foco. */
export const listScenes = (enc) =>
  [{ ...named(enc.board || {}), active: true }, ...(enc.scenes || []).map((s) => named(s))].sort((a, b) => a.n - b.n);

const rest = ({ shown: _s, ...scene }) => scene;
/** Mudança ({ board, scenes }) que põe a cena `id` em foco. */
export function switchScene(enc, id) {
  const next = (enc.scenes || []).find((s) => s.id === id);
  if (!next) return {};
  return { board: { ...next, shown: !!enc.board?.shown }, scenes: [...enc.scenes.filter((s) => s.id !== id), rest(named(enc.board || {}))] };
}
/** Cena nova, já em foco. As fichas vêm junto, nas mesmas posições. */
export function addScene(enc, name) {
  const all = listScenes(enc);
  if (all.length >= MAX_SCENES) return {};
  const n = Math.max(...all.map((s) => s.n)) + 1;
  const cur = named(enc.board || {});
  return {
    board: { id: newId(), name: String(name || "").trim().slice(0, 40) || `Cena ${n}`, n, bg: "none", pins: cur.pins || [], ...(cur.tok && { tok: cur.tok }), shown: !!cur.shown },
    scenes: [...(enc.scenes || []), rest(cur)],
  };
}
export function renameScene(enc, id, name) {
  const clean = String(name || "").trim().slice(0, 40);
  if (!clean) return {};
  const cur = named(enc.board || {});
  return cur.id === id ? { board: { ...cur, name: clean } } : { scenes: (enc.scenes || []).map((s) => (s.id === id ? { ...s, name: clean } : s)) };
}
/** Exclui a cena. A que está em foco passa o foco para a vizinha; a única não sai. */
export function removeScene(enc, id) {
  const cur = named(enc.board || {});
  if (cur.id !== id) return { scenes: (enc.scenes || []).filter((s) => s.id !== id) };
  const all = listScenes(enc);
  if (all.length < 2) return {};
  const i = all.findIndex((s) => s.id === id);
  const p = switchScene({ ...enc, board: cur }, (all[i + 1] || all[i - 1]).id);
  return { ...p, scenes: p.scenes.filter((s) => s.id !== id) };
}

/* ---------- Posições ---------- */
/** Duas fileiras: adversários em cima, grupo embaixo. */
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
