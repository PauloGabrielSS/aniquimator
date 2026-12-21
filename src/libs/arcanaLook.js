// Aparência do Arcano fundido: o desenho do fundo vem dos domínios e a cor é a do ícone dele.
import { ARCANA_ICONS } from "./arcanaIconData";
import { damageType, detectDamageTypes } from "./damageTypes";

const DOMAINS = [
  ["fire", /\b(fogo|calor|chamas?|brasas?|sol)\b/],
  ["ice", /\b(gelo|frio|neve|inverno|[aá]gua)\b/],
  ["bolt", /\b(tempestades?(?! de areia)|rel[aâ]mpagos?|raios?|trov[aã]o|trov[oõ]es)\b/],
  ["wind", /\b(ventos?|c[eé]us?|asas)\b/],
  ["poison", /\b(venenos?|pragas?|doen[cç]as?)\b/],
  ["earth", /\b(terra|florestas?|plantas|areia|montanhas?|pedras?)\b/],
  ["light", /\b(luz|julgamento|exorcismo|sagrado)\b/],
  ["dark", /\b(morte|vazio|trevas|sombras?|pavor|desespero)\b/],
];

/** { type: elemento do desenho ou "arcane", color } */
export function arcanaLook(arcana) {
  const domain = String(arcana?.domain || "").toLowerCase();
  const hit = (words) => words.map((w) => DOMAINS.find(([, re]) => re.test(w))?.[0]).find(Boolean);
  const text = [arcana?.mergeDesc, arcana?.pulseDesc, arcana?.dismissDesc].join(" ").replace(/[*【】]/g, "");
  // "luz do sol" é luz, não fogo.
  const type = hit(domain.replace(/luz do sol/g, "luz").split(",")) || detectDamageTypes(text).find((k) => k !== "physical") || "arcane";
  return { type, color: ARCANA_ICONS[arcana?.name]?.color || damageType(type)?.color || "var(--primary)" };
}

/** Arcano fundido agora (player.arcanum.key = "classe|índice do feitiço"), com a cor dele; ou null. */
export function activeArcanum(player) {
  const key = player?.arcanum?.key;
  if (!key) return null;
  const cut = key.lastIndexOf("|");
  const cls = (player.classes || []).find((c) => c.name === key.slice(0, cut));
  const spell = cls?.spells?.[Number(key.slice(cut + 1))];
  if (!spell) return null;
  const icon = ARCANA_ICONS[spell.name];
  return { name: spell.name, spell, icon: icon ? { vb: icon.vb, d: icon.d } : null, points: player.arcanum.points, ...arcanaLook(spell) };
}
