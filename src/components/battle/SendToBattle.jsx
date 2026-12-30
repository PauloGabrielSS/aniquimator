import { aimedIn } from "@/lib/aim";
import React, { useEffect, useRef, useState } from "react";
import { Check, Clock, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { sendAction, useMyBattle } from "@local-db/battles";
import AffTag from "./AffTag";
import { DAMAGE_TYPES } from "../../libs/damageTypes";
import { selectCls } from "../gm/MaterialGenerator";

/** Escolha de alvos entre os adversários que o jogador vê. */
export function TargetPicker({ npcs, value, onChange, max = 30, dmgType, pierce }) {
  const toggle = (k) => onChange(value.includes(k) ? value.filter((x) => x !== k) : max === 1 ? [k] : [...value, k].slice(-max));
  const list = npcs.filter((n) => n.state !== "down" || value.includes(n.key));
  if (!list.length) return <p className="m-0 text-xs text-muted-foreground">Nenhum adversário de pé.</p>;
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Alvos">
      {list.map((n) => {
        const on = value.includes(n.key);
        return (
          <button key={n.key} type="button" aria-pressed={on} onClick={() => toggle(n.key)} className={cn("flex min-h-9 max-w-full items-center gap-1.5 rounded-lg border px-2 py-1 text-left text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/12" : "bg-background hover:bg-muted")}>
            {n.img && <span className="size-6 shrink-0 rounded-md bg-cover bg-center" style={{ backgroundImage: `url("${n.img}")` }} />}
            <span className="min-w-0 break-words">{n.name}{n.note ? <span className="text-primary"> {n.note}</span> : ""}</span>
            <AffTag affs={n.known?.affinities} type={dmgType} pierce={pierce} />
            {on && <Check className="size-3.5 shrink-0 text-primary" />}
          </button>
        );
      })}
    </div>
  );
}

const remember = new Map(); // ref → o que já foi mandado, para outra janela do mesmo pedido saber
const autoSent = new Set(); // pedidos que já foram sozinhos: remontar o painel não manda de novo
const RESULT = { hit: "acertou", miss: "errou" };
/** Como está o pedido: esperando, respondido ou recusado. */
export function ActionStatus({ action, npcs }) {
  const name = (k) => npcs.find((n) => n.key === k)?.name || "alvo";
  if (action.status === "pending" && action.discord === true) return <span className="text-indigo-700 dark:text-indigo-300">Role no Discord{action.roll ? `: ${action.roll}` : ""}</span>;
  if (action.status === "pending") return <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300"><Clock className="size-3.5 shrink-0" /> Esperando o mestre</span>;
  if (action.status === "declined") return <span className="text-muted-foreground">O mestre não aplicou</span>;
  if (action.status === "cancelled") return <span className="text-muted-foreground">Cancelado</span>;
  if (action.note) return <span className="text-emerald-700 dark:text-emerald-300">{action.note}</span>;
  const r = Object.entries(action.results || {});
  return <span className="text-emerald-700 dark:text-emerald-300">{r.length && action.kind !== "note" ? r.map(([k, v]) => `${RESULT[v]} ${name(k)}`).join(", ") : "Feito"}</span>;
}

/**
 * Depois de rolar: manda o resultado para o combate aberto, com os alvos.
 * `start` são os alvos já marcados no preparo do feitiço.
 * `auto` já manda sozinho ao aparecer, se há alvo marcado; `onAuto(erro?)` avisa como foi.
 * Não mostra nada quando o personagem não está em um combate aberto.
 */
export default function SendToBattle({ player, action, start, auto, onAuto }) {
  const mine = useMyBattle(player?.id, player?.groups);
  const before = remember.get(action.ref);
  const [targets, setTargets] = useState(() => (before ? before.targets : start?.length ? start : aimedIn(mine?.battle?.npcs)));
  const [edit, setEdit] = useState(before?.edit || {}); // dano e tipo ajustados à mão
  const [sent, setSent] = useState(before?.print || ""); // o que foi mandado, para saber se mudou
  const [busy, setBusy] = useState(false);
  const sendNow = useRef(null);
  useEffect(() => {
    if (!auto || !start?.length || autoSent.has(action.ref)) return;
    autoSent.add(action.ref);
    sendNow.current?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!mine) return null;
  const { battle, groupId } = mine;
  const { max, ...rest } = action;
  const offensive = action.total != null;
  const body = { ...rest, ...edit, targets: targets.filter((k) => battle.npcs.some((n) => n.key === k)) };
  const print = JSON.stringify(body);
  const answer = battle.actions?.find((a) => a.ref === action.ref);
  const done = answer && answer.status !== "pending";
  const send = async () => {
    setBusy(true);
    try {
      await sendAction(groupId, { ...body, charId: player.id, name: player.name });
      setSent(print);
      remember.set(action.ref, { print, targets, edit });
      onAuto?.();
    } catch (e) {
      toast.error(e.message);
      onAuto?.(e);
    } finally {
      setBusy(false);
    }
  };
  if (body.targets.length) sendNow.current = send;
  return (
    <section className="tw flex flex-col gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-3 text-left" aria-label="Usar no combate">
      <p className="m-0 text-xs font-semibold">Usar no combate: {battle.title}</p>
      {done ? (
        <p className="m-0 text-sm"><ActionStatus action={answer} npcs={battle.npcs} /></p>
      ) : (
        <>
          <TargetPicker npcs={battle.npcs} value={targets} onChange={setTargets} max={offensive ? max : undefined} />
          {offensive && (
            <div className="flex items-center gap-1.5 text-xs">
              <label className="flex items-center gap-1.5">
                Dano
                <Input inputMode="numeric" value={body.damage ?? ""} placeholder="?" onChange={(e) => setEdit((v) => ({ ...v, damage: e.target.value.replace(/\D/g, "").slice(0, 4) }))} className="h-8 w-16 text-center font-semibold tabular-nums" />
              </label>
              <select aria-label="Tipo de dano" value={body.type || ""} onChange={(e) => setEdit((v) => ({ ...v, type: e.target.value || undefined }))} className={cn(selectCls, "h-8 min-w-0 flex-1 text-xs")}>
                <option value="">Sem tipo</option>
                {DAMAGE_TYPES.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
              </select>
            </div>
          )}
          {sent === print && answer ? (
            <p className="m-0 text-sm"><ActionStatus action={answer} npcs={battle.npcs} /></p>
          ) : (
            <Button size="sm" disabled={busy || (offensive && !body.targets.length)} onClick={send}>
              <Send /> {busy ? "Enviando…" : sent ? "Enviar de novo" : offensive && !body.targets.length ? "Escolha o alvo" : "Enviar ao mestre"}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
