// O que o mestre liga e desliga no grupo. Vale para os jogadores: o mestre
// nunca é limitado, e cada um sempre vê os próprios personagens por inteiro.
export const FEATURE_DEFAULTS = {
  // o que aparece
  showLevels: true,
  showClasses: true,
  showProfile: true, // identidade, idade, altura e peso
  showVitals: false, // PV, PM e PI
  showEffects: true, // lista "Efeitos ativos na mesa"
  showPresence: true, // quem está online
  // o que pode ser feito
  tableChat: true,
  privateChat: true, // entre jogadores; com o mestre sempre pode
  applyEffects: true,
  giveItems: true,
  giveZenit: true,
  discordRolls: true,
  groupChecks: true, // chamar teste em grupo
  journal: true, // ver o diário da campanha
  journalWrite: true, // escrever no diário
  partyChest: false, // baú do grupo (o mestre liga)
  polls: false, // enquetes na mesa (o mestre liga)
  safetyTools: false, // carta X e linhas e véus (o mestre liga)
  tableRolls: false, // registro de rolagens na mesa (o mestre liga)
  npcCategories: false, // categorias dos NPCs da mesa: só o mestre vê, até liberar
  bondsShared: false, // céu de Laços: o mestre libera para os jogadores verem os Laços dos outros
};

/** Todas as funções com o valor em vigor (as ausentes usam o padrão). */
export function fullFeatures(saved) {
  const out = { ...FEATURE_DEFAULTS };
  if (saved && typeof saved === "object") for (const k of Object.keys(out)) if (typeof saved[k] === "boolean") out[k] = saved[k];
  return out;
}

/** Só chaves conhecidas com verdadeiro/falso; o resto é ignorado. */
export function cleanFeatures(body) {
  const out = {};
  if (body && typeof body === "object") for (const k of Object.keys(FEATURE_DEFAULTS)) if (typeof body[k] === "boolean") out[k] = body[k];
  return out;
}

/** O grupo como um jogador pode vê-lo. Não mexe no que é dele. */
export function limitForPlayer(g, uid) {
  if (!g || g.isOwner) return g;
  const f = g.features;
  return {
    ...g,
    effects: f.showEffects ? g.effects : g.effects.filter((e) => e.targetOwner === uid || e.fromUid === uid),
    members: f.showPresence ? g.members : g.members.map((m) => (m.uid === uid ? m : { ...m, lastSeen: null })),
    characters: g.characters.map((c) => {
      if (c.uid === uid) return c;
      const { imgurl, ...profile } = c.info || {};
      return {
        ...c,
        // Laços: privados por padrão; só o dono e o mestre veem, até o mestre liberar.
        bonds: f.bondsShared ? c.bonds : undefined,
        lvl: f.showLevels ? c.lvl : undefined,
        classes: f.showClasses ? c.classes : [],
        info: { imgurl, ...(f.showProfile ? profile : {}) },
      };
    }),
  };
}

const BOND_KEYS = ["admiration", "loyality", "affection", "inferiority", "mistrust", "hatred"]; // "loyality": nome herdado da ficha
/** Laços da ficha como a mesa pode ver: até 6, só o nome e os sentimentos marcados. */
export function cleanBonds(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((b) => b && typeof b === "object" && String(b.name || "").trim())
    .slice(0, 6)
    .map((b) => ({ name: String(b.name).trim().slice(0, 60), ...Object.fromEntries(BOND_KEYS.filter((k) => b[k] === true).map((k) => [k, true])) }));
}
