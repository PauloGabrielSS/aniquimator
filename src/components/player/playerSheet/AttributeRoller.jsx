import React, { useEffect, useRef, useState } from "react";
import RollVerdict from "@/components/shell/RollVerdict";
import OpportunityButton from "./Opportunity";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/motionPref";
import { Check, Copy, Dices, Feather, Link2, Minus, Plus, RotateCcw, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import CastFlash from "../spells/CastFlash";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { cn } from "@/lib/utils";
import { SumResult, useSumField } from "@/lib/sumField";
import { diceOf } from "../../../libs/charLook";
import { SPRING, SPRING_FLICK } from "@/lib/motion";

/** Um teste usa sempre dois dados de atributo, iguais ou diferentes. */
export const MAX_DICE = 2;

/**
 * Clique num atributo: o 1º põe no teste, o 2º dobra (dado duplo, ex.: DES + DES) e o 3º tira.
 * Com os dois dados já escolhidos, um atributo de fora entra no lugar do último; um que já está sai.
 */
export function cycleAttr(sel, short) {
  const count = sel.filter((s) => s === short).length;
  if (count === 0) return [...sel.slice(0, MAX_DICE - 1), short];
  if (count === 1 && sel.length < MAX_DICE) return [...sel, short];
  return sel.filter((s) => s !== short);
}

/** Soma da força dos laços invocados. bonds: [{ name, value }] */
export const bondsTotal = (bonds) => (bonds || []).reduce((n, b) => n + (Number(b.value) || 0), 0);

/**
 * Rola os dados dos atributos escolhidos. dice: [{ attr, size }]; mod:
 * bônus/penalidade fixo; bonds: laços invocados, cuja força soma ao resultado.
 */
export function rollDice(dice, mod = 0, bonds = []) {
  const results = dice.map((d) => ({ ...d, value: Math.floor(Math.random() * d.size) + 1 }));
  const values = results.map((r) => r.value);
  const two = results.length === 2;
  const list = (bonds || []).filter((b) => b && Number(b.value) > 0);
  return {
    id: Date.now() + Math.random(),
    dice: results,
    mod: Number(mod) || 0,
    bonds: list,
    total: values.reduce((a, b) => a + b, 0) + (Number(mod) || 0) + bondsTotal(list),
    high: Math.max(...values),
    // Regras do Livro Básico: crítico com dois dados iguais de 6 ou mais;
    // falha crítica com dois 1.
    critSuccess: two && values[0] === values[1] && values[0] >= 6,
    critFail: two && values[0] === 1 && values[1] === 1,
  };
}

/** Re-rola só os dados escolhidos (Ponto de Fabula), mantendo o modificador. */
export function rerollDice(roll, indices) {
  const dice = roll.dice.map((d, i) => (indices.includes(i) ? { ...d, value: Math.floor(Math.random() * d.size) + 1, rerolled: true } : d));
  const values = dice.map((r) => r.value);
  const two = dice.length === 2;
  return {
    ...roll,
    id: Date.now() + Math.random(),
    dice,
    spin: indices,
    fabula: (roll.fabula || 0) + 1,
    total: values.reduce((a, b) => a + b, 0) + (roll.mod || 0) + bondsTotal(roll.bonds),
    high: Math.max(...values),
    critSuccess: two && values[0] === values[1] && values[0] >= 6,
    critFail: two && values[0] === 1 && values[1] === 1,
  };
}

/** Soma um laço a uma rolagem já feita (sem rolar de novo). */
export function addBondToRoll(roll, bond) {
  if (!roll || !bond || !(Number(bond.value) > 0)) return roll;
  if ((roll.bonds || []).some((b) => b.name === bond.name)) return roll;
  const bonds = [...(roll.bonds || []), bond];
  return { ...roll, bonds, total: roll.total + Number(bond.value) };
}

/** Texto curto dos laços para o histórico / Discord. */
export const bondsText = (bonds) =>
  (bonds || []).length ? `Laço${bonds.length > 1 ? "s" : ""}: ${bonds.map((b) => `**${b.name}** (+${b.value})`).join(", ")}` : "";

/**
 * Escolher dados para re-rolar gastando 1 Ponto de Fabula (Livro Básico:
 * invocar um Traço ou Laço permite re-rolar um ou os dois dados).
 */
export function FabulaReroll({ count, selected, fp, onReroll }) {
  if (fp == null) return null;
  const none = !selected.length;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed px-3 py-2">
      <p className="text-xs text-muted-foreground">
        {none
          ? count > 1
            ? "Toque em um dado para re-rolar com um Ponto de Fabula."
            : "Toque no dado para re-rolar com um Ponto de Fabula."
          : `${selected.length} dado${selected.length > 1 ? "s" : ""} escolhido${selected.length > 1 ? "s" : ""}`}
      </p>
      <Button size="sm" variant="outline" disabled={none || fp < 1} onClick={onReroll} className="gap-1.5">
        <Feather /> Re-rolar (1 PF)
        <span className="text-[0.6875rem] font-normal text-muted-foreground">· {fp} PF</span>
      </Button>
    </div>
  );
}

