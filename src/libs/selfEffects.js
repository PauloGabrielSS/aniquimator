// Efeitos que o personagem aplicou em si mesmo (feitiços, habilidades,
// danças, símbolos). Viram ícones de status na ficha e no grupo.
import { Tent, Music, Sparkles, Wand2, Zap, Flame } from "lucide-react";
import { SYMBOLS, symbolMeta } from "./symbolSigils";

const MAX = 20;
const newId = () => Math.random().toString(36).slice(2, 10);

export const SELF_KIND = {
  spell: { icon: Wand2, label: "Feitiço", cls: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/40" },
  skill: { icon: Zap, label: "Habilidade", cls: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/40" },
  dance: { icon: Music, label: "Dança", cls: "bg-pink-500/12 text-pink-700 dark:text-pink-300 border-pink-500/40" },
  symbol: { icon: Flame, label: "Símbolo", cls: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/40" },
  camp: { icon: Tent, label: "Acampamento", cls: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/40" },
  other: { icon: Sparkles, label: "Efeito", cls: "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/40" },
};

/** Aplica um efeito no próprio personagem. Mesmo título substitui o anterior. */
export function addSelfEffect(setPlayer, effect) {
  setPlayer((p) => {
    const list = (p.selfEffects || []).filter((e) => e.title !== effect.title);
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
  return out;
}

/** Mesmo formato, a partir do resumo que o grupo recebe da API. */
export function selfStatusFromSummary(s, t = (x) => x) {
  return (s || []).map((e, i) => {
    if (e.k === "symbol") {
      const m = symbolMeta({ name: e.n, customName: e.t });
      return { key: `g${i}`, kind: "symbol", title: `${m.prefix || "Símbolo"} ${m.title}${m.options && e.ch != null ? ` (${m.options[e.ch]})` : ""}`, color: m.color, text: e.x || (SYMBOLS[e.n] ? t(`${e.n}_desc`) : ""), duration: "Até ser destruído" };
    }
    return {
      key: `g${i}`,
      kind: SELF_KIND[e.k] ? e.k : "other",
      title: e.k === "dance" ? t(e.t) : e.t,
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
  else if (r.type === "dance") endSelfDance(setPlayer, r.cls, r.idx);
}
