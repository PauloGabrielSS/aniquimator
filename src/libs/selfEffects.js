// Efeitos que o personagem aplicou em si mesmo (feitiços, habilidades,
// danças, símbolos). Viram ícones de status na ficha e no grupo.
import { createElement } from "react";
import { SELF_GLYPH } from "./statusIcons";
import { SkillIcon } from "./skillIcons";
import { SYMBOLS, symbolMeta } from "./symbolSigils";
import { passives } from "./passives";
import { leaveForm } from "./magicForms";
import { boostSummary } from "./effectBoosts";

const MAX = 20;
const newId = () => Math.random().toString(36).slice(2, 10);

export const SELF_KIND = {
  spell: { icon: SELF_GLYPH.spell, label: "Feitiço", cls: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/40" },
  skill: { icon: SELF_GLYPH.skill, label: "Habilidade", cls: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/40" },
  dance: { icon: SELF_GLYPH.dance, label: "Dança", cls: "bg-pink-500/12 text-pink-700 dark:text-pink-300 border-pink-500/40" },
  symbol: { icon: SELF_GLYPH.symbol, label: "Símbolo", cls: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/40" },
  therio: { icon: SELF_GLYPH.therio, label: "Terioforma", cls: "bg-lime-500/12 text-lime-700 dark:text-lime-300 border-lime-500/40" },
  camp: { icon: SELF_GLYPH.camp, label: "Acampamento", cls: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/40" },
  passive: { icon: SELF_GLYPH.skill, label: "Bônus automático", cls: "bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/40" },
  form: { icon: SELF_GLYPH.therio, label: "Forma mágica", cls: "bg-fuchsia-500/12 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/40" },
  seed: { icon: SELF_GLYPH.camp, label: "Magissemente", cls: "bg-green-500/12 text-green-700 dark:text-green-300 border-green-500/40" },
  vehicle: { icon: SELF_GLYPH.other, label: "Veículo", cls: "bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-500/40" },
  arcanum: { icon: SELF_GLYPH.spell, label: "Arcano fundido", cls: "bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/40" },
  other: { icon: SELF_GLYPH.other, label: "Efeito", cls: "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/40" },
};

/** Aplica um efeito no próprio personagem. Mesmo título substitui o anterior. */
export function addSelfEffect(setPlayer, effect) {
  setPlayer((p) => {
    // "Mortalha Elemental (Fogo)" substitui a mesma Mortalha com outro tipo.
    const base = (x) => String(x || "").replace(/ \([^()]*\)$/, "");
    const list = (p.selfEffects || []).filter((e) => base(e.title) !== base(effect.title || "Efeito"));
    const item = {
      id: newId(),
      kind: effect.kind || "other",
      title: String(effect.title || "Efeito").slice(0, 80),
      text: String(effect.text || "").slice(0, 780),
      duration: String(effect.duration || "").slice(0, 60),
      at: Date.now(),
    };
    return { ...p, selfEffects: [...list, item].slice(-MAX) };
  });
}

export function removeSelfEffect(setPlayer, id) {
  setPlayer((p) => ({ ...p, selfEffects: (p.selfEffects || []).filter((e) => e.id !== id) }));
}

/** Tira um símbolo ativo "em mim" das magias de Simbolista. */
export function removeSelfSymbol(setPlayer, id) {
  setPlayer((p) => ({
    ...p,
    classes: (p.classes || []).map((c) => ({
      ...c,
      spells: (c.spells || []).map((s) => (s?.spellType === "symbol" && Array.isArray(s.active) ? { ...s, active: s.active.filter((a) => a.id !== id) } : s)),
    })),
  }));
}

/** Encerra a dança ativa de uma classe. */
export function endSelfDance(setPlayer, clsName, idx) {
  setPlayer((p) => ({
    ...p,
    classes: (p.classes || []).map((c) =>
      c.name === clsName ? { ...c, spells: (c.spells || []).map((s, j) => (j === idx ? { ...s, activeDance: null } : s)) } : c
    ),
  }));
}

/** Encerra uma terioforma ativa; a outra, se houver, continua. */
export function endTherioform(setPlayer, clsName, idx, at) {
  setPlayer((p) => ({
    ...p,
    classes: (p.classes || []).map((c) =>
      c.name === clsName ? { ...c, spells: (c.spells || []).map((s, j) => (j === idx ? { ...s, activeForms: (s.activeForms || []).filter((_, i) => i !== at) } : s)) } : c
    ),
  }));
}

const CUSTOM_FORM = "mutant_therioform_custom_name";
const formIcons = new Map(); // o mesmo componente a cada render, para o ícone não remontar
/** Cada terioforma do livro tem o seu ícone; a criada pela pessoa usa o do tipo. */
function formIcon(name) {
  if (name === CUSTOM_FORM) return undefined;
  if (!formIcons.has(name)) formIcons.set(name, (props) => createElement(SkillIcon, { skillName: name, ...props }));
  return formIcons.get(name);
}
/** Terioforma ativa como status. f: { name, customName, description } */
const formStatus = (f, t) => ({
  kind: "therio",
  title: f.name === CUSTOM_FORM ? f.customName || "Terioforma própria" : t(f.name),
  text: String(f.name === CUSTOM_FORM ? f.description || "" : t(`${f.name}_desc`)).replace(/\*\*/g, ""),
  duration: "Até o fim da cena",
  icon: formIcon(f.name),
});

/** Texto da dança: o escrito pela pessoa, ou o do site. */
function danceText(d, t) {
  if (d.name === "dance_custom_name") return d.effect || "";
  const key = d.effect || `${d.name}_desc`;
  const text = t(key);
  return text === `${d.name}_desc` ? "" : text;
}

/**
 * Tudo o que está ativo no próprio personagem, num formato só:
 * { key, kind, title, text, duration, color?, remove: {type, id|cls,idx} }
 */
export function selfStatusList(player, t = (x) => x) {
  const out = [];
  (player?.selfEffects || []).forEach((e) =>
    out.push({ key: `self-${e.id}`, kind: SELF_KIND[e.kind] ? e.kind : "other", title: e.title, text: e.text, duration: e.duration, at: e.at, remove: { type: "effect", id: e.id } })
  );
  (player?.classes || []).forEach((c) =>
    (c.spells || []).forEach((s, idx) => {
      if (!s) return;
      if (s.spellType === "symbol" && Array.isArray(s.active)) {
        s.active
          .filter((a) => a && a.how === "self")
          .forEach((a) => {
            const m = symbolMeta(a);
            const desc = SYMBOLS[a.name] ? t(`${a.name}_desc`) : a.effect || "";
            out.push({
              key: `sym-${a.id}`,
              kind: "symbol",
              title: `${m.prefix || "Símbolo"} ${m.title}${m.options && a.choice != null ? ` (${m.options[a.choice]})` : ""}`,
              text: String(desc || "").replace(/\*\*/g, ""),
              duration: "Até ser destruído",
              color: m.color,
              remove: { type: "symbol", id: a.id },
            });
          });
      }
      (s.activeForms || []).forEach((f, at) => f?.name && out.push({ key: `therio-${c.name}-${idx}-${f.name}-${f.customName || ""}`, ...formStatus(f, t), remove: { type: "therio", cls: c.name, idx, at } }));
      if (s.activeDance && s.activeDance.name) {
        const d = s.activeDance;
        out.push({
          key: `dance-${c.name}-${idx}`,
          kind: "dance",
          title: d.customName || t(d.name),
          text: danceText(d, t),
          duration: "Até o início do seu próximo turno",
          remove: { type: "dance", cls: c.name, idx },
        });
      }
    })
  );
  const form = (player?.magicForms || []).find((f) => f.id === player?.magicFormActive?.id);
  if (form) out.push({ key: `form-${form.id}`, kind: "form", title: form.name || "Forma mágica", text: "", duration: "Até o fim da cena", remove: { type: "form" } });
  (player?.classes || []).forEach((c) =>
    (c.spells || []).forEach((s, idx) => {
      if (!s || s.showInPlayerSheet === false) return;
      if (s.spellType === "magiseed" && s.currentMagiseed)
        out.push({ key: `seed-${c.name}-${idx}`, kind: "seed", title: s.currentMagiseed.customName || t(s.currentMagiseed.name), text: "Plantada no seu jardim: o efeito segue a germinação.", duration: "Enquanto plantada" });
      (s.spellType === "pilot-vehicle" ? s.vehicles || [] : []).forEach((v, at) => {
        if (v.enabled) out.push({ key: `vehicle-${c.name}-${idx}-${at}`, kind: "vehicle", title: v.customName || v.name || "Veículo em uso", text: "Os módulos equipados contam na ficha.", duration: "Enquanto estiver pilotando", remove: { type: "vehicle", cls: c.name, idx, at } });
      });
    })
  );
  // Bônus de habilidades que dependem da situação (crise, dança, Arcano…) e estão valendo agora.
  passives(player)
    .list.filter((p) => p.live)
    .forEach((p) => out.push({ key: `passive-${p.id}`, kind: "passive", title: p.name, text: p.text, duration: "Enquanto a condição valer" }));
  // O que cada um aumenta ("Vigor +1 passo"), para o status dizer.
  out.forEach((e) => (e.boost = e.kind === "passive" ? "" : boostSummary(e, player)));
  return out;
}

/** Mesmo formato, a partir do resumo que o grupo recebe da API. */
export function selfStatusFromSummary(s, t = (x) => x) {
  return (s || []).map((e, i) => {
    if (e.k === "symbol") {
      const m = symbolMeta({ name: e.n, customName: e.t });
      return { key: `g${i}`, kind: "symbol", title: `${m.prefix || "Símbolo"} ${m.title}${m.options && e.ch != null ? ` (${m.options[e.ch]})` : ""}`, color: m.color, text: e.x || (SYMBOLS[e.n] ? t(`${e.n}_desc`) : ""), duration: "Até ser destruído" };
    }
    if (e.k === "therio") return { key: `g${i}`, ...formStatus({ name: e.n, customName: e.t, description: e.x }, t) };
    return {
      key: `g${i}`,
      kind: SELF_KIND[e.k] ? e.k : "other",
      title: e.k === "dance" || e.k === "seed" ? t(e.t) : e.t,
      duration: e.k === "dance" ? "Até o início do próximo turno" : e.d,
      text: e.k === "dance" ? danceText({ name: e.n, effect: e.x }, t) : e.x,
    };
  });
}

export function removeSelfStatus(setPlayer, item) {
  const r = item.remove;
  if (!r) return;
  if (r.type === "effect") removeSelfEffect(setPlayer, r.id);
  else if (r.type === "symbol") removeSelfSymbol(setPlayer, r.id);
  else if (r.type === "therio") endTherioform(setPlayer, r.cls, r.idx, r.at);
  else if (r.type === "dance") endSelfDance(setPlayer, r.cls, r.idx);
  else if (r.type === "form") setPlayer((p) => leaveForm(p));
  else if (r.type === "vehicle")
    setPlayer((p) => ({
      ...p,
      classes: (p.classes || []).map((c) =>
        c.name === r.cls ? { ...c, spells: (c.spells || []).map((s, j) => (j === r.idx ? { ...s, vehicles: (s.vehicles || []).map((v, i) => (i === r.at ? { ...v, enabled: false } : v)) } : s)) } : c
      ),
    }));
}
