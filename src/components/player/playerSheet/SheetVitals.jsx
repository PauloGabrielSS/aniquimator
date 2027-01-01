import React, { useLayoutEffect, useRef, useState } from "react";
import { Coins, Feather, Info, Minus, Plus } from "lucide-react";
import { Balloon } from "@/components/ui/balloon";
import { Button } from "@/components/ui/button";
import VitalIcon from "@/components/shell/VitalIcon";
import SpinButtons from "@/components/shell/SpinButtons";
import { askFabula } from "@/components/shell/ConfirmHost";
import { playSfx } from "@/lib/sfx";
import { spendTrail } from "@/lib/moves";
import Roll from "@/components/shell/Roll";
import { cn } from "@/lib/utils";
import { playerCounters } from "../../../libs/classResources";
import { fabulaPoints, gainFabula, spendFabula, withFabula } from "../../../libs/fabula";
import AnimatedStatBar from "./AnimatedStatBar";
import FabulaCard from "./FabulaCard";
import NumberField from "./NumberField";
import ResourceCard from "./ResourceCard";
import SpecialCounters from "./SpecialCounters";
import { counterColor, counterIcon } from "./CharacterOverview";
import { ZenitCard } from "./ResourceInfo";

// Barra do alto da ficha em abas, no PC: o único lugar com PV, PM, PI, pontos especiais, Fabula e
// zênites. Aparece em todas as abas, e clicar num deles abre os ajustes num balão.

const STATS = [
  { key: "hp", label: "PV", name: "Pontos de Vida", color: "var(--aq-hp, #e11d48)", steps: [20, 10, 5, 2, 1] },
  { key: "mp", label: "PM", name: "Pontos de Mana", color: "var(--aq-mp, #0284c7)", steps: [20, 10, 5, 2, 1] },
  { key: "ip", label: "PI", name: "Pontos de Inventário", color: "var(--aq-ip, #059669)", steps: [3, 2, 1] },
];
const MAX_COUNTERS = 2; // os outros ficam no "+N"

const cell = "flex flex-col justify-center border-r px-4 max-lg:px-3 py-2.5 text-left outline-none";
const live = "cursor-pointer transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring data-[state=open]:bg-muted/60";
const more = "inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline";

const clamp = (v, max) => Math.max(0, Math.min(Math.round(v), max));

function Steps({ steps, label, onStep }) {
  const btn = (n) => (
    <button key={n} type="button" aria-label={`${n < 0 ? "Tirar" : "Somar"} ${Math.abs(n)} ${label}`} onClick={() => onStep(n)} className={cn("h-10 min-w-11 flex-1 rounded-lg border text-sm font-semibold tabular-nums transition-[scale,background-color] active:scale-95", n < 0 ? "border-rose-500/30 text-rose-700 hover:bg-rose-500/10 dark:text-rose-400" : "border-emerald-500/30 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400")}>
      {n < 0 ? `−${-n}` : `+${n}`}
    </button>
  );
  return (
    <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:gap-5">
      <div className="flex flex-1 gap-1.5">{steps.map((n) => btn(-n))}</div>
      <div className="flex flex-1 gap-1.5">{[...steps].reverse().map(btn)}</div>
    </div>
  );
}

