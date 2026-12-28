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
        <dt className="mb-1 font-semibold text-emerald-700 dark:text-emerald-400">Ganhos</dt>
        {data.gains.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2">
            <dd className="text-muted-foreground">{k}</dd>
            <dd className="tabular-nums">+{fmtSP(v)}</dd>
          </div>
        ))}
      </dl>
      <dl className="space-y-0.5">
        <dt className="mb-1 font-semibold text-rose-700 dark:text-rose-400">Gastos</dt>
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

// Os gastos em grupos, cada um com a sua cor na barra.
const GROUPS = [
  ["Ataques e magias", "bg-rose-500", ["Ataques especiais", "Magias"]],
  ["Ações e regras", "bg-amber-500", ["Outras ações", "Regras especiais"]],
  ["Afinidades", "bg-violet-500", ["Resistências", "Imunidades", "Absorções"]],
  ["Defesas e equipamento", "bg-sky-500", ["Defesas extras", "Equipamento"]],
  ["Bônus", "bg-emerald-500", ["PV extras", "PM extras", "Iniciativa extra", "Precisão extra", "Magia extra"]],
  ["Condições", "bg-teal-500", ["Imunidade a estados"]],
];
export const pts = (v) => `${fmtSP(v)} ${Math.abs(v) > 0 && Math.abs(v) <= 1 ? "ponto" : "pontos"}`;

/** Barra dos pontos: uma casa por ponto, pintada na cor do que gastou; vazio = resta; listrado = passou do limite. */
export function SkillBar({ data, legend = false, className }) {
  const cost = Object.fromEntries(data.costs);
  const groups = GROUPS.map(([label, color, keys]) => ({ label, color, v: Math.max(0, keys.reduce((sum, k) => sum + (cost[k] || 0), 0)) })).filter((g) => g.v > 0);
  const left = data.avail - data.used;
  const scale = Math.max(data.avail, data.used, 1);
  const w = (v) => `${(v / scale) * 100}%`;
  return (
    <div className={className}>
      <div className="relative h-3 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${pts(data.used)} de ${fmtSP(data.avail)} usados; ${left < 0 ? `${pts(-left)} acima do limite` : `restam ${fmtSP(left)}`}`}>
        <div className="absolute inset-0 flex">
          {groups.map((g) => (
            <span key={g.label} title={`${g.label}: ${pts(g.v)}`} className={cn("h-full shrink-0 transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none", g.color)} style={{ width: w(g.v) }} />
          ))}
        </div>
        {/* Uma divisória por ponto */}
        {scale <= 40 && Array.from({ length: Math.ceil(scale) - 1 }, (_, i) => <span key={i} aria-hidden="true" className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-card" style={{ left: w(i + 1) }} />)}
        {left < 0 && <span aria-hidden="true" className="absolute inset-y-0 right-0 border-l-2 border-foreground" style={{ width: w(-left), backgroundImage: "repeating-linear-gradient(45deg, rgb(0 0 0 / 0.55) 0 4px, transparent 4px 8px)" }} />}
      </div>
      {legend && (
        <ul className="m-0 mt-2 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 text-[0.6875rem] text-muted-foreground">
          {groups.map((g) => (
            <li key={g.label} className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className={cn("size-2 rounded-full", g.color)} />
              {g.label} <b className="tabular-nums text-foreground">{fmtSP(g.v)}</b>
            </li>
          ))}
          {left > 0 && (
            <li className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-full border bg-muted" />
              Livres <b className="tabular-nums text-foreground">{fmtSP(left)}</b>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

/** Quanto resta, em destaque. */
export function SkillLeft({ data, className }) {
  const left = data.avail - data.used;
  return (
    <span className={cn("inline-flex items-baseline gap-1 whitespace-nowrap", left < 0 ? "text-rose-700 dark:text-rose-400" : left === 0 ? "text-emerald-700 dark:text-emerald-400" : "text-foreground", className)}>
      <b className="text-xl font-bold tabular-nums">{fmtSP(Math.abs(left))}</b>
      <span className="text-xs font-medium">{left < 0 ? "acima do limite" : Math.abs(left) > 0 && Math.abs(left) <= 1 ? "resta" : "restam"}</span>
    </span>
  );
}

/** Faixa dos pontos para o alto de uma seção: quanto resta, a barra e a legenda. */
export function SkillBudget({ npc, className }) {
  const data = useNpcSkillData(npc);
  return (
    <div className={cn("tw rounded-xl border bg-background/60 p-3", data.used > data.avail && "border-rose-500/50 bg-rose-500/5", className)}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="m-0 flex items-center gap-2 text-sm font-semibold"><Star className="size-4 text-primary" /> Pontos de habilidade <span className="text-xs font-normal tabular-nums text-muted-foreground">{fmtSP(data.used)} de {fmtSP(data.avail)} usados</span></p>
        <SkillLeft data={data} />
      </div>
      <SkillBar data={data} legend />
    </div>
  );
}

/** Etiqueta de custo de uma opção. `on` = já paga; `extra` = quanto gastaria a mais; avisa quando não cabe no que resta. */
export function CostChip({ cost, on = false, extra = cost, left = Infinity, className }) {
  const over = !on && extra > 1e-9 && extra > left + 1e-9;
  return (
    <span
      title={on ? `Gastando ${pts(cost)}` : over ? `Custa ${pts(cost)}: passa do limite` : `Custa ${pts(cost)}`}
      className={cn("inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[0.625rem] font-bold tabular-nums", on ? "bg-primary text-primary-foreground" : over ? "bg-rose-500/15 text-rose-700 dark:text-rose-300" : "bg-muted text-muted-foreground", className)}
    >
      <Star className="size-2.5" aria-hidden="true" />
      {fmtSP(cost)}
      <span className="sr-only">{over ? " (passa do limite)" : ""}</span>
    </span>
  );
}

/** Pontos de habilidade do NPC: quanto resta, quanto gastou e de onde vem cada um. */
export default function NpcSkillMeter({ npc }) {
  const [open, setOpen] = useState(false);
  const data = useNpcSkillData(npc);
  return (
    <div className="tw rounded-2xl border bg-card p-3">
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Star className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-tight">Pontos de habilidade</p>
          <p className="text-xs tabular-nums text-muted-foreground">{fmtSP(data.used)} de {fmtSP(data.avail)} usados</p>
        </div>
        <SkillLeft data={data} />
      </div>
      <SkillBar data={data} className="mt-2.5" />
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
