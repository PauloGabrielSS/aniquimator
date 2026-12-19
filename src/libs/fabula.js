// Pontos de Fabula (Livro Básico, p. 96–98) e a EXP do fim da sessão (p. 226).
// `fabulaLog` guarda a hora de cada ponto gasto: é com ela que o mestre soma a
// EXP da sessão, e ela zera no momento "Fim da sessão".

const MAX_LOG = 80;
const now = () => Date.now();

export const fabulaPoints = (p) => Number(p?.info?.fabulapoints) || 0;
export const withFabula = (p, v) => ({ ...p, info: { ...p.info, fabulapoints: Math.max(0, Math.min(9999, Math.trunc(Number(v)) || 0)) } });

/** Gasta pontos, contando para a EXP da mesa. Sem pontos suficientes, não muda nada. */
export function spendFabula(p, n = 1) {
  if (fabulaPoints(p) < n) return p;
  return { ...withFabula(p, fabulaPoints(p) - n), fabulaLog: [...(p.fabulaLog || []), ...Array(n).fill(now())].slice(-MAX_LOG) };
}
export const gainFabula = (p, n = 1) => withFabula(p, fabulaPoints(p) + n);

/** Corrige quantos foram gastos na sessão, sem mexer nos pontos que a pessoa tem. */
export function setSpent(p, n) {
  const log = p.fabulaLog || [];
  return { ...p, fabulaLog: n < log.length ? log.slice(0, Math.max(0, n)) : [...log, ...Array(n - log.length).fill(now())].slice(-MAX_LOG) };
}

/** Quantas horas da lista são desta sessão. Ficha fechada há tempos ainda traz as antigas. */
export const spentSince = (log, since = 0) => (Array.isArray(log) ? log.filter((t) => t > since).length : 0);

/** EXP de cada personagem: base + Pontos de Ultima gastos + Fabula do grupo ÷ personagens. */
export function sessionExp({ base = 5, ultima = 0, fabula = 0, players = 1 }) {
  return base + ultima + (players > 0 ? Math.floor(fabula / players) : 0);
}

export const SPEND = [
  { key: "story", title: "Mudar a história", cost: 1, page: 98, text: "Afirme um fato novo sobre o mundo ou mude um detalhe a seu favor. Não vale negar o que já foi dito nem mexer em regras, como dar uma Vulnerabilidade ao inimigo." },
  { key: "trait", title: "Evocar Traço", cost: 1, page: 46, text: "Depois de um teste, use a Identidade, o Tema ou a Origem para rolar de novo um ou os dois dados. Não dá numa falha crítica." },
  { key: "bond", title: "Evocar Laço", cost: 1, page: 47, text: "Some ao teste a força de um Laço ligado à situação." },
  { key: "power", title: "Usar um poder", cost: 1, page: 97, text: "Alguns poderes pedem Pontos de Fabula. O custo está no texto do poder." },
];
export const GAIN = [
  { key: "start", title: "Começou a sessão sem nenhum", n: 1 },
  { key: "fumble", title: "Tirou uma falha crítica", n: 1 },
  { key: "villain", title: "Um vilão entrou em cena", n: 1 },
  { key: "surrender", title: "Caiu a 0 PV e se rendeu", n: 2 },
  { key: "fail", title: "Evocou Traço ou Laço para falhar", n: 1, opt: true },
];

// Ideias próprias para "Mudar a história". {origin}, {theme} e {identity} saem da ficha.
const IDEAS = [
  ["Aliado", "Alguém daqui me deve um favor antigo."],
  ["Aliado", "Conheço uma pessoa de {origin} que mora por perto."],
  ["Aliado", "O guarda do portão serviu comigo e finge que não viu nada."],
  ["Aliado", "Uma criança das ruas nos segue e sabe todos os atalhos."],
  ["Lugar", "Há uma passagem esquecida atrás desta parede."],
  ["Lugar", "Ali perto existe um abrigo que só viajantes conhecem."],
  ["Lugar", "Esta construção segue o mesmo estilo das de {origin}: sei onde fica a saída."],
  ["Lugar", "O rio passa por baixo daqui; dá para ouvir a água."],
  ["Objeto", "Eu trouxe exatamente a ferramenta que falta."],
  ["Objeto", "Esse símbolo já apareceu num livro que li: sei o que ele quer dizer."],
  ["Objeto", "Entre as coisas do inimigo há uma carta com outro selo."],
  ["Reviravolta", "O inimigo hesita: ele reconhece a marca que eu carrego."],
  ["Reviravolta", "Os capangas não foram pagos e estão prontos para ir embora."],
  ["Reviravolta", "O barulho lá fora é a festa da cidade, e ela nos esconde."],
  ["Reviravolta", "Há uma segunda facção aqui, e ela odeia o mesmo vilão que nós."],
  ["Passado", "Já estive aqui antes, quando era outra pessoa."],
  ["Passado", "Ser {identity} me ensinou como gente assim pensa."],
  ["Passado", "Minha {theme} vem de algo que aconteceu neste lugar."],
  ["Mundo", "Pela tradição local, ninguém pode negar abrigo a quem pede no pôr do sol."],
  ["Mundo", "Hoje é a única noite do ano em que as ruínas brilham."],
  ["Mundo", "O povo daqui acredita que ferir um mensageiro traz azar."],
];

/** Ideias prontas para a ficha: as que citam um Traço vazio ficam de fora. */
export function storyIdeas(player, t = (x) => x) {
  const info = player?.info || {};
  const val = { origin: info.origin, theme: info.theme && t(info.theme), identity: info.identity };
  return IDEAS.filter(([, s]) => !/\{(\w+)\}/.test(s) || val[s.match(/\{(\w+)\}/)[1]]?.trim()).map(([kind, s]) => ({
    kind,
    text: s.replace(/\{(\w+)\}/g, (_, k) => {
      const v = val[k].trim();
      return k === "origin" ? v : v.charAt(0).toLowerCase() + v.slice(1);
    }),
  }));
}
