// Extras da barra superior ao editar um adversário: contador de pontos de
// habilidade e atalho para o compêndio de regras.
import React, { useState } from "react";
import { Search } from "lucide-react";
import { useNpc } from "../npc/NpcContext";
import ExplainSkillsSimplified from "../npc/ExplainSkillsSimplified";
import EditCompendiumModal from "../npc/EditCompendiumModal";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export default function NpcBarExtras() {
  const ctx = useNpc();
  const [open, setOpen] = useState(false);
  if (!ctx?.npcTemp) return null;
  return (
    <>
      <div className="mx-auto hidden min-w-0 justify-center sm:flex">
        <ExplainSkillsSimplified npc={ctx.npcTemp} />
      </div>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label="Abrir compêndio">
            <Search className="size-[18px]" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Compêndio</TooltipContent>
      </Tooltip>
      <EditCompendiumModal typeName="spells" open={open} onClose={() => setOpen(false)} onSave={() => {}} />
    </>
  );
}
