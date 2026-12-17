import SpinButtons from "@/components/shell/SpinButtons";
import React, { useState } from "react";
import { motion } from "motion/react";
import { Backpack, BedDouble, Coins, Droplet, Feather, Heart, Minus, Plus, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import NumberField from "./NumberField";
import SpecialCounters from "./SpecialCounters";
import PotionShop from "./PotionShop";

const STATS = [
  { key: "hp", label: "PV", name: "Pontos de Vida", icon: Heart, color: "#e11d48", steps: [20, 10, 5, 2, 1] },
  { key: "mp", label: "PM", name: "Pontos de Mente", icon: Droplet, color: "#0284c7", steps: [20, 10, 5, 2, 1] },
  { key: "ip", label: "PI", name: "Pontos de Inventário", icon: Backpack, color: "#059669", steps: [3, 2, 1] },
];

function Step({ value, onClick, label }) {
  const negative = value < 0;
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      onClick={onClick}
      aria-label={label}
      className={cn(
        "h-8 min-w-10 rounded-md border px-2 text-xs font-semibold tabular-nums transition-colors",
        negative
          ? "border-rose-500/25 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
          : "border-emerald-500/25 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400"
      )}
    >
      {negative ? `−${Math.abs(value)}` : `+${value}`}
    </motion.button>
  );
}

