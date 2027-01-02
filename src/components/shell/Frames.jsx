import React from "react";
import { cn } from "@/lib/utils";

// Molduras da ficha Moderna. Cada uma tem o seu lugar: linha dupla no card principal, no retrato e na página aberta,
// e título na linha nos grupos. O resto segue com a linha simples.

/** Segunda linha da moldura dupla, por dentro da borda. O bloco precisa de `relative`. */
export const InnerLine = ({ color, className }) => <span aria-hidden="true" data-frame="double" className={cn("pointer-events-none absolute inset-1 rounded-lg border", className)} style={{ borderColor: color }} />;

/** Grupo com o título dentro da linha de cima. */
export const TitledFrame = ({ title, label = title, className, children }) => (
  <fieldset aria-label={label} className={cn("m-0 min-w-0 rounded-xl border px-2 pb-1.5 pt-0", className)}>
    <legend data-luxo="title" className="ml-1.5 px-1.5 text-xs font-semibold leading-4 text-primary">{title}</legend>
    {children}
  </fieldset>
);
