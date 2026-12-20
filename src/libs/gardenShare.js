// Efeitos das magissementes para quem está na mesa (Atlas: Fantasia Natural, p. 139–141).
// Lê o texto do efeito, então vale também para magissementes próprias.

export const GARDEN = "Jardim: "; // começo do título dos efeitos enviados
export const WHILE = "Enquanto estiver no jardim, até o fim da cena"; // "cena": a API tira sozinha (endsAt)
const NOW = "Instantâneo";
const NEXT = "Até o fim do próximo turno";

const clean = (s) => String(s || "").replace(/\*\*/g, "").trim();

/** Troca 【15 + seu Nível de Habilidade em Cloromancia】 pelo número, com o aumento do nível 30. */
function withNumbers(text, skill, level) {
  const extra = level >= 30 ? (/recuper/i.test(text) ? 10 : /dano/i.test(text) ? 5 : 0) : 0;
  return text.replace(/【\s*(\d+)\s*\+\s*seu N[íi]vel de (?:Habilidade|Per[íi]cia) em Cloromancia\s*】/gi, (_, n) => String(Number(n) + skill + extra));
}

// Os textos do livro falam com o Floralista; quem recebe lê o que vale para si. Sem par, vai o original.
const FOR_TARGET = [
  [/são resistentes a danos? de (.+?)\.?$/i, (m) => `Você é resistente a dano de ${m[1]}.`],
  [/ tratam (.+)$/i, (m) => `Você trata ${m[1]}`],
  [/se recuperam de (.+?)\.?$/i, (m) => `Você se recupera de ${m[1].replace(/dos\b/g, "do").replace(/enfurecido/, "furioso")}.`],
  [/recuperam uma quantidade de Pontos de (Mana|Vida) igual a (\d+)/i, (m) => `Você recupera ${m[2]} Pontos de ${m[1]}.`],
  [/recuperam? (\d+) Pontos? de Inventário/i, (m) => `Você recupera ${m[1]} ${m[1] === "1" ? "Ponto" : "Pontos"} de Inventário.`],
  [/dano (físico|de [a-zà-ú]+) igual a (\d+) a cada inimigo.+sofrendo de ([a-z]+)/i, (m) => `Se estiver ${m[3]}, sofre ${m[2]} de dano ${m[1]}.`],
  [/(?:sofre|ficam) (abalado|lento|atordoado|fraco)s?\.?$/i, (m) => `Fica ${m[1]}.`],
  [/deve incluir você entre os alvos/i, () => "Até o fim do próximo turno do Floralista, todo ataque ou feitiço ofensivo (⚡) deste inimigo deve incluir o Floralista entre os alvos, se possível."],
];
function forTarget(text) {
  for (const [re, to] of FOR_TARGET) {
    const m = re.exec(text);
    if (m) return to(m);
  }
  return text;
}

/**
 * O que dá para enviar de um efeito:
 * who: "self" (só o Floralista), "allies", "enemies" ou "any" (texto próprio que não diz);
 * one: um alvo só; when: "while" (dura no jardim), "now" ou "leave" (quando ela sai);
 * options: [{ label, text }], mais de uma quando há um tipo de dano a escolher.
 */
export function gardenEffect(raw, { skill = 0, level = 0, custom = false } = {}) {
  const text = withNumbers(clean(raw), skill, level);
  if (!text) return null;
  const enemies = /inimig/i.test(text) && !/o mestre revela/i.test(text);
  const allies = !enemies && /aliad|personage(m|ns) jogador/i.test(text);
  const pick = /escolha ([a-zà-ú]+) ou ([a-zà-ú]+)\. at[ée] que/i.exec(text);
  const when = /^quando esta magissemente deixar/i.test(text) ? "leave" : pick || !/^no (final|fim) do seu turno/i.test(text) ? "while" : "now";
  return {
    who: enemies ? "enemies" : allies ? "allies" : custom ? "any" : "self",
    one: /escolh\w+ um inimigo|voc[êe] mesmo ou outro/i.test(text),
    when,
    duration: { while: WHILE, now: NOW, leave: NEXT }[when],
    options: pick
      ? [pick[1], pick[2]].map((type) => ({ label: type[0].toUpperCase() + type.slice(1), text: `Todo dano que você causa se torna de ${type}. O tipo não pode mudar, e o dano ignora Resistências.` }))
      : [{ label: "", text: (custom ? text : forTarget(text)).slice(0, 780) }],
  };
}
