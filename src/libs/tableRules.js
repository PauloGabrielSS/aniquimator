// Regras opcionais que o mestre liga para o grupo. As chaves e os padrões são os
// de server/src/rules.js. Os textos são resumos próprios, com a página impressa.
import { useGroups } from "@local-db/groups";

export const SHEET_SYSTEMS = ["quirks", "zeroPower", "camp"]; // ligadas por padrão

/** text: a regra em poucas palavras. site: o que muda no Aniquimator. */
export const TABLE_RULES = [
  {
    title: "Testes",
    items: [
      { key: "costSuccess", name: "Sucesso custoso", page: "Livro Básico, p. 45", text: "Quem falhou pode passar no teste se aceitar um preço alto, acertado com o mestre. Não vale numa falha crítica.", site: "O resultado do teste na ficha ganha um campo para propor o preço no chat da mesa." },
      { key: "invokeFail", name: "Evocar falhas", page: "Livro Básico, p. 47", text: "Uma vez por cena, no lugar de rolar, o jogador conta como um Traço ou Laço atrapalha: o teste falha e ele ganha 1 Ponto de Fabula. Não vale em testes de apoio.", site: "O card dos Pontos de Fabula ganha o botão e controla o uso por cena." },
      { key: "sharedAttr", name: "Atributo dividido", page: "Livro Básico, p. 51", text: "Nos testes sem atributos fixos, o jogador escolhe um e o mestre escolhe o outro, que pode ser o mesmo.", site: "Os testes de Estudo, Objetivo e em grupo lembram a mesa da divisão." },
    ],
  },
  {
    title: "Conflito",
    items: [
      { key: "surprise", name: "Rodada surpresa", page: "Livro Básico, p. 82", text: "O lado que armou a emboscada age uma rodada inteira antes de todos. É uma vantagem enorme.", site: "“Quem começa?” ganha a opção de surpresa. Na rodada seguinte a Iniciativa é decidida normalmente." },
      { key: "outsiders", name: "Jogadores fora do conflito", page: "Livro Básico, p. 82", text: "Quem não tem personagem em pé na cena pode, uma vez por rodada, mandar rolar de novo um dado do teste de qualquer um.", site: "Quem caiu a 0 PV ganha um botão na tela do combate, que avisa o mestre." },
      { key: "superiority", name: "Superioridade em batalha", page: "Livro Básico, p. 83", text: "Acertar Vulnerabilidades, sofrer dano a que se é Imune ou que se Absorve e tirar sucesso crítico dão 1 Ponto de Superioridade ao lado; falha crítica dá ao outro. Ganhar com o rival na frente tira 1 dele. Gaste 1 para uma ação extra, um por turno. Máximo de 5.", site: "O combate ganha o marcador, que a mesa também vê. Os pedidos dos jogadores contam sozinhos." },
      { key: "enemyInit", name: "Inimigos por Iniciativa", page: "Livro Básico, p. 63", text: "Os inimigos agem sempre do mais rápido para o mais lento.", site: "O botão Avançar chama os NPCs nessa ordem." },
    ],
  },
  {
    title: "Avanço",
    items: [
      { key: "blitz", name: "Blitz", page: "Livro Básico, p. 230", text: "Vencer todos os inimigos rápido dá EXP extra a quem participou: 5 menos o número de rodadas.", site: "O resumo da luta anota o bônus, e o Fim da sessão soma." },
      { key: "booster", name: "Um nível por sessão", page: "Livro Básico, p. 230", text: "Cada personagem sobe um nível no fim de cada sessão, além da EXP normal.", site: "O Fim da sessão soma 10 EXP a cada um que jogou." },
      { key: "embodiment", name: "Personificação", page: "Livro Básico, p. 231", text: "A mesa vota em quem melhor viveu a Identidade ou o Tema: +2 EXP. Empate dá a todos. Ninguém ganha duas vezes seguidas nem vota em si ou no mestre.", site: "O Fim da sessão tem o campo da votação e lembra quem ganhou na última." },
      { key: "mvp", name: "Destaque", page: "Livro Básico, p. 231", text: "A mesa vota no jogador mais valioso da sessão: +2 EXP, com as mesmas regras da Personificação e para outra pessoa.", site: "O Fim da sessão tem o campo da votação e lembra quem ganhou na última." },
    ],
  },
  {
    title: "Personagens",
    items: [
      { key: "startBonds", name: "Laços iniciais", page: "Livro Básico, p. 220", text: "Cada personagem começa a campanha com um Laço, de um sentimento só.", site: "O guia de criação ganha este passo." },
      { key: "buyQualities", name: "Comprar características", page: "Livro Básico, p. 267", text: "Um artesão põe ou troca a característica de uma arma, armadura ou escudo por duas vezes o aumento de custo dela (até +1000 z), em cerca de um dia.", site: "Só fica anotada nas regras da mesa: o preço é combinado com o mestre." },
      { key: "quirks", name: "Peculiaridades", page: "Atlas (Alta Fantasia, p. 114)", text: "Um detalhe marcante que muda como o personagem joga.", site: "Desligada, some das fichas que ainda não usam." },
      { key: "zeroPower", name: "Poder Zero", page: "Alta Fantasia, p. 124", text: "Uma força que desperta quando o personagem está encurralado.", site: "Desligada, some das fichas que ainda não usam." },
      { key: "camp", name: "Atividades de acampamento", page: "Fantasia Natural, p. 130", text: "Cada personagem faz algo útil nas cenas de descanso.", site: "Desligada, some das fichas que ainda não usam." },
      { key: "technospheres", name: "Tecnosferas", page: "Techno Fantasia, p. 130", text: "Esferas encaixadas no equipamento dão poderes e habilidades.", site: "Ligada, os jogadores podem usar tecnosferas na ficha. Desligada, o card fica bloqueado." },
    ],
  },
];

/** Livros que o mestre pode tirar da mesa, com a chave de cada um em `rules`. */
export const BOOK_KEYS = { high: "bookHigh", natural: "bookNatural", techno: "bookTechno", codex: "bookCodex", playtest: "bookPlaytest" };
export const bookOn = (group, book) => group?.rules?.[BOOK_KEYS[book]] !== false;
// Sistemas da ficha e os livros de onde vêm: sem nenhum deles, o sistema sai junto.
const SYSTEM_BOOKS = { quirks: ["high", "natural", "techno", "codex"], zeroPower: ["high"], camp: ["natural"], technospheres: ["techno"] };
/** O livro do sistema está fora da mesa. */
export const noBookFor = (group, key) => !!SYSTEM_BOOKS[key] && !SYSTEM_BOOKS[key].some((b) => bookOn(group, b));

const isDefaultOn = (key) => SHEET_SYSTEMS.includes(key);
/** Valor em vigor num grupo. Sem resposta da API nova, vale o padrão. */
export const ruleOn = (group, key) => !!group && !noBookFor(group, key) && (group.rules?.[key] ?? isDefaultOn(key));

/**
 * Regras que valem para uma ficha: as de todos os grupos dela. Ligada em um, vale.
 * `tables` são os grupos; sem grupo (ou sem conta), `on` devolve o padrão,
 * e as tecnosferas ficam livres: não há mestre para liberar.
 */
export function useTableRules(groupIds) {
  const { groups } = useGroups();
  const tables = (groups || []).filter((g) => (groupIds || []).includes(g.id));
  return { tables, on: (key) => (tables.length ? tables.some((g) => ruleOn(g, key)) : isDefaultOn(key) || key === "technospheres") };
}
