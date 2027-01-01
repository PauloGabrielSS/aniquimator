import React, { useEffect, useRef, useState } from "react";
import { HeartPulse, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shell/toast";
import { appPrompt } from "@/components/shell/appDialog";
import { useFloor } from "@/lib/floor";
import { removeGroupEffect } from "@local-db/groups";
import { DEALT, isQuiet, lastStand, triggerAsks } from "../../../libs/triggers";

const owners = new Map(); // ficha -> quem pergunta: a mesma ficha aberta duas vezes pergunta uma vez só
const STAY = 25000;
const WAIT = 700; // junta vários toques seguidos no ajuste de PV

/** Há uma janela aberta? A pergunta espera ela fechar, para não cobrir o resultado da rolagem. */
function useModalOpen() {
  const look = () => !!document.querySelector('[data-slot="dialog-content"][data-state="open"]');
  const [open, setOpen] = useState(look);
  useEffect(() => {
    const id = setInterval(() => setOpen(look()), 300);
    return () => clearInterval(id);
  }, []);
  return open;
}

function Card({ asks, name, onPick, onClose }) {
  const box = useRef(null);
  useFloor("card", box);
  const [held, setHeld] = useState(false);
  const covered = useModalOpen();
  useEffect(() => {
    if (held || covered) return undefined;
    const id = setTimeout(() => onClose(), STAY);
    return () => clearTimeout(id);
  }, [held, covered, asks, onClose]);
  return (
    <div ref={box} role="status" aria-label={`Poderes de ${name}`} onPointerEnter={() => setHeld(true)} onPointerLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)}
      hidden={covered}
      className="tw aq-above-island fixed left-1/2 z-[1205] flex [&[hidden]]:hidden max-h-[60dvh] w-[min(94vw,420px)] -translate-x-1/2 flex-col gap-3 overflow-y-auto rounded-2xl border border-primary/50 bg-popover p-3.5 text-sm text-popover-foreground shadow-[0_16px_48px_-12px_rgb(0_0_0/0.45)]">
      {asks.map((a, i) => (
        <section key={a.id} aria-label={a.title} className={i ? "border-t pt-3" : ""}>
          <div className="flex items-start gap-2">
            <HeartPulse className="mt-0.5 size-4 shrink-0 text-primary" />
            <p className="m-0 min-w-0 flex-1"><b className="block">{a.title}</b><span className="text-xs text-muted-foreground">{a.text}</span></p>
            <button type="button" aria-label={`Agora não: ${a.title}`} onClick={() => onClose(a.id)} className="-mr-1 -mt-1 grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"><X className="size-4" /></button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {a.options.map((o, k) => <Button key={o.label} size="sm" variant={k ? "outline" : "default"} onClick={() => onPick(a, o)}>{o.label}</Button>)}
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * Poderes que reagem ao que acontece na ficha (libs/triggers.js): pergunta se a pessoa quer usar e aplica Piedade e
 * Imbatível ao cair a 0 PV. Monte com a ficha editável; `key` nova recomeça a comparação (simulação).
 */
export default function SheetTriggers({ player, setPlayer, received = [] }) {
  const id = player.id;
  const [asks, setAsks] = useState([]);
  const [me] = useState(() => Symbol("dono"));
  const now = useRef(null);
  now.current = { player, received };
  const hp = Number(player.stats?.hp?.current) || 0;
  const spent = player.fabulaLog?.length || 0;
  const last = useRef({ hp, spent });
  const spared = useRef(false); // "Desfazer" devolveu os 0 PV: não levanta de novo
  useEffect(() => {
    if (!owners.has(id)) owners.set(id, me);
    return () => void (owners.get(id) === me && owners.delete(id));
  }, [id, me]);
  const mine = () => (owners.has(id) || owners.set(id, me), owners.get(id) === me);
  const ask = (event) => {
    if (!mine()) return;
    const list = triggerAsks(now.current.player, event);
    if (list.length) setAsks((v) => [...v.filter((a) => !list.some((b) => b.id === a.id)), ...list]);
  };

  useEffect(() => {
    const was = last.current;
    if (hp === was.hp && spent === was.spent) return undefined;
    const timer = setTimeout(() => {
      last.current = { hp, spent };
      if (!mine()) return;
      const { player: p, received: gifts } = now.current;
      // O registro também encolhe (fim da sessão, limite): só conta quando cresce.
      if (spent > was.spent) ask({ t: "fabula" });
      if (hp >= was.hp) return;
      if (hp <= 0 && was.hp > 0) {
        const save = !spared.current && lastStand(p, gifts);
        spared.current = false;
        if (save) {
          const before = { stats: p.stats, uses: p.uses, selfEffects: p.selfEffects };
          setPlayer((x) => save.apply(x));
          if (save.received) removeGroupEffect(save.received.groupId, save.received.id).catch(() => {});
          toast(`${save.name}: você fica com 1 PV`, "success", 10000, { action: { label: "Desfazer", run: () => ((spared.current = true), setPlayer((x) => ({ ...x, ...before, stats: { ...x.stats, hp: before.stats.hp } }))) } });
        }
      }
      if (isQuiet()) return;
      ask({ t: "hurt" });
      const half = Math.floor((Number(p.stats?.hp?.max) || 0) / 2);
      if (was.hp > half && hp <= half) ask({ t: "crisis" });
    }, WAIT);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hp, spent]);

  useEffect(() => {
    const on = (e) => e.detail?.id === id && ask({ t: "dealt", spell: e.detail.spell });
    window.addEventListener(DEALT, on);
    return () => window.removeEventListener(DEALT, on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const close = useRef((which) => setAsks((v) => (which ? v.filter((a) => a.id !== which) : []))).current;
  const pick = async (a, o) => {
    let answer = "";
    if (o.ask) {
      answer = (await appPrompt(o.ask))?.trim().slice(0, 50);
      if (!answer) return;
    }
    close(a.id);
    const before = now.current.player;
    setPlayer((p) => o.run(p, answer));
    toast(`${a.title}: ${o.ask ? answer : o.label}`, "success", 8000, { action: { label: "Desfazer", run: () => setPlayer((p) => ({ ...p, stats: before.stats, statuses: before.statuses, uses: before.uses, info: { ...p.info, bonds: before.info?.bonds } })) } });
  };
  return asks.length ? <Card asks={asks} name={player.name} onPick={pick} onClose={close} /> : null;
}
