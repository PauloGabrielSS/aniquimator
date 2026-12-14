import React, { useEffect, useRef, useState } from "react";
import { LiquidButton } from "@/components/ui/liquid-button";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Copy, Dices, Feather, Minus, MessageSquare, MessageSquareOff, Plus, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const MAX_DICE = 4;

/** Rola os dados dos atributos escolhidos. dice: [{ attr, size }]; mod: bônus/penalidade fixo. */
export function rollDice(dice, mod = 0) {
  const results = dice.map((d) => ({ ...d, value: Math.floor(Math.random() * d.size) + 1 }));
  const values = results.map((r) => r.value);
  const two = results.length === 2;
  return {
    id: Date.now() + Math.random(),
    dice: results,
    mod: Number(mod) || 0,
    total: values.reduce((a, b) => a + b, 0) + (Number(mod) || 0),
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
    total: values.reduce((a, b) => a + b, 0) + (roll.mod || 0),
    high: Math.max(...values),
    critSuccess: two && values[0] === values[1] && values[0] >= 6,
    critFail: two && values[0] === 1 && values[1] === 1,
  };
}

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
        <span className="text-[11px] font-normal text-muted-foreground">· {fp} PF</span>
      </Button>
    </div>
  );
}

/**
 * Barra flutuante (canto inferior direito) com os atributos selecionados.
 * selection: ["DES", "AST"]; dice: { DES: 8, ... } (dados atuais)
 */
export const fmtMod = (m) => (m > 0 ? `+${m}` : m < 0 ? `−${Math.abs(m)}` : "");

/** Modificador antes de rolar: botões − / + e campo para digitar. */
function ModStepper({ value, onChange }) {
  const set = (v) => onChange(Math.max(-99, Math.min(99, Math.trunc(Number(v) || 0))));
  return (
    <div className="flex items-center rounded-xl border bg-background" title="Modificador (bônus ou penalidade)">
      <Button variant="ghost" size="icon-sm" className="rounded-r-none" onClick={() => set(value - 1)} aria-label="Diminuir modificador">
        <Minus />
      </Button>
      <input
        inputMode="numeric"
        value={value === 0 ? "" : value > 0 ? `+${value}` : String(value)}
        placeholder="±0"
        onChange={(e) => {
          const raw = e.target.value.replace(/[^0-9-]/g, "");
          set(raw === "" || raw === "-" ? 0 : raw);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") (e.preventDefault(), set(value + 1));
          if (e.key === "ArrowDown") (e.preventDefault(), set(value - 1));
        }}
        className={cn(
          "h-7 w-10 bg-transparent text-center text-sm font-semibold tabular-nums outline-none placeholder:text-muted-foreground/60",
          value > 0 && "text-emerald-600 dark:text-emerald-400",
          value < 0 && "text-rose-600 dark:text-rose-400"
        )}
        aria-label="Modificador"
      />
      <Button variant="ghost" size="icon-sm" className="rounded-l-none" onClick={() => set(value + 1)} aria-label="Aumentar modificador">
        <Plus />
      </Button>
    </div>
  );
}

export function RollBar({ selection, sizes, onRoll, onClear, onDouble, mod = 0, onModChange, discord }) {
  const reduce = useReducedMotion();
  const label = selection.map((s) => `${s} d${sizes[s]}`).join(" + ") + (mod ? ` ${fmtMod(mod)}` : "");
  return createPortal(
    <AnimatePresence>
      {selection.length > 0 && (
        <motion.div
          key="rollbar"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.96 }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          data-slot="roll-bar"
          style={{ bottom: "calc(1rem + var(--aniq-dock-h, 0px))" }}
          className="tw fixed right-4 z-[1150] flex transition-[bottom] duration-200 max-w-[calc(100vw-2rem)] items-center gap-2 rounded-2xl border bg-popover p-2 pl-3 text-popover-foreground shadow-[0_12px_40px_-12px_rgb(0_0_0/0.35)]"
          role="region"
          aria-label="Rolagem de atributos"
        >
          <div className="min-w-0">
            <div className="text-[10px] font-semibold tracking-wide text-muted-foreground">TESTE</div>
            <div className="truncate text-sm font-semibold tabular-nums">{label}</div>
          </div>
          {selection.length === 1 && (
            <Button variant="ghost" size="sm" onClick={onDouble} title={`Rolar ${selection[0]} + ${selection[0]}`}>
              <Copy /> Dobrar
            </Button>
          )}
          {onModChange && <ModStepper value={mod} onChange={onModChange} />}
          {discord && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={discord.onToggle}
              aria-pressed={discord.on}
              title={discord.on ? "Enviando rolagens para o Discord (clique para desligar)" : "Rolagens não vão para o Discord (clique para ligar)"}
              className={discord.on ? "text-[#5865F2]" : "text-muted-foreground"}
            >
              {discord.on ? <MessageSquare /> : <MessageSquareOff />}
            </Button>
          )}
          <Button variant="ghost" size="icon-sm" onClick={onClear} aria-label="Limpar seleção">
            <X />
          </Button>
          <LiquidButton onClick={onRoll} className="gap-1.5">
            <Dices /> Rolar
          </LiquidButton>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/** Resultado: dados girando por um instante, depois total e rolagem alta. */
export function RollResultDialog({ roll, onClose, onReroll, fp, onFabula }) {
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
          <DialogTitle>Teste de {title}</DialogTitle>
          <DialogDescription>
            {roll ? roll.dice.map((d) => `d${d.size}`).join(" + ") + (roll.mod ? ` ${fmtMod(roll.mod)}` : "") : ""}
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
                  transition={spinning ? { duration: 0.45, repeat: Infinity, ease: "linear" } : { type: "spring", stiffness: 400, damping: 18 }}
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
                    <div className="mt-1 text-[10px] font-semibold text-muted-foreground">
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
                    <div
                      className={cn(
                        "rounded-xl px-3 py-2 text-center text-sm font-bold tracking-wide",
                        tone === "success"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      )}
                    >
                      {tone === "success" ? "SUCESSO CRÍTICO!" : "FALHA CRÍTICA!"}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2 text-center">
                    <div className="rounded-xl border p-3">
                      <div className="text-[11px] font-semibold text-muted-foreground">RESULTADO</div>
                      <div className="text-3xl font-bold tabular-nums">{roll.total}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {roll.dice.map((d) => d.value).join(" + ")}
                        {roll.mod ? <span className={roll.mod > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}> {fmtMod(roll.mod)}</span> : null}
                      </div>
                    </div>
                    <div className="rounded-xl border p-3">
                      <div className="text-[11px] font-semibold text-muted-foreground">ROLAGEM ALTA</div>
                      <div className="text-3xl font-bold tabular-nums">{roll.high}</div>
                      <div className="text-[11px] text-muted-foreground">usada no dano</div>
                    </div>
                  </div>
                  {canFabula && (
                    <FabulaReroll
                      count={roll.dice.length}
                      selected={picked}
                      fp={fp}
                      onReroll={() => onFabula(picked)}
                    />
                  )}
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={onClose}>
                      Fechar
                    </Button>
                    <LiquidButton onClick={onReroll}>
                      <RotateCcw /> Rolar de novo
                    </LiquidButton>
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
