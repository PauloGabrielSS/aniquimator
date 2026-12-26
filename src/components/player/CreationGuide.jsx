import React, { useState } from "react";
import { ArrowRight, Check, ChevronDown, Compass, Dices, Lightbulb, PartyPopper, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { useTableRules } from "../../libs/tableRules";
import { PROFILES, guideSteps, profileOf, rememberGuide } from "../../libs/creationGuide";
import { Stepper } from "../npc/forms/NpcBasicsForm";

/** Dinheiro inicial: o que sobrou dos 500 z mais 2d6 × 10. */
function Money({ open, onClose, onDone }) {
  const [left, setLeft] = useState(0);
  const [dice, setDice] = useState(null);
  const total = dice ? left + (dice[0] + dice[1]) * 10 : null;
  const d6 = () => 1 + Math.floor(Math.random() * 6);
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Dinheiro inicial</DialogTitle>
          <DialogDescription>O que sobrou dos 500 zênites, mais 2d6 × 10.</DialogDescription>
        </DialogHeader>
        <label className="flex items-center justify-between gap-3 text-sm font-medium">Quanto sobrou <Stepper className="w-36" label="quanto sobrou dos 500 zênites" value={left} min={0} max={500} step={10} onChange={setLeft} /></label>
        {dice && <p role="status" className="m-0 rounded-xl border bg-muted/40 p-3 text-center text-sm tabular-nums">{left} + ({dice[0]} + {dice[1]}) × 10 = <b className="text-xl text-primary">{total} z</b></p>}
        <DialogFooter>
          {dice ? <Button onClick={() => onDone(total)}>Guardar {total} z na ficha</Button> : <Button data-ripple onClick={() => setDice([d6(), d6()])}><Dices /> Rolar 2d6</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Guia opcional de criação, no alto da ficha. Fica em `player.guide`
 * ({ open, money, attrs }); sem esse campo, não aparece.
 */
export default function CreationGuide({ player, setPlayer, tab, onGo }) {
  const g = player.guide;
  const rules = useTableRules(player.groups);
  const steps = g ? guideSteps(player, { bonds: rules.on("startBonds") }) : [];
  const next = steps.find((s) => !s.done);
  const [pick, setPick] = useState(null);
  const [money, setMoney] = useState(false);
  if (!g) return null;
  const n = steps.filter((s) => s.done).length;
  const cur = steps.find((s) => s.key === pick) || next || null;
  const patch = (v) => setPlayer((p) => ({ ...p, guide: { ...p.guide, ...v } }));
  const quit = (never) => {
    if (never) rememberGuide(false);
    setPlayer(({ guide: _g, ...p }) => p);
    toast(never ? "Guia desligado, também para os próximos personagens. Dá para ligar em Informações." : "Guia fechado. Dá para ligar de novo em Informações, Configurações da ficha.");
  };
  const open = g.open !== false;
  return (
    <section aria-label="Guia de criação" className="tw mb-4 rounded-2xl border border-primary/40 bg-card p-3 text-card-foreground">
      <div className="flex items-center gap-2">
        <button type="button" aria-expanded={open} onClick={() => patch({ open: !open })} className="flex min-h-9 min-w-0 flex-1 items-center gap-2 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Compass className="size-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1"><b className="block text-sm leading-tight">Guia de criação</b><span className="block text-xs text-muted-foreground">{next ? `${n} de ${steps.length} prontos. Siga na ordem que quiser.` : "Tudo pronto!"}</span></span>
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
        </button>
        <Button size="icon-sm" variant="ghost" aria-label="Fechar o guia nesta ficha" title="Fechar o guia nesta ficha" onClick={() => quit(false)}><X /></Button>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={n} aria-label="Progresso da criação"><div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${(n / steps.length) * 100}%` }} /></div>
      {open && (
        <>
          <ol className="m-0 mt-2.5 grid grid-cols-2 gap-1.5 p-0 sm:grid-cols-3 lg:grid-cols-6">
            {steps.map((s, i) => (
              <li key={s.key} className="list-none">
                <button type="button" aria-current={cur?.key === s.key ? "step" : undefined} onClick={() => setPick(s.key)} className={cn("flex min-h-10 w-full items-center gap-2 rounded-xl border px-2 text-left text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", cur?.key === s.key ? "border-primary bg-primary/10" : "hover:bg-muted")}>
                  <span key={String(s.done)} className={cn("grid size-5 shrink-0 place-items-center rounded-full text-[0.6875rem] font-bold", s.done ? "aq-pop bg-primary text-primary-foreground" : "border text-muted-foreground")}>{s.done ? <Check className="size-3" /> : i + 1}</span>
                  {s.title}
                </button>
              </li>
            ))}
          </ol>
          {cur ? (
            <div className="mt-2.5 space-y-2 rounded-xl bg-muted/40 p-3">
              <p className="m-0 text-sm">{cur.text} <span className="text-xs text-muted-foreground">Livro Básico, p. {cur.page}</span></p>
              <p className="m-0 flex items-start gap-1.5 text-xs text-muted-foreground"><Lightbulb className="mt-px size-3.5 shrink-0 text-amber-500" /> {cur.tip}</p>
              {cur.key === "attributes" && (
                <div className="flex flex-wrap gap-1.5">
                  {PROFILES.map((p) => {
                    const on = profileOf(player)?.name === p.name;
                    return <span key={p.name} className={cn("rounded-lg border px-2 py-1 text-xs", on && "border-primary bg-primary/10 font-semibold")}>{p.name}: {p.dice.map((d) => `d${d}`).join(", ")}</span>;
                  })}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={cn("text-xs font-semibold", cur.done ? "text-emerald-700 dark:text-emerald-300" : "text-amber-700 dark:text-amber-300")}>{cur.status}</span>
                <span className="flex flex-wrap gap-1.5">
                  {cur.key === "attributes" && !cur.done && profileOf(player) && <Button size="sm" variant="outline" onClick={() => patch({ attrs: true })}>Ficar com d8 em tudo</Button>}
                  {cur.key === "gear" && !g.money && <Button size="sm" variant="outline" onClick={() => setMoney(true)}><Dices /> Dinheiro inicial</Button>}
                  {tab !== cur.tab && <Button size="sm" onClick={() => onGo(cur.tab)}>Ir para lá <ArrowRight /></Button>}
                </span>
              </div>
            </div>
          ) : (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-primary/10 p-3 text-sm">
              <PartyPopper className="size-5 text-primary" /> <span className="min-w-0 flex-1"><b>{player.name || "O personagem"}</b> está pronto para a aventura.</span>
              <Button size="sm" onClick={() => { quit(false); onGo(0); }}>Concluir e ver a ficha</Button>
            </div>
          )}
          <button type="button" onClick={() => quit(true)} className="mt-2 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">Não usar o guia nos próximos personagens</button>
        </>
      )}
      <Money key={String(money)} open={money} onClose={() => setMoney(false)} onDone={(z) => { setPlayer((p) => ({ ...p, info: { ...p.info, zenit: z }, guide: { ...p.guide, money: true } })); setMoney(false); toast.success(`${z} zênites na ficha`); }} />
    </section>
  );
}
