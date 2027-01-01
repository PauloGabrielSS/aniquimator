import React, { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "@/components/shell/toast";
import useFoes, { tellMaster } from "@/hooks/useFoes";
import InlineMd from "../../shell/InlineMd";
import { ipCost } from "../../../libs/passives";
import { paidWithHp } from "../../../libs/triggers";
import { TargetPicker } from "../../battle/SendToBattle";
import AllyPicker, { SELF_ID, applyToTargets, useGroupAllies } from "./AllyPicker";
import CastIsland, { IslandCost, useOnlyOne } from "./CastIsland";

const UNIT = { mp: "PM", ip: "PI", hp: "PV" };

/** Botões de escolha dentro da ilha, numa linha que rola de lado. `items` = [{ v, label, icon?, color? }]. */
export function IslandChips({ label, items, value, onChange }) {
  const isOn = (v) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <div role="group" aria-label={label} className="flex shrink-0 items-center gap-1.5 overflow-x-auto [scrollbar-width:none]">
      {items.map((x) => (
        <button
          key={x.v}
          type="button"
          aria-pressed={isOn(x.v)}
          disabled={x.disabled}
          onClick={() => onChange(x.v)}
          className={cn("flex min-h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-45 [&_svg]:size-3.5", isOn(x.v) ? "border-primary bg-primary/12 font-semibold" : "hover:bg-muted")}
          style={isOn(x.v) && x.color ? { borderColor: x.color, background: `color-mix(in oklab, ${x.color} 16%, transparent)` } : undefined}
        >
          {x.icon} {x.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Preparo completo na ilha: escolhas (`children`), alvos, custo, confirmar e o
 * resultado por alguns segundos. Monte só enquanto prepara; `onClose` desmonta.
 * - `costs`: [{ stat: "mp"|"ip"|"hp", n }] ou função da quantidade de alvos. Sai da
 *   ficha ao confirmar; com `onPay(costs)`, quem chama desconta. `pay` falso não gasta.
 * - `allies`: { max?, self?, all?, label?, effect?, kind? }. `effect` vai para quem foi marcado.
 * - `foes`: quantos adversários (em combate aberto); `foeNote` é o aviso ao mestre (texto ou função, lida ao confirmar) e
 *   `foeExtra` o que ele aplica sozinho: { conds, mploss }.
 * - `fx`: elemento que sai da borda da ilha durante o preparo (`CelEdge`).
 * - `live`: resultado que o pai calcula só depois do `onUse` (uma rolagem); vale no lugar de `done`.
 * - `onUse({ ids, picked, marked, count })` ao confirmar; `done` é o que a ilha mostra depois.
 */
export default function PrepIsland({
  player, setPlayer, title, color, preview, text, costs, pay = true, onPay, foes: foeMax = 0, foeNote, foeExtra, allies: al, minCount = 1,
  dmgType, pierce, fx, children, ok = "Usar", icon, disabled, hint, onUse, done, live, silent, onClose,
}) {
  const anchor = useRef(null);
  const people = useGroupAllies(player?.id);
  const everyone = () => [...(al?.self ? [SELF_ID] : []), ...people.filter((a) => !a.npc).map((a) => a.id)];
  const [ids, setIds] = useState(() => (al?.all ? everyone() : []));
  const [busy, setBusy] = useState(false);
  const [snap, setSnap] = useState(null); // { title, color, body }: o que aconteceu
  useOnlyOne(true, onClose);
  const { fight, foes, setFoes, marked } = useFoes(player, { on: foeMax > 0 && !snap, max: foeMax || 1 });
  // Mudou quem pode receber (outro volume, outro prato): recomeça os alvos.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else setIds(al?.all ? everyone() : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!al, al?.all, al?.max]);
  const latest = useRef(onClose);
  useEffect(() => { latest.current = onClose; });
  useEffect(() => {
    if (!snap) return undefined;
    const id = setTimeout(() => latest.current(), 8000);
    return () => clearTimeout(id);
  }, [snap]);

  const picked = !al ? [] : ids.map((id) => (id === SELF_ID ? { id, name: "Em mim", img: player.info?.imgurl } : people.find((a) => a.id === id))).filter(Boolean);
  const targets = [...picked, ...(foeMax ? marked : [])];
  const count = Math.max(minCount, targets.length);
  const bill = (typeof costs === "function" ? costs(count) : costs || []).filter((c) => c.n > 0).map((c) => (c.stat === "ip" ? { ...c, n: ipCost(player, c.n) } : c));
  const have = (stat) => player?.stats?.[stat]?.current ?? 0;
  const lack = pay && bill.some((c) => have(c.stat) < c.n);

  const use = async () => {
    setBusy(true);
    try {
      if (foeMax && marked.length && foeNote) await tellMaster(fight, player, typeof foeNote === "function" ? foeNote() : foeNote, marked.map((x) => x.id), foeExtra);
    } catch (e) {
      toast.error(e.message);
      setBusy(false);
      return;
    }
    if (pay && bill.length) {
      if (bill.some((c) => c.stat === "hp")) paidWithHp();
      if (onPay) onPay(bill);
      else setPlayer((p) => ({ ...p, stats: bill.reduce((s, c) => ({ ...s, [c.stat]: { ...s[c.stat], current: Math.max(0, (s[c.stat]?.current || 0) - c.n) } }), p.stats) }));
    }
    if (al?.effect && picked.length) applyToTargets({ allies: people, ids: picked.map((x) => x.id), setPlayer, from: player, kind: al.kind || "other", effect: { fromName: player.name || "Aliado", ...al.effect, text: String(al.effect.text || "").replace(/\*\*|[【】]/g, "").slice(0, 780) } });
    const ctx = { ids: picked.map((x) => x.id), picked, marked, count };
    const body = typeof done === "function" ? done(ctx) : done;
    onUse?.(ctx);
    if (silent) return onClose();
    const who = [picked.length && `Em ${picked.map((x) => (x.id === SELF_ID ? "você" : x.name)).join(", ")}`, foeMax && marked.length && `Enviado ao mestre: ${marked.map((x) => x.name).join(", ")}`].filter(Boolean).join(" · ");
    setSnap({ title, color, body: body ?? preview ?? "Feito", who, spent: pay ? bill.map((c) => `−${c.n} ${UNIT[c.stat]}`).join(" · ") : "" });
  };

  const pickers = !snap && ((al && (people.length > 0 || al.self)) || (foeMax > 0 && fight));
  return (
    <>
      <span ref={anchor} hidden />
      <CastIsland
        open
        anchor={anchor}
        player={player}
        color={snap?.color || color}
        title={snap?.title || title}
        preview={preview}
        targets={targets}
        onRemove={(id) => (ids.includes(id) ? setIds((v) => v.filter((x) => x !== id)) : setFoes((v) => v.filter((x) => x !== id)))}
        dmgType={dmgType}
        pierce={pierce}
        fx={fx}
        count={hint || (targets.length ? "" : foeMax && fight ? "Marque o alvo" : al && pickers ? "Ninguém marcado" : "")}
        pill={[targets.map((x) => x.name).join(", "), pay && bill.map((c) => `${c.n} ${UNIT[c.stat]}`).join(" e ")].filter(Boolean).join(" · ")}
        cost={bill.length > 0 && <div className="flex flex-col items-end">{bill.map((c) => <IslandCost key={c.stat} unit={UNIT[c.stat]} cost={c.n} have={have(c.stat)} on={pay} />)}</div>}
        onCancel={onClose}
        top={(text || children || pickers) && (
          <div className="flex max-h-[38vh] flex-col gap-2 overflow-y-auto px-4 pt-3">
            {text && <p className="m-0 line-clamp-3 shrink-0 text-xs text-foreground/85"><InlineMd>{text}</InlineMd></p>}
            {children}
            {al && (people.length > 0 || al.self) && <AllyPicker allies={people} selected={ids} onChange={setIds} max={al.max} label={al.label || "Quem recebe"} self={al.self ? { img: player.info?.imgurl } : undefined} />}
            {foeMax > 0 && fight && <TargetPicker npcs={fight.battle.npcs} value={foes} onChange={setFoes} max={foeMax} dmgType={dmgType} pierce={pierce} />}
          </div>
        )}
        result={snap && (
          <>
            <div className="line-clamp-3 text-sm font-semibold">{live || (typeof snap.body === "string" ? <InlineMd>{snap.body}</InlineMd> : snap.body)}</div>
            {(snap.who || snap.spent) && <p className="m-0 mt-0.5 text-xs text-muted-foreground">{[snap.who, snap.spent].filter(Boolean).join(" · ")}</p>}
          </>
        )}
      >
        <Button className="rounded-full" disabled={busy || disabled || lack} onClick={use}>{icon || <Check className="size-4" />} {ok}</Button>
      </CastIsland>
    </>
  );
}
