import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { BedDouble, CalendarCheck, Clapperboard, FlaskConical, Handshake, TimerReset, Undo2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shell/toast";
import { groupAllows, removeGroupEffect, useGroups } from "@local-db/groups";
import IconReveal from "./IconReveal";
import { openGroupCheck } from "@local-db/checks";
import { MOMENTS, applyMoment, endsAt, followGroups, momentSummary, undoMoment } from "../../../libs/moments";
import { sessionExp } from "../../../libs/fabula";
import { momentDetails } from "../../../libs/momentDetails";
import { askMoment } from "@/components/shell/MomentAsk";
import { useTranslate } from "../../../translation/translate";

const BUTTONS = [
  ["turn", TimerReset, "Começou o seu turno: libera as habilidades de uma vez por turno ou rodada e encerra danças e efeitos até o seu próximo turno."],
  ["scene", Clapperboard, "Libera as habilidades de uma vez por cena ou conflito, encerra o que dura até o fim da cena e zera os contadores de cena."],
  ["rest", BedDouble, "Recupera todos os PV e PM, cura as condições, libera as habilidades de uma vez por descanso e encerra a cena. Os PI não voltam."],
  ["session", CalendarCheck, "Encerra a cena, libera as habilidades de uma vez por sessão e zera a conta de Pontos de Fabula gastos. Em grupo, o mestre encerra por todos e entrega a EXP."],
];

const ASK = {
  scene: ["scene", "Encerrar a cena?", "As habilidades de uma vez por cena voltam, e acaba o que durava até o fim dela. Vale só para esta ficha.", "Encerrar cena"],
  rest: ["rest", "Descansar?", "PV e PM ficam cheios, as condições acabam e a cena é encerrada. Os PI não voltam. Vale só para esta ficha.", "Descansar"],
  session: ["session", "Encerrar a sessão?", "A cena é encerrada e as habilidades de uma vez por sessão voltam. Vale só para esta ficha.", "Encerrar sessão"],
};

export const MOMENT_BUTTONS = BUTTONS;

/**
 * Turno, cena, descanso e sessão, com resumo do que mudou e Desfazer.
 * `hideButtons`: os botões ficam no menu "⋯" da ficha, que chama `ref.run(kind)` e
 * `ref.groupCheck()`; aqui sobra só o resumo depois de usar.
 */
const MomentBar = forwardRef(function MomentBar({ player, setPlayer, effects = [], simulation, onSimulation, onlySimulation, hideButtons = false }, ref) {
  const [last, setLast] = useState(null); // { kind, before, text }
  const { groups } = useGroups();
  const table = (groups || []).find((g) => (player.groups || []).includes(g.id) && groupAllows(g, "groupChecks"));
  const { t } = useTranslate();
  const run = async (kind) => {
    // Efeitos que o grupo pôs nesta ficha: os do turno dependem de quem aplicou.
    const over = kind === "turn" || simulation ? [] : effects.filter((e) => endsAt(e.duration, kind));
    // Tudo na ficha tem Desfazer, então vai direto. Só pergunta antes quando vai
    // encerrar efeitos da mesa, que o Desfazer não traz de volta.
    if (over.length) {
      const [icon, title, text, confirm] = ASK[kind];
      const people = [{ id: player.id, sections: momentDetails(player, kind, { t, effects }) }];
      if (!(await askMoment({ icon, title, text: `${text} Os efeitos da mesa que acabam aqui não voltam com Desfazer.`, confirm, people }))) return;
    }
    const after = applyMoment(player, kind);
    const parts = momentSummary(player, after);
    setPlayer((p) => applyMoment(p, kind));
    const names = [];
    for (const e of over) {
      try {
        await removeGroupEffect(e.groupId, e.id);
        names.push(e.title);
      } catch {
        toast.error(`Não deu para encerrar ${e.title}. Tente removê-lo em Efeitos ativos.`);
      }
    }
    if (names.length) parts.push(`da mesa: ${names.join(", ")}`);
    setLast({ kind, before: player, text: parts.length ? parts.join(" · ") : "nada para encerrar ou liberar" });
  };
  useImperativeHandle(ref, () => ({
    run,
    groupCheck: table && !simulation && !onlySimulation ? () => openGroupCheck({ groupId: table.id, charId: player.id }) : null,
  }));
  if (hideButtons && !last) return null;
  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-auto sm:flex-1">
      {!hideButtons && <div className="flex flex-wrap gap-1.5" role="group" aria-label="Momentos da sessão">
        {!onlySimulation && BUTTONS.map(([kind, Icon, hint]) => <IconReveal key={kind} icon={Icon} label={MOMENTS[kind]} hint={hint} onClick={() => run(kind)} />)}
        {table && !simulation && !onlySimulation && <IconReveal icon={Handshake} label="Teste em grupo" hint="Liderar ou chamar um teste com a mesa." onClick={() => openGroupCheck({ groupId: table.id, charId: player.id })} />}
        {onSimulation && <IconReveal icon={FlaskConical} active={!!simulation} label={simulation ? "Sair da simulação" : "Modo simulação"} hint="Experimente à vontade: nada é salvo na ficha nem vai para a mesa. Recarregar a página também sai." onClick={() => onSimulation(!simulation)} />}
      </div>}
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
            title="Devolve a ficha ao que era antes do botão. Efeitos da mesa encerrados não voltam."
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
});
export default MomentBar;

const MARKED = { scene: "o fim da cena", rest: "um descanso", session: "o fim da sessão" };
const both = (l) => (l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} e ${l[l.length - 1]}`);

/**
 * Momentos que o mestre marcou no grupo: a ficha aberta do dono pergunta antes de
 * mudar. "Agora não" deixa pendente, e a pergunta volta ao abrir a ficha de novo.
 * Esperar não estraga nada: o que foi usado depois da marcação continua valendo.
 */
export function useGroupMoments(player, setPlayer, enabled, groups) {
  const asked = useRef("");
  const { t } = useTranslate();
  const latest = useRef(null);
  latest.current = { groups, enabled };
  useEffect(() => {
    if (!enabled || !player?.id) return;
    const r = followGroups(player, groups);
    if (!r) return;
    // Só acompanhar o grupo, sem nada marcado: não há o que perguntar.
    if (!r.kinds.length && !r.exp) {
      setPlayer((p) => followGroups(p, groups)?.next || p);
      return;
    }
    const sig = `${player.id}:${JSON.stringify(r.next.momentsDone)}`;
    if (asked.current === sig) return;
    asked.current = sig;
    const kinds = [...new Set(r.kinds)];
    const main = ["session", "rest", "scene"].find((k) => kinds.includes(k)) || "session";
    askMoment({
      icon: main,
      title: kinds.length ? `O mestre marcou ${both(kinds.map((k) => MARKED[k]))}` : "O mestre entregou EXP",
      text: `${r.exp ? `${player.name || "Seu personagem"} ganha ${r.exp} EXP. ` : ""}Aplique para a ficha acompanhar a mesa.`,
      confirm: "Aplicar na ficha",
      cancel: "Agora não",
      people: [{ id: player.id, name: player.name, sections: momentDetails(player, kinds, { t, effects: [], after: r.next }) }],
    }).then((ok) => {
      if (!latest.current.enabled) return;
      if (!ok) {
        toast("A ficha ainda não acompanhou a mesa. A pergunta volta quando você abrir a ficha de novo.", "info", 6000);
        return;
      }
      setPlayer((p) => (p?.id === player.id && followGroups(p, latest.current.groups)?.next) || p);
      const total = (Number(player.info?.exp) || 0) + (r.exp || 0);
      toast.success(r.exp && total >= 10 && player.lvl < 50 ? `Ficha atualizada. Com ${total} EXP já dá para subir de nível em Informações.` : "Ficha atualizada");
    });
  }, [player, groups, enabled, setPlayer, t]);
}
