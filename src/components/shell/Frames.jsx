import React from "react";
import { cn } from "@/lib/utils";

// Molduras da ficha Moderna. Cada uma tem um lugar só: côncava no card principal, dupla no que se lê de perto
// (retrato e página aberta) e título na linha nos grupos. O resto segue com a linha simples.

const R = 14;
/** Recorta um quarto de círculo em cada canto. Vai no próprio card, para o fundo acompanhar a moldura. */
const cut = (r) => {
  const corners = ["0 0", "100% 0", "0 100%", "100% 100%"].map((at) => `radial-gradient(circle ${r}px at ${at}, transparent ${r - 0.5}px, #000 ${r}px)`).join(", ");
  return { maskImage: corners, WebkitMaskImage: corners, maskComposite: "intersect", WebkitMaskComposite: "source-in" };
};
export const CONCAVE = cut(R);

const Line = ({ className, color, width }) => (
  <span className={cn("absolute overflow-hidden", className)} style={{ ...cut(R), boxShadow: `inset 0 0 0 ${width}px ${color}` }}>
    {["left-0 top-0 -translate-x-1/2 -translate-y-1/2", "right-0 top-0 translate-x-1/2 -translate-y-1/2", "bottom-0 left-0 -translate-x-1/2 translate-y-1/2", "bottom-0 right-0 translate-x-1/2 translate-y-1/2"].map((at) => (
      <span key={at} className={cn("absolute box-border rounded-full", at)} style={{ width: 2 * (R + width), height: 2 * (R + width), border: `${width}px solid ${color}` }} />
    ))}
  </span>
);

/** Canto côncavo com uma linha fina por dentro. O card precisa de `relative` e do recorte `CONCAVE`. */
export const ConcaveFrame = () => (
  <span aria-hidden="true" data-frame="concave" className="pointer-events-none absolute inset-0 z-10">
    <Line className="inset-0" color="color-mix(in oklab, var(--primary) 75%, var(--card))" width={1.5} />
    <Line className="inset-[5px]" color="var(--border)" width={1} />
  </span>
);

/** Segunda linha da moldura dupla, por dentro da borda. O bloco precisa de `relative`. */
export const InnerLine = ({ color }) => <span aria-hidden="true" data-frame="double" className="pointer-events-none absolute inset-1 rounded-lg border" style={{ borderColor: color }} />;

/** Grupo com o título dentro da linha de cima. */
export const TitledFrame = ({ title, label = title, className, children }) => (
  <fieldset aria-label={label} className={cn("m-0 min-w-0 rounded-xl border px-2 pb-1.5 pt-0", className)}>
    <legend data-luxo="title" className="ml-1.5 px-1.5 text-xs font-semibold leading-4 text-primary">{title}</legend>
    {children}
  </fieldset>
);
