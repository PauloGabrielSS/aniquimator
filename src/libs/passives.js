// Ganhos automáticos de habilidades, poderes heroicos e Arcano fundido.
// Regras resumidas por conta própria (os textos e as páginas estão nos catálogos
// classes.js, heroicSkills.js e arcana.js). Nada aqui é gravado na ficha: tudo é
// recalculado na hora, e cada efeito pode ser desligado (player.passivesOff[id]).
//
// O que depende de uma escolha do momento (alvo com condições, gastar PM a mais…)
// vira lembrete (`auto: false`), sem somar nada.

import { activeArcanum } from "./arcanaLook";
import { resistSources } from "./resistSources";
import { damageType } from "./damageTypes";
import { ATTR_LABEL, boostAttrs, boostId, boostSummary, defText, effectBoosts } from "./effectBoosts";
import { tableEffectsOn } from "./tableEffects";

const RANGE_NAME = { melee: "corpo a corpo", ranged: "à distância", spell: "feitiços" };

export const skillLevel = (player, name) =>
  (player?.classes || []).flatMap((c) => c.skills || []).filter((s) => s.skillName === name).reduce((n, s) => n + (Number(s.currentLvl) || 0), 0);
export const hasHeroic = (player, name) => (player?.classes || []).some((c) => c.heroic?.name === name);

const inCrisis = (player) => {
  const hp = player?.stats?.hp;
  return !!hp && hp.max > 0 && hp.current <= Math.floor(hp.max / 2);
};

// Arcanos: rs = resistências, imm = imunidades a condições, dmg = +dano em tudo,
// type = tipo fixo do dano ("" = sem tipo).
const ARCANA = {
  "Arcano da Espada": { dmg: 5, type: "" },
  "Arcano da Forja": { rs: ["fire"], note: "Dano de fogo ignora Resistências." },
  "Arcano da Geada": { rs: ["ice"], imm: ["enraged"], note: "Dano de gelo ignora Resistências." },
  "Arcano da Roda": { def: 1, imm: ["slow"] },
  "Arcano do Carvalho": { rs: ["earth", "poison"], imm: ["poisoned"], note: "Ao recuperar PV, recupere +5 PV." },
  "Arcano do Céu": { rs: ["wind", "bolt"] },
  "Arcano do Grimório": { insight: true },
  "Arcano do Portão": { rs: ["dark"], mdef: 1 },
  "Arcano do Touro": { imm: ["weak", "enraged"], note: "Ao recuperar PM, recupere +5 PM." },
  "Boudicca, a Lança Rebelde": { dmg: 5, type: "light" },
  "Dâmocles": { rs: ["light", "dark"] },
  Fafnir: { rs: ["fire"], rsOutOfCrisis: ["physical"], type: "fire", note: "Dano de fogo ignora Resistências (em crise, Imunidades também). +10 em feitiço de um alvo só." },
  "Huginn e Muninn": { rs: ["wind", "bolt"], imm: ["dazed"] },
  "Lady Higabana": { note: "Fora do seu turno: ataques +5 de dano (+10 em crise)." },
  Nimue: { dmg: 5, type: "" },
  Rangda: { type: "poison", pointsDmg: true },
  "Rondolo": { rs: ["light", "bolt"] },
  Tiamat: { rs: ["ice"], iceDmg: 5, note: "Dano de gelo ignora Resistências." },
  Banshee: { rs: ["wind"] },
  Enkidu: { rs: ["earth"], imm: ["poisoned"] },
  Kuzunoha: { rs: ["bolt"] },
  Moroz: { rs: ["ice"], imm: ["enraged"] },
  Tubalcain: { rs: ["fire"], note: "Pode trocar o tipo do seu dano para fogo; fogo ignora Resistências." },
  Vanagandr: { rs: ["dark"], note: "Seu dano ignora Resistências." },
  Qilin: { insight: true },
};

