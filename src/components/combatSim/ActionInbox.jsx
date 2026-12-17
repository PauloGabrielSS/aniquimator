import React, { useState } from "react";
import { Check, Inbox, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { beats, damageAfterAffinity, npcDefenses, npcLabel } from "../../libs/combat";
import { DAMAGE_TYPES } from "../../libs/damageTypes";
import { selectCls } from "../gm/MaterialGenerator";

const AFF = { vu: "vulnerável", rs: "resistente", im: "imune", ab: "absorve" };

function Request({ action: a, npcs, onApply, onDecline }) {
  const [damage, setDamage] = useState(a.damage ?? "");
  const [type, setType] = useState(a.type || "");
  const [pierce, setPierce] = useState(false);
  const [flip, setFlip] = useState({}); // o mestre pode mudar se acertou
  const [busy, setBusy] = useState(false);
  const rolled = a.total != null;
  const targets = a.targets.map((k) => npcs.find((n) => n.combatId === k && n.id)).filter(Boolean);
  const rows = targets.map((npc) => {
    const defense = npcDefenses(npc)[a.vs];
    const auto = !rolled || beats(a, defense);
    const hit = flip[npc.combatId] ?? auto;
    const dealt = hit && rolled ? damageAfterAffinity(npc, damage, { type, ignoreResistance: pierce }) : 0;
    return { npc, defense, hit, dealt, aff: npc.affinities?.[type] };
  });
  const run = async (fn) => {
    setBusy(true);
    await fn();
    setBusy(false);
  };
  const apply = () => onApply(a, rows, type);
  return (
    <li className="flex list-none flex-col gap-2 rounded-xl border bg-background/70 p-3">
      <p className="m-0 break-words text-sm leading-snug">
        <b>{a.name}</b>{rolled ? ": " : " quer: "}{a.title}
        {rolled && <span className="text-muted-foreground"> · {a.kind === "spell" ? "magia" : "precisão"} <b className="tabular-nums text-foreground">{a.total}</b></span>}
        {a.crit && <b className="ml-1.5 text-emerald-700 dark:text-emerald-300">Crítico</b>}
        {a.fumble && <b className="ml-1.5 text-rose-700 dark:text-rose-300">Falha crítica</b>}
      </p>
      {rolled && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <label className="flex items-center gap-1.5">Dano <Input inputMode="numeric" value={damage} placeholder="0" onChange={(e) => setDamage(e.target.value.replace(/\D/g, "").slice(0, 4))} className="h-8 w-16 text-center font-semibold tabular-nums" /></label>
          <select aria-label="Tipo de dano" value={type} onChange={(e) => setType(e.target.value)} className={cn(selectCls, "h-8 text-xs")}>
            <option value="">Sem tipo</option>
            {DAMAGE_TYPES.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
          </select>
          {rows.some((r) => r.aff === "rs") && (
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={pierce} onChange={(e) => setPierce(e.target.checked)} className="size-4 accent-[var(--primary)]" /> Ignora Resistência</label>
          )}
        </div>
      )}
      {rows.map((r) => (
        <div key={r.npc.combatId} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="min-w-0 flex-1 break-words">{npcLabel(r.npc)}</span>
          {rolled && (
            <>
              <button type="button" aria-pressed={r.hit} onClick={() => setFlip((f) => ({ ...f, [r.npc.combatId]: !r.hit }))} title="Toque para trocar" className={cn("rounded-md px-2 py-1 text-xs font-semibold", r.hit ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground")}>
                {r.hit ? "Acertou" : "Errou"} <span className="font-normal">({a.vs === "mdef" ? "DEF M" : "DEF"} {r.defense})</span>
              </button>
              {r.hit && <span className="text-xs tabular-nums">{r.dealt < 0 ? `+${-r.dealt}` : `−${r.dealt}`} PV{AFF[r.aff] ? <span className="text-muted-foreground"> · {AFF[r.aff]}</span> : ""}</span>}
            </>
          )}
        </div>
      ))}
      {rolled && !rows.length && <p className="m-0 text-xs text-muted-foreground">O alvo não está mais no encontro.</p>}
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => onDecline(a))}><X /> Recusar</Button>
        <Button size="sm" disabled={busy} onClick={() => run(apply)}><Check /> {rolled ? "Aplicar" : "Feito"}</Button>
      </div>
    </li>
  );
}

/** Pedidos dos jogadores esperando o mestre, do mais antigo para o mais novo. */
export default function ActionInbox({ actions, npcs, onApply, onDecline }) {
  if (!actions.length) return null;
  return (
    <section aria-label="Pedidos dos jogadores" className="rounded-2xl border border-emerald-500/50 bg-emerald-500/5 p-3">
      <h2 className="m-0 mb-2 flex items-center gap-2 text-sm font-semibold"><Inbox className="size-4 text-emerald-600 dark:text-emerald-400" /> Pedidos dos jogadores <span className="rounded-md bg-emerald-600 px-1.5 text-[11px] tabular-nums text-white">{actions.length}</span></h2>
      <ul className="m-0 grid grid-cols-1 items-start gap-2 p-0 md:grid-cols-2 xl:grid-cols-3">
        {actions.map((a) => <Request key={`${a.id}:${a.at}`} action={a} npcs={npcs} onApply={onApply} onDecline={onDecline} />)}
      </ul>
    </section>
  );
}
