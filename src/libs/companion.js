// Companheiro Fiel (Andarilho). O NPC fica guardado na classe; o estado dele
// fica em `ficha.companionCombat`, para o jogador e o mestre mexerem no mesmo lugar:
// on, hp, mp, conds; acted (turno em que agiu), guard, offer e next (Lado a Lado),
// loss (última perda de PV, para o Anel de Marfim).
import { NPC_ATTRS, NPC_STATUS, damageAfterAffinity, npcDie } from "./combat";
import { calcAvailableSkills, calcDamage, calcHP, calcMP, calcMagic, calcPrecision, calcUsedSkills } from "./npcs";

export const COMPANION_CONDS = NPC_STATUS.map(([key, name]) => [key.toLowerCase(), name]);
/** A habilidade, mesmo numa ficha importada sem a marca `specialSkill`. */
export const isCompanionSkill = (s) => s?.specialSkill === "Faithful Companion" || ["Faithful Companion", "Companheiro Fiel"].includes(s?.skillName);
export const COMPANION_SPECIES = ["Beast", "Construct", "Elemental", "Plant"];
const SPECIES = { Beast: "fera", Construct: "construto", Elemental: "elemental", Plant: "planta" };
const skillLevel = (player, test) => Math.max(0, ...(player?.classes || []).flatMap((c) => c.skills || []).map((s) => (s && test(s) ? Number(s.currentLvl) || 0 : 0)));

/** Poderes heroicos da ficha que mudam o companheiro. */
export function companionPerks(player) {
  const names = new Set((player?.classes || []).map((c) => c.heroic?.name).filter(Boolean));
  const vision = names.has("Está Vivo!") ? skillLevel(player, (s) => s.skillName === "Visionary") : 0;
  return {
    heroic: names.has("Companheiro Heroico"),
    side: names.has("Lado a Lado"),
    alive: names.has("Está Vivo!"),
    vision,
    roots: names.has("Raízes Simbióticas"),
    ring: (player?.accessories || []).some((a) => a?.isEquipped && /^anel de marfim$/i.test(String(a.name || "").trim())),
  };
}

/** Tudo do companheiro, ou null se a ficha não tem um. */
export function companionOf(player) {
  const level = skillLevel(player, isCompanionSkill);
  const base = (player?.classes || []).find((c) => c.companion)?.companion;
  if (!level || !base) return null;
  const state = player.companionCombat || {};
  const conds = state.conds || [];
  const perks = companionPerks(player);
  const attributes = { ...(base.attributes || { dexterity: 8, insight: 8, might: 8, will: 8 }) };
  const boost = perks.heroic && attributes[player.companionBoost] ? player.companionBoost : null;
  if (boost) attributes[boost] = Math.min(12, attributes[boost] + 2);
  // Os números vêm do NH e do nível de agora, não dos que valiam quando ele foi escolhido.
  const npc = {
    ...base,
    attributes,
    affinities: { ...(base.affinities || {}), ...(perks.alive && { bolt: "ab" }) },
    lvl: Number(base.lvl) || 5,
    rank: "companion",
    companionlvl: level,
    companionpclvl: Number(player.lvl) || 5,
    combatStats: { statusEffects: NPC_STATUS.map(([k]) => k).filter((k) => conds.includes(k.toLowerCase())) },
  };
  const extra = [["Companheiro Heroico", perks.heroic ? 10 : 0], ["Está Vivo!", 2 * perks.vision]].filter(([, n]) => n);
  const maxHp = calcHP(npc) + extra.reduce((t, [, n]) => t + n, 0);
  const maxMp = calcMP(npc);
  return {
    npc, level, perks, boost, on: !!state.on, conds, maxHp, maxMp, crisisHp: Math.floor(maxHp / 2), hp: Math.min(state.hp ?? maxHp, maxHp), mp: Math.min(state.mp ?? maxMp, maxMp),
    acted: state.acted || null, guard: state.guard || null, offer: !!state.offer, next: Number(state.next) || 0, loss: Number(state.loss) || 0,
    hpLines: [`${level} × VIG base (d${attributes.might}) + metade do seu nível = ${level * attributes.might + Math.floor(npc.companionpclvl / 2)}`, ...extra.map(([k, n]) => `${k}: +${n}`)],
  };
}

/** Novo `companionCombat`. O nome e os máximos vão junto: o resumo do grupo lê daqui. */
export function companionState(player, patch) {
  const c = companionOf(player);
  if (!c) return player?.companionCombat;
  const next = { on: c.on, hp: c.hp, mp: c.mp, conds: c.conds, acted: c.acted, guard: c.guard, offer: c.offer, next: c.next, loss: c.loss, ...patch };
  return { ...next, hp: Math.max(0, Math.min(c.maxHp, next.hp)), mp: Math.max(0, Math.min(c.maxMp, next.mp)), name: String(c.npc.name || "Companheiro").slice(0, 80), maxHp: c.maxHp };
}

