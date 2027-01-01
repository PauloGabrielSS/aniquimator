import { useSyncExternalStore } from "react";

/**
 * O que aparece na tela de combate (Configurações do painel → Cartões).
 * Fica neste aparelho (`aniq.combatView`); muda em todas as abas abertas.
 */
const VIEW_OPTIONS = ["fp", "up", "roundTime", "fightTime", "timeline", "left", "initiative", "difficulty", "actionTypes", "tags", "nickname", "level", "race", "ip", "tableTv"];
/** O que some no Simples: o resto do painel fica igual. O Completo mostra tudo. */
const EXTRA = ["roundTime", "fightTime", "left", "initiative", "difficulty", "actionTypes", "tags", "level", "race"];
export const DETAIL_MODES = [
  ["simple", "Simples", "Nomes, barras, condições e de quem é a vez."],
  ["full", "Completo", "Também tempos, Iniciativa, dificuldade, nível, espécie e quantos faltam agir."],
];
/** Cada item do painel, conforme o nível de detalhe. */
const shownBy = (detail) => Object.fromEntries(VIEW_OPTIONS.map((k) => [k, detail !== "simple" || !EXTRA.includes(k)]));
export const HEALTH_MODES = [
  ["full", "Completa", "PV, PM e PI com a barra até onde couber."],
  ["short", "Reduzida", "Barras curtas, que encolhem mais se o bloco for estreito."],
  ["numbers", "Só números", "Sem barras."],
];
export const DOCK_MODES = [
  ["fixed", "Fixa", "A lateral fica sempre ao lado do quadro."],
  ["hover", "Ao passar o mouse", "Só os ícones; com o mouse em cima, abre por cima do quadro com os nomes."],
];
export const HUD_MODES = [
  ["auto", "Com mapa", "Entra sozinha quando o combate tem um mapa."],
  ["always", "Sempre", "Também sem mapa: todos aparecem em duas fileiras."],
  ["never", "Nunca", "Fica o painel de blocos."],
];
/** A HUD vale agora? `map`: há um mapa em uso neste combate. */
export const hudWanted = (view, map) => view.hudMode === "always" || (view.hudMode !== "never" && !!map);
export const TURN_FX = [
  ["glow", "Brilho na borda", "Uma luz percorre a borda do cartão."],
  ["pulse", "Borda pulsando", "A borda verde pulsa devagar."],
  ["bar", "Faixa lateral", "Uma faixa verde na esquerda do cartão."],
  ["tint", "Fundo colorido", "O cartão fica levemente verde."],
  ["border", "Só a borda", "Borda verde, sem animação."],
  ["none", "Nenhum", "Só a posição no topo do grupo mostra a vez."],
];
export const STATUS_MODES = [
  ["full", "Ícone com nome", "O ícone e o nome de cada condição."],
  ["icon", "Só o ícone", "O nome aparece ao passar o mouse."],
  ["none", "Nenhum", "As condições e a Crise somem dos cartões."],
];
export const COMPANION_MODES = [
  ["with", "Junto do jogador", "A barra do companheiro fica dentro do cartão do dono."],
  ["separate", "Separado", "O companheiro ganha um cartão próprio, logo abaixo do dono."],
  ["icon", "Só o ícone", "Um ícone no cartão do dono; tocar nele mostra a barra."],
];

const KEY = "aniq.combatView";
const DEFAULTS = { detail: "full", ...shownBy("full"), companion: "with", statusMode: "full", health: "full", moreGroups: false, turnFx: "glow", dockMode: "hover", hudMode: "auto", v: 2 };
let cached = null;
const read = () => {
  if (cached) return cached;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    // Antes era um liga/desliga ("status"); desligado vira "Nenhum".
    if (saved.status === false && !saved.statusMode) saved.statusMode = "none";
    // Versão 2 (12/2026): a HUD entra sozinha com mapa e a lateral abre ao passar o mouse. O que estava salvo
    // de antes era o padrão antigo, não uma escolha.
    if (saved.v !== 2) {
      delete saved.dockMode;
      if (saved.hud) saved.hudMode = "always";
      delete saved.hud;
      saved.v = 2;
    }
    // Antes cada item tinha a sua chave: quem escondia a maior parte dos extras fica no Simples.
    if (!saved.detail) saved.detail = EXTRA.filter((k) => saved[k] === false).length > EXTRA.length / 2 ? "simple" : "full";
    cached = { ...DEFAULTS, ...saved, ...shownBy(saved.detail) };
  } catch {
    cached = { ...DEFAULTS };
  }
  return cached;
};
const subs = new Set();
const emit = () => subs.forEach((f) => f());
if (typeof window !== "undefined")
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      cached = null;
      emit();
    }
  });

export function setCombatView(patch) {
  cached = { ...read(), ...patch };
  Object.assign(cached, shownBy(cached.detail));
  try {
    localStorage.setItem(KEY, JSON.stringify(cached));
  } catch {
    /* só nesta página */
  }
  emit();
}
export const resetCombatView = () => setCombatView(DEFAULTS);

/** Preferências de visibilidade do combate ({ fp: true, …, companion: "with" }). */
export function useCombatView() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    read,
    () => DEFAULTS
  );
}
