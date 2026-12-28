// Conserta o formato de um NPC lido do banco ou de um arquivo: fichas antigas ou feitas à mão
// podem vir sem atributos, com números em texto ou com listas nulas, e isso quebrava as telas.

const LISTS = ["attacks", "weaponattacks", "spells", "actions", "special", "raregear", "notes", "tags"];
const OBJECTS = ["extra", "affinities", "immunities"];
const NUMBERS = ["def", "mDef"]; // de `extra`: são somados como número
const ATTRS = ["dexterity", "insight", "might", "will"];
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v, none) => (v !== null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : none);

/** Devolve o mesmo objeto quando não há nada a consertar. Consertar duas vezes dá no mesmo. */
export function fixNpc(npc) {
  if (!isObj(npc)) return npc;
  const fix = {};
  if (typeof npc.name !== "string") fix.name = npc.name == null ? "" : String(npc.name);
  if (typeof npc.lvl !== "number" || !Number.isFinite(npc.lvl)) fix.lvl = num(npc.lvl, 5);
  const attrs = isObj(npc.attributes) ? npc.attributes : {};
  if (ATTRS.some((k) => typeof attrs[k] !== "number" || !Number.isFinite(attrs[k]))) fix.attributes = { ...attrs, ...Object.fromEntries(ATTRS.map((k) => [k, num(attrs[k], 8)])) };
  for (const k of OBJECTS) if (npc[k] !== undefined && !isObj(npc[k])) fix[k] = {};
  for (const k of LISTS) {
    if (npc[k] === undefined) continue;
    const list = Array.isArray(npc[k]) ? npc[k] : [];
    const good = list.filter((x) => isObj(x) && (k !== "tags" || typeof x.name === "string"));
    const armed = k === "attacks" || k === "weaponattacks";
    const whole = armed ? good.map((a) => (Array.isArray(a.special) ? a : { ...a, special: a.special ? [String(a.special)] : [] })) : good;
    if (list !== npc[k] || good.length !== list.length || whole.some((x, i) => x !== good[i])) fix[k] = whole;
  }
  const extra = fix.extra || npc.extra;
  if (extra && NUMBERS.some((k) => extra[k] !== undefined && typeof extra[k] !== "number")) fix.extra = { ...extra, ...Object.fromEntries(NUMBERS.filter((k) => extra[k] !== undefined).map((k) => [k, num(extra[k], 0)])) };
  if (Array.isArray(npc.forms)) {
    const forms = npc.forms.map(fixNpc);
    if (forms.some((f, i) => f !== npc.forms[i])) fix.forms = forms;
  }
  return Object.keys(fix).length ? { ...npc, ...fix } : npc;
}
