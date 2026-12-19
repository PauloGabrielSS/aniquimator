// Compara duas versões de uma ficha e descreve o que mudou, por seção; e
// devolve a ficha (inteira ou só uma seção) a uma versão anterior.
import { CONDITIONS, BOOSTS } from "./playerDerived";
import { spellOwners } from "./spellCategories";
import { classResources } from "./classResources";

export const IMG_MARK = "__img__"; // imagens não vão para o histórico

// Cada seção lista os campos da ficha que são dela ("info.zenit" = dentro de info).
export const SECTIONS = [
  { key: "vitals", label: "PV, PM, PI e condições", paths: ["stats", "statuses", "selfEffects", "uses"] },
  { key: "resources", label: "Fabula, zênites, EXP e contadores", paths: ["info.fabulapoints", "info.zenit", "info.exp", "counters", "counterKeys", "customCounters", "zeroPower", "fabulaLog"] },
  { key: "profile", label: "Informações", paths: ["name", "info", "quirk"] },
  { key: "attributes", label: "Nível e atributos", paths: ["lvl", "attributes", "modifiers", "affinities", "immunities"] },
  { key: "classes", label: "Classes e feitiços", paths: ["classes", "spellCategories", "magicForms", "magicFormActive", "arcanum"] },
  { key: "gear", label: "Equipamento", paths: ["weapons", "customWeapons", "armor", "shields", "accessories", "items"] },
  { key: "notes", label: "Notas", paths: ["notes"] },
];
// Não voltam no tempo: identidade, grupos, quem vê e os momentos do mestre.
const FIXED = new Set(["id", "uid", "groups", "groupHidden", "momentsDone", "discordRolls", "spellErrataSeen", "published"]);
const OWNED = new Set(SECTIONS.flatMap((s) => s.paths.map((p) => p.split(".")[0])));
const INFO_ELSEWHERE = ["fabulapoints", "zenit", "exp"];

// Vazio, nulo e ausente contam como iguais; a ordem das chaves não importa.
const norm = (v) => {
  if (v === null || v === undefined || v === "" || v === false) return undefined;
  if (Array.isArray(v)) return v.length ? v.map((x) => norm(x) ?? null) : undefined;
  if (typeof v === "string") return v === IMG_MARK || (v.startsWith("data:image/") && v.length >= 266) ? IMG_MARK : v;
  if (typeof v !== "object") return v;
  const out = {};
  Object.keys(v).sort().forEach((k) => {
    const n = norm(v[k]);
    if (n !== undefined) out[k] = n;
  });
  return Object.keys(out).length ? out : undefined;
};
const same = (a, b) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));

const ATTR = { dexterity: "Destreza", insight: "Astúcia", might: "Vigor", willpower: "Vontade" };
const INFO = { pronouns: "Pronomes", identity: "Identidade", theme: "Tema", origin: "Origem", description: "Descrição", age: "Idade", height: "Altura", weight: "Peso", imgurl: "Retrato" };
const VITAL = { hp: "PV", mp: "PM", ip: "PI" };
const short = (v) => {
  const s = String(v ?? "").trim();
  return !s ? "vazio" : s.length > 40 ? `${s.slice(0, 39)}…` : s;
};
const num = (v) => (Number(v) || 0).toLocaleString("pt-BR");

/** Entraram, saíram e mudaram, casando pelo nome (repetidos contam). */
function listDiff(a = [], b = [], nameOf, detail) {
  const out = [];
  const left = [...(a || [])];
  const added = [];
  // Primeiro os idênticos, para um repetido editado não confundir os outros.
  const rest = (b || []).filter((x) => {
    const i = left.findIndex((y) => same(x, y));
    if (i >= 0) left.splice(i, 1);
    return i < 0;
  });
  rest.forEach((x) => {
    const i = left.findIndex((y) => nameOf(y) === nameOf(x));
    if (i < 0) return added.push(x);
    const [y] = left.splice(i, 1);
    out.push(detail?.(y, x) || `${nameOf(x)}: editado`);
  });
  // Saiu um e entrou um: provavelmente só trocou de nome.
  if (left.length === 1 && added.length === 1 && same({ ...left[0], name: 0, customName: 0 }, { ...added[0], name: 0, customName: 0 })) return [...out, `${nameOf(left[0])} → ${nameOf(added[0])}`];
  return [...out, ...added.map((x) => `+ ${nameOf(x)}`), ...left.map((x) => `− ${nameOf(x)}`)];
}

