import { useEffect, useState } from "react";

/**
 * Versão desfocada do plano de fundo, para os cards de vidro: a imagem reduzida e borrada num
 * canvas (uma vez por imagem). Link de outro site sem permissão de leitura fica sem desfoque.
 */
export default function useBlurred(src) {
  const [out, setOut] = useState("");
  useEffect(() => {
    setOut("");
    if (!src) return;
    let gone = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const w = 480;
        const h = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * w));
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        ctx.filter = "blur(10px) saturate(1.2)";
        // Desenha um pouco maior para a borda borrada não escurecer.
        ctx.drawImage(img, -20, -20, w + 40, h + 40);
        if (!gone) setOut(c.toDataURL("image/jpeg", 0.8));
      } catch {
        /* imagem de outro site: fica a original */
      }
    };
    img.src = src;
    return () => {
      gone = true;
    };
  }, [src]);
  return out;
}
