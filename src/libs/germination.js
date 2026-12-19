// Relógio de germinação do Floralista (Natural Fantasy, p. 139–141): 4 seções.
// Ele para em 0–3; ao preencher a 4ª, a magissemente sai do jardim e o relógio zera.
export const LAST_STAGE = 3;

/** Seções preenchidas. Fichas antigas podem ter ficado paradas em 4. */
export const germination = (data) => Math.max(0, Math.min(LAST_STAGE, Number(data?.growthClock) || 0));

/** O que muda na ficha ao avançar uma seção; `left` é a magissemente que saiu. */
export function advanceGermination(data) {
  const next = germination(data) + 1;
  if (next <= LAST_STAGE) return { patch: { growthClock: next }, left: null };
  return { patch: { growthClock: 0, currentMagiseed: null }, left: data.currentMagiseed || null };
}
