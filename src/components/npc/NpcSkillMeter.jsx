import React, { useMemo, useState } from "react";
import { ChevronDown, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import * as N from "../../libs/npcs";

const n = (fn, npc) => {
  try {
    const v = fn(npc);
    return Number.isFinite(v) ? v : 0;
  } catch {
    return 0;
  }
};

const GAINS = [
  ["Espécie", N.calcAvailableSkillsFromSpecies],
  ["Nível", N.calcAvailableSkillsFromLevel],
  ["Vulnerabilidades", N.calcAvailableSkillsFromVulnerabilities],
  ["Patente", N.calcAvailableSkillsFromRank],
];

const COSTS = [
  ["Ataques especiais", N.calcUsedSkillsFromSpecialAttacks],
  ["Magias", N.calcUsedSkillsFromSpells],
  ["Outras ações", N.calcUsedSkillsFromOtherActions],
  ["Regras especiais", N.calcUsedSkillsFromSpecial],
  ["Equipamento", N.calcUsedSkillsFromEquip],
  ["Resistências", N.calcUsedSkillsFromResistances],
  ["Imunidades", N.calcUsedSkillsFromImmunities],
  ["Absorções", N.calcUsedSkillsFromAbsorbs],
  ["Imunidade a estados", N.calcUsedSkillsFromStatusImmunity],
  ["Defesas extras", N.calcUsedSkillsFromExtraDefs],
  ["PV extras", N.calcUsedSkillsFromExtraHP],
  ["PM extras", N.calcUsedSkillsFromExtraMP],
  ["Iniciativa extra", N.calcUsedSkillsFromExtraInit],
  ["Precisão extra", N.calcUsedSkillsFromExtraPrecision],
  ["Magia extra", N.calcUsedSkillsFromExtraMagic],
];

export const fmtSP = (v) => (Number.isInteger(v) ? v : v.toFixed(1).replace(".", ","));

/** Ganhos/gastos de pontos de habilidade do NPC. */
export function useNpcSkillData(npc) {
  return useMemo(() => {
    const full = { attacks: [], affinities: {}, extra: {}, ...npc };
    const gains = GAINS.map(([k, fn]) => [k, n(fn, full)]).filter(([, v]) => v);
    const costs = COSTS.map(([k, fn]) => [k, n(fn, full)]).filter(([, v]) => v);
    return {
      avail: n(N.calcAvailableSkills, full),
      used: n(N.calcUsedSkills, full),
      gains,
      costs,
    };
  }, [npc]);
}

/** Lista "Ganhos / Gastos". */
export function SkillBreakdown({ data, className }) {
  return (
    <div className={cn("grid gap-3 text-xs", className)}>
      <dl className="space-y-0.5">
        <dt className="mb-1 font-semibold text-emerald-600 dark:text-emerald-400">Ganhos</dt>
        {data.gains.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2">
            <dd className="text-muted-foreground">{k}</dd>
            <dd className="tabular-nums">+{fmtSP(v)}</dd>
          </div>
        ))}
      </dl>
      <dl className="space-y-0.5">
        <dt className="mb-1 font-semibold text-rose-600 dark:text-rose-400">Gastos</dt>
        {data.costs.length ? (
          data.costs.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-2">
              <dd className="text-muted-foreground">{k}</dd>
              <dd className="tabular-nums">−{fmtSP(v)}</dd>
            </div>
          ))
        ) : (
          <dd className="text-muted-foreground">Nada gasto ainda.</dd>
        )}
      </dl>
    </div>
  );
}

/** Pontos de habilidade do NPC: quanto tem, quanto gastou e de onde vem cada um. */
export default function NpcSkillMeter({ npc }) {
  const [open, setOpen] = useState(false);
  const data = useNpcSkillData(npc);

  const left = data.avail - data.used;
  const pct = data.avail ? Math.min(100, (data.used / data.avail) * 100) : data.used ? 100 : 0;
  const tone = left < 0 ? "over" : left === 0 ? "exact" : "free";
  const fmt = fmtSP;

  return (
    <div className="tw rounded-2xl border bg-card p-3">
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Star className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-tight">Pontos de habilidade</p>
          <p
            className={cn(
              "text-xs",
              tone === "over" ? "font-semibold text-rose-600 dark:text-rose-400" : tone === "exact" ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
            )}
          >
            {tone === "over" ? `${fmt(-left)} acima do limite` : tone === "exact" ? "Tudo distribuído" : `${fmt(left)} para gastar`}
          </p>
        </div>
        <span className="text-xl font-bold tabular-nums">
          {fmt(data.used)}
          <span className="text-sm font-medium text-muted-foreground">/{fmt(data.avail)}</span>
        </span>
      </div>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full transition-all", tone === "over" ? "bg-rose-500" : tone === "exact" ? "bg-emerald-500" : "bg-primary")}
          style={{ width: `${pct}%` }}
        />
      </div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="mt-2 flex w-full items-center justify-between text-xs text-muted-foreground hover:text-foreground"
        aria-expanded={open}
      >
        De onde vêm e onde foram gastos
        <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && <SkillBreakdown data={data} className="mt-2 sm:grid-cols-2 md:grid-cols-1" />}
    </div>
  );
}
