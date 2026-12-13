import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Copy, Dices, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const MAX_DICE = 4;

/** Rola os dados dos atributos escolhidos. dice: [{ attr, size }] */
export function rollDice(dice) {
  const results = dice.map((d) => ({ ...d, value: Math.floor(Math.random() * d.size) + 1 }));
  const values = results.map((r) => r.value);
  const two = results.length === 2;
  return {
    id: Date.now() + Math.random(),
    dice: results,
    total: values.reduce((a, b) => a + b, 0),
    high: Math.max(...values),
    // Regras do Livro Básico: crítico com dois dados iguais de 6 ou mais;
    // falha crítica com dois 1.
    critSuccess: two && values[0] === values[1] && values[0] >= 6,
    critFail: two && values[0] === 1 && values[1] === 1,
  };
}

/**
 * Barra flutuante (canto inferior direito) com os atributos selecionados.
 * selection: ["DES", "AST"]; dice: { DES: 8, ... } (dados atuais)
 */
export function RollBar({ selection, sizes, onRoll, onClear, onDouble }) {
  const reduce = useReducedMotion();
  const label = selection.map((s) => `${s} d${sizes[s]}`).join(" + ");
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
          className="tw fixed bottom-4 right-4 z-[1150] flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-2xl border bg-popover p-2 pl-3 text-popover-foreground shadow-[0_12px_40px_-12px_rgb(0_0_0/0.35)]"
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
          <Button variant="ghost" size="icon-sm" onClick={onClear} aria-label="Limpar seleção">
            <X />
          </Button>
          <Button onClick={onRoll} className="gap-1.5">
            <Dices /> Rolar
          </Button>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/** Resultado: dados girando por um instante, depois total e rolagem alta. */
export function RollResultDialog({ roll, onClose, onReroll }) {
  const reduce = useReducedMotion();
  const [spinning, setSpinning] = useState(false);
  const [faces, setFaces] = useState([]);
  const timer = useRef(null);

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
      setFaces(roll.dice.map((d) => Math.floor(Math.random() * d.size) + 1));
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
          <DialogDescription>{roll ? roll.dice.map((d) => `d${d.size}`).join(" + ") : ""}</DialogDescription>
        </DialogHeader>
        {roll && (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-center gap-3">
              {roll.dice.map((d, i) => (
                <motion.div
                  key={i}
                  animate={spinning ? { rotate: [0, 90, 180, 270, 360], y: [0, -6, 0] } : { rotate: 0, y: 0 }}
                  transition={spinning ? { duration: 0.45, repeat: Infinity, ease: "linear" } : { type: "spring", stiffness: 400, damping: 18 }}
                  className={cn(
                    "grid size-16 place-items-center rounded-2xl border-2 bg-background text-2xl font-bold tabular-nums shadow-sm",
                    !spinning && d.value === roll.high && "border-primary"
                  )}
                >
                  <div className="text-center leading-none">
                    {faces[i] ?? d.value}
                    <div className="mt-1 text-[10px] font-semibold text-muted-foreground">
                      d{d.size} {d.attr}
                    </div>
                  </div>
                </motion.div>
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
                      <div className="text-[11px] text-muted-foreground">{roll.dice.map((d) => d.value).join(" + ")}</div>
                    </div>
                    <div className="rounded-xl border p-3">
                      <div className="text-[11px] font-semibold text-muted-foreground">ROLAGEM ALTA</div>
                      <div className="text-3xl font-bold tabular-nums">{roll.high}</div>
                      <div className="text-[11px] text-muted-foreground">usada no dano</div>
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={onClose}>
                      Fechar
                    </Button>
                    <Button onClick={onReroll}>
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