function Vital({ s, player, setPlayer, first, phone }) {
  const { current = 0, max = 0 } = player.stats?.[s.key] || {};
  const set = (f) => setPlayer((p) => ({ ...p, stats: { ...p.stats, [s.key]: { ...p.stats[s.key], current: clamp(f(p.stats[s.key]), p.stats[s.key].max) } } }));
  const face = (
    <>
      <span className={cn("flex items-baseline", phone ? "gap-1" : "gap-1.5")}>
        <span className="flex flex-1 items-center gap-1 self-center text-sm font-semibold"><VitalIcon kind={s.key} value={current} max={max} color={s.color} className={phone ? "size-3.5 max-[379px]:hidden" : "size-4"} /> {s.label}</span>
        <b className={cn("leading-none tabular-nums", phone ? "text-base" : "text-xl")}>{current}</b>
        <span className={cn("tabular-nums text-muted-foreground", phone ? "text-[0.6875rem]" : "text-xs")}>/{phone ? "" : " "}{max}</span>
      </span>
      <AnimatedStatBar barOnly kind={s.key} label={s.label} value={current} max={max} color={s.color} trail={`color-mix(in oklab, ${s.color} 35%, transparent)`} className="mt-2" />
    </>
  );
  const box = cn(cell, "min-w-0 flex-1", first && "rounded-tl-2xl", phone && "px-2! py-2 last:border-r-0");
  if (!setPlayer) return <div className={box}>{face}</div>;
  return (
    <Balloon label={`Ajustar ${s.name}`} className={s.steps.length > 3 ? "w-[34rem]" : "w-96"} trigger={<button type="button" aria-label={`${s.name}: ${current} de ${max}. Ajustar`} className={cn(box, live)}>{face}</button>}>
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="font-semibold max-sm:w-full">{s.name}</span>
        <NumberField value={current} max={max} ariaLabel={`${s.name} atuais`} onCommit={(v) => set(() => v)} className="h-10 w-[4.5rem] text-lg font-bold" />
        <span className="flex-1 text-sm tabular-nums text-muted-foreground">de {max}</span>
        {s.key === "hp" && <Button variant="secondary" size="sm" title={`Deixa os PV no valor de crise (${Math.floor(max / 2)})`} onClick={() => set((x) => Math.floor(x.max / 2))}>Metade</Button>}
        <Button variant="secondary" size="sm" onClick={() => set((x) => x.max)}>Cheio</Button>
      </div>
      <Steps steps={s.steps} label={s.label} onStep={(n) => set((x) => x.current + n)} />
      <ResourceCard kind={s.key} side="bottom" player={player} setPlayer={setPlayer} can className={cn("mt-3", more)}><Info className="size-3.5" /> Como funciona e como recuperar</ResourceCard>
    </Balloon>
  );
}

/** Ponto raro (Fabula e os da classe): o número gira e, ao gastar, o ícone sobe e some. */
function RarePoint({ n, children, ...rest }) {
  const icon = useRef(null);
  const last = useRef(n);
  useLayoutEffect(() => {
    if (n < last.current) spendTrail(icon.current?.querySelector("svg"));
    last.current = n;
  }, [n]);
  return <span ref={icon} className="contents"><Point {...rest}><Roll value={n} />{children}</Point></span>;
}

const Point = ({ label, icon: Icon, color, children }) => (
  <>
    <span className="flex items-center gap-1 text-xs font-medium whitespace-nowrap text-muted-foreground">{Icon && <Icon className="size-3.5 shrink-0" style={{ color }} />}<span className="max-w-24 truncate">{label}</span></span>
    <b className="text-lg leading-tight tabular-nums">{children}</b>
  </>
);

function Fabula({ player, setPlayer }) {
  const n = fabulaPoints(player);
  const face = <RarePoint n={n} label="Fabula" icon={Feather} color="#0ea5e9" />;
  if (!setPlayer) return <div className={cell}>{face}</div>;
  return (
    <Balloon label="Ajustar Pontos de Fabula" className="w-72" trigger={<button type="button" aria-label={`${n} Pontos de Fabula. Ajustar`} className={cn(cell, live)}>{face}</button>}>
      <p className="m-0 font-semibold">Pontos de Fabula</p>
      <div className="mt-3 flex items-center gap-2">
        <Button variant="outline" size="icon" disabled={!n} aria-label="Gastar 1 Ponto de Fabula" title="Gastar 1 (conta para a EXP da sessão)" onClick={() => askFabula(() => setPlayer((p) => spendFabula(p)))}><Minus /></Button>
        <NumberField value={n} max={9999} ariaLabel="Pontos de Fabula" className="h-10 w-20 text-lg font-bold" onCommit={(v) => setPlayer((p) => withFabula(p, v))} />
        <Button variant="outline" size="icon" aria-label="Somar 1 Ponto de Fabula" onClick={() => setPlayer((p) => gainFabula(p))}><Plus /></Button>
      </div>
      <FabulaCard player={player} setPlayer={setPlayer} can className={cn("mt-3", more)}><Info className="size-3.5" /> Como gastar e como ganhar</FabulaCard>
    </Balloon>
  );
}

