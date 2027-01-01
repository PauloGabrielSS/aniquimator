// Valores derivados da ficha (atributos atuais, Defesa, Def. Mágica,
// Iniciativa, PV/PM/PI máximos) com a decomposição de cada cálculo, para as
// dicas que aparecem ao passar o mouse. Mesma lógica do PlayerCard original.

import { customDefense } from "./customWeaponForm";
import { techTotals } from "./technospheres";
import { optionalMax } from "./quirks";
import { effectiveImmunities, passives } from "./passives";
export const ATTRS = [
  { key: "dexterity", short: "DES", name: "Destreza", up: "dexUp", down: ["slow", "enraged"] },
  { key: "insight", short: "AST", name: "Astúcia", up: "insUp", down: ["dazed", "enraged"] },
  { key: "might", short: "VIG", name: "Vigor", up: "migUp", down: ["weak", "poisoned"] },
  { key: "willpower", short: "VON", name: "Vontade", up: "wlpUp", down: ["shaken", "poisoned"] },
];

export const CONDITIONS = [
  { key: "slow", name: "Lento", effect: "Destreza um passo menor (ex.: d8 → d6).", attrs: ["DES"] },
  { key: "dazed", name: "Atordoado", effect: "Astúcia um passo menor.", attrs: ["AST"] },
  { key: "weak", name: "Fraco", effect: "Vigor um passo menor.", attrs: ["VIG"] },
  { key: "shaken", name: "Abalado", effect: "Vontade um passo menor.", attrs: ["VON"] },
  { key: "enraged", name: "Furioso", effect: "Destreza e Astúcia um passo menores.", attrs: ["DES", "AST"] },
  { key: "poisoned", name: "Envenenado", effect: "Vigor e Vontade um passo menores.", attrs: ["VIG", "VON"] },
];

export const BOOSTS = [
  { key: "dexUp", name: "DES +1 passo", attr: "DES" },
  { key: "insUp", name: "AST +1 passo", attr: "AST" },
  { key: "migUp", name: "VIG +1 passo", attr: "VIG" },
  { key: "wlpUp", name: "VON +1 passo", attr: "VON" },
];

/** Maior aumento/diminuição manual (d6 ↔ d12 são 3 passos). */
export const BOOST_MAX = 3;

/**
 * Passos de aumento (positivo) ou diminuição (negativo) guardados em
 * statuses.dexUp etc. Fichas antigas guardavam true/false (= +1 passo).
 */
export function boostSteps(v) {
  if (v === true) return 1;
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) ? Math.max(-BOOST_MAX, Math.min(BOOST_MAX, n)) : 0;
}

export const boostText = (n) => `${n > 0 ? "+" : "−"}${Math.abs(n)} passo${Math.abs(n) > 1 ? "s" : ""}`;

/** Aumentos/diminuições ativos, com nome pronto ("DES +2 passos", "VIG −1 passo"). */
export function activeBoosts(statuses) {
  const st = statuses || {};
  return BOOSTS.map((b) => ({ ...b, steps: boostSteps(st[b.key]) }))
    .filter((b) => b.steps !== 0)
    .map((b) => ({ ...b, name: `${b.attr} ${boostText(b.steps)}`, up: b.steps > 0 }));
}

const CONDITION_NAME = Object.fromEntries(CONDITIONS.map((c) => [c.key, c.name]));
const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
const sum = (list, f) => list.reduce((t, x) => t + (Number(f(x)) || 0), 0);

/** PV, PM e PI máximos dados pelo acessório equipado. */
export function accessoryMax(player) {
  const a = player?.accessories?.find((x) => x.isEquipped);
  return { hp: Number(a?.hpModifier) || 0, mp: Number(a?.mpModifier) || 0, ip: Number(a?.ipModifier) || 0 };
}

