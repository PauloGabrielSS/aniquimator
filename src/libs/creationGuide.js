// Guia de criação de personagem (Livro Básico, p. 154–173): diz o que já está
// pronto olhando a própria ficha. `tab` é a seção da ficha onde se faz o passo.

export const PROFILES = [
  { name: "Especializado", dice: [10, 10, 6, 6] },
  { name: "Mediano", dice: [10, 8, 8, 6] },
  { name: "Pau pra toda obra", dice: [8, 8, 8, 8] },
];
const ATTRS = ["dexterity", "insight", "might", "willpower"];
const GEAR = ["weapons", "customWeapons", "armor", "shields", "accessories"];

export function profileOf(player) {
  const have = ATTRS.map((a) => Number(player.attributes?.[a]) || 0).sort((a, b) => b - a).join();
  return PROFILES.find((p) => p.dice.join() === have) || null;
}

const skillSum = (c) => (c.skills || []).reduce((n, s) => n + (Number(s.currentLvl) || 0), 0);

/** `bonds`: a mesa usa a regra opcional dos Laços iniciais. */
export function guideSteps(player, { bonds = false } = {}) {
  const info = player.info || {};
  const classes = player.classes || [];
  const levels = classes.reduce((n, c) => n + (Number(c.lvl) || 0), 0);
  const lvl = Number(player.lvl) || 5;
  const missing = classes.filter((c) => skillSum(c) < (Number(c.lvl) || 0));
  const bought = GEAR.flatMap((k) => player[k] || []).filter((x) => x && x.name !== "Unarmed Strike" && x.base?.name !== "Unarmed Strike");
  const profile = profileOf(player);
  const traits = [["identity", "Identidade"], ["theme", "Tema"], ["origin", "Origem"]].filter(([k]) => !String(info[k] || "").trim()).map(([, n]) => n);
  const listed = (l) => l.join(l.length === 2 ? " e " : ", ");
  return [
    {
      key: "traits", tab: 1, title: "Quem é", page: 155, done: !traits.length,
      text: "Escreva a Identidade (uma frase de como o personagem se vê), o Tema (o sentimento que o move) e a Origem (de onde veio).",
      tip: "Pense em frases que ajudem em testes: “Ex-contrabandista do porto” rende mais que “Aventureiro”.",
      status: traits.length ? `Falta: ${listed(traits)}` : "Traços prontos",
    },
    {
      key: "classes", tab: 3, title: "Classes", page: 160, done: levels === lvl && classes.length >= 2 && (lvl > 5 || classes.length <= 3),
      text: `Escolha duas ou três classes e divida ${lvl} níveis entre elas.`,
      tip: "Nenhuma combinação é errada. Uma classe para o que o personagem faz na luta e outra para o resto já funciona bem.",
      status: classes.length < 2 ? `${classes.length} de pelo menos 2 classes` : levels !== lvl ? `${levels} de ${lvl} ${Number(lvl) === 1 ? "nível distribuído" : "níveis distribuídos"}` : lvl <= 5 && classes.length > 3 ? "No começo são no máximo 3 classes" : `${classes.length} classes, ${levels} níveis`,
    },
    {
      key: "skills", tab: 3, title: "Poderes", page: 160, done: classes.length > 0 && !missing.length,
      text: "Cada nível numa classe dá um poder dela. Abra a classe e toque nos poderes que quiser.",
      tip: "Alguns poderes podem ser escolhidos mais de uma vez. Se a classe lança feitiços, escolha-os depois na aba Feitiços.",
      status: !classes.length ? "Escolha as classes primeiro" : missing.length ? "Há níveis sem poder escolhido" : "Um poder para cada nível",
    },
    {
      key: "attributes", tab: 2, title: "Atributos", page: 162, done: !!profile && (profile.dice[0] !== 8 || !!player.guide?.attrs),
      text: "Escolha um perfil e distribua os dados entre Destreza, Astúcia, Vigor e Vontade.",
      tip: "Vigor dá PV, Vontade dá PM. Veja quais atributos as suas armas e feitiços usam.",
      status: profile ? `${profile.name}: ${profile.dice.map((d) => `d${d}`).join(", ")}` : "Os dados não batem com nenhum perfil",
    },
    {
      key: "gear", tab: 5, title: "Equipamento", page: 164, done: bought.length > 0 && !!player.guide?.money,
      text: "Você tem 500 zênites para itens básicos. O que sobrar, mais 2d6 × 10, é o seu dinheiro inicial.",
      tip: "Itens marciais só para quem tem uma classe que permite. Lembre de equipar o que comprou.",
      status: !bought.length ? "Nenhum item ainda" : player.guide?.money ? `${bought.length} ${bought.length === 1 ? "item" : "itens"} e dinheiro inicial pronto` : "Falta o dinheiro inicial",
    },
    {
      key: "look", tab: 1, title: "Aparência", page: 154, done: !!(info.imgurl || String(info.description || "").trim()),
      text: "Dê um retrato ou uma descrição curta. Laços com os outros personagens nascem durante o jogo.",
      tip: "Três detalhes bastam: um traço do rosto, uma peça de roupa e um hábito.",
      status: info.imgurl || info.description ? "Com rosto" : "Sem retrato nem descrição",
    },
    ...(bonds ? [{
      key: "bond", tab: 1, title: "Laço inicial", page: 220, done: (info.bonds || []).some((b) => String(b.name || "").trim()),
      text: "Regra da mesa: comece com um Laço, de um sentimento só, com uma pessoa, lugar ou grupo.",
      tip: "Um Laço com outro personagem da mesa já dá assunto para a primeira cena.",
      status: (info.bonds || []).some((b) => String(b.name || "").trim()) ? "Laço pronto" : "Nenhum Laço ainda",
    }] : []),
  ];
}

const KEY = "aniq.creationGuide";
/** A pessoa quer o guia nos personagens novos? Começa ligado e fica lembrado no aparelho. */
export const guideWanted = () => {
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
};
export const rememberGuide = (on) => {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* só não lembra */
  }
};