/**
 * Barra flutuante (canto inferior direito) com os atributos selecionados.
 * selection: ["DES", "AST"]; dice: { DES: 8, ... } (dados atuais)
 */
export const fmtMod = (m) => (m > 0 ? `+${m}` : m < 0 ? `−${Math.abs(m)}` : "");

/** Modificador antes de rolar: botões − / + e campo para digitar, que aceita conta ("3-5+2"). */
export function ModStepper({ value, onChange }) {
  const set = (v) => onChange(Math.max(-99, Math.min(99, v)));
  const { input, result } = useSumField({ value, onChange: set, min: -99, max: 99, format: (n) => (n ? fmtMod(n) : "") });
  return (
    <div className="relative flex items-center rounded-xl border bg-background">
      <Button variant="ghost" size="icon-sm" className="rounded-r-none" onClick={() => set(value - 1)} aria-label="Diminuir modificador">
        <Minus />
      </Button>
      <input
        {...input}
        placeholder="±0"
        className={cn(
          "h-7 bg-transparent text-center text-sm font-semibold tabular-nums outline-none transition-[width] placeholder:text-muted-foreground/60",
          result === null ? "w-10" : "w-20",
          value > 0 && "text-emerald-700 dark:text-emerald-400",
          value < 0 && "text-rose-700 dark:text-rose-400"
        )}
        aria-label="Modificador"
      />
      <Button variant="ghost" size="icon-sm" className="rounded-l-none" onClick={() => set(value + 1)} aria-label="Aumentar modificador">
        <Plus />
      </Button>
      <SumResult value={result} above />
    </div>
  );
}

/**
 * Escolha do Laço que entra no teste (um só, por 1 Ponto de Fabula). bonds: [{ name, value }] (força);
 * value: nomes escolhidos; fp: Pontos de Fabula da pessoa (sem ele, não há o que gastar). Quem rola desconta.
 */
