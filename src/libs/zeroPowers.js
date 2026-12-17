// Poderes Zero (Atlas: Alta Fantasia, p. 124-131). Resumos próprios.
import { DAMAGE_TYPES } from "./damageTypes";

export const ZERO_SECTIONS = 6;

export const ZERO_TRIGGERS = [
  { key: "love", name: "Amor", fill: 1, text: "Quando o PJ que você ama perder PV (não por conta própria) ou se render, e você puder vê-lo. Se ele se sacrificar diante de você, o relógio enche; no fim da cena, troque de estopim.", note: true },
  { key: "compassion", name: "Compaixão", fill: 1, text: "Quando você restaurar PV e/ou PM de um ou mais aliados." },
  { key: "challenge", name: "Desafio", fill: 1, text: "No início do seu turno em conflito, com um vilão ou inimigo campeão na cena." },
  { key: "strategy", name: "Estratégia", fill: 1, text: "No fim do seu turno em conflito, se os inimigos na cena somarem duas ou mais condições diferentes." },
  { key: "sequence", name: "Sequência", fill: 2, text: "Quando você vir um aliado usar o efeito zero dele." },
  { key: "synergy", name: "Sinergia", fill: 1, varies: true, text: "Quando você causar dano: 1 seção por criatura Vulnerável ao tipo causado." },
  { key: "revenge", name: "Vingança", fill: 3, text: "Quando você entrar em crise pela primeira vez na cena." },
];

const half = (lvl) => Math.floor((Number(lvl) || 0) / 2);

export const ZERO_EFFECTS = [
  { key: "gamble", name: "Aposta Zero", duration: "", roll: true, text: () => "Escolha par ou ímpar e role 3d6. Conte quantos dados acertaram e use esse efeito ou o anterior. Se os três saírem iguais, faça também uma ação adicional." },
  { key: "cost", name: "Custo Zero", duration: "Cena", text: () => "Até o fim da cena, seus custos em PI caem à metade. Você também pode fazer a ação Inventário na hora, sem usar uma ação." },
  { key: "elements", name: "Elementos Zero", duration: "Cena", types: 2, text: (p) => `Até o fim da cena (ou até você encerrar), todo dano que você causa vira de ${typeNames(p?.types, 2) || "um dos dois tipos escolhidos"}, ignora Absorção, Imunidades e Resistências e aumenta em +5. Faça também uma ação adicional neste turno.` },
  { key: "shield", name: "Escudo Zero", duration: "Até o início do seu próximo turno", text: () => "Até o início do seu próximo turno, você e cada aliado na cena sofrem metade do dano (antes das Afinidades)." },
  { key: "barrage", name: "Enxurrada Zero", duration: "", text: () => "Faça um ataque livre com cada arma equipada. Com uma só arma: +20 de dano. Com mais de uma: +5 na Precisão de cada ataque." },
  { key: "scourge", name: "Flagelo Zero", duration: "", types: 1, conditions: 2, text: (p, lvl) => `Cada criatura que você escolher e puder ver sofre ${30 + half(lvl)} de dano de ${typeNames(p?.types, 1) || "tipo escolhido"} e fica ${(p?.conditions || []).join(" e ") || "com as duas condições escolhidas"}.` },
  { key: "limits", name: "Limites Zero", duration: "Cena", text: () => "Até o fim da cena, todos os seus atributos contam como um passo maior (máximo d12). Faça também uma ação adicional neste turno.", boost: true },
  { key: "spell", name: "Feitiço Zero", duration: "", text: () => "Lance um feitiço que você conhece, sem usar ação e com custo total 0. Ele causa +10 de dano e, se for ofensivo, tem +5 no teste de Magia." },
  { key: "objective", name: "Objetivo Zero", duration: "", text: () => "Preencha ou apague 3 seções de um relógio da cena." },
  { key: "tonic", name: "Tônico Zero", duration: "", text: (p, lvl) => `Você e os aliados que escolher e puder ver recuperam ${40 + half(lvl)} PV e se curam de todas as condições.` },
  { key: "triangle", name: "Triângulo Zero", duration: "", text: () => "Você e até dois aliados que puder ver fazem um ataque livre cada (ataque básico, se NPCs), com +5 na Precisão." },
];

export const ZERO_CONDITIONS = ["abalada", "atordoada", "fraca", "lenta"];
export const ZERO_TYPES = DAMAGE_TYPES.filter((d) => d.key !== "physical");
function typeNames(types, n) {
  const l = (types || []).slice(0, n).map((k) => DAMAGE_TYPES.find((d) => d.key === k)?.label.toLowerCase()).filter(Boolean);
  return l.length === n ? l.join(" ou ") : "";
}

/** Efeito de cada quantidade de acertos na Aposta Zero. */
export function zeroGamble(hits, total, lvl, crisis) {
  return [
    "Preencha 3 seções do seu Relógio Zero e 1 do de cada PJ que puder ver. Faça uma ação adicional.",
    `Faça um ataque livre com uma arma equipada, com +${total} de dano.`,
    `Uma criatura que você possa ver sofre ${30 + half(lvl) + total} de dano sem tipo (ignora Afinidades).`,
    `Você e os aliados que puder ver se curam de todas as condições e recuperam ${crisis + total} PV e PM.`,
  ].map((text, n) => ({ n, text })).filter((x) => x.n === hits || x.n === hits - 1).reverse();
}

const pick = (l) => l[Math.floor(Math.random() * l.length)];
const A = ["Lâmina", "Tempestade", "Muralha", "Aurora", "Juramento", "Martelo", "Eclipse", "Coro", "Espiral", "Chama", "Maré", "Veredito", "Asas", "Trovão", "Jardim"];
const B = ["do Último Amanhecer", "das Mil Estrelas", "do Dragão Adormecido", "sem Retorno", "da Lua Partida", "do Coração Valente", "da Raposa Branca", "do Abismo", "da Promessa", "do Vento Norte", "da Era Perdida", "do Sol Interior"];
export const randomZeroName = () => `${pick(A)} ${pick(B)}`;
