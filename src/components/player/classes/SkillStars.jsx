// Nível de uma habilidade em estrelas. Arquivo próprio para o aviso de habilidade da mesa
// (SkillFlash, sempre carregado) não puxar o cartão de classe inteiro.
import React from "react";
import { cn } from "@/lib/utils";

function SparkStar({ on, plain, className }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn(className, "shrink-0 transition-colors")}>
      <path
        d="M12 1.5c.7 5.6 3.9 9.1 10.5 10.5-6.6 1.4-9.8 4.9-10.5 10.5-.7-5.6-3.9-9.1-10.5-10.5C8.1 10.6 11.3 7.1 12 1.5Z"
        className={on && plain ? "fill-current stroke-current" : on ? "fill-amber-400 stroke-amber-500/70 dark:fill-amber-300 dark:stroke-amber-200/40" : "fill-foreground/[0.07] stroke-foreground/25"}
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Nível da habilidade em estrelas: douradas até o nível atual (ou na cor do texto, com `plain`), vazias até o máximo. */
export function SkillStars({ current, max, size = "size-4", plain = false }) {
  const total = Math.max(1, max || 1);
  return (
    <span className="flex shrink-0 items-center gap-0.5" role="img" aria-label={`Nível ${current} de ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <SparkStar key={i} on={i < current} plain={plain} className={size} />
      ))}
    </span>
  );
}
