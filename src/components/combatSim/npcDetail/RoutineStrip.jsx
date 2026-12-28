import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { routineAt, routineSteps } from "../../../libs/npcRoutine";
import { STEP_ICON } from "../../npc/RoutineEditor";

/** A rotina no combate: o próximo passo em destaque. Tocar em outro passa a vez para ele. */
export default function RoutineStrip({ npc, onAt }) {
  const steps = routineSteps(npc);
  const at = routineAt(npc, steps);
  const box = useRef(null);
  useEffect(() => {
    const el = box.current?.children[at];
    if (el) box.current.scrollTo?.({ left: el.offsetLeft - (box.current.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [at]);
  return (
    <ol ref={box} aria-label="Rotina fixa" className="relative m-0 flex list-none gap-1.5 overflow-x-auto p-0.5 pb-1.5">
      {steps.map((m, i) => {
        const Icon = STEP_ICON[m.list];
        const now = i === at;
        return (
          <li key={i} className="shrink-0">
            <button type="button" aria-current={now ? "step" : undefined} title={now ? "A próxima ação" : "Passar a vez para este passo"} onClick={() => onAt(i)} className={cn("flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium outline-none transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring", now ? "border-primary bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-accent hover:text-foreground")}>
              <span className="tabular-nums opacity-70">{i + 1}</span> <Icon className="size-3.5" /> <span className="max-w-32 truncate">{m.name}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
