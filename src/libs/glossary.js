// Glossário de regras de Fabula Ultima: resumos próprios, nunca cópia do livro.
// `page` só quando a página já foi conferida (as mesmas usadas no resto do site);
// sem ela, aparece só o livro. `match` são as formas que o texto da ficha usa.

const CORE = "Livro Básico";

export const GLOSSARY = [
  { key: "crisis", term: "Crise", match: ["em crise", "crise"], text: "Com os PV na metade do máximo ou menos, o personagem está em Crise. Alguns poderes e efeitos só valem (ou ficam mais fortes) nesse estado.", book: CORE },
  { key: "slow", term: "Lento", match: ["lento", "lenta"], text: "Condição: Destreza fica um passo menor (d8 vira d6, nunca abaixo de d6).", book: CORE },
  { key: "dazed", term: "Atordoado", match: ["atordoado", "atordoada"], text: "Condição: Astúcia fica um passo menor.", book: CORE },
  { key: "weak", term: "Fraco", match: ["fraco", "fraca"], text: "Condição: Vigor fica um passo menor.", book: CORE },
  { key: "shaken", term: "Abalado", match: ["abalado", "abalada"], text: "Condição: Vontade fica um passo menor.", book: CORE },
  { key: "enraged", term: "Furioso", match: ["furioso", "furiosa", "enfurecido", "enfurecida"], text: "Condição: Destreza e Astúcia ficam um passo menores.", book: CORE },
  { key: "poisoned", term: "Envenenado", match: ["envenenado", "envenenada"], text: "Condição: Vigor e Vontade ficam um passo menores.", book: CORE },
  { key: "conditions", term: "Condições", match: ["condições", "condição"], text: "Estados que diminuem os dados de atributo (Lento, Atordoado, Fraco, Abalado, Furioso, Envenenado). Saem com descanso, poções, feitiços ou no fim da cena, conforme a regra que as causou.", book: CORE },
  { key: "precision", term: "Precisão", match: ["teste de precisão", "precisão"], text: "Teste para acertar um ataque: rola os dois atributos da arma e soma os bônus. Acerta se igualar ou passar a Defesa do alvo.", book: CORE },
  { key: "magic", term: "Teste de Magia", match: ["teste de magia"], text: "Teste para acertar um feitiço ofensivo: rola os dois atributos do feitiço e soma os bônus. Acerta se igualar ou passar a Defesa Mágica do alvo.", book: CORE },
  { key: "def", term: "Defesa", match: ["defesa"], text: "O número que ataques precisam igualar ou passar. Vem da Destreza ou da armadura, mais escudos e bônus.", book: CORE },
  { key: "mdef", term: "Defesa Mágica", match: ["defesa mágica"], text: "O número que feitiços ofensivos precisam igualar ou passar. Vem da Astúcia, mais equipamento e bônus.", book: CORE },
  { key: "init", term: "Iniciativa", match: ["iniciativa"], text: "Decide quem age primeiro no conflito. O líder do grupo rola o teste; com sucesso, os personagens começam. Depois, os lados se alternam.", book: CORE, page: "60–62" },
  { key: "hr", term: "Maior Dado (MD)", match: ["maior dado", "md"], text: "O maior dos dois dados de um teste. O dano de um ataque ou feitiço costuma ser o MD mais um valor fixo.", book: CORE },
  { key: "crit", term: "Sucesso crítico", match: ["sucesso crítico", "crítico"], text: "Os dois dados iguais, com 6 ou mais: o teste dá certo de qualquer jeito, e o personagem ganha uma oportunidade.", book: CORE },
  { key: "fumble", term: "Falha crítica", match: ["falha crítica"], text: "Os dois dados com 1: o teste falha de qualquer jeito, e o mestre cria uma complicação. Quem falhou ganha 1 Ponto de Fabula.", book: CORE },
  { key: "opportunity", term: "Oportunidade", match: ["oportunidade"], text: "Vantagem extra que vem de um sucesso crítico (ou de alguns poderes): revelar algo, ganhar terreno, criar um efeito a favor.", book: CORE },
  { key: "fabula", term: "Pontos de Fabula", match: ["pontos de fabula", "ponto de fabula"], text: "Gastos para Evocar Traços, Evocar Laços, mudar a história ou usar alguns poderes. Começam em 3 a cada sessão.", book: CORE, page: "96–98" },
  { key: "invokeTrait", term: "Evocar Traço", match: ["evocar traço", "evocar um traço"], text: "Gaste 1 Ponto de Fabula depois de um teste para rolar de novo um ou os dois dados, usando a Identidade, o Tema ou a Origem.", book: CORE, page: "46" },
  { key: "invokeBond", term: "Evocar Laço", match: ["evocar laço", "evocar um laço"], text: "Gaste 1 Ponto de Fabula para somar ao teste a força de um Laço ligado à situação.", book: CORE, page: "47" },
  { key: "bond", term: "Laço", match: ["laços", "laço"], text: "Sentimento forte por alguém ou algo (até três: admiração ou inferioridade, lealdade ou desconfiança, afeição ou ódio). A força é quantos sentimentos ele tem.", book: CORE, page: "47" },
  { key: "ultima", term: "Pontos Ultima", match: ["pontos ultima", "ponto ultima"], text: "Os Pontos de Fabula dos vilões: usados, por exemplo, para escapar de uma derrota ou se recuperar.", book: CORE },
  { key: "ip", term: "Pontos de Inventário (PI)", match: ["pontos de inventário", "pi"], text: "Gastos para usar itens como poções e elixires durante a aventura. Voltam quando o grupo consegue se reabastecer.", book: CORE },
  { key: "vu", term: "Vulnerável", match: ["vulnerável", "vulnerabilidade"], text: "Afinidade: sofre o dobro do dano daquele tipo.", book: CORE },
  { key: "rs", term: "Resistente", match: ["resistente", "resistência"], text: "Afinidade: sofre metade do dano daquele tipo.", book: CORE },
  { key: "im", term: "Imune", match: ["imune", "imunidade"], text: "Afinidade: não sofre dano daquele tipo.", book: CORE },
  { key: "ab", term: "Absorve", match: ["absorve", "absorção"], text: "Afinidade: recupera PV em vez de sofrer dano daquele tipo.", book: CORE },
  { key: "sl", term: "Nível de Habilidade (NH)", match: ["nível de habilidade", "nh"], text: "Quantas vezes o personagem aprendeu aquela habilidade de classe: cada nível de classe dá um nível a uma habilidade, até o máximo dela (NH 2/3 = nível 2 de 3). Muitas habilidades crescem com ele: onde o texto diz NH × 5, faça a conta com o seu NH.", book: CORE },
  { key: "scene", term: "Cena", match: ["cena"], text: "Um trecho contínuo da história num lugar e momento. Muitos efeitos duram até o fim da cena.", book: CORE },
];

