// Contadores especiais que alguns personagens acumulam além de PV, PM e PI
// (ex.: Pontos de Comércio do mercador). Levantados nos livros da edição
// brasileira; os textos são resumos, não cópia.
//
// Cada contador aparece sozinho na ficha quando o personagem tem a fonte
// (poder de classe, poder heroico ou peculiaridade). Também dá para
// adicioná-lo à mão ou criar contadores próprios.
//
// Dados na ficha:
//   player.counters        { [key]: valor atual }
//   player.counterKeys     [keys] adicionados à mão
//   player.customCounters  [{ id, name, max }] criados pelo jogador

const norm = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase();

export const classResources = [
  {
    key: "trade",
    name: "Pontos de Comércio",
    short: "Comércio",
    source: { type: "skill", className: "Merchant", skill: "WindsOfTrade" },
    sourceLabel: "Mercador — Ventos do Comércio",
    max: (np) => np + 3,
    maxLabel: "NP + 3",
    book: "Atlas: Fantasia Natural, p. 159",
    hint: "Ganha NP + 1 ao descansar onde há comércio. Gasto por Estoque Pessoal, Já Ouvi Falar e Ventos do Comércio.",
  },
  {
    key: "grave",
    name: "Pontos de Túmulo",
    short: "Túmulo",
    source: { type: "skill", className: "Necromancer", skill: "Beyond The Realms Of Death" },
    sourceLabel: "Necromante — Além do Reino da Morte",
    max: (np) => np + 1,
    maxLabel: "NP + 1",
    book: "Codex Extra, p. 61",
    hint: "Ganha 1 quando outra criatura em crise (não morta-viva) perde PV. Todos se perdem ao cair a 0 PV.",
  },
  {
    key: "soul",
    name: "Pontos de Alma",
    short: "Alma",
    source: { type: "skill", className: "Soulforger", skill: "Collect Souls" },
    sourceLabel: "Forjador de Almas — Coletar Almas",
    max: (np) => np + 1,
    maxLabel: "NP + 1",
    book: "Codex Extra, p. 53",
    hint: "Coletados de inimigos derrotados; substituem PM em vários poderes de forjador.",
  },
  {
    key: "impetus",
    name: "Pontos de Ímpeto",
    short: "Ímpeto",
    source: { type: "heroic", name: "Enxame Rodopiante" },
    sourceLabel: "Poder heroico Enxame Rodopiante",
    max: () => 5,
    book: "Atlas: Alta Fantasia, p. 155",
    hint: "+1 por ataque com arma de arremesso; somam ao dano. Zera no fim da cena.",
    resetOnScene: true,
  },
  {
    key: "courage",
    name: "Pontos de Coragem",
    short: "Coragem",
    source: { type: "heroic", name: "Maré Crescente" },
    sourceLabel: "Poder heroico Maré Crescente",
    max: () => 5,
    book: "Atlas: Alta Fantasia, p. 158",
    hint: "+1 por ataque com arma de luta; dano extra de 2 + pontos. Com 5, gaste todos e recupere 10 PV e PM.",
    resetOnScene: true,
  },
  {
    key: "nebulization",
    name: "Pontos de Nebulização",
    short: "Nebulização",
    source: { type: "heroic", name: "Nebulização" },
    sourceLabel: "Poder heroico Nebulização",
    max: () => 5,
    book: "Atlas: Techno Fantasia, p. 174",
    hint: "+1 por poção criada (+2 via alquimia). Aumentam dano e cura das poções. Zera no fim da cena.",
    resetOnScene: true,
  },
  {
    key: "yin",
    name: "Pontos de Yin",
    short: "Yin",
    source: { type: "heroic", name: "Fluxo de Yin e Yang" },
    sourceLabel: "Poder heroico Fluxo de Yin e Yang",
    max: () => null,
    book: "Codex Extra, p. 19",
    hint: "Dano físico, gelo, terra ou trevas. Com 3+ pontos (ao menos 1 de cada), gaste tudo no fim do turno.",
    resetOnScene: true,
  },
  {
    key: "yang",
    name: "Pontos de Yang",
    short: "Yang",
    source: { type: "heroic", name: "Fluxo de Yin e Yang" },
    sourceLabel: "Poder heroico Fluxo de Yin e Yang",
    max: () => null,
    book: "Codex Extra, p. 19",
    hint: "Dano de ar, fogo, luz ou raio. Com 3+ pontos (ao menos 1 de cada), gaste tudo no fim do turno.",
    resetOnScene: true,
  },
  {
    key: "instability",
    name: "Pontos de Instabilidade",
    short: "Instabilidade",
    source: { type: "quirk", name: "Experimento Fugitivo" },
    sourceLabel: "Peculiaridade Experimento Fugitivo",
    max: () => 10,
    book: "Atlas: Techno Fantasia, p. 123",
    hint: "Acumule 1d8 para ignorar um custo de até 100. Com 10 ou mais, você cai a 0 PV e se rende. Perde 1d6 por sessão.",
  },
  {
    key: "subversion",
    name: "Pontos de Subversão",
    short: "Subversão",
    source: { type: "quirk", name: "Oficial Arrependido" },
    sourceLabel: "Peculiaridade Oficial Arrependido",
    max: () => null,
    book: "Atlas: Techno Fantasia, p. 126",
    hint: "+1 por sessão em que atrapalhou a organização. Um ponto substitui qualquer gasto de Pontos de Fabula.",
  },
  {
    key: "exhaustion",
    name: "Pontos de Exaustão",
    short: "Exaustão",
    source: { type: "quirk", name: "Herdeiro Relutante" },
    sourceLabel: "Peculiaridade Herdeiro Relutante (guarda-costas)",
    max: () => 10,
    book: "Atlas: Fantasia Natural, p. 125",
    hint: "Os guarda-costas sofrem 1d6 a cada ajuda; com 10 ou mais não ajudam. Recuperam 1d6 por sessão.",
  },
  {
    key: "delinquency",
    name: "Pontos de Delinquência",
    short: "Delinquência",
    source: { type: "quirk", name: "Delinquente Infernal" },
    sourceLabel: "Peculiaridade Delinquente Infernal",
    max: () => null,
    book: "Codex Extra, p. 29",
    hint: "+1d6 ao fazer o bem num descanso; somam a dano contra vilões e a curas. Um momento egoísta troca todos por 1 Ponto de Fabula.",
  },
  {
    key: "trust",
    name: "Pontos de Confiança",
    short: "Confiança",
    source: { type: "quirk", name: "Servo (In?)Fiel" },
    sourceLabel: "Peculiaridade Servo (In?)Fiel",
    max: () => 20,
    book: "Codex Extra, p. 32",
    hint: "+1 quando o suserano aceita sua ajuda e na rolagem de fim de sessão. Com 20, escolha um desfecho.",
  },
  {
    key: "distrust",
    name: "Pontos de Desconfiança",
    short: "Desconfiança",
    source: { type: "quirk", name: "Teimoso Cético" },
    sourceLabel: "Peculiaridade Teimoso Cético",
    max: () => 20,
    book: "Codex Extra, p. 33",
    hint: "+1 quando um efeito funciona em você e na rolagem de fim de sessão. Com 20, você lembra de algo.",
  },
];

