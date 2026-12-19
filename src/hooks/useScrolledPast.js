import { useEffect, useState } from "react";

/** `true` quando o marcador `el` já subiu além de `top` px do alto da janela. `el` nulo = `false`. */
export default function useScrolledPast(el, top) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    setPast(false);
    if (!el || typeof IntersectionObserver === "undefined") return;
    // Margem enorme embaixo: um salto direto ao topo também conta como "voltou".
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting && e.boundingClientRect.top < top), { rootMargin: `-${top}px 0px 1000000px 0px` });
    io.observe(el);
    return () => io.disconnect();
  }, [el, top]);
  return past;
}
