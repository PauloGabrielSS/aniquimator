import useDerived from "@/hooks/useDerived";
import * as React from "react";
import { affinityBreakdown, originText } from "@/libs/passives";
import useReceivedEffects from "@/hooks/useReceivedEffects";
import { TypeIcon } from "@/components/types";
import { cn } from "@/lib/utils";
import { ATTRS, derivePlayer } from "@/libs/playerDerived";
import { DAMAGE_TYPES } from "@/libs/damageTypes";
import { fabulaPoints } from "@/libs/fabula";
import { BOND_AXES, bondStrength } from "@/components/player/informations/EditPlayerBonds";
import { AFFINITY } from "@/components/player/playerSheet/CharacterOverview";

const AFF_CLS: Record<string, string> = {
  vu: "border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300",
  rs: "border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300",
  im: "border-violet-500/40 bg-violet-500/12 text-violet-700 dark:text-violet-300",
  ab: "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
};

function Label({ children }: { children: React.ReactNode }) {
  return <p className="m-0 text-[0.6875rem] font-semibold text-muted-foreground">{children}</p>;
}

/** O que o mestre consulta sem abrir a ficha, no pé do card: `stats` (Defesas, atributos, afinidades) e `more` (Traços e Laços). */
export default function CharacterNumbers({ c, stats, more }: { c: any; stats: boolean; more: boolean }) {
  const d = useDerived(c);
  const breakdown = affinityBreakdown(c, useReceivedEffects(c.id));
  const affinities = DAMAGE_TYPES.map((t) => [t, breakdown[t.key]?.v] as const).filter(([, v]) => AFF_CLS[v as string]);
  const bonds = ((c.info?.bonds || []) as any[]).filter((b) => b?.name || bondStrength(b));
  return (
    <div className="flex flex-col gap-2 border-t pt-3">
      {stats && (<>
      <dl className="m-0 grid grid-cols-4 gap-1.5 text-center">
        {[["Defesa", d.def.value], ["D. Mágica", d.mdef.value], ["Iniciativa", `${d.init.value >= 0 ? "+" : "−"}${Math.abs(d.init.value)}`], ["Fabula", fabulaPoints(c)]].map(([label, v]) => (
          <div key={label} className="flex flex-col-reverse rounded-lg bg-muted/60 py-1">
            <dt className="text-[0.6875rem] text-muted-foreground">{label}</dt>
            <dd className="m-0 text-base font-bold tabular-nums leading-tight">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
        {ATTRS.map((a) => {
          const x = (d.attrs as any)[a.short];
          const diff = x.current - x.base;
          return (
            <span key={a.short} title={[`${a.name}: base d${x.base}`, ...x.parts].join("\n")} className={cn("rounded-lg border py-1", diff < 0 && "border-rose-500/50 text-rose-700 dark:text-rose-300", diff > 0 && "border-emerald-500/50 text-emerald-700 dark:text-emerald-300")}>
              <span className="text-muted-foreground">{a.short}</span> <b className="tabular-nums">d{x.current}</b>
            </span>
          );
        })}
      </div>
      {affinities.length > 0 && (
        <ul aria-label="Afinidades" className="m-0 flex flex-wrap gap-1 p-0">
          {affinities.map(([t, v]) => (
            <li key={t.key} title={`${(AFFINITY as any)[v].name} a ${t.label} (${originText(breakdown[t.key].sources)})`} className={cn("inline-flex list-none items-center gap-1 rounded-md border px-1.5 py-0.5 text-[0.6875rem] font-semibold [&_svg]:!size-3.5", AFF_CLS[v])}>
              <TypeIcon type={t.key} /> {(AFFINITY as any)[v].label}<span className="sr-only"> {t.label}</span>
            </li>
          ))}
        </ul>
      )}
      </>)}
      {more && (
        <div className="flex flex-col gap-2.5 text-sm">
          {[["Identidade", c.info?.identity], ["Tema", c.info?.theme], ["Origem", c.info?.origin]].map(([label, v]) => (
            <div key={label}><Label>{label}</Label><p className="m-0 break-words leading-snug">{v || <span className="text-muted-foreground">Não preenchido</span>}</p></div>
          ))}
          <div>
            <Label>Laços</Label>
            {bonds.length ? (
              <ul className="m-0 mt-1 flex flex-col gap-1.5 p-0">
                {bonds.map((b, i) => (
                  <li key={i} className="list-none leading-snug">
                    <span className="flex items-baseline gap-2"><b className="min-w-0 flex-1 break-words font-semibold">{b.name || "Sem nome"}</b><span className="text-xs text-muted-foreground">Força {bondStrength(b)}</span></span>
                    <span className="text-xs">
                      {BOND_AXES.flatMap((ax: any) => (b[ax.positive.key] ? [[ax.positive.label, true]] : b[ax.negative.key] ? [[ax.negative.label, false]] : [])).map(([label, good]: any, k: number) => (
                        <React.Fragment key={label}>{k > 0 && ", "}<span className={good ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}>{label}</span></React.Fragment>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            ) : <p className="m-0 text-muted-foreground">Nenhum</p>}
          </div>
        </div>
      )}
    </div>
  );
}

/** Resumo do grupo para o mestre: faixa das Defesas, Pontos de Fabula e quantos estão em crise. */
export function PartySummary({ characters }: { characters: any[] }) {
  const sum = React.useMemo(() => {
    const d = characters.map((c) => derivePlayer(c));
    const range = (v: number[]) => (Math.min(...v) === Math.max(...v) ? `${v[0]}` : `${Math.min(...v)} a ${Math.max(...v)}`);
    return d.length ? { def: range(d.map((x) => x.def.value)), mdef: range(d.map((x) => x.mdef.value)), crisis: d.filter((x) => x.crisis).length, fabula: characters.reduce((t, c) => t + fabulaPoints(c), 0) } : null;
  }, [characters]);
  if (!sum) return null;
  return (
    <p className="m-0 mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <span>Defesa {sum.def} · Mágica {sum.mdef}</span>
      <span>{sum.fabula} {sum.fabula === 1 ? "Ponto de Fabula" : "Pontos de Fabula"} na mesa</span>
      {sum.crisis > 0 && <span className="font-medium text-rose-700 dark:text-rose-300">{sum.crisis} em crise</span>}
    </p>
  );
}
