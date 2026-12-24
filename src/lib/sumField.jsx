// Campos numéricos que aceitam conta ("3-5+2") e mostram o resultado enquanto a pessoa digita.

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const clean = (text) => String(text || "").replace(/\s+/g, "").replace(/−/g, "-");

/** Soma e subtrai uma conta simples ("12-2", "-3+5"). `null` se não for uma conta. */
export function evalSum(text) {
  const t = clean(text);
  if (!/^[+-]?\d+([+-]\d+)*$/.test(t)) return null;
  return t.match(/[+-]?\d+/g).reduce((s, p) => s + Number(p), 0);
}

/** Como evalSum, mas começando com + ou − parte do valor atual. */
export function evalAmount(text, current = 0) {
  const sum = evalSum(text);
  if (sum === null) return null;
  return /^[+-]/.test(clean(text)) ? (Number(current) || 0) + sum : sum;
}

/** Só o que cabe numa conta. */
export const sumChars = (text) => text.replace(/[^\d+\-−\s]/g, "").slice(0, 16);

/**
 * Liga um <input> a uma conta. O valor acompanha a digitação (`live`) ou só vale
 * ao sair do campo. Num campo que aceita negativos (min < 0), "-3" é o valor -3;
 * nos outros, é "tirar 3 do valor atual", como no PV.
 * Devolve `input` (propriedades do campo) e `result` (número a mostrar, ou null).
 */
export function useSumField({ value, onChange, min = -Infinity, max = Infinity, live = true, format = String }) {
  const now = Number(value) || 0;
  const [edit, setEdit] = useState(null); // { text, from }: só enquanto o campo está aberto
  const clamp = (n) => Math.max(min, Math.min(max, n));
  // Um sinal ainda sem número ("3-") vale o que veio antes.
  const read = (text, from) => {
    const t = clean(text).replace(/[+-]+$/, "");
    if (!t) return clamp(0);
    const n = min < 0 ? evalSum(t) : evalAmount(t, from);
    return n === null ? null : clamp(n);
  };
  const commit = (n) => n !== null && n !== now && onChange(n);
  const got = edit && read(edit.text, edit.from);
  const isSum = !!edit && /\d/.test(edit.text) && !(min < 0 ? /^[+-]?\d*$/ : /^\d*$/).test(clean(edit.text));

  // Os botões − e + mudam o valor com o campo aberto: o texto acompanha.
  useEffect(() => {
    if (edit && live && got !== null && got !== now) setEdit({ text: String(now), from: now });
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    result: isSum ? got : null,
    input: {
      value: edit ? edit.text : format(now),
      inputMode: min < 0 ? "text" : "numeric",
      autoComplete: "off",
      title: "Aceita contas, como 3-5+2",
      onFocus: (e) => {
        const el = e.target;
        // Onde o zero aparece vazio ("±0"), o campo também abre vazio.
        setEdit({ text: now || format(0) ? String(now) : "", from: now });
        requestAnimationFrame(() => el.select());
      },
      onChange: (e) => {
        const from = edit ? edit.from : now;
        const text = sumChars(e.target.value);
        setEdit({ text, from });
        if (live) commit(read(text, from));
      },
      onBlur: () => {
        if (edit && !live) commit(got);
        setEdit(null);
      },
      onKeyDown: (e) => {
        if (e.key === "Enter" && !e.currentTarget.form) e.currentTarget.blur(); // num formulário, Enter envia
        if (e.key === "Escape" && edit) {
          e.stopPropagation();
          if (live) commit(edit.from);
          setEdit({ text: String(edit.from), from: edit.from });
        }
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          const next = clamp((got ?? now) + (e.key === "ArrowUp" ? 1 : -1));
          setEdit({ text: String(next), from: edit ? edit.from : now });
          if (live) commit(next);
        }
      },
    },
  };
}

/** Balão com o resultado da conta. O elemento em volta precisa ser `relative`. */
export const SumResult = ({ value, above }) =>
  value === null ? null : (
    <span className={cn("pointer-events-none absolute left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-1.5 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-background shadow", above ? "bottom-full mb-1" : "top-full mt-1")}>
      = {value < 0 ? `−${-value}` : value}
    </span>
  );
