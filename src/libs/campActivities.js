// Atividades de acampamento (Atlas: Fantasia Natural, p. 130-133). Resumos próprios.
// target: "self" (você), "ally" (um aliado), "any" (você ou um aliado).
const ONCE = "Uma vez antes do próximo descanso";

export const CAMP_ACTIVITIES = [
  { key: "combat", name: "Aulas de Combate", target: "ally", text: `${ONCE}, some +4 a um teste de Precisão, ou de Magia de feitiço ofensivo, depois de rolar.` },
  { key: "magic", name: "Aulas de Magia", target: "ally", ask: "Feitiço ensinado", text: `${ONCE}, pode lançar um feitiço que quem ensinou conhece (paga os PM e faz o teste).` },
  { key: "map", name: "Cartografia", target: "self", text: `${ONCE}, role de novo o dado de Viagem do grupo e fique com o novo resultado.` },
  { key: "harvest", name: "Colheita", target: "any", note: "O alvo precisa ser Gourmet.", lasting: false,
    rolls: [[1, "Socorro! No fim do descanso, o grupo enfrenta um conflito fácil."], [2, "O alvo recebe 2 ingredientes de sabores aleatórios."], [5, "O alvo recebe 3 ingredientes de sabores aleatórios."], [6, "O alvo recebe 3 ingredientes de sabores à escolha dele."]], text: "Busca ingredientes: role 1d6." },
  { key: "owl", name: "Corujão", target: "self", lasting: false, text: "Gera 3 pontos de progresso para um único projeto." },
  { key: "daydream", name: "Devaneio", target: "self", text: `${ONCE}, reduza à metade uma perda de PV.` },
  { key: "exercise", name: "Exercícios", target: "self", text: `${ONCE}, ignore todas as condições que sofreria de uma mesma fonte.` },
  { key: "explore", name: "Exploração", target: "any", lasting: false,
    rolls: [[1, "Ai! Você recupera só metade dos PV e PM neste descanso."], [2, "O alvo recupera 2 PI.", { ip: 2 }], [5, "O alvo recupera 3 PI.", { ip: 3 }], [6, "O alvo recupera 3 PI e você acha zênites iguais a 50 × seu nível.", { ip: 3, zenit: true }]], text: "Procura itens úteis: role 1d6." },
  { key: "forge", name: "Forja de Acampamento", target: "self", lasting: false, text: "Escolha: conserte um item do grupo; crie uma arma, armadura ou escudo básico sem pagar; ou desmonte um equipamento do grupo e obtenha material do mesmo valor." },
  { key: "massage", name: "Massagem", target: "ally", text: `${ONCE}, pague metade de um custo em PM (não vale para rituais).` },
  { key: "message", name: "Mensagem Motivacional", target: "ally", text: `${ONCE}, dobre uma recuperação de PM.` },
  { key: "plan", name: "Planejamento", target: "ally", text: `${ONCE}, some +4 a um teste em que foi líder do grupo ou a um teste para examinar algo ou alguém.` },
  { key: "double", name: "Porção Dupla", target: "ally", text: `${ONCE}, dobre uma recuperação de PV.` },
  { key: "sleep", name: "Sono Profundo", target: "self", text: `${ONCE}, faça uma ação adicional no seu turno em conflito: Equipamento, Impedimento ou Inventário.` },
  { key: "training", name: "Treinamento Marcial", target: "self", text: `${ONCE}, um ataque seu ganha multi (2) ou aumenta o multi que já tem em 1.` },
];
export const CAMP_TARGET = { self: "Você", ally: "Um aliado", any: "Você ou um aliado" };
export const campRoll = (a, d) => a.rolls.find(([max]) => d <= max);
/** Irmãozão dá uma atividade a mais. */
export const isBigBrother = (player) => /^irm[aã]oz[aã]o$/i.test(String(player?.quirk?.name || "").trim());
export const campLimit = (player) => (isBigBrother(player) ? 3 : 2);
