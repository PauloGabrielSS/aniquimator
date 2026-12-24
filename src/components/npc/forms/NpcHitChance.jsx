import React, { useMemo, useState } from "react";
import { Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { calcMagic, calcPrecision } from "../../../libs/npcs";
import { Field, NativeSelect, Stepper } from "./NpcBasicsForm";

const SIZES = [6, 8, 10, 12];
const SHORT = { dexterity: "DES", insight: "AST", might: "VIG", will: "VON" };

/** Probabilidades exatas de um teste com dois dados contra uma dificuldade. */
function odds(a, b, bonus, target) {
  let hit = 0;
  let crit = 0;
  let fumble = 0;
  const total = a * b;
  for (let x = 1; x <= a; x++)
    for (let y = 1; y <= b; y++) {
      const isFumble = x === 1 && y === 1;
      const isCrit = x === y && x >= 6;
      if (isFumble) fumble++;
      else if (isCrit) {
        crit++;
        hit++;
      } else if (x + y + bonus >= target) hit++;
    }
  return { hit: hit / total, crit: crit / total, fumble: fumble / total };
}

const pct = (v) => `${Math.round(v * 100)}%`;

/** Card "Chance de acerto": escolha um ataque/magia do NPC (ou dados livres) e veja a chance contra cada DEF. */
export default function NpcHitChance({ npc }) {
  const options = useMemo(() => {
    const out = [];
    (npc.attacks || []).forEach((a, i) => out.push({ id: `a${i}`, label: `⚔️ ${a.name || "Ataque"}`, a1: a.attr1, a2: a.attr2, bonus: safe(() => calcPrecision(a, npc)) }));
    (npc.weaponattacks || []).forEach((a, i) =>
      out.push({ id: `w${i}`, label: `🗡️ ${a.name || a.weapon?.name || "Arma"}`, a1: a.weapon?.att1, a2: a.weapon?.att2, bonus: safe(() => calcPrecision(a, npc)) })
    );
    (npc.spells || [])
      .filter((s) => s.type === "offensive")
      .forEach((s, i) => out.push({ id: `s${i}`, label: `✨ ${s.name || "Magia"}`, a1: s.attr1, a2: s.attr2, bonus: safe(() => calcMagic(npc)) }));
    return out;
  }, [npc]);
  const [pick, setPick] = useState("");
  const [custom, setCustom] = useState({ a: 8, b: 8, bonus: 0 });
  const [target, setTarget] = useState(10);
  const sel = options.find((o) => o.id === pick);
  const attrs = npc.attributes || {};
  const a = sel ? attrs[sel.a1] || 8 : custom.a;
  const b = sel ? attrs[sel.a2] || 8 : custom.b;
  const bonus = sel ? Number(sel.bonus) || 0 : custom.bonus;
  const main = odds(a, b, bonus, target);
  const range = Array.from({ length: 11 }, (_, i) => 7 + i); // DEF 7..17

  return (
    <div className="tw space-y-3">
      <div className="grid gap-2.5 sm:grid-cols-[1fr_auto]">
        <Field label="Teste">
          <NativeSelect value={pick} onChange={setPick}>
            <option value="">Dados livres</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label} — {SHORT[o.a1] || "?"} + {SHORT[o.a2] || "?"}
                {o.bonus ? ` +${o.bonus}` : ""}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label="Dificuldade / DEF do alvo">
          <Stepper label="dificuldade" value={target} min={2} max={30} onChange={setTarget} className="w-36" />
        </Field>
      </div>
      {!sel && (
        <div className="grid grid-cols-3 gap-2.5">
          {[
            ["a", "Dado 1"],
            ["b", "Dado 2"],
          ].map(([k, l]) => (
            <Field key={k} label={l}>
              <NativeSelect value={custom[k]} onChange={(v) => setCustom((c) => ({ ...c, [k]: Number(v) }))}>
                {SIZES.map((d) => (
                  <option key={d} value={d}>
                    d{d}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          ))}
          <Field label="Bônus">
            <Stepper label="bônus" value={custom.bonus} min={-10} max={20} onChange={(v) => setCustom((c) => ({ ...c, bonus: v }))} />
          </Field>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border bg-background/60 p-2.5">
          <p className="text-[0.6875rem] font-semibold text-muted-foreground">Acerta</p>
          <p className="text-2xl font-bold tabular-nums text-primary">{pct(main.hit)}</p>
          <p className="text-[0.625rem] text-muted-foreground">
            d{a} + d{b}
            {bonus ? ` ${bonus > 0 ? "+" : "−"} ${Math.abs(bonus)}` : ""} ≥ {target}
          </p>
        </div>
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-2.5">
          <p className="text-[0.6875rem] font-semibold text-muted-foreground">Crítico</p>
          <p className="text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">{pct(main.crit)}</p>
          <p className="text-[0.625rem] text-muted-foreground">dados iguais, 6+</p>
        </div>
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/5 p-2.5">
          <p className="text-[0.6875rem] font-semibold text-muted-foreground">Falha crítica</p>
          <p className="text-2xl font-bold tabular-nums text-rose-700 dark:text-rose-400">{pct(main.fumble)}</p>
          <p className="text-[0.625rem] text-muted-foreground">dois 1</p>
        </div>
      </div>

      <div>
        <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <Target className="size-3.5" /> Chance contra cada DEF
        </p>
        <div className="flex items-end gap-1" style={{ height: 96 }}>
          {range.map((d) => {
            const o = odds(a, b, bonus, d);
            return (
              <button
                key={d}
                type="button"
                onClick={() => setTarget(d)}
                className="group flex h-full flex-1 flex-col items-center justify-end gap-1"
                title={`DEF ${d}: ${pct(o.hit)}`}
              >
                <span className="text-[0.5625rem] font-semibold tabular-nums text-muted-foreground group-hover:text-foreground">{pct(o.hit)}</span>
                <span
                  className={cn("w-full rounded-t-md transition-all", d === target ? "bg-primary" : "bg-primary/35 group-hover:bg-primary/60")}
                  style={{ height: `${Math.max(4, o.hit * 64)}px` }}
                />
                <span className={cn("text-[0.625rem] tabular-nums", d === target ? "font-bold text-foreground" : "text-muted-foreground")}>{d}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function safe(fn) {
  try {
    return fn();
  } catch {
    return 0;
  }
}