const byKey = Object.fromEntries(classResources.map((r) => [r.key, r]));
export const getClassResource = (key) => byKey[key];

function skillLevel(player, className, skill) {
  const cls = (player?.classes || []).find((c) => c.name === className);
  const s = cls?.skills?.find((k) => norm(k.skillName) === norm(skill));
  return s ? Number(s.currentLvl) || 0 : 0;
}

/** Nível do contador vindo da ficha (0 = o personagem não tem a fonte). */
function sourceLevel(player, r) {
  const src = r.source;
  if (src.type === "skill") return skillLevel(player, src.className, src.skill);
  if (src.type === "heroic") {
    return (player?.classes || []).some((c) => norm(c.heroic?.name) === norm(src.name)) ? 1 : 0;
  }
  if (src.type === "quirk") return norm(player?.quirk?.name) === norm(src.name) ? 1 : 0;
  return 0;
}

/**
 * Contadores que a ficha deve mostrar: os detectados automaticamente, os
 * adicionados à mão e os criados pelo jogador.
 * Retorna [{ key, name, max, current, auto, custom, resource }].
 */
export function playerCounters(player) {
  const values = player?.counters || {};
  const manual = new Set(player?.counterKeys || []);
  const out = [];
  for (const r of classResources) {
    const lvl = sourceLevel(player, r);
    if (!lvl && !manual.has(r.key)) continue;
    const max = r.max(Math.max(lvl, 1));
    out.push({
      key: r.key,
      name: r.name,
      max,
      current: clampCounter(values[r.key], max),
      auto: lvl > 0,
      custom: false,
      resource: r,
    });
  }
  for (const c of player?.customCounters || []) {
    const max = c.max === "" || c.max == null ? null : Number(c.max);
    out.push({
      key: c.id,
      name: c.name,
      max: Number.isFinite(max) ? max : null,
      current: clampCounter(values[c.id], Number.isFinite(max) ? max : null),
      auto: false,
      custom: true,
      resource: null,
    });
  }
  return out;
}

/** Limita um valor de contador entre 0 e o máximo (sem máximo: até 999). */
export const clampCounter = (value, max) =>
  Math.max(0, Math.min(Number.isFinite(max) && max !== null ? max : 999, Math.round(Number(value) || 0)));
