import { useLayoutEffect } from "react";

// O que flutua no pé da tela se empilha, em vez de cobrir um ao outro. Cada andar
// conta a sua altura numa variável do <html>, e o CSS (`aq-above-island`,
// `aq-above-card`, `aq-above-all`) põe o de cima mais alto. De baixo para cima:
// ilha de situação ou de preparo, golpe e "sua vez", combate aberto, mensagens curtas.
const VAR = { status: "--aniq-status-h", prep: "--aniq-prep-top", card: "--aniq-card-h", live: "--aniq-live-h" };
const floors = { status: new Map(), prep: new Map(), card: new Map(), live: new Map() };

/** Altura de um andar em px; 0 tira. `key` separa duas peças no mesmo andar (vale a maior). */
export function setFloor(name, key, px) {
  const all = floors[name];
  if ((all.get(key) || 0) === px) return;
  if (px) all.set(key, px);
  else all.delete(key);
  const max = Math.max(0, ...all.values());
  if (max) document.documentElement.style.setProperty(VAR[name], `${max}px`);
  else document.documentElement.style.removeProperty(VAR[name]);
}

/** O aviso em `ref` ocupa o andar enquanto estiver na tela. */
export function useFloor(name, ref) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setFloor(name, ref, el.offsetHeight + 8);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      ro.disconnect();
      setFloor(name, ref, 0);
    };
  }, [name, ref]);
}