function Zenit({ player, setPlayer }) {
  const [amount, setAmount] = useState("");
  const z = Number(player.info?.zenit) || 0;
  const face = <Point label="Zênites" icon={Coins} color="#d97706">{z.toLocaleString("pt-BR")}</Point>;
  if (!setPlayer) return <div className={cell}>{face}</div>;
  const change = (sign) => {
    const n = parseInt(amount, 10);
    if (!n) return;
    playSfx("coin");
    setPlayer((p) => ({ ...p, info: { ...(p.info || {}), zenit: Math.max(0, Math.min(99999999, (Number(p.info?.zenit) || 0) + sign * n)) } }));
    setAmount("");
  };
  return (
    <Balloon label="Ganhar ou gastar zênites" className="w-80" trigger={<button type="button" aria-label={`${z} zênites. Ganhar ou gastar`} className={cn(cell, live)}>{face}</button>}>
      <p className="m-0 font-semibold">Zênites</p>
      <form className="mt-3 flex items-center gap-2" onSubmit={(e) => (e.preventDefault(), change(1))}>
        <div className="flex h-10 min-w-0 flex-1 overflow-hidden rounded-lg border bg-background focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/25">
          <input value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 8))} inputMode="numeric" placeholder="Valor" aria-label="Valor em zênites" className="min-w-0 flex-1 bg-transparent px-2 text-center tabular-nums outline-none" />
          <SpinButtons label="valor em zênites" onStep={(n) => setAmount((v) => String(Math.max(0, Math.min(99999999, (parseInt(v, 10) || 0) + n)) || ""))} />
        </div>
        <Button type="button" variant="outline" disabled={!amount} className="text-rose-700 dark:text-rose-400" onClick={() => change(-1)}>Gastar</Button>
        <Button type="submit" variant="outline" disabled={!amount} className="text-emerald-700 dark:text-emerald-400">Ganhar</Button>
      </form>
      <ZenitCard player={player} setPlayer={setPlayer} can className={cn("mt-3", more)}><Info className="size-3.5" /> Corrigir o total ou transferir</ZenitCard>
    </Balloon>
  );
}

/** Pontos especiais da classe (Comércio, Almas…), só quando o personagem tem algum. */
function Counters({ player, setPlayer }) {
  const list = playerCounters(player);
  if (!list.length) return null;
  const shown = list.slice(0, MAX_COUNTERS);
  const rest = list.length - shown.length;
  const cells = [
    ...shown.map((c) => ({ key: c.key, name: c.name, face: <RarePoint n={c.current} label={c.resource?.short || c.name} icon={counterIcon(player, c.key)} color={counterColor(c.key)}>{c.max ? <span className="text-xs font-medium text-muted-foreground"> / {c.max}</span> : null}</RarePoint> })),
    ...(rest ? [{ key: "+", name: "Outros pontos especiais", face: <Point label="Outros">+{rest}</Point> }] : []),
  ];
  return cells.map((c) => (!setPlayer ? <div key={c.key} className={cell}>{c.face}</div> : (
    <Balloon key={c.key} align="center" label="Pontos especiais" className="w-[32rem] overflow-y-auto" trigger={<button type="button" aria-label={`${c.name}. Ajustar`} className={cn(cell, live)}>{c.face}</button>}>
      <SpecialCounters player={player} setPlayer={setPlayer} stacked />
    </Balloon>
  )));
}

/**
 * `phone`: duas linhas, PV, PM e PI em cima e os pontos embaixo, ao lado de `tools` (busca, cadeado e ⋯).
 */
export default function SheetVitals({ player, setPlayer, phone = false, tools = null }) {
  if (phone)
    return (
      <div role="group" aria-label="Estado do personagem">
        <div className="flex border-b">{STATS.map((s, i) => <Vital key={s.key} phone s={s} first={!i} player={player} setPlayer={setPlayer} />)}</div>
        <div className="flex items-center gap-1 pr-2">
          {/* Com pontos de classe, a faixa rola de lado em vez de espremer. */}
          <div data-no-swipe className="flex min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&>*]:shrink-0 [&>*]:px-3! [&>*]:py-1!">
            <Counters player={player} setPlayer={setPlayer} />
            <Fabula player={player} setPlayer={setPlayer} />
            <Zenit player={player} setPlayer={setPlayer} />
          </div>
          {tools}
        </div>
      </div>
    );
  return (
    <div role="group" aria-label="Estado do personagem" className="flex h-full items-stretch">
      {STATS.map((s, i) => <Vital key={s.key} s={s} first={!i} player={player} setPlayer={setPlayer} />)}
      <Counters player={player} setPlayer={setPlayer} />
      <Fabula player={player} setPlayer={setPlayer} />
      <Zenit player={player} setPlayer={setPlayer} />
    </div>
  );
}