/** Painel de controles da ficha de batalha. */
export default function PlayerControls({ player, setPlayer }) {
  const [zenit, setZenit] = useState("");

  const setStat = (stat, value) =>
    setPlayer((p) => ({
      ...p,
      stats: {
        ...p.stats,
        [stat]: { ...p.stats[stat], current: Math.max(0, Math.min(value, p.stats[stat].max)) },
      },
    }));
  const addStat = (stat, delta) =>
    setPlayer((p) => ({
      ...p,
      stats: {
        ...p.stats,
        [stat]: {
          ...p.stats[stat],
          current: Math.max(0, Math.min(p.stats[stat].current + delta, p.stats[stat].max)),
        },
      },
    }));

  const rest = () =>
    setPlayer((p) => ({
      ...p,
      stats: {
        ...p.stats,
        hp: { ...p.stats.hp, current: p.stats.hp.max },
        mp: { ...p.stats.mp, current: p.stats.mp.max },
      },
      // Benefícios de acampamento valem só até o próximo descanso.
      selfEffects: (p.selfEffects || []).filter((e) => e.kind !== "camp"),
      // Descansar também cura todas as condições (Livro Básico, p. 90).
      statuses: {
        ...(p.statuses || {}),
        slow: false,
        dazed: false,
        weak: false,
        shaken: false,
        enraged: false,
        poisoned: false,
      },
    }));

  const setFabula = (v) =>
    setPlayer((p) => ({ ...p, info: { ...p.info, fabulapoints: Math.max(0, Math.min(9999, v)) } }));

  const changeZenit = (sign) => {
    const amount = parseInt(zenit, 10);
    if (!amount) return;
    setPlayer((p) => ({
      ...p,
      info: { ...p.info, zenit: Math.max(0, Math.min(99999999, (p.info.zenit || 0) + sign * amount)) },
    }));
    setZenit("");
  };

  return (
    <section data-slot="player-controls" className="tw overflow-hidden rounded-2xl border bg-card text-card-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/20 bg-primary/15 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Swords className="size-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold leading-tight">Controles</h2>
            <p className="text-xs text-muted-foreground">Ajustes rápidos durante a sessão. Digite no campo ou use os botões.</p>
          </div>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="sm" onClick={rest}>
              <BedDouble /> Descansar
            </Button>
          </TooltipTrigger>
          <TooltipContent>Recupera todos os PV e PM e cura todas as condições (PI não voltam).</TooltipContent>
        </Tooltip>
      </header>

      <div className="divide-y">
        {STATS.map((s) => {
          const st = player.stats[s.key];
          const pct = st.max ? Math.round((st.current / st.max) * 100) : 0;
          return (
            <div key={s.key} className="grid gap-3 px-4 py-3 sm:px-5 lg:grid-cols-[230px_minmax(0,1fr)] lg:items-center">
              <div className="flex items-center gap-3">
                <span className="flex w-12 items-center gap-1.5 text-sm font-semibold">
                  <s.icon className="size-4" style={{ color: s.color }} />
                  {s.label}
                </span>
                <NumberField
                  value={st.current}
                  max={st.max}
                  ariaLabel={`${s.name} atuais`}
                  onCommit={(v) => setStat(s.key, v)}
                />
                <span className="text-sm text-muted-foreground tabular-nums">/ {st.max}</span>
                <div className="h-1.5 min-w-10 flex-1 overflow-hidden rounded-full bg-muted lg:hidden xl:block">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: s.color }}
                    animate={{ width: `${pct}%` }}
                    transition={{ type: "spring", stiffness: 170, damping: 24 }}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="flex flex-wrap gap-1">
                  {s.steps.map((v) => (
                    <Step key={-v} value={-v} label={`Tirar ${v} ${s.label}`} onClick={() => addStat(s.key, -v)} />
                  ))}
                </div>
                <span className="mx-1 hidden h-5 w-px bg-border sm:block" />
                <div className="flex flex-wrap gap-1">
                  {[...s.steps].reverse().map((v) => (
                    <Step key={v} value={v} label={`Somar ${v} ${s.label}`} onClick={() => addStat(s.key, v)} />
                  ))}
                </div>
                <div className="ml-auto flex items-center gap-1">
                  {s.key === "ip" && (
                    <>
                      <PotionShop player={player} setPlayer={setPlayer} />
                      <span className="mx-1 h-5 w-px bg-border" />
                    </>
                  )}
                  {s.key === "hp" && (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button variant="ghost" size="sm" onClick={() => setStat("hp", Math.floor(st.max / 2))}>
                          Metade
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>Deixa os PV no valor de crise ({Math.floor(st.max / 2)}).</TooltipContent>
                    </Tooltip>
                  )}
                  <Button variant="secondary" size="sm" onClick={() => setStat(s.key, st.max)}>
                    Cheio
                  </Button>
                </div>
              </div>
            </div>
          );
        })}

        <div className="px-4 py-4 sm:px-5">
          <SpecialCounters player={player} setPlayer={setPlayer} />
        </div>

        <div className="grid gap-3 px-4 py-4 sm:grid-cols-2 sm:px-5">
          <div className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Feather className="size-4 text-muted-foreground" /> Pontos de Fabula
            </span>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon-sm" aria-label="Tirar 1 Ponto de Fabula" onClick={() => setFabula((player.info.fabulapoints || 0) - 1)}>
                <Minus />
              </Button>
              <NumberField
                value={player.info.fabulapoints || 0}
                max={9999}
                ariaLabel="Pontos de Fabula"
                className="h-8 w-12"
                onCommit={setFabula}
              />
              <Button variant="outline" size="icon-sm" aria-label="Somar 1 Ponto de Fabula" onClick={() => setFabula((player.info.fabulapoints || 0) + 1)}>
                <Plus />
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <Coins className="size-4 text-muted-foreground" />
              Zênites <span className="font-normal tabular-nums text-muted-foreground">{(player.info.zenit || 0).toLocaleString("pt-BR")} z</span>
            </span>
            <form
              className="flex items-center gap-1"
              onSubmit={(e) => {
                e.preventDefault();
                changeZenit(1);
              }}
            >
              <div className="flex h-9 w-28 overflow-hidden rounded-lg border bg-background transition-shadow focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/25">
                <input
                  value={zenit}
                  onChange={(e) => setZenit(e.target.value.replace(/\D/g, "").slice(0, 8))}
                  inputMode="numeric"
                  placeholder="Valor"
                  aria-label="Valor em zênites"
                  className="min-w-0 flex-1 bg-transparent px-2 text-center text-sm tabular-nums outline-none"
                />
                <SpinButtons
                  label="valor em zênites"
                  onStep={(n) => setZenit((z) => String(Math.max(0, Math.min(99999999, (parseInt(z, 10) || 0) + n)) || ""))}
                />
              </div>
              <Button type="button" variant="outline" size="sm" className="text-rose-600 dark:text-rose-400" onClick={() => changeZenit(-1)} disabled={!zenit}>
                Gastar
              </Button>
              <Button type="submit" variant="outline" size="sm" className="text-emerald-700 dark:text-emerald-400" disabled={!zenit}>
                Ganhar
              </Button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
