// O que os jogadores recebem de um combate aberto para a mesa. Só sai daqui o
// que o mestre liberou: nada de PM, ficha, notas, Pontos Ultima ou NPC escondido.
import { cleanMapImg } from "./mapImage";
import { focusScene } from "./scenes";
import { groupOf, npcDefenses, npcDie, npcSpellDamage } from "./combat";
import { formsOf } from "./npcPhases";
import { calcDamage, calcHP, calcMP, calcMagic, calcPrecision, spellBonus } from "./npcs";

/** Título do fim de turno de quem abriu mão de agir. */
export const SKIP_TITLE = "Pulou o turno";

export const HEALTH = { ok: "Ileso", hurt: "Ferido", crisis: "Em crise", down: "Caído" };

export function healthOf(current, max) {
  if (current <= 0) return "down";
  if (current <= Math.floor(max / 2)) return "crisis";
  return current < max ? "hurt" : "ok";
}

/** O que a ação Estudo revelou deste NPC (o servidor corta de novo pelo nível). */
export function studyProfile(npc, level) {
  if (!level) return undefined;
  const p = { level, rank: npc.rank || "soldier", species: npc.species || "Beast", maxHp: calcHP(npc), maxMp: calcMP(npc) };
  if (level >= 2) Object.assign(p, { traits: npc.traits || "", attrs: Object.fromEntries(["dexterity", "insight", "might", "will"].map((k) => [k, npcDie(npc, k)])), ...npcDefenses(npc), affinities: npc.affinities || {} });
  if (level >= 3) {
    const atk = (a, w) => ({ name: a.name || w?.name || "Ataque", far: (w || a).range === "distance", a1: w ? w.att1 : a.attr1, a2: w ? w.att2 : a.attr2, bonus: calcPrecision(a, npc), ...((a.type || w?.type) !== "nodmg" && { damage: calcDamage(a, npc), type: a.type || w?.type }), text: a.special?.join(" ") });
    p.attacks = [...(npc.attacks || []).map((a) => atk(a)), ...(npc.weaponattacks || []).map((a) => atk(a, a.weapon || {}))];
    p.spells = (npc.spells || []).map((s) => ({ name: s.name || "Feitiço", off: s.type === "offensive", a1: s.attr1, a2: s.attr2, bonus: calcMagic(npc), mp: Number(s.mp) || 0, target: s.target, duration: s.duration, text: [s.effect, spellBonus(s, npc) > 0 && npcSpellDamage(s, npc, 0).damage != null && `**+${spellBonus(s, npc)} de dano.**`].filter(Boolean).join(" ") }));
  }
  return p;
}

/** O mestre usa as Zonas ou o Mapa (nunca os dois): quem já tinha mapa e nenhuma zona abre no Mapa. */
export const fieldMode = (enc) => (enc.fieldMode === "zones" || enc.fieldMode === "board" ? enc.fieldMode : enc.board && !enc.zones?.length ? "board" : "zones");

/** Zonas com só as fichas que os jogadores veem (sem NPC escondido nem personagem de outra mesa). */
function zonesFor(enc, npcs, live) {
  if (!enc.zones?.length || fieldMode(enc) !== "zones") return undefined;
  const seen = new Set([
    ...(enc.party || []).filter((m) => m.groupId === live.groupId).map((m) => `pc:${m.id}`),
    ...npcs.filter((n) => n.id && !n.combatStats.hidden).map((n) => n.combatId),
  ]);
  return enc.zones.map((z) => ({ id: z.id, name: z.name || "Zona", tokens: (z.tokens || []).filter((k) => seen.has(k)), ...(z.box && { box: z.box }) }));
}

const mapImage = (enc) => [enc.board, ...(enc.scenes || [])].some((s) => s?.bg && s.bg !== "none");
/** Mapa temporário (experimental): só quando o mestre mostra, e só com as fichas que os jogadores veem. */
function boardFor(enc, npcs, live) {
  const b = focusScene(enc);
  if (!b?.shown || fieldMode(enc) !== "board") return undefined;
  const seen = new Set([
    ...(enc.party || []).filter((m) => m.groupId === live.groupId).map((m) => `pc:${m.id}`),
    ...npcs.filter((n) => n.id && !n.combatStats.hidden).map((n) => n.combatId),
  ]);
  const url = /^https:\/\/\S+$/i.test(b.url || "") ? b.url : undefined;
  const bg = b.bg === "combat" && enc.look?.bg ? "combat" : b.bg === "url" && url ? "url" : "none";
  const img = bg !== "none" ? cleanMapImg(b.img) : undefined;
  // `hud`: outra cena tem imagem, então a tela da mesa continua no mapa mesmo nesta, ainda vazia.
  return { ...(b.id && { id: b.id }), bg, ...(bg === "none" && mapImage(enc) && { hud: true }), ...(bg === "url" && { url }), ...(img && { img }), ...(b.tok && { tok: b.tok }), pins: (b.pins || []).filter((p) => seen.has(p.k)).map(({ k, x, y, s }) => ({ k, x, y, ...(s && s !== 1 && { s }) })) };
}

