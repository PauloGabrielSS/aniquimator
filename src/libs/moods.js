// Emoções dos personagens e NPCs: aparecem como um balão de pensamento no retrato
// (mesa, galeria e ficha). Ficam em `mood: { emoji, label }` na ficha ou no NPC.

export const MOODS = [
  ["😄", "Feliz"],
  ["🤩", "Empolgado"],
  ["😎", "Confiante"],
  ["😌", "Tranquilo"],
  ["🤔", "Pensativo"],
  ["🧐", "Curioso"],
  ["😰", "Ansioso"],
  ["😨", "Assustado"],
  ["😢", "Triste"],
  ["🥹", "Emocionado"],
  ["😡", "Furioso"],
  ["😤", "Determinado"],
  ["🤨", "Desconfiado"],
  ["😏", "Orgulhoso"],
  ["😳", "Envergonhado"],
  ["😍", "Apaixonado"],
  ["😲", "Surpreso"],
  ["😵‍💫", "Confuso"],
  ["😑", "Entediado"],
  ["😮‍💨", "Cansado"],
  ["😴", "Sonolento"],
  ["🤤", "Faminto"],
  ["🤢", "Enjoado"],
  ["🙃", "Irônico"],
].map(([emoji, label]) => ({ emoji, label }));

/** A emoção guardada, limpa (ou null). Aceita o formato curto do resumo da mesa ({ e, l }). */
export function moodOf(v) {
  if (!v || typeof v !== "object") return null;
  const emoji = String(v.emoji ?? v.e ?? "").slice(0, 16);
  const label = String(v.label ?? v.l ?? "").slice(0, 30);
  return emoji || label ? { emoji: emoji || "💭", label } : null;
}
