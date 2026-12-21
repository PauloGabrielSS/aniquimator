import type { CSSProperties, HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * Shine Border, do Magic UI (https://magicui.design/docs/components/shine-border),
 * com a mesma interface: `borderWidth`, `duration` e `shineColor` (uma cor ou
 * várias). Um brilho corre pela borda do pai, que precisa de `relative`; não
 * pega cliques e acompanha o arredondamento do pai. A animação (`aq-shine`, em
 * tailwind.css) para com a intensidade "nenhuma" ou "suave" e com
 * "reduzir movimento".
 */
interface ShineBorderProps extends HTMLAttributes<HTMLDivElement> {
  borderWidth?: number;
  duration?: number;
  shineColor?: string | string[];
}

export function ShineBorder({ borderWidth = 1, duration = 14, shineColor = "#000000", className, style, ...props }: ShineBorderProps) {
  return (
    <div
      aria-hidden="true"
      data-slot="shine-border"
      className={cn("aq-shine pointer-events-none absolute inset-0 z-[1] size-full rounded-[inherit]", className)}
      style={
        {
          "--border-width": `${borderWidth}px`,
          "--duration": `${duration}s`,
          backgroundImage: `radial-gradient(transparent, transparent, ${Array.isArray(shineColor) ? shineColor.join(",") : shineColor}, transparent, transparent)`,
          ...style,
        } as CSSProperties
      }
      {...props}
    />
  );
}