/** Quem agiu nesta rodada, em ordem, só entre quem os jogadores veem. */
function roundLog(enc, npcs, live) {
  const pcs = new Set((enc.party || []).filter((m) => m.groupId === live.groupId).map((m) => m.id));
  const seen = new Set(npcs.filter((n) => n.id && !n.combatStats.hidden).map((n) => n.combatId));
  return (enc.turnLog || [])
    .filter((x) => (x.pc ? pcs.has(x.pc) : seen.has(x.npc)))
    .map((x) => ({ ...(x.pc ? { pc: x.pc } : { npc: x.npc }), ...(x.skip && { skip: true }) }));
}

/** live = { groupId, title, showHp, showConds } */
export function battleSnapshot(enc, npcs, live, side) {
  const turn = enc.turn?.pc || npcs.some((n) => n.combatId === enc.turn?.npc && n.id && !n.combatStats.hidden) ? enc.turn : undefined;
  return {
    // Cena: o mapa continua aberto, sem combate (nem rodada, vez ou Iniciativa).
    ...(enc.calm && { calm: true }),
    ...(enc.scenario && { scenario: true }),
    turn,
    // Grupos extras (experimental) aparecem para os jogadores do lado dos adversários.
    side: side ? (["pc", "npc", "end"].includes(side) ? side : "npc") : undefined,
    surprise: enc.surprise || undefined,
    superiority: live.superiority ? enc.superiority || 0 : undefined,
    init: enc.init ? { id: enc.init.id, leader: enc.init.leader, rolls: Object.entries(enc.init.rolls || {}).map(([id, r]) => ({ id, total: r.total })) } : undefined,
    title: live.title || "Combate",
    // Nomes dos dois grupos, só quando o mestre mudou (os jogadores veem "Aliados" e "Adversários" por padrão).
    groups: enc.groups?.pc || enc.groups?.npc ? { pc: enc.groups.pc || "", npc: enc.groups.npc || "" } : undefined,
    // Cor e ícone dos dois grupos e o ícone do combate (a imagem de perfil e o fundo ficam com o mestre).
    styles: enc.groupStyle?.pc || enc.groupStyle?.npc ? { pc: enc.groupStyle.pc || {}, npc: enc.groupStyle.npc || {} } : undefined,
    icon: enc.look?.icon || undefined,
    // Plano de fundo: imagem guardada no encontro vai por um sinal (a API serve a imagem); link https vai direto.
    ...(enc.look?.bg && (/^https:\/\//i.test(enc.look.bg) ? { bgUrl: enc.look.bg } : { bgSig: `${enc.look.bg.length}:${enc.look.bg.slice(-24)}` })),
    // Imagem de perfil do combate (aparece na lista de combates dos jogadores): mesmo esquema do fundo.
    ...(enc.look?.img && (/^https:\/\//i.test(enc.look.img) ? { imgUrl: enc.look.img } : { imgSig: `${enc.look.img.length}:${enc.look.img.slice(-24)}` })),
    round: enc.round || 1,
    showHp: !!live.showHp,
    npcs: npcs
      .filter((n) => n.id && !n.combatStats.hidden)
      .map((n) => {
        const max = calcHP(n);
        const hp = n.combatStats.currentHp ?? max;
        const maxMp = calcMP(n);
        const known = studyProfile(n, n.combatStats.known);
        // PV e PM do momento do Estudo (não acompanham o combate).
        if (known && n.combatStats.seen) Object.assign(known, { seen: { hp: n.combatStats.seen.hp, mp: n.combatStats.seen.mp, round: n.combatStats.seen.round } });
        return {
          key: n.combatId,
          npcId: n.id,
          // Qual ficha está em uso (retrato da fase). Quantas fases existem não sai daqui.
          form: n.phaseAt ? formsOf(n)[n.phaseAt - 1]?.id : undefined,
          // Nome escondido: os jogadores veem só o apelido que o mestre deu (ou "???").
          name: n.combatStats.anon ? n.combatStats.anon : n.name || "Sem nome",
          note: n.combatStats.anon ? "" : n.combatStats.combatNotes || "",
          state: healthOf(hp, max),
          ...(live.showHp && { hp: [hp, max], mp: [n.combatStats.currentMp ?? maxMp, maxMp] }),
          // Só as condições padrão e as mudanças de dado de atributo; efeitos próprios do NPC ficam com o mestre.
          conds: live.showConds === false ? [] : (n.combatStats.statusEffects || []).map((s) => s.toLowerCase()),
          ...(live.showConds !== false && Object.values(n.combatStats.dice || {}).some(Boolean) && { dice: n.combatStats.dice }),
          turns: n.combatStats.turns || [],
          known,
          // NPC do grupo dos jogadores (um aliado).
          ...(groupOf(enc, { npc: n.combatId }) === "pc" && { g: "pc" }),
        };
      }),
    // "vague": só a presença do relógio, sem nome, seções nem progresso.
    clocks: (enc.clocks || [])
      .filter((c) => c.public)
      .map((c) => (c.public === "vague" ? { vague: true } : { name: c.name, sections: c.sections, filled: (c.state || []).filter(Boolean).length })),
    party: (enc.party || []).filter((m) => m.groupId === live.groupId).map((m) => ({ id: m.id, acted: !!m.acted, ...(m.out && { out: true }), ...(groupOf(enc, { pc: m.id }) !== "pc" && { g: "npc" }) })),
    zones: zonesFor(enc, npcs, live),
    board: boardFor(enc, npcs, live),
    log: roundLog(enc, npcs, live),
  };
}