/** Efeitos com texto que valem para o personagem: os dele, os da mesa e o que ele mesmo escreveu (símbolo, forma, dança). */
function activeEffects(player, received) {
  const own = (player?.classes || []).flatMap((c) => c.spells || []).flatMap((s) => [
    ...(s?.activeForms || []).map((f) => (f?.name === "mutant_therioform_tachytheria" ? { title: "Taquitéria", text: "Destreza +1 passo" } : { title: f?.customName, text: f?.description })),
    ...(s?.spellType === "symbol" && Array.isArray(s.active) ? s.active : []).filter((a) => a?.how === "self").map((a) => ({ title: a.customName, text: a.effect })),
    ...(s?.activeDance?.name === "dance_custom_name" ? [{ title: s.activeDance.customName, text: s.activeDance.effect }] : []),
  ]);
  return [...(player?.selfEffects || []), ...own, ...(received.length ? received : tableEffectsOn(player?.id))].filter((e) => e?.title && e.text);
}
/** Magissemente plantada já na 2ª seção do relógio ou depois. */
const germinated = (player, name) => (player?.classes || []).some((c) => (c.spells || []).some((s) => s?.spellType === "magiseed" && s.showInPlayerSheet !== false && s.currentMagiseed?.name === name && Number(s.growthClock) >= 2));

/**
 * Tudo que a ficha ganha agora. Devolve a lista (para mostrar e desligar) e os
 * totais já sem o que foi desligado.
 */
