// Ideias de qualidade para itens raros: uma condição + um efeito.
// {tipo}, {especie}, {condicao} e {atributo} são trocados na hora do sorteio.
import { DAMAGE_TYPES } from "./damageTypes";

export const IDEA_TYPES = DAMAGE_TYPES.map((d) => [d.key, d.label]);
export const IDEA_SPECIES = [
  ["beast", "Fera", "uma fera"], ["construct", "Constructo", "um constructo"], ["demon", "Demônio", "um demônio"], ["elemental", "Elemental", "um elemental"],
  ["humanoid", "Humanoide", "um humanoide"], ["monster", "Monstro", "um monstro"], ["plant", "Planta", "uma planta"], ["undead", "Morto-vivo", "um morto-vivo"],
];
export const IDEA_STATUS = [["dazed", "Atordoado"], ["weak", "Fraco"], ["slow", "Lento"], ["shaken", "Abalado"], ["poisoned", "Envenenado"], ["enraged", "Furioso"]];
export const IDEA_ATTRS = [["dexterity", "Destreza"], ["insight", "Astúcia"], ["might", "Vigor"], ["willpower", "Vontade"]];

export const IDEA_WHEN = [
  "Quando você entra em Crise", "Quando sua ação tem {especie} inimigo como alvo", "Quando você acerta {especie} inimigo", "Quando {especie} inimigo acerta você",
  "Quando um feitiço acerta você", "Quando um ataque à distância acerta você", "Quando um ataque corpo a corpo acerta você",
  "Quando você acerta um inimigo com um ataque corpo a corpo", "Quando você acerta um inimigo com um ataque à distância", "Quando você acerta um inimigo com um feitiço ofensivo",
  "Quando você recupera PV", "Quando você recupera PM", "Quando você faz a ação Ataque", "Quando você faz a ação Guarda", "Quando você faz a ação Impedir",
  "Quando você faz a ação Inventário", "Quando você faz a ação Objetivo", "Quando você lança um feitiço em si mesmo", "Quando você lança um feitiço em aliados",
  "No fim do seu turno", "No início do seu turno", "Quando você faz a ação Estudo", "Quando você gasta PI", "Quando você gasta PM", "Quando você faz outra criatura recuperar PV",
  "Quando um ataque corpo a corpo acerta você e o resultado é par", "Quando um ataque à distância acerta você e o resultado é par", "Quando um feitiço acerta você e o resultado é par",
  "Quando um ataque erra você", "Quando um feitiço erra você", "No início de uma cena de conflito", "Quando você é o primeiro a agir na rodada", "Quando você é o último a agir na rodada",
  "Quando seu ataque corpo a corpo erra todos os alvos", "Quando seu ataque à distância erra todos os alvos", "Quando seu feitiço ofensivo erra todos os alvos",
  "Quando você gasta um Ponto de Fabula para alterar a história", "Quando você gasta um Ponto de Fabula para evocar um Traço", "Quando você gasta um Ponto de Fabula para evocar um Laço",
  "Quando você tem um sucesso crítico", "Quando você tem uma falha crítica", "Quando você fica {condicao}", "Quando você deixa uma criatura {condicao}", "Quando você avança ou recua um Relógio",
];

const NEXT_END = "até o fim do seu próximo turno";
const NEXT_START = "até o início do seu próximo turno";
export const IDEA_THEN = [
  `você recebe +1 de precisão mágica ${NEXT_END}`, `você recebe +1 de precisão ${NEXT_END}`, `você recebe +2 em testes opostos ${NEXT_END}`,
  `você recebe +1 na Defesa ${NEXT_START}`, `você recebe +1 na Defesa Mágica ${NEXT_START}`, `você recebe +1 na Defesa e na Defesa Mágica ${NEXT_START}`,
  `seu próximo ataque corpo a corpo ganha multi (2), ou aumenta o multi em 1, ${NEXT_END}`, `seu próximo ataque à distância ganha multi (2), ou aumenta o multi em 1, ${NEXT_END}`,
  `você tem Resistência a {tipo} ${NEXT_START}`, `o dano dos seus ataques corpo a corpo passa a ser de {tipo} ${NEXT_END}`, `o dano dos seus ataques à distância passa a ser de {tipo} ${NEXT_END}`,
  `você ignora as Resistências dos inimigos ${NEXT_END}`, `o inimigo que acertar você fica {condicao} (dura ${NEXT_START})`, `o inimigo que acertar você sofre 5 de dano de {tipo}, ou 10 a partir do nível 30 (dura ${NEXT_START})`,
  `os inimigos que você acertar ficam {condicao} (dura ${NEXT_END})`, `os inimigos que você acertar sofrem mais 5 de dano de {tipo}, ou 10 a partir do nível 30 (dura ${NEXT_END})`,
  "você recupera 5 PV, ou 10 a partir do nível 20, ou 15 a partir do nível 40", "você recupera 5 PM, ou 10 a partir do nível 30", "você se recupera de uma condição",
  `você é imune à condição {condicao} ${NEXT_START}`, `seu dado de {atributo} aumenta um passo (máximo d12) ${NEXT_END}`, `seus ataques miram a Defesa Mágica em vez da Defesa ${NEXT_END}`,
  "você pode avançar ou recuar um Relógio em 1 seção (explique como)", "você pode fazer um ataque livre, tratando a Rolagem Alta como 0 no dano", "você pode fazer a ação Inventário de graça",
  "você pode fazer a ação Impedir de graça", "seu próximo feitiço ou habilidade custa metade dos PM", "sua próxima ação que gasta PI custa 1 PI a menos",
  `você não pode ser alvo de ataques corpo a corpo, a menos que seja o único alvo possível, ${NEXT_START}`, `você não pode ser alvo de ataques à distância, a menos que seja o único alvo possível, ${NEXT_START}`,
  `você não pode ser alvo de feitiços inimigos, a menos que seja o único alvo possível, ${NEXT_START}`,
];

const pick = (l) => l[Math.floor(Math.random() * l.length)];
const choose = (list, key) => list.find((x) => x[0] === key) || pick(list);

/** Troca as marcas do texto pelas escolhas do filtro (ou sorteia). */
export function fillIdea(text, f = {}) {
  return text
    .replace("{tipo}", () => choose(IDEA_TYPES, f.type)[1].toLowerCase())
    .replace("{especie} inimigo", () => {
      const s = choose(IDEA_SPECIES, f.species)[2];
      return `${s} ${s.startsWith("uma ") ? "inimiga" : "inimigo"}`;
    })
    .replace("{condicao}", () => choose(IDEA_STATUS, f.status)[1].toLowerCase())
    .replace("{atributo}", () => choose(IDEA_ATTRS, f.attr)[1]);
}

const MARK = { type: "{tipo}", species: "{especie}", status: "{condicao}", attr: "{atributo}" };
/** Com um filtro ligado, dá preferência às frases que usam aquela escolha. */
function pool(list, f) {
  const marks = Object.keys(MARK).filter((k) => f[k] && f[k] !== "any").map((k) => MARK[k]);
  const hit = marks.length ? list.filter((x) => marks.some((m) => x.includes(m))) : [];
  return hit.length ? hit : list;
}
export const randomWhen = (f = {}) => fillIdea(pick(pool(IDEA_WHEN, f)), f);
export const randomThen = (f = {}) => fillIdea(pick(pool(IDEA_THEN, f)), f);
export const ideaText = (i) => `${i.when}, ${i.then}.`;
