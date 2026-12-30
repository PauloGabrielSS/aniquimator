// Ícones de status de um personagem no grupo: condições, aumentos,
// efeitos em si mesmo e efeitos recebidos do grupo.
import { ArrowDown, ArrowUp, Sparkles } from "lucide-react";
import { CONDITIONS, activeBoosts } from "./playerDerived";
import { CONDITION_ICON } from "../components/player/playerSheet/CharacterOverview";
import { SELF_KIND, selfStatusFromSummary, selfStatusList } from "./selfEffects";
import { activeArcanum } from "./arcanaLook";

const COND_CLS = "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/40";
const BOOST_CLS = "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/40";
const DROP_CLS = "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/40";
const GROUP_CLS = "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/40";

function fromParts(conds, boosts, selfList, groupEffects) {
  const out = [];
  CONDITIONS.filter((c) => conds.includes(c.key)).forEach((c) => out.push({ key: c.key, label: c.name, hint: c.effect, icon: CONDITION_ICON[c.key] || Sparkles, cls: COND_CLS, raw: { type: "condition", data: c } }));
  activeBoosts(boosts).forEach((b) => out.push({ key: b.key, label: b.name, icon: b.up ? ArrowUp : ArrowDown, cls: b.up ? BOOST_CLS : DROP_CLS, raw: { type: "boost", data: b } }));
  selfList.forEach((e) => {
    const k = SELF_KIND[e.kind] || SELF_KIND.other;
    out.push({
      key: e.key,
      label: e.title,
      hint: `${k.label} em si mesmo${e.duration ? ` · ${e.duration}` : ""}`,
      icon: e.icon || k.icon,
      cls: k.cls,
      raw: { type: "self", data: e },
      style: e.color ? { color: e.color, borderColor: e.color + "80", background: e.color + "1f" } : undefined,
    });
  });
  groupEffects.forEach((e) => out.push({ key: `fx-${e.id}`, label: e.title, hint: `de ${e.fromName || "aliado"}${e.duration ? ` · ${e.duration}` : ""}`, icon: Sparkles, cls: GROUP_CLS, raw: { type: "group", data: e } }));
  return out;
}

/** A partir da ficha completa (dono ou mestre). */
export function iconsFromPlayer(player, groupEffects = [], t) {
  const st = player?.statuses || {};
  const conds = Object.keys(st).filter((k) => st[k]);
  const arcanum = activeArcanum(player);
  const merged = arcanum ? [{ key: "arcanum", kind: "arcanum", title: arcanum.name, color: arcanum.color }] : [];
  return fromParts(conds, st, [...merged, ...selfStatusList(player, t)], groupEffects);
}

/** A partir do resumo enviado pela API ({ c: [...], s: [...] }). */
export function iconsFromSummary(state, groupEffects = [], t) {
  // "b" traz os passos de cada aumento; resumos antigos só listavam a chave (= +1).
  const c = state?.c || [];
  const boosts = state?.b || Object.fromEntries(c.filter((k) => k.endsWith("Up")).map((k) => [k, 1]));
  return fromParts(c, boosts, selfStatusFromSummary(state?.s, t), groupEffects);
}
