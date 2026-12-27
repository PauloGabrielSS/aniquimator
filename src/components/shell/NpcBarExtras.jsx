// Extras da barra superior ao editar um adversário: contador de pontos de
// habilidade e atalho para o compêndio de regras.
import React, { Suspense, lazy, useState } from "react";
import { ChevronDown, Search, Star } from "lucide-react";
import { useNpc } from "../npc/NpcContext";
import { SkillBreakdown, fmtSP, useNpcSkillData } from "../npc/NpcSkillMeter";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// O compêndio (catálogos inteiros) só carrega quando a pessoa abre.
const EditCompendiumModal = lazy(() => import("../npc/EditCompendiumModal"));

export default function NpcBarExtras() {
  const ctx = useNpc();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (!ctx?.npcTemp) return null;
  return (
    <>
      <div className="mx-auto hidden min-w-0 justify-center sm:flex">
        <SkillChip npc={ctx.npcTemp} />
      </div>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" onClick={() => (setLoaded(true), setOpen(true))} aria-label="Abrir compêndio">
            <Search className="size-[18px]" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Compêndio</TooltipContent>
      </Tooltip>
      {loaded && (
        <Suspense fallback={null}>
          <EditCompendiumModal typeName="spell" open={open} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>
  );
}

/** Medidor compacto de pontos de habilidade para a barra do topo. */
function SkillChip({ npc }) {
  const data = useNpcSkillData(npc);
  const left = data.avail - data.used;
  const tone = left < 0 ? "over" : left === 0 ? "exact" : "free";
  const pct = data.avail ? Math.min(100, (data.used / data.avail) * 100) : data.used ? 100 : 0;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "group flex h-9 items-center gap-2.5 rounded-full border bg-card/80 py-1 pl-1.5 pr-2.5 text-left shadow-sm backdrop-blur transition-colors hover:bg-muted",
            tone === "over" && "border-rose-500/60"
          )}
          aria-label="Pontos de habilidade"
        >
          <span className={cn("grid size-6 place-items-center rounded-full text-white", tone === "over" ? "bg-rose-500" : tone === "exact" ? "bg-emerald-500" : "bg-primary")}>
            <Star className="size-3.5" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[0.625rem] font-medium text-muted-foreground">Pontos de habilidade</span>
            <span className="mt-0.5 flex items-center gap-1.5">
              <span className="text-sm font-bold tabular-nums">
                {fmtSP(data.used)}
                <span className="font-medium text-muted-foreground">/{fmtSP(data.avail)}</span>
              </span>
              <span className="h-1.5 w-14 overflow-hidden rounded-full bg-muted">
                <span
                  className={cn("block h-full rounded-full", tone === "over" ? "bg-rose-500" : tone === "exact" ? "bg-emerald-500" : "bg-primary")}
                  style={{ width: `${pct}%` }}
                />
              </span>
            </span>
          </span>
          <ChevronDown className="size-3.5 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="tw w-72" align="center">
        <p
          className={cn(
            "mb-2 text-sm font-semibold",
            tone === "over" ? "text-rose-700 dark:text-rose-400" : tone === "exact" ? "text-emerald-700 dark:text-emerald-400" : ""
          )}
        >
          {tone === "over" ? `${fmtSP(-left)} acima do limite` : tone === "exact" ? "Tudo distribuído" : `${fmtSP(left)} para gastar`}
        </p>
        <SkillBreakdown data={data} className="grid-cols-2" />
      </PopoverContent>
    </Popover>
  );
}