/**
 * O que muda no companheiro com dano, cura, PM ou condições. As afinidades, a
 * guarda e as imunidades dele já entram na conta.
 */
export function companionHit(c, { mode = "damage", amount = 0, type = "", guard = !!c.guard, conds = [] }) {
  const n = Math.max(0, Math.trunc(Number(amount)) || 0);
  const pool = mode === "mploss" || mode === "mpgain" ? "mp" : "hp";
  const delta = mode === "damage" ? -damageAfterAffinity(c.npc, n, { type, guard }) : mode === "mploss" ? -n : n;
  const after = Math.max(0, Math.min(pool === "hp" ? c.maxHp : c.maxMp, c[pool] + delta));
  const fresh = conds.filter((k) => !c.npc.immunities?.[k]);
  return { pool, before: c[pool], after, patch: { [pool]: after, conds: [...new Set([...c.conds, ...fresh])], ...(mode === "damage" && n && { loss: Math.max(0, c.hp - after) }) } };
}

/** Ataques básicos e feitiços prontos para rolar. */
export function companionMoves({ npc, perks }) {
  const armed = (npc.weaponattacks || []).length > 0;
  const plus = (perks?.side ? 5 : 0) + (perks?.alive && !armed ? perks.vision : 0);
  const atk = (a, w) => ({ kind: "attack", name: a.name || w?.name || "Ataque", a1: w ? w.att1 : a.attr1, a2: w ? w.att2 : a.attr2, far: (w || a).range === "distance", bonus: calcPrecision(a, npc), damage: (a.type || w?.type) === "nodmg" ? null : calcDamage(a, npc) + plus, type: a.type || w?.type, text: (a.special || []).join(" "), vs: "def" });
  return [
    ...(npc.attacks || []).map((a) => atk(a)),
    ...(npc.weaponattacks || []).map((a) => atk(a, a.weapon || {})),
    ...(npc.spells || []).map((s) => ({ kind: "spell", name: s.name || "Feitiço", offensive: s.type === "offensive", a1: s.attr1, a2: s.attr2, bonus: calcMagic(npc), mp: Number(s.mp) || 0, text: s.effect || "", plus, vs: "mdef" })),
  ];
}

/** Os dados dele no formato dos testes da ficha: { DES: { current } … }. */
export const companionDice = (npc) => Object.fromEntries(NPC_ATTRS.map(([key, short]) => [short, { current: npcDie(npc, key) }]));

/** O que não bate com as regras do Companheiro Fiel, em frases curtas. */
export function companionIssues(npc, perks, pcLevel = 5) {
  if (!npc) return [];
  const out = [];
  if (Number(npc.lvl) !== 5) out.push(`É de nível ${npc.lvl || "?"}; o companheiro é sempre de nível 5.`);
  if (npc.species && !SPECIES[npc.species]) out.push(`A espécie precisa ser ${Object.values(SPECIES).join(", ").replace(/, (\w+)$/, " ou $1")}.`);
  const basic = (npc.attacks || []).length + (npc.weaponattacks || []).length;
  if (basic > 2) out.push(`Tem ${basic} ataques básicos; o limite é 2.`);
  try {
    const room = calcAvailableSkills({ ...npc, rank: "companion" }) + (perks?.heroic ? (pcLevel >= 40 ? 2 : 1) : 0);
    const used = calcUsedSkills({ ...npc, rank: "companion" });
    if (used > room) out.push(`Usa ${used} poderes de ${room} disponíveis.`);
  } catch {
    /* NPC antigo sem algum campo: não dá para contar */
  }
  return out;
}

/** Novo turno: já pode agir de novo. Fim de cena: quem fugiu volta com os PV de crise. Descanso: volta inteiro. */
export function companionMoment(player, kind) {
  const c = player?.companionCombat && companionOf(player);
  if (!c) return player?.companionCombat;
  const turn = { acted: null, guard: null, offer: false };
  if (kind === "turn") return c.acted || c.guard || c.offer ? companionState(player, turn) : player.companionCombat;
  const over = { ...turn, next: 0, loss: 0 };
  if (kind === "rest") return companionState(player, { ...over, hp: c.maxHp, mp: c.maxMp, conds: [] });
  return companionState(player, { ...over, hp: c.hp > 0 ? c.hp : c.crisisHp });
}
