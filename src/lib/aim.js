import { useEffect, useState } from "react";

// Alvo escolhido tocando no cartão de um adversário (tela do jogador). Fica só nesta aba:
// ataques, feitiços e outras ações já abrem com ele marcado.
let aim = null;
const subs = new Set();

export const getAim = () => aim;
export function setAim(key) {
  aim = key || null;
  subs.forEach((f) => f(aim));
}
export function useAim() {
  const [a, setA] = useState(aim);
  useEffect(() => {
    subs.add(setA);
    return () => subs.delete(setA);
  }, []);
  return a;
}
/** Alvos iniciais de um formulário: o alvo mirado, se ainda estiver no combate. */
export const aimedIn = (npcs = [], fallback = []) => (aim && npcs.some((n) => n.key === aim) ? [aim] : fallback);
