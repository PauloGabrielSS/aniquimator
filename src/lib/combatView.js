import { useSyncExternalStore } from "react";

/**
 * O que aparece na tela de combate do mestre (Configurações do painel → Visibilidade).
 * Fica neste aparelho (`aniq.combatView`); muda em todas as abas abertas.
 */
export const VIEW_OPTIONS = [
  ["fp", "Pontos de Fabula", "O total dos jogadores no topo de cada grupo."],
  ["up", "Pontos de Ultima", "O total dos vilões no topo de cada grupo."],
  ["roundTime", "Tempo da rodada", "Há quanto tempo a rodada começou."],
  ["fightTime", "Tempo do combate", "Há quanto tempo o combate começou."],
  ["left", "Faltam para agir", "Quantos ainda podem agir na rodada."],
  ["actionTypes", "Tipos de ações", "O botão com o resumo de cada ação do turno."],
  ["initiative", "Iniciativa", "A maior Iniciativa dos NPCs, no topo da ordem."],
  ["difficulty", "Dificuldade do encontro", "O medidor de dificuldade, no topo da ordem."],
  ["tableTv", "Botão da Tela da mesa", "O botão da TV no topo, com o combate aberto para a mesa."],
  ["ip", "Pontos de Inventário dos jogadores", "A barra de PI nos cartões dos jogadores."],
  ["nickname", "Apelido no combate", "A etiqueta que separa NPCs iguais, como 【capa azul】."],
  ["tags", "Indicador de NPC e Jogador", "A etiqueta ao lado do nome."],
  ["level", "Nível do personagem", "O \"Nv\" embaixo do nome."],
  ["race", "Espécie do personagem", "A espécie dos NPCs (Fera, Humanoide…) embaixo do nome."],
];
export const HEALTH_MODES = [
  ["full", "Completa", "PV, PM e PI com a barra até onde couber."],
  ["short", "Reduzida", "Barras curtas, que encolhem mais se o bloco for estreito."],
  ["numbers", "Só números", "Sem barras."],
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
const DEFAULTS = { ...Object.fromEntries(VIEW_OPTIONS.map(([k]) => [k, true])), companion: "with", statusMode: "full", health: "full" };
let cached = null;
const read = () => {
  if (cached) return cached;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    // Antes era um liga/desliga ("status"); desligado vira "Nenhum".
    if (saved.status === false && !saved.statusMode) saved.statusMode = "none";
    cached = { ...DEFAULTS, ...saved };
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
