import React, { useEffect, useRef, useState } from "react";
import { BedDouble, CalendarCheck, Clapperboard, TimerReset, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "@/components/shell/toast";
import { removeGroupEffect } from "@local-db/groups";
import { MOMENTS, applyMoment, endsAt, followGroups, momentSummary, undoMoment } from "../../../libs/moments";

const BUTTONS = [
  ["turn", TimerReset, "Começou o seu turno: libera as habilidades de uma vez por turno ou rodada e encerra danças e efeitos até o seu próximo turno."],
  ["scene", Clapperboard, "Libera as habilidades de uma vez por cena ou conflito, encerra o que dura até o fim da cena e zera os contadores de cena."],
  ["rest", BedDouble, "Recupera todos os PV e PM, cura as condições, libera as habilidades de uma vez por descanso e encerra a cena. Os PI não voltam."],
  ["session", CalendarCheck, "Encerra a cena e libera as habilidades de uma vez por sessão."],
];

/** Botões de turno, cena, descanso e sessão, com resumo do que mudou e Desfazer. */
export default function MomentBar({ player, setPlayer, effects = [] }) {
  const [last, setLast] = useState(null); // { kind, before, text }
  const run = async (kind) => {
    const after = applyMoment(player, kind);
    const parts = momentSummary(player, after);
    setPlayer((p) => applyMoment(p, kind));
    // Efeitos que o grupo pôs nesta ficha: os do turno dependem de quem aplicou.
    const over = kind === "turn" ? [] : effects.filter((e) => endsAt(e.duration, kind));
    const names = [];
    for (const e of over) {
      try {
        await removeGroupEffect(e.groupId, e.id);
        names.push(e.title);
      } catch {
        toast.error(`Não deu para encerrar ${e.title}. Tente removê-lo em Efeitos ativos.`);
      }
    }
    if (names.length) parts.push(`do grupo: ${names.join(", ")}`);
    setLast({ kind, before: player, text: parts.length ? parts.join(" · ") : "nada para encerrar ou liberar" });
  };
  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-auto sm:flex-1">
      <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap" role="group" aria-label="Momentos da sessão">
        {BUTTONS.map(([kind, Icon, hint]) => (
          <Tooltip key={kind}>
            <TooltipTrigger asChild>
              <Button variant="outline" size="sm" onClick={() => run(kind)}>
                <Icon /> {MOMENTS[kind]}
              </Button>
            </TooltipTrigger>
            <TooltipContent className="max-w-72">{hint}</TooltipContent>
          </Tooltip>
        ))}
      </div>
      {last && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border bg-muted/50 px-2.5 py-1 text-xs" role="status">
          <span className="min-w-0 flex-1">
            <b>{MOMENTS[last.kind]}:</b> {last.text}
          </span>
          <Button
            size="sm"
            variant="ghost"
            className="h-6 px-2 text-xs"
            title="Devolve a ficha ao que era antes do botão. Efeitos do grupo encerrados não voltam."
            onClick={() => {
              setPlayer((p) => undoMoment(p, last.before));
              setLast(null);
            }}
          >
            <Undo2 className="size-3" /> Desfazer
          </Button>
          <button type="button" aria-label="Fechar resumo" onClick={() => setLast(null)} className="text-muted-foreground hover:text-foreground">
            <X className="size-3.5" />
          </button>
        </p>
      )}
    </div>
  );
}

/** Aplica na ficha aberta do dono os momentos que o mestre marcou no grupo. */
export function useGroupMoments(player, setPlayer, enabled, groups) {
  const told = useRef("");
  useEffect(() => {
    if (!enabled || !player?.id) return;
    const r = followGroups(player, groups);
    if (!r) return;
    setPlayer((p) => followGroups(p, groups)?.next || p);
    const sig = JSON.stringify(r.next.momentsDone);
    if (r.kinds.length && told.current !== sig) {
      told.current = sig;
      const parts = momentSummary(player, r.next);
      toast(`O mestre marcou: ${r.kinds.map((k) => (k === "rest" ? "descanso" : MOMENTS[k].toLowerCase())).join(" e ")}${parts.length ? ` (${parts.join("; ")})` : ""}`, "info", 8000);
    }
  }, [player, groups, enabled, setPlayer]);
}