/** A ficha com PV, PM e PI máximos recalculados; o atual só desce se passar do máximo. */
export function withMaxStats(player) {
  const sum = (f) => (player.classes || []).reduce((n, c) => n + f(c), 0);
  const benefit = (k) => sum((c) => Number(c.benefits?.[k]) || 0);
  const special = (name) => sum((c) => (c.skills || []).filter((s) => s.specialSkill === name).reduce((n, s) => n + (Number(s.currentLvl) || 0) * 3, 0));
  const mod = (k) => Number(player.modifiers?.[k]) || 0;
  // Peculiaridade e regra de tecnosferas (aumentos permanentes).
  const extra = optionalMax(player);
  const gear = accessoryMax(player);
  const lvl = Number(player.lvl) || 0;
  const auto = passives(player).max;
  const plus = (k) => auto[k].reduce((n, [, v]) => n + v, 0);
  const max = {
    hp: lvl + (player.attributes?.might || 0) * 5 + benefit("hpplus") + special("Fortress") + mod("hp") + extra.quirk.hp + extra.tech.hp + gear.hp + plus("hp"),
    mp: lvl + (player.attributes?.willpower || 0) * 5 + benefit("mpplus") + special("Focused") + mod("mp") + extra.quirk.mp + extra.tech.mp + gear.mp + plus("mp"),
    ip: 6 + benefit("ipplus") + mod("ip") + extra.quirk.ip + gear.ip + plus("ip"),
  };
  const stats = { ...player.stats };
  for (const k of ["hp", "mp", "ip"]) stats[k] = { ...stats[k], max: max[k], current: Math.min(Number(stats[k]?.current) || 0, max[k]) };
  return { ...player, stats };
}