export function passives(player, received = []) {
  const off = player?.passivesOff || {};
  const lvl = Number(player?.lvl) || 0;
  const crisis = inCrisis(player);
  const out = { list: [], max: { hp: [], mp: [], ip: [] }, def: [], mdef: [], attr: { DES: [], AST: [], VIG: [], VON: [] }, floors: [], partial: [], damage: [], type: null, aff: {}, imm: {}, insight: null, reduce: null, arcanumDiscount: null };

  /** Registra um efeito; `apply` só roda se ele não foi desligado. */
  const add = (id, name, text, apply, live = false) => {
    const on = !off[id];
    out.list.push({ id, name, text, on, auto: !!apply, live: on && !!live });
    if (on && apply) apply();
  };
  const tier = (base) => (lvl >= 40 ? base * 2 : base);
  const dmg = (name, value, when) => out.damage.push({ name, value, when });
  const affinity = (from, kind, ...types) => types.forEach((type) => (out.aff[type] ||= []).push({ v: kind, from }));
  const immune = (from, ...conds) => conds.forEach((c) => (out.imm[c] = from));

  // ---- Poderes heroicos ----
  [["PV Extras", "hp", "PV"], ["PM Extras", "mp", "PM"]].forEach(([h, k, label]) => {
    if (hasHeroic(player, h)) add(`h:${h}`, h, `+${tier(10)} ${label} máximos`, () => out.max[k].push([h, tier(10)]));
  });
  if (hasHeroic(player, "PI Extras")) add("h:PI Extras", "PI Extras", "+4 PI máximos", () => out.max.ip.push(["PI Extras", 4]));
  [["Ataque Poderoso", "melee"], ["Tiro Poderoso", "ranged"], ["Feitiço Poderoso", "spell"]].forEach(([h, range]) => {
    if (hasHeroic(player, h)) add(`h:${h}`, h, `+${tier(5)} de dano (${RANGE_NAME[range]})`, () => dmg(h, tier(5), (x) => x.range === range));
  });
  if (hasHeroic(player, "Adversidade")) {
    const n = Object.values(player.statuses || {}).length && ["slow", "dazed", "weak", "shaken", "enraged", "poisoned"].filter((c) => player.statuses[c]).length;
    add("h:Adversidade", "Adversidade", n ? `+${n * 2} de dano e +${n} nos testes (${n} condições)` : "Sem condições: nada a somar", () => n && dmg("Adversidade", n * 2), n);
  }
  if (hasHeroic(player, "Hoplita") && (player.shields || []).some((s) => s.isEquipped) && (player.weapons || []).some((w) => w.isEquipped)) {
    add("h:Hoplita", "Hoplita", "+5 de dano e +1 de Defesa (arma e escudo)", () => {
      dmg("Hoplita", 5, (x) => x.range !== "spell");
      out.def.push(["Hoplita", 1]);
    }, true);
  }

  // ---- Habilidades ----
  const adrenaline = skillLevel(player, "Adrenaline");
  if (adrenaline) add("adrenaline", "Adrenalina", crisis ? `+${adrenaline * 2} em todo dano (em crise)` : `Em crise: +${adrenaline * 2} em todo dano`, () => crisis && dmg("Adrenalina", adrenaline * 2), crisis);
  if (skillLevel(player, "Dark Blood")) add("darkblood", "Sangue Sombrio", crisis ? "Resistência a trevas e veneno (em crise)" : "Em crise: resistência a trevas e veneno", () => crisis && affinity("Sangue Sombrio", "rs", "dark", "poison"), crisis);
  const scarlet = skillLevel(player, "Scarlet Shield");
  if (scarlet) add("scarlet", "Escudo Escarlate", crisis ? `+${scarlet} de Defesa e Def. Mágica (em crise)` : `Em crise: +${scarlet} de Defesa e Def. Mágica`, () => {
    if (!crisis) return;
    out.def.push(["Escudo Escarlate", scarlet]);
    out.mdef.push(["Escudo Escarlate", scarlet]);
  }, crisis);
  const mastery = skillLevel(player, "Defensive Mastery");
  if (mastery) {
    const geared = (player.shields || []).some((s) => s.isEquipped) || (player.armor || []).some((a) => a.isEquipped && a.martial);
    add("defmastery", "Maestria Defensiva", geared ? `Todo dano sofrido −${mastery}` : "Pede escudo ou armadura marcial equipada", () => geared && (out.reduce = { name: "Maestria Defensiva", value: mastery }), geared);
  }
  const emergency = skillLevel(player, "Emergency Arcanum");
  if (emergency) add("emergencyarcanum", "Arcano de Emergência", crisis ? `Invocar custa −${emergency * 5} PM (em crise)` : `Em crise: invocar custa −${emergency * 5} PM`, () => crisis && (out.arcanumDiscount = { name: "Arcano de Emergência", value: emergency * 5 }), crisis);

  const arcanum = activeArcanum(player);
  const phantom = skillLevel(player, "Phantom Strength");
  if (phantom) add("phantom", "Força Fantasma", arcanum ? `+${phantom} de dano em feitiços (fundido); some também nos pulsos e ataques livres` : `Fundido a um Arcano: +${phantom} de dano`, () => arcanum && dmg("Força Fantasma", phantom, (x) => x.range === "spell"), !!arcanum);

  const dancing = (player?.classes || []).some((c) => (c.spells || []).some((s) => s?.activeDance?.name));
  const wardancer = skillLevel(player, "Wardancer");
  if (wardancer) {
    const arcane = (player.weapons || []).some((w) => w.isEquipped && /arcan/i.test(w.category || ""));
    add("wardancer", "Dançarino de Guerra", dancing ? `+${wardancer} de dano (dançando)` : `Depois de dançar: +${wardancer} de dano`, () => dancing && dmg("Dançarino de Guerra", wardancer, (x) => (x.range === "spell" ? arcane : /brawling|dagger|flail|thrown/i.test(x.category || ""))), dancing);
  }
  const akro = skillLevel(player, "Akromorphosis");
  if (akro) add("akromorphosis", "Acromorfose", `Ataque desarmado: +${6 + akro * 2} de dano e +${akro} de Precisão`, () => {
    out.damage.push({ name: "Acromorfose", value: 6 + akro * 2, prec: akro, when: (x) => x.name === "Unarmed Strike" });
  });

  // ---- Arcano fundido ----
  const arc = arcanum && ARCANA[arcanum.name];
  if (arc) {
    const id = `arcanum:${arcanum.name}`;
    const bits = [
      arc.dmg && `+${arc.dmg} de dano`,
      arc.iceDmg && `+${arc.iceDmg} no dano de gelo`,
      arc.pointsDmg && `+${Number(arcanum.points) || 0} de dano (pontos)`,
      arc.type !== undefined && (arc.type ? "muda o tipo do dano" : "dano sem tipo"),
      arc.def && `Defesa +${arc.def}`,
      arc.mdef && `Def. Mágica +${arc.mdef}`,
      arc.insight && "Astúcia +1 passo",
      arc.rs && "resistências",
      arc.imm && "imunidades",
      arc.note,
    ].filter(Boolean);
    add(id, arcanum.name, bits.join(" · "), () => {
      if (arc.dmg) dmg(arcanum.name, arc.dmg);
      if (arc.iceDmg) dmg(arcanum.name, arc.iceDmg, (x) => x.type === "ice");
      if (arc.pointsDmg && Number(arcanum.points)) dmg(arcanum.name, Number(arcanum.points));
      if (arc.type !== undefined) out.type = { name: arcanum.name, key: arc.type };
      if (arc.def) out.def.push([arcanum.name, arc.def]);
      if (arc.mdef) out.mdef.push([arcanum.name, arc.mdef]);
      if (arc.insight) out.insight = arcanum.name;
      if (arc.rs) affinity(arcanum.name, "rs", ...arc.rs);
      if (arc.rsOutOfCrisis && !crisis) affinity(arcanum.name, "rs", ...arc.rsOutOfCrisis);
      if (arc.imm) immune(arcanum.name, ...arc.imm);
    });
  }

  // ---- Feitiços, danças, símbolos e magissementes ----
  if (hasHeroic(player, "Muralha de Espinhos")) add("h:Muralha de Espinhos", "Muralha de Espinhos", "Resistência a Luz e Veneno", () => affinity("Muralha de Espinhos", "rs", "light", "poison"));
  resistSources(player, received).forEach((src) => {
    if (out.list.some((x) => x.id === src.id)) return;
    const bits = [
      src.rs?.length && `Resistência a ${src.rs.map((k) => damageType(k)?.label || k).join(" e ")}`,
      src.type && `dano vira ${damageType(src.type)?.label || src.type}`,
    ].filter(Boolean);
    add(src.id, src.from, bits.join(" · ") || "Escolha o efeito", () => {
      if (src.rs?.length) affinity(src.from, "rs", ...src.rs);
      if (src.type) out.type = { name: src.from, key: src.type };
    });
    if (src.choice) out.list[out.list.length - 1].choice = src.choice;
  });

  // ---- Atributos e Defesas aumentados por efeitos ativos (feitiços, poções, habilidades, símbolos e formas próprias) ----
  // O mesmo efeito duas vezes vale uma só; efeitos diferentes se somam.
  activeEffects(player, received).forEach((e) => {
    const b = effectBoosts(e);
    const id = boostId(e);
    if (!b || out.list.some((x) => x.id === id)) return;
    add(id, e.title, boostSummary(e, player), () => {
      boostAttrs(b, e, player).forEach((k) => out.attr[k].push([e.title, b.steps]));
      b.defs.forEach((d) => {
        if (d.when) out.partial.push({ key: d.key, name: e.title, text: defText(d) });
        else if (d.floor) out.floors.push({ key: d.key, name: e.title, value: d.floor });
        else out[d.key].push([e.title, d.add]);
      });
    });
    if (b.choose) out.list[out.list.length - 1].choice = { value: boostAttrs(b, e, player)[0] || "", options: b.choose.map((v) => ({ v, label: ATTR_LABEL[v] })) };
  });
  if (germinated(player, "magiseed_ocean_lotus")) add("seed:lotus", "Lótus plantada", "Destreza e Astúcia +1 passo", () => ["DES", "AST"].forEach((k) => out.attr[k].push(["Lótus plantada", 1])));
  if (germinated(player, "magiseed_regal_protea")) add("seed:protea", "Prótea plantada", "Vigor e Vontade +1 passo", () => ["VIG", "VON"].forEach((k) => out.attr[k].push(["Prótea plantada", 1])));

  // ---- Lembretes (dependem da jogada) ----
  const cheap = skillLevel(player, "Cheap Shot");
  if (cheap) add("cheapshot", "Golpe Baixo", `Alvo único com condições: +${cheap} +1 por condição dele`);
  if (skillLevel(player, "Cataclysm")) add("cataclysm", "Cataclismo", "Feitiço instantâneo: +5 de dano por 10 PM a mais");
  const burning = skillLevel(player, "Burning Heart");
  if (burning) add("burningheart", "Coração Ardente", `Em forma mágica, evocando Laço: +${burning * 2} de dano`);

  return out;
}

