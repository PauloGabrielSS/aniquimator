import React, { useEffect, useRef, useState } from "react";
import { BedDouble, CalendarCheck, Clapperboard, FlaskConical, Handshake, TimerReset, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shell/toast";
import { groupAllows, removeGroupEffect, useGroups } from "@local-db/groups";
import IconReveal from "./IconReveal";
import { openGroupCheck } from "@local-db/checks";
import { MOMENTS, applyMoment, endsAt, followGroups, momentSummary, undoMoment } from "../../../libs/moments";
import { sessionExp } from "../../../libs/fabula";

const BUTTONS = [
  ["turn", TimerReset, "Começou o seu turno: libera as habilidades de uma vez por turno ou rodada e encerra danças e efeitos até o seu próximo turno."],
  ["scene", Clapperboard, "Libera as habilidades de uma vez por cena ou conflito, encerra o que dura até o fim da cena e zera os contadores de cena."],
  ["rest", BedDouble, "Recupera todos os PV e PM, cura as condições, libera as habilidades de uma vez por descanso e encerra a cena. Os PI não voltam."],
  ["session", CalendarCheck, "Encerra a cena, libera as habilidades de uma vez por sessão e zera a conta de Pontos de Fabula gastos. Em grupo, o mestre encerra por todos e entrega a EXP."],
];

/** Botões de turno, cena, descanso e sessão, com resumo do que mudou e Desfazer. */
export default function MomentBar({ player, setPlayer, effects = [], simulation, onSimulation, onlySimulation }) {
  const [last, setLast] = useState(null); // { kind, before, text }
  const { groups } = useGroups();
  const table = (groups || []).find((g) => (player.groups || []).includes(g.id) && groupAllows(g, "groupChecks"));
  const run = async (kind) => {
    const after = applyMoment(player, kind);
    const parts = momentSummary(player, after);
    setPlayer((p) => applyMoment(p, kind));
    // Efeitos que o grupo pôs nesta ficha: os do turno dependem de quem aplicou.
    const over = kind === "turn" || simulation ? [] : effects.filter((e) => endsAt(e.duration, kind));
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
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Momentos da sessão">
        {!onlySimulation && BUTTONS.map(([kind, Icon, hint]) => <IconReveal key={kind} icon={Icon} label={MOMENTS[kind]} hint={hint} onClick={() => run(kind)} />)}
        {table && !simulation && !onlySimulation && <IconReveal icon={Handshake} label="Teste em grupo" hint="Liderar ou chamar um teste com a mesa." onClick={() => openGroupCheck({ groupId: table.id, charId: player.id })} />}
        {onSimulation && <IconReveal icon={FlaskConical} active={!!simulation} label={simulation ? "Sair da simulação" : "Modo simulação"} hint="Experimente à vontade: nada é salvo na ficha nem vai para a mesa. Recarregar a página também sai." onClick={() => onSimulation(!simulation)} />}
      </div>
      {last && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border bg-muted/50 px-2.5 py-1 text-xs" role="status">
          <span className="min-w-0 flex-1">
            <b>{MOMENTS[last.kind]}:</b> {last.text}
          </span>
          {last.kind === "session" && !(player.groups || []).length && !last.exp && (
            <Button size="sm" variant="outline" className="h-6 px-2 text-xs" title="5 de EXP pela sessão, mais os pontos que você gastou" onClick={() => {
              const won = sessionExp({ fabula: (last.before.fabulaLog || []).length });
              setPlayer((p) => ({ ...p, info: { ...p.info, exp: (Number(p.info?.exp) || 0) + won } }));
              setLast({ ...last, exp: won, text: `${last.text} · +${won} EXP` });
            }}>
              Somar {sessionExp({ fabula: (last.before.fabulaLog || []).length })} EXP
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="h-6 px-2 text-xs"
            title="Devolve a ficha ao que era antes do botão. Efeitos do grupo encerrados não voltam."
            onClick={() => {
              setPlayer((p) => undoMoment(last.exp ? { ...p, info: { ...p.info, exp: Math.max(0, (Number(p.info?.exp) || 0) - last.exp) } } : p, last.before));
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
    if ((r.kinds.length || r.exp) && told.current !== sig) {
      told.current = sig;
      const parts = momentSummary(player, r.next);
      if (r.exp) {
        const total = Number(r.next.info?.exp) || 0;
        const marked = r.kinds.includes("session") ? "Fim da sessão: " : "";
        toast(`${marked}${player.name || "Personagem"} ganhou ${r.exp} EXP (total ${total}).${total >= 10 && player.lvl < 50 ? " Já dá para subir de nível em Informações." : ""}${parts.length ? ` Também: ${parts.join("; ")}.` : ""}`, "success", 12000);
      } else toast(`O mestre marcou: ${r.kinds.map((k) => (k === "rest" ? "descanso" : MOMENTS[k].toLowerCase())).join(" e ")}${parts.length ? ` (${parts.join("; ")})` : ""}`, "info", 8000);
    }
  }, [player, groups, enabled, setPlayer]);
}