export function BondPicker({ bonds, value = [], onChange, compact, fp }) {
  if (!bonds?.length) return null;
  const chosen = bonds.filter((b) => value.includes(b.name));
  const sum = bondsTotal(chosen);
  const toggle = (name) => onChange(value.includes(name) ? [] : [name]);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={chosen.length ? "secondary" : "ghost"}
          size="sm"
          title="Somar a força de um Laço ao resultado, por 1 Ponto de Fabula"
          className={cn(chosen.length && "aq-bonded text-primary")}
        >
          <Link2 /> {compact ? "" : "Laço"}
          {sum > 0 && <span className="tabular-nums">+{sum}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" className="tw z-[1200] w-64 p-2">
        <p className="px-1.5 pb-1 text-xs font-semibold">Evocar Laço</p>
        <p className="px-1.5 pb-2 text-[0.6875rem] text-muted-foreground">A força do Laço soma ao resultado. {fp === undefined ? "" : fp > 0 ? `Gasta 1 de ${fp} PF ao rolar.` : "Você está sem Pontos de Fabula."}</p>
        <div className="flex flex-col gap-0.5">
          {bonds.map((b) => {
            const on = value.includes(b.name);
            const off = !(b.value > 0) || fp === 0;
            return (
              <button
                key={b.name}
                type="button"
                disabled={off}
                onClick={() => toggle(b.name)}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors disabled:opacity-40",
                  on ? "bg-primary/10 font-semibold" : "hover:bg-muted"
                )}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className={cn("grid size-4 shrink-0 place-items-center rounded border", on && "border-primary bg-primary text-primary-foreground")}>
                    {on && <Check className="size-3" />}
                  </span>
                  <span className="truncate">{b.name}</span>
                </span>
                <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{!(b.value > 0) ? "sem força" : `+${b.value}`}</span>
              </button>
            );
          })}
        </div>
        {chosen.length > 0 && (
          <div className="mt-1.5 flex items-center justify-between border-t px-1.5 pt-1.5 text-xs">
            <span className="text-muted-foreground">Total dos laços</span>
            <span className="font-bold tabular-nums text-primary">+{sum}</span>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** `who`: de quem é o teste, quando não é óbvio. `container`: onde a barra é posta (padrão: a página). */
export function RollBar({ who, container, selection, sizes, onRoll, onClear, onDouble, mod = 0, onModChange, discord, bonds, bondSel = [], onBondChange, fp }) {
  const reduce = useReducedMotion();
  const bondSum = bondsTotal((bonds || []).filter((b) => bondSel.includes(b.name)));
  const label =
    selection.map((s) => `${s} d${sizes[s]}`).join(" + ") + (mod ? ` ${fmtMod(mod)}` : "") + (bondSum ? ` + ${bondSum} Laço` : "");
  return createPortal(
    <AnimatePresence>
      {selection.length > 0 && (
        <motion.div
          key="rollbar"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
          transition={{ ...SPRING }}
          data-slot="roll-bar"
          style={container ? { bottom: "1rem" } : undefined}
          className="tw aq-roll-floor fixed right-4 z-[1150] flex transition-[bottom] duration-200 max-w-[calc(100vw-2rem)] items-center gap-2 max-sm:flex-wrap max-sm:justify-end rounded-2xl border bg-popover p-2 pl-3 text-popover-foreground shadow-[0_12px_40px_-12px_rgb(0_0_0/0.35)]"
          role="region"
          aria-label="Rolagem de atributos"
        >
          <div className="min-w-0 max-sm:basis-full">
            <div className="max-w-40 truncate text-[0.625rem] font-semibold tracking-wide text-muted-foreground">{who || "TESTE"}</div>
            <div className="truncate text-sm font-semibold tabular-nums">{label}</div>
          </div>
          {selection.length === 1 && (
            <Button variant="ghost" size="sm" onClick={onDouble} title={`Rolar ${selection[0]} + ${selection[0]}`}>
              <Copy /> Dobrar
            </Button>
          )}
          {onModChange && <ModStepper value={mod} onChange={onModChange} />}
          {onBondChange && <BondPicker bonds={bonds} value={bondSel} onChange={onBondChange} fp={fp} />}
          {discord && (
            <Button
              variant="ghost"
              size="sm"
              onClick={discord.onToggle}
              aria-pressed={discord.on}
              title={discord.on ? "Enviando rolagens para o Discord (clique para desligar)" : "Rolagens não vão para o Discord (clique para ligar)"}
              aria-label={discord.on ? "Rolagens vão para o Discord" : "Rolagens fora do Discord"}
              className={discord.on ? "" : "text-muted-foreground"}
            >
              <DiscordIcon tone={discord.on ? "color" : "mono"} /> <span className="text-[0.6875rem] font-semibold">{discord.on ? "ON" : "OFF"}</span>
            </Button>
          )}
          <Button variant="ghost" size="icon-sm" onClick={onClear} aria-label="Limpar seleção">
            <X />
          </Button>
          <Button data-ripple onClick={onRoll} className="gap-1.5" data-shortcut="r" aria-keyshortcuts="R">
            <Dices /> Rolar
          </Button>
        </motion.div>
      )}
    </AnimatePresence>,
    container || document.body
  );
}

/** Resultado: dados girando por um instante, depois total e rolagem alta. */
export function RollResultDialog({ who, roll, onClose, onReroll, fp, onFabula, bonds, onAddBond, extra, skin }) {
  const dice = diceOf(skin);
  const reduce = useReducedMotion();
  const [spinning, setSpinning] = useState(false);
  const [faces, setFaces] = useState([]);
  const [picked, setPicked] = useState([]);
  const timer = useRef(null);
  useEffect(() => setPicked([]), [roll?.id]);
  const canFabula = !!onFabula && fp != null;
  const togglePick = (i) => setPicked((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]));

  useEffect(() => {
    if (!roll) return undefined;
    const final = roll.dice.map((d) => d.value);
    if (reduce) {
      setFaces(final);
      setSpinning(false);
      return undefined;
    }
    setSpinning(true);
    let n = 0;
    timer.current = window.setInterval(() => {
      n += 1;
      // Re-rolagem com PF: só os dados escolhidos giram.
      setFaces(roll.dice.map((d, i) => (!roll.spin || roll.spin.includes(i) ? Math.floor(Math.random() * d.size) + 1 : d.value)));
      if (n >= 8) {
        window.clearInterval(timer.current);
        setFaces(final);
        setSpinning(false);
      }
    }, 55);
    return () => window.clearInterval(timer.current);
  }, [roll?.id, reduce]); // eslint-disable-line react-hooks/exhaustive-deps

  const tone = roll?.critSuccess ? "success" : roll?.critFail ? "fail" : null;
  const title = roll ? roll.dice.map((d) => d.attr).join(" + ") : "";

  return (
    <Dialog open={!!roll} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{roll?.label ? (who ? `${who}: ${roll.label}` : roll.label) : <>{who ? `${who}: teste` : "Teste"} de {title}</>}</DialogTitle>
          <DialogDescription>
            {roll
              ? (roll.label ? `${title}: ` : "") +
                roll.dice.map((d) => `d${d.size}`).join(" + ") +
                (roll.mod ? ` ${fmtMod(roll.mod)}` : "") +
                (roll.bonds?.length ? ` + Laço ${bondsTotal(roll.bonds)}` : "")
              : ""}
          </DialogDescription>
        </DialogHeader>
        {roll && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-center gap-3">
              {roll.dice.map((d, i) => (
                <motion.button
                  type="button"
                  key={i}
                  disabled={!canFabula || spinning}
                  onClick={() => togglePick(i)}
                  aria-pressed={picked.includes(i)}
                  title={canFabula ? "Escolher para re-rolar com Ponto de Fabula" : undefined}
                  animate={
                    spinning && (!roll.spin || roll.spin.includes(i))
                      ? { rotate: [0, 90, 180, 270, 360], y: [0, -6, 0] }
                      : { rotate: 0, y: picked.includes(i) ? -4 : 0 }
                  }
                  transition={spinning ? { duration: 0.45, repeat: Infinity, ease: "linear" } : { ...SPRING_FLICK }}
                  style={dice ? { borderColor: dice.color, background: dice.look === "outline" ? undefined : dice.look === "gem" ? `linear-gradient(135deg, color-mix(in oklab, white 70%, ${dice.color}), color-mix(in oklab, ${dice.color} 45%, transparent))` : `color-mix(in oklab, ${dice.color} 18%, var(--background))` } : undefined}
                  className={cn(
                    "relative grid size-16 place-items-center rounded-2xl border-2 bg-background text-2xl font-bold tabular-nums shadow-sm disabled:cursor-default",
                    canFabula && !spinning && "cursor-pointer hover:border-amber-400/70",
                    !spinning && d.value === roll.high && "border-primary",
                    picked.includes(i) && "border-amber-500 ring-2 ring-amber-400/50"
                  )}
                >
                  {d.rerolled && !spinning && (
                    <Feather className="absolute right-1 top-1 size-3 text-amber-500" aria-label="Re-rolado com Ponto de Fabula" />
                  )}
                  <div className="text-center leading-none">
                    {faces[i] ?? d.value}
                    <div className="mt-1 text-[0.625rem] font-semibold text-muted-foreground">
                      d{d.size} {d.attr}
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
            <AnimatePresence>
              {!spinning && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                  {tone && (
                    <RollVerdict crit={tone === "success"} fumble={tone === "fail"}>
                      <OpportunityButton fail={tone === "fail"} />
                    </RollVerdict>
                  )}
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-xl border p-3">
                      <div className="text-[0.6875rem] font-semibold text-muted-foreground">RESULTADO</div>
                      <div className="text-3xl font-bold tabular-nums">{roll.total}</div>
                      <div className="text-[0.6875rem] text-muted-foreground">
                        {roll.dice.map((d) => d.value).join(" + ")}
                        {roll.mod ? <span className={roll.mod > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}> {fmtMod(roll.mod)}</span> : null}
                        {roll.bonds?.length ? <span className="text-primary"> +{bondsTotal(roll.bonds)}</span> : null}
                      </div>
                    </div>
                    <div className="rounded-xl border p-3">
                      <div className="text-[0.6875rem] font-semibold text-muted-foreground">ROLAGEM ALTA</div>
                      <div className="text-3xl font-bold tabular-nums">{roll.high}</div>
                      <div className="text-[0.6875rem] text-muted-foreground">usada no dano</div>
                    </div>
                  </div>
                  {(roll.bonds?.length > 0 || (onAddBond && bonds?.some((b) => b.value > 0))) && (
                    <div className={cn("relative isolate space-y-1.5 rounded-xl border px-3 py-2", roll.bonds?.length > 0 && "aq-bonded")}>
                      {roll.bonds?.length > 0 && <CastFlash key={roll.bonds.map((b) => b.name).join("|")} kind="arcane" />}
                      <p className="flex items-center gap-1.5 text-xs font-semibold">
                        <Link2 className="size-3.5 text-primary" /> Evocar Laço
                        {!roll.bonds?.length && fp !== undefined && <span className="font-normal text-muted-foreground">{fp > 0 ? "gasta 1 PF" : "sem Pontos de Fabula"}</span>}
                        {roll.bonds?.length > 0 && <span className="ml-auto tabular-nums text-primary">+{bondsTotal(roll.bonds)}</span>}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {roll.bonds?.map((b) => (
                          <span key={b.name} className="aq-bond rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                            {b.name} +{b.value}
                          </span>
                        ))}
                        {onAddBond && !roll.bonds?.length &&
                          (bonds || [])
                            .filter((b) => b.value > 0 && !(roll.bonds || []).some((x) => x.name === b.name))
                            .map((b) => (
                              <button
                                key={b.name}
                                type="button"
                                disabled={fp === 0 || roll.critFail}
                                onClick={() => onAddBond(b)}
                                title={roll.critFail ? "Não dá numa falha crítica" : "Somar a força deste Laço ao resultado"}
                                className="rounded-full disabled:pointer-events-none disabled:opacity-45 border border-dashed px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                              >
                                <Plus className="mr-0.5 inline size-3" />
                                {b.name} +{b.value}
                              </button>
                            ))}
                      </div>
                    </div>
                  )}
                  {canFabula && (
                    <FabulaReroll
                      count={roll.dice.length}
                      selected={picked}
                      fp={fp}
                      onReroll={() => onFabula(picked)}
                    />
                  )}
                  {extra}
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={onClose}>
                      Fechar
                    </Button>
                    <Button data-ripple onClick={onReroll}>
                      <RotateCcw /> Rolar de novo
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