const DIFF = {
  vitals(a, b, t) {
    const out = [];
    Object.entries(VITAL).forEach(([k, l]) => {
      const x = a.stats?.[k] || {};
      const y = b.stats?.[k] || {};
      if (x.current !== y.current) out.push(`${l} ${num(x.current)} → ${num(y.current)}`);
      if (x.max !== y.max) out.push(`${l} máximos ${num(x.max)} → ${num(y.max)}`);
    });
    CONDITIONS.forEach((c) => !!a.statuses?.[c.key] !== !!b.statuses?.[c.key] && out.push(`${b.statuses?.[c.key] ? "+" : "−"} ${c.name}`));
    BOOSTS.forEach((c) => !same(a.statuses?.[c.key], b.statuses?.[c.key]) && out.push(`aumento de ${c.attr} alterado`));
    out.push(...listDiff(a.selfEffects, b.selfEffects, (e) => e.title));
    const uses = (p) => Object.keys(p.uses || {}).map((k) => t(k.replace(/^h:/, "")));
    uses(b).filter((u) => !uses(a).includes(u)).forEach((u) => out.push(`${u}: usada`));
    uses(a).filter((u) => !uses(b).includes(u)).forEach((u) => out.push(`${u}: liberada`));
    return out;
  },
  resources(a, b) {
    const out = [];
    [["fabulapoints", "Pontos de Fabula"], ["zenit", "Zênites"], ["exp", "EXP"]].forEach(([k, l]) => num(a.info?.[k]) !== num(b.info?.[k]) && out.push(`${l} ${num(a.info?.[k])} → ${num(b.info?.[k])}`));
    const nameOf = (k) => classResources.find((r) => r.key === k)?.name || [...(b.customCounters || []), ...(a.customCounters || [])].find((c) => c.id === k)?.name || "Contador";
    new Set([...Object.keys(a.counters || {}), ...Object.keys(b.counters || {})]).forEach((k) => num(a.counters?.[k]) !== num(b.counters?.[k]) && out.push(`${nameOf(k)} ${num(a.counters?.[k])} → ${num(b.counters?.[k])}`));
    if (!same(a.zeroPower, b.zeroPower)) out.push("Poder Zero");
    if (!out.length) out.push("contadores");
    return out;
  },
  profile(a, b) {
    const out = [];
    if (!same(a.name, b.name)) out.push(`Nome: ${short(a.name)} → ${short(b.name)}`);
    const keys = new Set([...Object.keys(a.info || {}), ...Object.keys(b.info || {})]);
    keys.forEach((k) => {
      if (INFO_ELSEWHERE.includes(k) || same(a.info?.[k], b.info?.[k])) return;
      if (k === "bonds") out.push(...listDiff(a.info?.bonds, b.info?.bonds, (x) => `Laço com ${x.name || "alguém"}`));
      else if (k === "imgurl") out.push("Retrato trocado");
      else if (k === "description") out.push("Descrição editada");
      else out.push(INFO[k] ? `${INFO[k]}: ${short(a.info?.[k])} → ${short(b.info?.[k])}` : "outros dados");
    });
    if (!same(a.quirk, b.quirk)) out.push(a.quirk?.name !== b.quirk?.name ? `Peculiaridade: ${short(a.quirk?.name)} → ${short(b.quirk?.name)}` : "Peculiaridade editada");
    return out;
  },
  attributes(a, b) {
    const out = [];
    if (!same(a.lvl, b.lvl)) out.push(`Nível ${num(a.lvl)} → ${num(b.lvl)}`);
    Object.entries(ATTR).forEach(([k, l]) => !same(a.attributes?.[k], b.attributes?.[k]) && out.push(`${l} d${a.attributes?.[k] || 8} → d${b.attributes?.[k] || 8}`));
    if (!same(a.modifiers, b.modifiers)) out.push("modificadores");
    if (!same(a.affinities, b.affinities)) out.push("afinidades de dano");
    if (!same(a.immunities, b.immunities)) out.push("imunidades a condições");
    return out;
  },
  classes(a, b, t) {
    const skillName = (s) => t(s.skillName || "Habilidade");
    const spellName = (s) => t(s.spellName || s.name || "") || "recursos da classe";
    const out = listDiff(spellOwners(a), spellOwners(b), (c) => t(c.name || "Classe"), (x, y) => {
      const name = t(y.name || "Classe");
      const parts = [];
      if (x.lvl !== y.lvl) parts.push(`nível ${num(x.lvl)} → ${num(y.lvl)}`);
      const lv = (list) => Object.fromEntries((list || []).filter((s) => s.currentLvl > 0).map((s) => [skillName(s), s.currentLvl]));
      const p = lv(x.skills);
      const q = lv(y.skills);
      new Set([...Object.keys(p), ...Object.keys(q)]).forEach((s) => p[s] !== q[s] && parts.push(`${s} NH ${p[s] || 0} → ${q[s] || 0}`));
      if (!same(x.heroic, y.heroic)) parts.push(`heroica: ${short(x.heroic?.name)} → ${short(y.heroic?.name)}`);
      parts.push(...listDiff((x.spells || []).filter(Boolean), (y.spells || []).filter(Boolean), spellName));
      return `${name}: ${parts.length ? parts.join(", ") : "editada"}`;
    });
    if (!same(a.magicForms, b.magicForms)) out.push("formas de Magitransformação");
    if (!same(a.magicFormActive, b.magicFormActive)) out.push(b.magicFormActive ? "transformação iniciada" : "transformação encerrada");
    if (!same(a.arcanum, b.arcanum)) out.push(b.arcanum ? `Arcano: ${t(b.arcanum.name || "invocado")}` : "Arcano dispensado");
    return out;
  },
  gear(a, b, t) {
    const name = (x) => t(x.customName || x.name || "Item");
    const equip = (x, y) => {
      if (!!x.isEquipped !== !!y.isEquipped && same({ ...x, isEquipped: 0 }, { ...y, isEquipped: 0 })) return `${name(y)}: ${y.isEquipped ? "equipado" : "guardado"}`;
      return !same(x.quantity, y.quantity) ? `${name(y)}: ×${x.quantity || 1} → ×${y.quantity || 1}` : null;
    };
    return ["weapons", "customWeapons", "armor", "shields", "accessories", "items"].flatMap((k) => listDiff(a[k], b[k], name, equip));
  },
  notes: (a, b) => listDiff(a.notes, b.notes, (n) => n.name || "Nota sem título"),
};

