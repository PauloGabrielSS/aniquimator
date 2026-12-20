// Rascunho do resumo da sessão, com o que o site viu acontecer: cenas concluídas,
// combates, inimigos derrotados, recompensas e quem subiu de nível.

import { hasNextPhase, phaseNpc } from "./npcPhases";
import { scenesOf } from "./sessionPlan";

const DAY = 24 * 3600 * 1000;
const join = (list) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} e ${list[list.length - 1]}`);
const tally = (names) => {
  const n = new Map();
  names.forEach((x) => n.set(x, (n.get(x) || 0) + 1));
  return [...n].map(([x, k]) => (k > 1 ? `${x} ×${k}` : x));
};

/** Desde quando contar. Sem sessão anterior marcada, só o último dia. */
export const summarySince = (last, now = Date.now()) => last || now - DAY;

/** Combates jogados desde `since`: [{ name, rounds, fallen }]. Adversário escondido não aparece. */
export function foughtSince(encounters, npcs, since) {
  return encounters
    .map((e) => ({ e, at: Math.max(0, ...(e.logs || []).map((l) => Number(l.timestamp) || 0)) }))
    .filter((x) => x.at > since)
    .sort((a, b) => a.at - b.at)
    .map(({ e }) => ({
      name: e.name || "Combate",
      rounds: Number(e.round) || 1,
      fallen: (e.selectedNPCs || []).flatMap((s) => {
        const base = npcs.find((n) => n.id === s.id);
        const st = s.combatStats || {};
        if (!base || st.hidden || !(st.currentHp <= 0)) return [];
        const npc = phaseNpc(base, st.phase);
        return hasNextPhase(npc) ? [] : [npc.name || "Sem nome"];
      }),
    }));
}

/** rewards: [{ to, kind, name, quantity, amount }]; levels: nomes de quem subiu de nível. */
export function sessionSummary({ encounters = [], npcs = [], plans = [], rewards = [], levels = [], since }) {
  const out = [];
  const scenes = plans.flatMap((p) => scenesOf(p)).filter((s) => s.done && s.doneAt > since && s.title).sort((a, b) => a.doneAt - b.doneAt);
  if (scenes.length) out.push(`**Cenas:** ${join(scenes.map((s) => s.title))}.`);
  const fights = foughtSince(encounters, npcs, since);
  if (fights.length) {
    const lines = fights.map((f) => `- ${f.name}, ${f.rounds} ${f.rounds === 1 ? "rodada" : "rodadas"}${f.fallen.length ? `. Derrotados: ${join(tally(f.fallen))}` : ""}.`);
    out.push(`**Combates**\n${lines.join("\n")}`);
  }
  if (rewards.length) {
    const by = new Map();
    const zenit = new Map();
    rewards.forEach((r) => {
      if (r.kind === "zenit") zenit.set(r.to, (zenit.get(r.to) || 0) + (r.amount || 0));
      else by.set(r.to, [...(by.get(r.to) || []), ...Array(Math.min(20, r.quantity || 1)).fill(r.name || "Item")]);
    });
    const who = [...new Set([...by.keys(), ...zenit.keys()])];
    out.push(`**Tesouros**\n${who.map((w) => `- ${w}: ${join([...tally(by.get(w) || []), ...(zenit.get(w) ? [`${zenit.get(w)} zênites`] : [])])}.`).join("\n")}`);
  }
  if (levels.length) out.push(`**Sobem de nível:** ${join(levels)}.`);
  return out.join("\n\n");
}
