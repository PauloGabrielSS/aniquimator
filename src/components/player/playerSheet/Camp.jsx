import React, { useState } from "react";
import { Dices, Plus, Tent, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LiquidButton } from "@/components/ui/liquid-button";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import { CAMP_ACTIVITIES, CAMP_TARGET, campLimit, campRoll, isBigBrother } from "../../../libs/campActivities";
import AllyPicker, { SELF_ID, applyToTargets, useGroupAllies } from "./AllyPicker";

const UNTIL = "Até o próximo descanso";

/** Escolha das atividades de acampamento (aba Informações). */
export function EditCamp({ player, setPlayer, isEditMode }) {
  const picks = player.camp?.picks;
  const on = !!picks || isBigBrother(player);
  if (!isEditMode && !on) return null;
  const list = picks || [];
  const max = campLimit(player);
  const toggle = (k) =>
    setPlayer((p) => {
      const l = p.camp?.picks || [];
      return { ...p, camp: { ...(p.camp || {}), picks: l.includes(k) ? l.filter((x) => x !== k) : l.length >= max ? l : [...l, k] } };
    });
  return (
    <div className="tw mb-3">
      <SectionCard
        icon={Tent}
        title="Atividades de acampamento"
        subtitle={on ? `${list.length} de ${max} escolhidas` : "Regra opcional · Atlas: Fantasia Natural, p. 130"}
        action={isEditMode && (on ? picks && (
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" onClick={() => setPlayer((p) => ({ ...p, camp: null }))}><Trash2 /> Remover</Button>
        ) : (
          <Button size="sm" onClick={() => setPlayer((p) => ({ ...p, camp: { picks: [] } }))}><Plus /> Usar regra</Button>
        ))}
      >
        {!on ? (
          <p className="text-sm text-muted-foreground">Cada personagem conhece duas atividades e faz uma em cada cena de descanso, para si ou para um aliado.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {CAMP_ACTIVITIES.filter((a) => isEditMode || list.includes(a.key)).map((a) => {
              const sel = list.includes(a.key);
              return (
                <button key={a.key} type="button" aria-pressed={sel} disabled={!isEditMode || (!sel && list.length >= max)} onClick={() => toggle(a.key)} className={cn("rounded-xl border px-3 py-2 text-left transition-colors disabled:cursor-default", sel ? "border-primary bg-primary/10" : "hover:border-primary/50 disabled:opacity-55")}>
                  <span className="flex items-baseline justify-between gap-2"><span className="text-sm font-semibold">{a.name}</span><span className="text-xs text-muted-foreground">{CAMP_TARGET[a.target]}</span></span>
                  <span className="text-xs">{a.text}</span>
                </button>
              );
            })}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

/** Fazer as atividades durante um descanso, na ficha. */
export default function PlayerCamp({ player, setPlayer, isEditMode }) {
  const allies = useGroupAllies(player.id);
  const [ids, setIds] = useState([]);
  const [asked, setAsked] = useState({});
  const [last, setLast] = useState(null);
  const acts = CAMP_ACTIVITIES.filter((a) => (player.camp?.picks || []).includes(a.key));
  if (!acts.length) return null;
  const can = isEditMode && !!setPlayer;
  const allySel = ids.filter((x) => x !== SELF_ID);

  const run = (a) => {
    const to = a.target === "self" ? [SELF_ID] : a.target === "ally" ? allySel : ids.length ? ids : [SELF_ID];
    if (a.rolls) {
      const d = Math.floor(Math.random() * 6) + 1;
      const [, text, gain] = campRoll(a, d);
      const self = to.includes(SELF_ID);
      const zen = gain?.zenit ? 50 * (Number(player.lvl) || 0) : 0;
      if (gain && (self || zen))
        setPlayer((p) => ({
          ...p,
          stats: self ? { ...p.stats, ip: { ...p.stats.ip, current: Math.min(p.stats.ip.max, p.stats.ip.current + gain.ip) } } : p.stats,
          info: zen ? { ...p.info, zenit: (Number(p.info?.zenit) || 0) + zen } : p.info,
        }));
      setLast({ name: a.name, d, text: `${text}${gain && self ? " PI somados na ficha." : ""}${zen ? ` +${zen} z.` : ""}` });
      if (!self && (gain || a.key === "harvest") && d > 1) applyToTargets({ allies, ids: to, setPlayer, kind: "camp", effect: { title: a.name, text, duration: "Descanso", fromName: player.name } });
      return;
    }
    if (a.lasting === false) return setLast({ name: a.name, text: a.text });
    const text = `${a.ask && asked[a.key] ? `${a.ask}: ${asked[a.key]}. ` : ""}${a.text}`;
    applyToTargets({ allies, ids: to, setPlayer, kind: "camp", effect: { title: a.name, text, duration: UNTIL, fromName: player.name } });
    setLast({ name: a.name, text: to.includes(SELF_ID) ? "Benefício nos seus efeitos ativos." : to.length ? "Benefício enviado ao aliado." : `Avise o aliado: ${text}` });
  };

  return (
    <div className="tw mt-3">
      <SectionCard icon={Tent} title="Acampamento" subtitle={isBigBrother(player) ? "Irmãozão: duas por descanso" : "Uma atividade por descanso"}>
        <div className="flex flex-col gap-3">
          {can && acts.some((a) => a.target !== "self") && (
            <AllyPicker allies={allies} selected={ids} onChange={setIds} max={1} label="Alvo" self={acts.some((a) => a.target === "any") ? { img: player.info?.imgurl } : undefined} />
          )}
          {last && <p className="rounded-xl border-2 border-primary/50 bg-primary/10 p-3 text-sm" role="status"><b>{last.name}{last.d ? ` (${last.d})` : ""}:</b> {last.text}</p>}
          {acts.map((a) => (
            <div key={a.key} className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
              <div className="min-w-56 flex-1 text-sm">
                <p className="font-semibold">{a.name} <span className="text-xs font-normal text-muted-foreground">{CAMP_TARGET[a.target]}</span></p>
                <p>{a.text} {a.note}</p>
                {a.ask && can && <Input className="mt-1.5 h-8 max-w-xs" value={asked[a.key] || ""} maxLength={60} placeholder={a.ask} onChange={(e) => setAsked((s) => ({ ...s, [a.key]: e.target.value }))} />}
              </div>
              {can && <LiquidButton size="sm" aria-label={`Fazer ${a.name}`} onClick={() => run(a)}>{a.rolls && <Dices className="size-3.5" />} Fazer</LiquidButton>}
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Toque em “Descansar” antes: ele encerra os benefícios do acampamento anterior.</p>
        </div>
      </SectionCard>
    </div>
  );
}
