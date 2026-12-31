import { useSyncExternalStore } from "react";

/** Modelos do painel de combate para o jogador (salvo só neste aparelho). */
export const PLAYER_MODELS = [
  { id: "classic", label: "Clássico", hint: "Aliados e inimigos lado a lado, ficha ao lado." },
  { id: "column", label: "Uma coluna", hint: "Aliados e inimigos um embaixo do outro: bom para telas estreitas." },
  { id: "map-top", label: "Mapa em cima", hint: "O mapa grande acima da ordem do combate (quando o mestre mostra o mapa)." },
  { id: "map-side", label: "Mapa ao lado", hint: "O mapa ao lado da ordem do combate (quando o mestre mostra o mapa)." },
  { id: "hud", label: "HUD no mapa (experimental)", hint: "O mapa ocupa a tela, com o grupo em cartas embaixo e as suas ações por cima." },
];
const IDS = PLAYER_MODELS.map((m) => m.id);
const KEY = "aniq.playerCombatLayout";
const read = () => {
  try {
    const v = localStorage.getItem(KEY);
    return IDS.includes(v) ? v : "classic";
  } catch {
    return "classic";
  }
};
let model = read();
const listeners = new Set();
const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));
export const usePlayerModel = () => useSyncExternalStore(subscribe, () => model);
export function setPlayerModel(id) {
  if (!IDS.includes(id)) return;
  model = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* sem armazenamento: vale só nesta sessão */
  }
  listeners.forEach((f) => f());
}