const byKey = Object.fromEntries(GLOSSARY.map((g) => [g.key, g]));
export const glossaryEntry = (key) => byKey[key] || null;
export const sourceOf = (g) => (g.page ? `${g.book}, p. ${g.page}` : g.book);

// As formas mais longas primeiro ("defesa mágica" antes de "defesa").
const FORMS = GLOSSARY.flatMap((g) => g.match.map((m) => [m, g.key])).sort((a, b) => b[0].length - a[0].length);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Palavra inteira, sem depender de \b (que não entende acentos).
const RE = new RegExp(`(^|[^\\p{L}\\p{N}])(${FORMS.map(([m]) => esc(m)).join("|")})(?=$|[^\\p{L}\\p{N}])`, "giu");
const keyOf = Object.fromEntries(FORMS.map(([m, k]) => [m, k]));
// Siglas curtas só valem em maiúsculas (PI, MD), para não marcar "pi" ou "md" no meio de frases.
const UPPER_ONLY = new Set(["pi", "md"]);

/**
 * Divide um texto em pedaços: strings e { key, text } para os termos achados.
 * `seen` evita marcar o mesmo termo mais de uma vez no mesmo bloco.
 */
export function splitTerms(text, seen = new Set()) {
  if (typeof text !== "string" || !text) return [text];
  const out = [];
  let last = 0;
  for (const m of text.matchAll(RE)) {
    const word = m[2];
    const lower = word.toLowerCase();
    const key = keyOf[lower];
    if (!key || seen.has(key) || (UPPER_ONLY.has(lower) && word !== word.toUpperCase())) continue;
    seen.add(key);
    const start = m.index + m[1].length;
    if (start > last) out.push(text.slice(last, start));
    out.push({ key, text: word });
    last = start + word.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
