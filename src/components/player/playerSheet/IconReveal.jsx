import React, { useEffect, useRef, useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Botão só com o ícone, que cresce para a direita e mostra o nome com o mouse em
 * cima ou o foco do teclado. Em tela de toque, o primeiro toque mostra o nome e o
 * segundo aciona, para ninguém disparar algo sem saber o que é.
 */
export default function IconReveal({ icon: Icon, label, hint, onClick, active, className }) {
  const [open, setOpen] = useState(false);
  const pointer = useRef("mouse");
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const press = () => {
    if (pointer.current === "touch" && !open) {
      setOpen(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setOpen(false), 4000);
      return;
    }
    clearTimeout(timer.current);
    if (pointer.current === "touch") setOpen(false);
    onClick();
  };
  return (
    <Tooltip delayDuration={900}>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-pressed={active}
          data-open={open || undefined}
          onPointerDown={(e) => (pointer.current = e.pointerType)}
          onPointerEnter={(e) => e.pointerType !== "touch" && setOpen(true)}
          onPointerLeave={(e) => e.pointerType !== "touch" && setOpen(false)}
          onKeyDown={() => (pointer.current = "key")}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setOpen(true)}
          onBlur={() => setOpen(false)}
          onClick={press}
          className={cn("inline-flex h-9 min-w-9 items-center justify-center rounded-lg border bg-background px-2 text-sm font-medium shadow-xs outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring", active && "border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300", className)}
        >
          <Icon className="size-4.5 shrink-0" />
          <span aria-hidden className={cn("grid transition-[grid-template-columns,opacity] duration-200 ease-out", open ? "grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0")}>
            <span className="overflow-hidden whitespace-nowrap"><span className="pl-1.5 pr-0.5">{label}</span></span>
          </span>
        </button>
      </TooltipTrigger>
      {hint && <TooltipContent className="max-w-72">{hint}</TooltipContent>}
    </Tooltip>
  );
}
