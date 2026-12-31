// Emoções dos personagens e NPCs: aparecem como um balão de pensamento no retrato
// (mesa, galeria e ficha). Ficam em `mood: { emoji, label }` na ficha ou no NPC.

export const MOODS = [
  ["😄", "Feliz"],
  ["🤩", "Empolgado(a)"],
  ["😎", "Confiante"],
  ["😌", "Tranquilo(a)"],
  ["🤔", "Pensativo(a)"],
  ["🧐", "Curioso(a)"],
  ["😰", "Ansioso(a)"],
  ["😨", "Assustado(a)"],
  ["😢", "Triste"],
  ["🥹", "Emocionado(a)"],
  ["😡", "Furioso(a)"],
  ["😤", "Determinado(a)"],
  ["🤨", "Desconfiado(a)"],
  ["😏", "Orgulhoso(a)"],
  ["😳", "Envergonhado(a)"],
  ["😍", "Apaixonado(a)"],
  ["😲", "Surpreso(a)"],
  ["😵‍💫", "Confuso(a)"],
  ["😑", "Entediado(a)"],
  ["😮‍💨", "Cansado(a)"],
  ["😴", "Sonolento(a)"],
  ["🤤", "Faminto(a)"],
  ["🤢", "Enjoado(a)"],
  ["🙃", "Irônico(a)"],
].map(([emoji, label]) => ({ emoji, label }));

/** A emoção guardada, limpa (ou null). Aceita o formato curto do resumo da mesa ({ e, l }). */
export function moodOf(v) {
  if (!v || typeof v !== "object") return null;
  const emoji = String(v.emoji ?? v.e ?? "").slice(0, 16);
  const saved = String(v.label ?? v.l ?? "").slice(0, 30);
  // Fichas antigas guardam "Ansioso": aparecem como "Ansioso(a)".
  const label = MOODS.some((m) => m.label === `${saved}(a)`) ? `${saved}(a)` : saved;
  return emoji || label ? { emoji: emoji || "💭", label } : null;
}