/**
 * Bônus de dano de um ataque ou feitiço.
 * ctx: { range: "melee" | "ranged" | "spell", category, name, type }
 */
export function damageMods(player, ctx, all = passives(player)) {
  const type = all.type ? all.type.key : ctx.type;
  const hits = all.damage.filter((d) => !d.when || d.when({ ...ctx, type }));
  return {
    bonus: hits.reduce((n, d) => n + d.value, 0),
    prec: hits.reduce((n, d) => n + (d.prec || 0), 0),
    type,
    parts: [...hits.map((d) => `${d.name}: +${d.value}`), ...(all.type && type !== ctx.type ? [`${all.type.name}: ${type ? "muda o tipo" : "sem tipo"}`] : [])],
  };
}

/**
 * Afinidade final de cada tipo e de onde veio cada parte:
 * { tipo: { v, sources: [{ from, v }] } }. `v` pode ficar vazio (anularam).
 * Absorve e Imune prevalecem. Cada Resistência de uma fonte diferente sobe um
 * degrau (Vulnerável → normal → Resistente → Imune); duas fazem Imune, por
 * decisão da mesa (o livro não soma). Resistência nunca vira Absorção.
 */
export function affinityBreakdown(player, received = [], all = passives(player, received)) {
  const out = {};
  const push = (type, from, v) => {
    const sources = (out[type] ||= { v: "", sources: [] }).sources;
    if (!sources.some((x) => x.from === from && x.v === v)) sources.push({ from, v });
  };
  Object.entries(player?.affinities || {}).forEach(([type, v]) => v && push(type, "Ficha", v));
  Object.entries(all.aff).forEach(([type, list]) => list.forEach((x) => push(type, x.from, x.v)));
  Object.values(out).forEach((a) => {
    const has = (v) => a.sources.some((x) => x.v === v);
    const score = a.sources.filter((x) => x.v === "rs").length - (has("vu") ? 1 : 0);
    a.v = has("ab") ? "ab" : has("im") || score >= 2 ? "im" : score === 1 ? "rs" : score < 0 ? "vu" : "";
  });
  return out;
}

const KIND = { vu: "Vulnerável", rs: "Resistente", im: "Imune", ab: "Absorve" };
/** "Ficha: Resistente + Mortalha Elemental: Resistente", para mostrar de onde veio. */
export const originText = (sources = []) => sources.map((x) => `${x.from}: ${KIND[x.v] || x.v}`).join(" + ");

export function effectiveAffinities(player, received = [], all = passives(player, received)) {
  return Object.fromEntries(
    Object.entries(affinityBreakdown(player, received, all)).filter(([, a]) => a.v).map(([type, a]) => [type, a.v])
  );
}

export function effectiveImmunities(player, all = passives(player)) {
  return { ...(player?.immunities || {}), ...Object.fromEntries(Object.keys(all.imm).map((c) => [c, true])) };
}
