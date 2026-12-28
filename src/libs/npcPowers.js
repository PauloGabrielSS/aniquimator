// Poderes de NPC do Livro Básico (p. 306 a 309) que entram como regra especial pronta.
// Textos são resumos próprios; `once`: só pode ser pego uma vez.
import { Feather, Flag, HeartCrack, Undo2 } from "lucide-react";

export const NPC_POWERS = {
  flying: {
    name: "Voo", icon: Feather, tone: "text-sky-600 dark:text-sky-400", once: true, page: 307,
    hint: "Fora do alcance de ataques corpo a corpo",
    effect: "Enquanto voa, só pode ser atingido por ataques corpo a corpo de quem também voa. Dano de um tipo a que é vulnerável o derruba até o fim da rodada, e uma oportunidade também pode derrubá-lo. Em Crise, não consegue voar.",
    ideas: [],
  },
  final: {
    name: "Ato final", icon: Flag, tone: "text-rose-600 dark:text-rose-400", once: true, page: 307,
    hint: "Algo acontece quando ele chega a 0 PV",
    effect: "Ao chegar a 0 PV, ",
    ideas: ["Ao chegar a 0 PV, explode: cada criatura em cena sofre dano leve de fogo.", "Ao chegar a 0 PV, faz um último ataque grátis.", "Ao chegar a 0 PV, cada aliado dele recupera 20 PM."],
  },
  crisis: {
    name: "Efeito de crise", icon: HeartCrack, tone: "text-orange-600 dark:text-orange-400", page: 306,
    hint: "Fica mais perigoso quando está em Crise",
    effect: "Enquanto está em Crise, ",
    ideas: ["Enquanto está em Crise, o dano dele ignora resistências.", "Enquanto está em Crise, um dos ataques dele ganha multi (2).", "Enquanto está em Crise, é resistente a dano físico e vulnerável a luz."],
  },
  reaction: {
    name: "Reação", icon: Undo2, tone: "text-violet-600 dark:text-violet-400", page: 308,
    hint: "Responde a algo que acontece com ele",
    effect: "Quando ",
    ideas: ["Quando um ataque corpo a corpo erra este NPC, ele faz um ataque grátis contra quem errou.", "Quando um feitiço ofensivo o atinge, quem lançou sofre dano leve.", "Quando sofre dano, recupera 10 PM."],
  },
};
/** O modelo de uma regra (`power`), ou null para as escritas à mão. */
export const powerOf = (it) => NPC_POWERS[it?.power] || null;
export const newPower = (id) => ({ name: NPC_POWERS[id].name, effect: NPC_POWERS[id].effect, spCost: 1, power: id });
