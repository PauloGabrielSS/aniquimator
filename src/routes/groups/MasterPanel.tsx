import { affinityBreakdown, originText } from "@/libs/passives";
import useReceivedEffects from "@/hooks/useReceivedEffects";
import * as React from "react";
import SpringFill from "@/components/shell/SpringFill";
import { ChevronDown, ClipboardList, ExternalLink, Heart, Link2, Shield, Sparkles, UsersRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { initials } from "@/components/shell/AccountMenu";
import TablePanel from "@/components/table/TablePanel";
import SessionPlan from "@/components/gm/SessionPlan";
import { TypeIcon } from "@/components/types";
import { cn } from "@/lib/utils";
import { ATTRS, derivePlayer } from "@/libs/playerDerived";
import { DAMAGE_TYPES } from "@/libs/damageTypes";
import { fabulaPoints } from "@/libs/fabula";
import { BOND_AXES, bondStrength } from "@/components/player/informations/EditPlayerBonds";
import { AFFINITY } from "@/components/player/playerSheet/CharacterOverview";
import { STATUS_DOT, STATUS_LABEL } from "@local-db/presence";

const BARS = [["hp", "PV", "bg-[var(--aq-hp,#e11d48)]"], ["mp", "PM", "bg-[var(--aq-mp,#0284c7)]"], ["ip", "PI", "bg-[var(--aq-ip,#059669)]"]] as const;
const AFF_CLS: Record<string, string> = {
  vu: "border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300",
  rs: "border-sky-500/40 bg-sky-500/12 text-sky-700 dark:text-sky-300",
  im: "border-violet-500/40 bg-violet-500/12 text-violet-700 dark:text-violet-300",
  ab: "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
};
const PLAN_KEY = "aniq.masterPanel.plan";
const OPEN_KEY = "aniq.masterPanel.more";

function Label({ children }: { children: React.ReactNode }) {
  return <p className="m-0 text-[0.6875rem] font-semibold text-muted-foreground">{children}</p>;
}

function Sheet({ c, owner, status, icons, more, onOpen }: { c: any; owner?: string; status?: "online" | "away" | "offline"; icons: any[]; more: boolean; onOpen: () => void }) {
  const d = React.useMemo(() => derivePlayer(c), [c]);
  const breakdown = affinityBreakdown(c, useReceivedEffects(c.id));
  const affinities = DAMAGE_TYPES.map((t) => [t, breakdown[t.key]?.v] as const).filter(([, v]) => AFF_CLS[v as string]);
  const bonds = ((c.info?.bonds || []) as any[]).filter((b) => b?.name || bondStrength(b));
  return (
    <li className={cn("flex list-none flex-col gap-3 rounded-2xl border bg-card p-3", d.crisis && "border-rose-500/60")}>
      <div className="flex items-center gap-2.5">
        <span className="relative shrink-0">
          <Avatar className="size-11 rounded-xl">
            {c.info?.imgurl && <AvatarImage src={c.info.imgurl} alt="" className="object-cover" />}
            <AvatarFallback className="rounded-xl text-xs font-semibold">{initials(c.name)}</AvatarFallback>
          </Avatar>
          {status && <span title={`Jogador ${STATUS_LABEL[status]}`} className={cn("absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-card", STATUS_DOT[status])} />}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="m-0 line-clamp-2 break-words text-sm font-semibold leading-tight">{c.name || "Sem nome"}</h3>
          <p className="m-0 truncate text-xs text-muted-foreground" title={owner || undefined}>Nível {c.lvl ?? 5}{owner ? ` · ${owner.trim().split(/\s+/)[0]}` : ""}</p>
        </div>
        <span title="Pontos de Fabula" className="flex shrink-0 items-center gap-1 rounded-lg bg-primary/10 px-2 py-1 text-sm font-bold tabular-nums text-primary"><Sparkles className="size-3.5" aria-hidden="true" />{fabulaPoints(c)}<span className="sr-only"> Pontos de Fabula</span></span>
        <Button size="icon-sm" variant="ghost" title="Abrir a ficha" aria-label={`Abrir a ficha de ${c.name || "personagem"}`} onClick={onOpen}><ExternalLink /></Button>
      </div>

      <div className="flex flex-col gap-1.5">
        {BARS.map(([k, label, cls]) => {
          const max = Number(c.stats?.[k]?.max) || 0;
          const cur = Number(c.stats?.[k]?.current) || 0;
          return (
            <div key={k} className="flex items-center gap-2 text-xs">
              <span className="w-6 font-medium text-muted-foreground">{label}</span>
              <span className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-muted"><SpringFill className={cls} pct={max ? (cur / max) * 100 : 0} /></span>
              <span className={cn("w-16 text-right font-semibold tabular-nums", k === "hp" && d.crisis && "text-rose-700 dark:text-rose-300")}>{max ? `${cur}/${max}` : "—"}</span>
            </div>
          );
        })}
      </div>

      <dl className="m-0 grid grid-cols-3 gap-1.5 text-center">
        {[["Defesa", d.def.value], ["Def. Mágica", d.mdef.value], ["Iniciativa", `${d.init.value >= 0 ? "+" : "−"}${Math.abs(d.init.value)}`]].map(([label, v]) => (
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

      {icons.length > 0 && (
        <ul aria-label="Condições e efeitos" className="m-0 flex flex-wrap gap-1 p-0">
          {icons.slice(0, 14).map((it) => (
            <li key={it.key} title={it.hint ? `${it.label}: ${it.hint}` : it.label} className={cn("inline-flex max-w-full list-none items-center gap-1 rounded-md border px-1.5 py-0.5 text-[0.6875rem] font-medium", it.cls)} style={it.style}>
              <it.icon className="size-3 shrink-0" /> <span className="truncate">{it.label}</span>
            </li>
          ))}
          {icons.length > 14 && <li className="list-none self-center text-[0.6875rem] text-muted-foreground">+{icons.length - 14}</li>}
        </ul>
      )}
      {affinities.length > 0 && (
        <ul aria-label="Afinidades" className="m-0 flex flex-wrap gap-1 p-0">
          {affinities.map(([t, v]) => (
            <li key={t.key} title={`${(AFFINITY as any)[v].name} a ${t.label} (${originText(breakdown[t.key].sources)})`} className={cn("inline-flex list-none items-center gap-1 rounded-md border px-1.5 py-0.5 text-[0.6875rem] font-semibold [&_svg]:!size-3.5", AFF_CLS[v])}>
              <TypeIcon type={t.key} /> {(AFFINITY as any)[v].label}<span className="sr-only"> {t.label}</span>
            </li>
          ))}
        </ul>
      )}

      {more && (
        <div className="flex flex-col gap-2.5 border-t pt-2.5 text-sm">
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
    </li>
  );
}

/** Painel do mestre: roteiro, relógios, itens para mostrar e os personagens lado a lado. */
export default function MasterPanel({ group, characters, ownerName, statusOf, iconsOf, onOpen }: {
  group: any;
  characters: any[];
  ownerName: (uid?: string) => string | undefined;
  statusOf?: (uid?: string) => any;
  iconsOf: (c: any) => any[];
  onOpen: (c: any) => void;
}) {
  const [more, setMoreState] = React.useState(() => localStorage.getItem(OPEN_KEY) === "1");
  const setMore = (v: boolean) => {
    setMoreState(v);
    localStorage.setItem(OPEN_KEY, v ? "1" : "0");
  };
  const list = React.useMemo(() => [...characters].sort((a, b) => (a.name || "").localeCompare(b.name || "", "pt-BR")), [characters]);
  const sum = React.useMemo(() => {
    const d = characters.map((c) => derivePlayer(c));
    const range = (v: number[]) => (Math.min(...v) === Math.max(...v) ? `${v[0]}` : `${Math.min(...v)} a ${Math.max(...v)}`);
    return d.length ? { def: range(d.map((x) => x.def.value)), mdef: range(d.map((x) => x.mdef.value)), crisis: d.filter((x) => x.crisis).length, fabula: characters.reduce((t, c) => t + fabulaPoints(c), 0) } : null;
  }, [characters]);
  const [plan, setPlanState] = React.useState(() => localStorage.getItem(PLAN_KEY) !== "0");
  const setPlan = (v: boolean) => {
    setPlanState(v);
    localStorage.setItem(PLAN_KEY, v ? "1" : "0");
  };
  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Roteiro da sessão" className="flex flex-col gap-3">
        <h2 className="m-0 text-sm font-semibold">
          <button type="button" aria-expanded={plan} onClick={() => setPlan(!plan)} className="flex min-h-8 w-full items-center gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <ClipboardList className="size-4 text-primary" /> Roteiro da sessão <ChevronDown className={cn("ml-auto size-4 text-muted-foreground transition-transform", plan && "rotate-180")} />
          </button>
        </h2>
        {plan && <SessionPlan groupId={group.id} />}
      </section>
      {/* Testes e Relógios lado a lado; "Mostrar à mesa", o terceiro, ocupa a linha inteira em vez de deixar meia linha vazia. */}
      <div className="grid gap-4 lg:grid-cols-2 [&>div]:contents [&_section]:rounded-2xl [&_section]:border [&_section]:bg-card [&_section]:p-4 lg:[&_section[aria-label='Mostrar_à_mesa']]:col-span-2">
        <TablePanel group={group} master />
      </div>
      <section aria-label="Personagens lado a lado" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <h2 className="m-0 flex flex-1 items-center md:flex-none gap-2 text-sm font-semibold"><UsersRound className="size-4 text-primary" /> Personagens</h2>
          {sum && (
            <p className="order-last m-0 flex w-full min-w-0 flex-wrap md:order-none md:w-auto md:flex-1 gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><Shield className="size-3.5" /> Defesa {sum.def} · Mágica {sum.mdef}</span>
              <span className="inline-flex items-center gap-1"><Sparkles className="size-3.5" /> {sum.fabula} Pontos de Fabula na mesa</span>
              {sum.crisis > 0 && <span className="inline-flex items-center gap-1 font-medium text-rose-700 dark:text-rose-300"><Heart className="size-3.5" /> {sum.crisis} em crise</span>}
            </p>
          )}
          {list.length > 0 && <Button size="sm" variant="outline" aria-pressed={more} onClick={() => setMore(!more)}><Link2 /> Traços e Laços <ChevronDown className={cn("transition-transform", more && "rotate-180")} /></Button>}
        </div>
        {list.length ? (
          <ul className="aq-cards m-0 items-start gap-3 p-0 [--aq-card-min:17.5rem]">
            {list.map((c) => <Sheet key={c.id} c={c} owner={ownerName(c.uid)} status={statusOf?.(c.uid)} icons={iconsOf(c)} more={more} onOpen={() => onOpen(c)} />)}
          </ul>
        ) : (
          <p className="m-0 rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">Quando os jogadores colocarem personagens na mesa, eles aparecem aqui, com tudo atualizado.</p>
        )}
      </section>
    </div>
  );
}
