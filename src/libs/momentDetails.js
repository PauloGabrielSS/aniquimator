// O que um momento (cena, descanso, sessão) muda em uma ficha, com os nomes: é o que
// o "i" das confirmações mostra. Compara a ficha de antes com a de depois, então
// acompanha sozinho o que applyMoment fizer.
import { playerCounters } from "./classResources";
import { companionOf } from "./companion";
import { applyMoment, endsAt } from "./moments";
import { CONDITIONS } from "./playerDerived";
import { LIMITS } from "./skillLimits";

const label = (x, t) => x?.customName || t(x?.name || "") || "";

/** [{ title, items: [texto] }]. `effects`: efeitos do grupo nesta ficha. `after`: ficha pronta, se já foi calculada. */
export function momentDetails(a, kind, { t = (x) => x, effects = [], after } = {}) {
  const b = after || applyMoment(a, kind);
  const kinds = [].concat(kind);
  const back = Object.entries(a.uses || {})
    .filter(([k]) => !b.uses?.[k])
    .map(([k, u]) => `${t(k.replace(/^h:/, ""))}${LIMITS[u.k] ? ` (${LIMITS[u.k].toLowerCase()})` : ""}`);

  const over = (a.selfEffects || []).filter((e) => !(b.selfEffects || []).some((x) => x.id === e.id)).map((e) => e.title);
  effects.filter((e) => kinds.some((k) => endsAt(e.duration, k))).forEach((e) => over.push(`${e.title}${e.fromName ? `, de ${e.fromName}` : ""}`));
  (a.classes || []).forEach((c, i) =>
    (c.spells || []).forEach((s, j) => {
      const n = b.classes?.[i]?.spells?.[j] || {};
      if (!s) return;
      if (s.activeDance && !n.activeDance) over.push(`Dança: ${label(s.activeDance, t)}`);
      if (s.activeForms?.length && !n.activeForms?.length) over.push(`Terioformas: ${s.activeForms.map((f) => label(f, t)).join(", ")}`);
      if (s.currentMagiseed && !n.currentMagiseed) over.push(`Magissemente no jardim: ${label(s.currentMagiseed, t)}`);
      if (s.spellType === "deck" && s.hand?.length && !n.hand?.length) over.push(`${s.hand.length === 1 ? "A carta" : `As ${s.hand.length} cartas`} da mão ${s.hand.length === 1 ? "volta" : "voltam"} ao baralho`);
    })
  );
  if (a.arcanum && !b.arcanum) over.push(`Arcano: ${label(a.arcanum, t)}`);
  if (a.magicFormActive && !b.magicFormActive) over.push("Transformação mágica");

  const zero = playerCounters(a).filter((c) => c.current && !(Number(b.counters?.[c.key]) || 0)).map((c) => `${t(c.name)}: ${c.current} → 0`);
  if (a.zeroPower?.clock && !b.zeroPower?.clock) zero.push("Relógio do Poder Zero");
  if (a.alchemyLog?.length && !b.alchemyLog) zero.push("Histórico de misturas da cena");
  if (a.fabulaLog?.length && !b.fabulaLog) zero.push(`Conta de Pontos de Fabula gastos (${a.fabulaLog.length})`);

  const gain = [];
  [["hp", "PV"], ["mp", "PM"], ["ip", "PI"]].forEach(([k, name]) => {
    const [x, y] = [a.stats?.[k]?.current, b.stats?.[k]?.current];
    if (x !== undefined && x !== y) gain.push(`${name}: ${x} → ${y}`);
  });
  const cured = CONDITIONS.filter((c) => a.statuses?.[c.key] && !b.statuses?.[c.key]).map((c) => c.name);
  if (cured.length) gain.push(`Sem ${cured.length === 1 ? "a condição" : "as condições"}: ${cured.join(", ")}`);
  const exp = (Number(b.info?.exp) || 0) - (Number(a.info?.exp) || 0);
  if (exp > 0) gain.push(`EXP: ${Number(a.info?.exp) || 0} → ${Number(b.info?.exp) || 0}`);
  const [pa, pb] = [a, b].map((p) => p.companionCombat && companionOf(p));
  if (pa && pb && (pa.hp !== pb.hp || pa.mp !== pb.mp)) gain.push(`Companheiro: PV ${pa.hp} → ${pb.hp}${pa.mp !== pb.mp ? `, PM ${pa.mp} → ${pb.mp}` : ""}`);

  return [["Voltam a ficar disponíveis", back], ["Ganha ou recupera", gain], ["Acabam", over], ["Voltam a zero", zero]].filter(([, l]) => l.length).map(([title, items]) => ({ title, items }));
}
export const countChanges = (sections) => sections.reduce((n, s) => n + s.items.length, 0);