export function derivePlayer(player) {
  const statuses = player?.statuses || {};
  const attributes = player?.attributes || {};

  const auto = passives(player);
  const immune = effectiveImmunities(player, auto);

  // ---- Atributos atuais (cada condição tira um passo = 2 no dado) ----
  const attrs = {};
  for (const a of ATTRS) {
    const base = Number(attributes[a.key]) || 8;
    const parts = [];
    let value = base;
    for (const s of a.down) {
      if (statuses[s] && !immune[s]) {
        value -= 2;
        parts.push(`${CONDITION_NAME[s]}: −1 passo`);
      }
    }
    const steps = boostSteps(statuses[a.up]);
    if (steps) {
      value += 2 * steps;
      parts.push(`${steps > 0 ? "Aumento" : "Diminuição"}: ${boostText(steps)}`);
    }
    if (a.key === "insight" && auto.insight) {
      value += 2;
      parts.push(`${auto.insight}: +1 passo`);
    }
    auto.attr[a.short].forEach(([name, n]) => {
      value += 2 * n;
      parts.push(`${name}: ${boostText(n)}`);
    });
    const current = clamp(value, 6, 12);
    // Passos que passaram do limite (d6 a d12): o dado não muda, mas a ficha mostra quanto sobra ou falta.
    const over = (value - current) / 2;
    if (over) parts.push(over > 0 ? `Passa do d12: +${over} ${over === 1 ? "passo" : "passos"} sem efeito no dado` : `Abaixo do d6: −${-over} ${over === -1 ? "passo" : "passos"} sem efeito no dado`);
    attrs[a.short] = { ...a, base, current, over, parts };
  }
  const dex = attrs.DES.current;
  const ins = attrs.AST.current;

  // ---- Equipamento ----
  const armor = player?.armor?.find((x) => x.isEquipped) || null;
  const shields = player?.shields?.filter((x) => x.isEquipped) || [];
  const weapons = player?.weapons?.filter((x) => x.isEquipped) || [];
  const customDef = (player?.customWeapons || []).filter((x) => x.isEquipped).map(customDefense);
  const accessory = player?.accessories?.find((x) => x.isEquipped) || null;
  const mods = player?.modifiers || {};
  const tech = techTotals(player);
  const extra = optionalMax(player);
  const gear = accessoryMax(player);

  const vehicle = (player?.classes || [])
    .flatMap((c) => c.spells || [])
    .filter((s) => s && s.spellType === "pilot-vehicle" && (s.showInPlayerSheet ?? true))
    .flatMap((s) => s.vehicles || [])
    .find((v) => v.enabled);
  const armorModule = (vehicle?.modules || []).find((m) => m.equipped && m.type === "pilot_module_armor");

  const martial = armorModule ? !!armorModule.martial : !!armor?.martial;
  const dodge =
    shields.length === 0 && !customDef.some((d) => d.shield) && !martial
      ? sum(
          (player?.classes || []).flatMap((c) => c.skills || []).filter((s) => s.specialSkill === "Dodge"),
          (s) => s.currentLvl
        )
      : 0;

  // ---- Defesa ----
  const def = { parts: [] };
  if (armorModule) {
    def.base = armorModule.martial ? armorModule.def || 0 : dex + (armorModule.def || 0);
    def.parts.push(
      armorModule.martial
        ? `Módulo de armadura marcial: ${armorModule.def || 0}`
        : `DES atual (d${dex}) + módulo de armadura ${armorModule.def || 0}`
    );
  } else if (armor) {
    def.base = armor.martial ? armor.def : dex + armor.def;
    def.parts.push(
      armor.martial ? `${armor.name || "Armadura"} (marcial): ${armor.def}` : `DES atual (d${dex}) + ${armor.name || "armadura"} ${armor.def}`
    );
  } else {
    def.base = dex;
    def.parts.push(`DES atual: d${dex} → ${dex}`);
  }
  const defBits = [
    ["Escudos", sum(shields, (s) => s.def) + sum(shields, (s) => s.defModifier)],
    ["Modificador da armadura", armorModule ? 0 : armor?.defModifier || 0],
    ["Acessório", accessory?.defModifier || 0],
    ["Armas", sum(weapons, (w) => w.defModifier) + sum(customDef, (d) => d.def)],
    ["Tecnosferas", tech.def],
    ["Modificadores", mods.def || 0],
    ["Esquiva (ladino)", dodge],
    ...auto.def,
  ];
  def.value = def.base + sum(defBits, (b) => b[1]);
  defBits.forEach(([label, v]) => v && def.parts.push(`${label}: ${v > 0 ? "+" : ""}${v}`));

  // ---- Defesa Mágica ----
  const mdef = { parts: [] };
  if (armorModule) {
    mdef.base = armorModule.martial ? armorModule.mdef || 0 : ins + (armorModule.mdef || 0);
    mdef.parts.push(armorModule.martial ? `Módulo de armadura: ${armorModule.mdef || 0}` : `AST atual (d${ins}) + módulo ${armorModule.mdef || 0}`);
  } else if (armor) {
    mdef.base = ins + (armor.mdef || 0);
    mdef.parts.push(`AST atual (d${ins}) + ${armor.name || "armadura"} ${armor.mdef || 0}`);
  } else {
    mdef.base = ins;
    mdef.parts.push(`AST atual: d${ins} → ${ins}`);
  }
  const mdefBits = [
    ["Escudos", sum(shields, (s) => s.mdef) + sum(shields, (s) => s.mDefModifier)],
    ["Modificador da armadura", armorModule ? 0 : armor?.mDefModifier || 0],
    ["Acessório", accessory?.mDefModifier || 0],
    ["Armas", sum(weapons, (w) => w.mDefModifier) + sum(customDef, (d) => d.mdef)],
    ["Tecnosferas", tech.mdef],
    ["Modificadores", mods.mdef || 0],
    ...auto.mdef,
  ];
  mdef.value = mdef.base + sum(mdefBits, (b) => b[1]);
  mdefBits.forEach(([label, v]) => v && mdef.parts.push(`${label}: ${v > 0 ? "+" : ""}${v}`));

  // Barreira e Aura: o valor não fica abaixo de um mínimo. `effects` é o que o cartão da defesa mostra como indicador.
  for (const [key, side] of [["def", def], ["mdef", mdef]]) {
    side.effects = auto[key].filter(([, v]) => v).map(([name, v]) => ({ name, text: `${v > 0 ? "+" : "−"}${Math.abs(v)}` }));
    auto.floors.filter((f) => f.key === key).forEach((f) => {
      side.parts.push(f.value > side.value ? `${f.name}: conta como ${f.value}` : `${f.name}: mínimo ${f.value} (o seu já é maior)`);
      side.effects.push({ name: f.name, text: `no mínimo ${f.value}` });
      side.value = Math.max(side.value, f.value);
    });
    auto.partial.filter((x) => x.key === key).forEach((x) => {
      side.parts.push(`${x.name}: ${x.text} (some quando valer)`);
      side.effects.push({ name: x.name, text: x.text });
    });
  }

  // ---- Iniciativa (teste DES + AST + modificador) ----
  const init = { parts: [`Teste: DES (d${dex}) + AST (d${ins})`] };
  const initBits = [
    ["Armadura", armorModule ? 0 : (armor?.init || 0) + (armor?.initModifier || 0)],
    ["Escudos", sum(shields, (s) => s.initModifier)],
    ["Acessório", accessory?.initModifier || 0],
    ["Tecnosferas", tech.init],
    ["Modificadores", mods.init || 0],
    ...auto.init,
  ];
  init.value = sum(initBits, (b) => b[1]);
  initBits.forEach(([label, v]) => v && init.parts.push(`${label}: ${v > 0 ? "+" : ""}${v}`));
  if (!initBits.some((b) => b[1])) init.parts.push("Sem bônus nem penalidade de equipamento.");

  // ---- PV / PM / PI máximos ----
  const lvl = Number(player?.lvl) || 0;
  const benefit = (k) => sum(player?.classes || [], (c) => c.benefits?.[k]);
  const special = (name) =>
    sum(
      (player?.classes || []).flatMap((c) => c.skills || []).filter((s) => s.specialSkill === name),
      (s) => (s.currentLvl || 0) * 3
    );
  const vig = Number(attributes.might) || 8;
  const von = Number(attributes.willpower) || 8;
  const explain = (lines) => lines.filter(([, v]) => v).map(([l, v]) => `${l}: ${v > 0 ? "+" : ""}${v}`);
  const maxes = {
    hp: [`Nível ${lvl} + 5 × VIG base (d${vig}) = ${lvl + 5 * vig}`, ...explain([["Benefícios de classe", benefit("hpplus")], ["Fortaleza (guardião)", special("Fortress")], ["Peculiaridade", extra.quirk.hp], ["Regra de tecnosferas", extra.tech.hp], ["Acessório", gear.hp], ["Modificadores", mods.hp || 0], ...auto.max.hp])],
    mp: [`Nível ${lvl} + 5 × VON base (d${von}) = ${lvl + 5 * von}`, ...explain([["Benefícios de classe", benefit("mpplus")], ["Concentrado (erudito)", special("Focused")], ["Peculiaridade", extra.quirk.mp], ["Regra de tecnosferas", extra.tech.mp], ["Acessório", gear.mp], ["Modificadores", mods.mp || 0], ...auto.max.mp])],
    ip: ["Base: 6", ...explain([["Benefícios de classe", benefit("ipplus")], ["Peculiaridade", extra.quirk.ip], ["Acessório", gear.ip], ["Modificadores", mods.ip || 0], ...auto.max.ip])],
  };

  const hp = player?.stats?.hp || { current: 0, max: 0 };
  return {
    attrs,
    def,
    mdef,
    init,
    maxes,
    crisis: hp.max > 0 && hp.current <= hp.max / 2,
    crisisValue: Math.floor((hp.max || 0) / 2),
  };
}