const get = (o, path) => path.split(".").reduce((x, k) => x?.[k], o);
/** Campos que esta seção compara (a de informações não conta os recursos, que têm seção própria). */
const pick = (o, s) =>
  s.paths.map((p) => {
    const v = get(o, p);
    return p === "info" && v ? Object.fromEntries(Object.entries(v).filter(([k]) => !INFO_ELSEWHERE.includes(k))) : v;
  });
const otherKeys = (a, b) => [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].filter((k) => !OWNED.has(k) && !FIXED.has(k));

/** [{ key, label, changes: [texto] }] do que mudou de `a` para `b`. */
export function sheetDiff(a, b, t = (x) => x) {
  const out = SECTIONS.filter((s) => !same(pick(a, s), pick(b, s))).map((s) => {
    const changes = DIFF[s.key](a, b, t);
    return { key: s.key, label: s.label, changes: changes.length ? [...new Set(changes)] : ["ajustes"] };
  });
  if (otherKeys(a, b).some((k) => !same(a?.[k], b?.[k]))) out.push({ key: "other", label: "Outros ajustes", changes: ["projetos, acampamento, aparência ou outras opções"] });
  return out;
}

/** Troca as marcas pelas imagens que a ficha tem agora (mesmo lugar, ou item de mesmo nome). */
function withImages(old, now) {
  const byName = new Map();
  const nameOf = (o) => o && typeof o === "object" && (o.id || o.customName || o.name);
  (function scan(v) {
    if (!v || typeof v !== "object") return;
    Object.entries(v).forEach(([k, x]) => {
      if (typeof x === "string" && x.startsWith("data:image/") && nameOf(v)) byName.set(`${nameOf(v)}|${k}`, x);
      else scan(x);
    });
  })(now);
  return (function fill(v, cur, parent, key) {
    if (v === IMG_MARK) return byName.get(`${nameOf(parent)}|${key}`) || (typeof cur === "string" && cur.startsWith("data:image/") && (!nameOf(parent) || key === "imgurl") ? cur : "");
    if (Array.isArray(v)) return v.map((x, i) => fill(x, cur?.[i], v, i));
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, cur?.[k], v, k)]));
    return v;
  })(old, now, null, "");
}

const put = (o, path, v) => {
  const [k, sub] = path.split(".");
  if (sub) {
    const inner = { ...(o[k] || {}) };
    if (v === undefined) delete inner[sub];
    else inner[sub] = v;
    return { ...o, [k]: inner };
  }
  const out = { ...o };
  if (v === undefined) delete out[k];
  else out[k] = v;
  return out;
};

/** A ficha atual com a versão antiga de volta: inteira (sem `section`) ou só uma seção. */
export function restoreSheet(now, old0, section) {
  const old = withImages(old0, now);
  const one = (out, s) =>
    s.paths.reduce((o, p) => {
      if (p !== "info") return put(o, p, get(old, p));
      const keep = Object.fromEntries(INFO_ELSEWHERE.filter((k) => now.info?.[k] !== undefined).map((k) => [k, o.info?.[k]]));
      return { ...o, info: { ...(old.info || {}), ...keep } };
    }, out);
  const others = (out) => otherKeys(now, old).reduce((o, k) => put(o, k, old[k]), out);
  if (section === "other") return others(now);
  if (section) return one(now, SECTIONS.find((s) => s.key === section));
  // Informações primeiro: os recursos (zênites, Fabula, EXP) entram por cima.
  const order = [...SECTIONS].sort((a, b) => (a.key === "profile" ? -1 : b.key === "profile" ? 1 : 0));
  return others(order.reduce(one, now));
}
