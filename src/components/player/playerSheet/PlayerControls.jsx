import VitalIcon from "@/components/shell/VitalIcon";
import { shake } from "@/lib/buttonFx";
import SpinButtons from "@/components/shell/SpinButtons";
import React, { useState } from "react";
import { motion } from "motion/react";
import { BedDouble, Boxes, ChevronDown, Coins, Droplet, Feather, Heart, Info, Minus, Plus, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import NumberField from "./NumberField";
import SpecialCounters from "./SpecialCounters";
import { playerCounters } from "../../../libs/classResources";
import PotionShop from "./PotionShop";
import FabulaCard from "./FabulaCard";
import ResourceCard from "./ResourceCard";
import AnimatedStatBar from "./AnimatedStatBar";
import { fabulaPoints, gainFabula, spendFabula, withFabula } from "../../../libs/fabula";
import { applyMoment, undoMoment } from "../../../libs/moments";
import { toast } from "@/components/shell/toast";
import { playSfx } from "@/lib/sfx";
import { askFabula } from "@/components/shell/ConfirmHost";

// Mesmo aviso de recurso baixo (≤ 25%) ou esgotado que o ícone da aba Personagem usa.
const lowIcon = (key, st) => (st.max > 0 && (st.current <= 0 || st.current / st.max <= 0.25) ? `aq-low-${key}-icon` : "");

const STATS = [
  { key: "hp", label: "PV", name: "Pontos de Vida", icon: Heart, color: "var(--aq-hp, #e11d48)", steps: [20, 10, 5, 2, 1] },
  { key: "mp", label: "PM", name: "Pontos de Mente", icon: Droplet, color: "var(--aq-mp, #0284c7)", steps: [20, 10, 5, 2, 1] },
  { key: "ip", label: "PI", name: "Pontos de Inventário", icon: Boxes, color: "var(--aq-ip, #059669)", steps: [3, 2, 1] },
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

/** Descansar: vai direto, com Desfazer no aviso (só mexe nesta ficha). */
/** `mini`: só o ícone (lateral recolhida da ficha no PC). */
export function RestButton({ player, setPlayer, mini = false, ...rest }) {
  const go = () => {
    const before = player;
    setPlayer((p) => applyMoment(p, "rest"));
    toast("Descansou: PV e PM cheios, condições curadas e cena encerrada.", "success", 8000, { action: { label: "Desfazer", run: () => setPlayer((p) => undoMoment(p, before)) } });
  };
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline" size={mini ? "icon" : "default"} aria-label="Descansar" onClick={go} {...rest}>
          <BedDouble /> {!mini && "Descansar"}
        </Button>
      </TooltipTrigger>
      <TooltipContent side={mini ? "left" : "top"}>{mini && <b className="block">Descansar</b>}Recupera todos os PV e PM e cura todas as condições (PI não voltam). Também encerra a cena e libera as habilidades de uma vez por descanso.</TooltipContent>
    </Tooltip>
  );
}

/** Painel de controles da ficha de batalha. */
/** `bare`: sem a borda do card, para entrar dentro do topo da ficha (Combate no celular). */
export default function PlayerControls({ player, setPlayer, bare = false, foldKey }) {
  // Com `foldKey` (visual em abas), o título recolhe o cartão; o Descansar fica sempre à mão.
  const [open, setOpen] = useState(() => {
    if (!foldKey) return true;
    try {
      return localStorage.getItem(foldKey) !== "closed";
    } catch {
      return true;
    }
  });
  const toggleOpen = () =>
    setOpen((v) => {
      try {
        localStorage.setItem(foldKey, v ? "closed" : "open");
      } catch {
        /* só nesta página */
      }
      return !v;
    });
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


  const changeZenit = (sign) => {
    const amount = parseInt(zenit, 10);
    if (!amount) return;
    playSfx("coin");
    setPlayer((p) => ({
      ...p,
      info: { ...p.info, zenit: Math.max(0, Math.min(99999999, (p.info.zenit || 0) + sign * amount)) },
    }));
    setZenit("");
  };

  return (
    <section data-slot="player-controls" className={bare ? "tw border-t bg-card text-card-foreground" : "tw overflow-hidden rounded-2xl border bg-card text-card-foreground"}>
      <header className={cn("flex flex-wrap items-center justify-between gap-3 bg-primary/15 px-4 py-3 sm:px-5", open && "border-b border-primary/20")}>
        <div role={foldKey ? "button" : undefined} tabIndex={foldKey ? 0 : undefined} aria-expanded={foldKey ? open : undefined} onClick={foldKey ? toggleOpen : undefined} onKeyDown={foldKey ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), toggleOpen()) : undefined} className={cn("flex items-center gap-2.5", foldKey && "flex-1 cursor-pointer select-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring")}>
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Swords className="size-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold leading-tight">Controles</h2>
            <p className="text-xs text-foreground/70">Ajustes rápidos durante a sessão. Digite no campo ou use os botões.</p>
          </div>
          {foldKey && <ChevronDown className={cn("ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />}
        </div>
        <RestButton player={player} setPlayer={setPlayer} size="sm" />
      </header>

      {open && <div className="divide-y">
        {STATS.map((s) => {
          const st = player.stats[s.key];
          return (
            <div key={s.key} className="grid gap-3 px-4 py-3 sm:px-5 lg:grid-cols-[230px_minmax(0,1fr)] lg:items-center">
              <div className="flex items-center gap-3">
                <ResourceCard kind={s.key} player={player} setPlayer={setPlayer} can className="flex min-h-8 w-14 items-center gap-1.5 px-0.5 text-sm font-semibold decoration-dotted underline-offset-4 hover:underline">
                  <VitalIcon kind={s.key} value={st.current} max={st.max} color={s.color} className={cn("size-4", lowIcon(s.key, st))} />
                  {s.label}
                </ResourceCard>
                <NumberField
                  value={st.current}
                  max={st.max}
                  ariaLabel={`${s.name} atuais`}
                  onCommit={(v) => setStat(s.key, v)}
                />
                <span className="text-sm text-muted-foreground tabular-nums">/ {st.max}</span>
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
              {/* Barra de ponta a ponta, com os mesmos efeitos da aba Personagem (rastro, brilho, aviso de baixo). */}
              <AnimatedStatBar barOnly flySlot="controls" onScrub={(v) => setStat(s.key, v)} kind={s.key} label={s.label} value={st.current} max={st.max} color={s.color} trail={`color-mix(in oklab, ${s.color} 35%, transparent)`} className="lg:col-span-2" />
            </div>
          );
        })}

        {/* "Esconder cards vazios": sem contadores, o bloco some. */}
        {!(player.sheetPrefs?.hideEmpty && !playerCounters(player).length) && (
          <div className="px-4 py-4 sm:px-5">
            <SpecialCounters player={player} setPlayer={setPlayer} />
          </div>
        )}

        <div className="grid gap-3 px-4 py-4 sm:grid-cols-2 sm:px-5">
          {/* Fabula e zênites quebram linha em vez de empurrar os botões para fora do card (320 px). */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl border px-3 py-2.5">
            <FabulaCard player={player} setPlayer={setPlayer} can className="flex min-h-9 items-center gap-2 text-sm font-semibold">
              <Feather className="size-4 text-sky-500" /> Pontos de Fabula
              <Info className="size-3.5 text-muted-foreground" />
            </FabulaCard>
            <div className="ml-auto flex shrink-0 items-center gap-1">
              <Button variant="outline" size="icon-sm" aria-label="Gastar 1 Ponto de Fabula" title="Gastar 1 (conta para a EXP da sessão)" onClick={(e) => (fabulaPoints(player) ? askFabula(() => setPlayer((p) => spendFabula(p))) : (shake(e.currentTarget), toast("Sem Pontos de Fabula para gastar.", "info")))}>
                <Minus />
              </Button>
              <NumberField
                value={player.info.fabulapoints || 0}
                max={9999}
                ariaLabel="Pontos de Fabula"
                className="h-8 w-12"
                onCommit={(v) => setPlayer((p) => withFabula(p, v))}
              />
              <Button variant="outline" size="icon-sm" aria-label="Somar 1 Ponto de Fabula" onClick={() => setPlayer((p) => gainFabula(p))}>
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
              className="ml-auto flex flex-wrap items-center justify-end gap-1"
              onSubmit={(e) => {
                e.preventDefault();
                changeZenit(1);
              }}
            >
              <div className="flex h-9 w-32 sm:w-28 overflow-hidden rounded-lg border bg-background transition-shadow focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/25">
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
              <Button type="button" variant="outline" size="sm" className="text-rose-700 dark:text-rose-400" onClick={() => changeZenit(-1)} disabled={!zenit}>
                Gastar
              </Button>
              <Button type="submit" variant="outline" size="sm" className="text-emerald-700 dark:text-emerald-400" disabled={!zenit}>
                Ganhar
              </Button>
            </form>
          </div>
        </div>
      </div>}
    </section>
  );
}
