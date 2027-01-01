import { useSpend } from "@/lib/spend";
import React, { useMemo, useState } from "react";
import PrepIsland, { IslandChips } from "./PrepIsland";
import RollVerdict from "@/components/shell/RollVerdict";
import RitualDetailsDialog from "./RitualDetailsDialog";
import { AREA_EXAMPLES, POWER_EXAMPLES } from "../../../libs/ritualDetails";
import { shareRoll } from "@local-db/groups";
import RitualInvoke from "./RitualInvoke";
import { fabulaPoints, spendFabula } from "../../../libs/fabula";
import OpportunityButton from "./Opportunity";
import { boostSteps } from "../../../libs/playerDerived";
import { Switch } from "@/components/ui/switch";
import SpendToggle from "../../shell/SpendToggle";
import { BookOpen, Clock as ClockIcon, Dices, Droplet, FlaskConical, Info, RotateCcw, Sparkles, Timer, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import { useTranslate } from "../../../translation/translate";
import attributes from "../../../libs/attributes";
import { DISCIPLINES, ritualDisciplines } from "../../../libs/ritualDisciplines";
import { Minus, Plus } from "lucide-react";
import { askFabula } from "@/components/shell/ConfirmHost";

/** Relógio em SVG: setores com espaço entre eles, preenchidos na cor do tema. */
export function RitualClock({ sections = 4, filled = 0, onSet, size = 128 }) {
  const n = Math.max(1, sections);
  const r = 46;
  const c = 50;
  const gap = n > 1 ? 4 : 0; // graus entre setores
  const arc = (i) => {
    const a0 = ((i * 360) / n + gap / 2 - 90) * (Math.PI / 180);
    const a1 = (((i + 1) * 360) / n - gap / 2 - 90) * (Math.PI / 180);
    const large = 360 / n - gap > 180 ? 1 : 0;
    const p = (a) => `${c + r * Math.cos(a)} ${c + r * Math.sin(a)}`;
    return n === 1 ? `M${c} ${c - r}A${r} ${r} 0 1 1 ${c - 0.01} ${c - r}Z` : `M${c} ${c}L${p(a0)}A${r} ${r} 0 ${large} 1 ${p(a1)}Z`;
  };
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="shrink-0" role="img" aria-label={`Relógio ${filled} de ${n}`}>
      <circle cx={c} cy={c} r={r + 2.5} className="fill-none stroke-border" strokeWidth="1.5" />
      {Array.from({ length: n }, (_, i) => (
        <path
          key={i}
          d={arc(i)}
          onClick={onSet ? () => onSet(i < filled ? i : i + 1) : undefined}
          className={cn(
            "stroke-background transition-colors duration-200",
            i < filled ? "fill-primary" : "fill-muted-foreground/15",
            onSet && "cursor-pointer hover:opacity-80"
          )}
          strokeWidth="1"
        />
      ))}
      <circle cx={c} cy={c} r="15" className="fill-card stroke-border" strokeWidth="1" />
      <text x={c} y={c + 1} textAnchor="middle" dominantBaseline="middle" className="fill-foreground text-[0.6875rem] font-black">
        {filled}/{n}
      </text>
    </svg>
  );
}

// Livro Básico, Rituais (p. 119–121): potência define PM, ND e seções do relógio; área multiplica o PM.
export const RITUAL_POWERS = [
  { id: "minor", label: "Menor", pm: 20, nd: 7, clock: 4, ex: "Lampejo, bloquear passagem, quebrar vidro" },
  { id: "medium", label: "Média", pm: 30, nd: 10, clock: 6, ex: "Ilusão, tratar doença, localizar algo" },
  { id: "major", label: "Maior", pm: 40, nd: 13, clock: 6, ex: "Sentir pensamentos, dissipar maldição, mudar o clima" },
  { id: "extreme", label: "Extrema", pm: 50, nd: 16, clock: 8, ex: "Enfraquecer um deus, evitar uma catástrofe" },
];
export const RITUAL_AREAS = [
  { id: "individual", label: "Individual", mult: 1, ex: "Uma criatura, um objeto, uma árvore" },
  { id: "small", label: "Pequena", mult: 2, ex: "Algumas pessoas, um cômodo, uma casa" },
  { id: "large", label: "Grande", mult: 3, ex: "Uma multidão, um galeão, um salão" },
  { id: "huge", label: "Enorme", mult: 4, ex: "Uma fortaleza, um lago, uma aldeia" },
];

/** Custo em PM, ND e seções do relógio de um ritual. */
export function ritualNumbers({ power, area, ingredient, itemDl = 0, fast }) {
  const P = RITUAL_POWERS.find((p) => p.id === power);
  const A = RITUAL_AREAS.find((a) => a.id === area);
  return { pm: Math.ceil(P.pm * A.mult * (ingredient ? 0.5 : 1)), nd: P.nd - (Number(itemDl) || 0), clock: fast && P.clock >= 6 ? P.clock - 2 : P.clock };
}

const clamp = (v, a, b) => Math.max(a, Math.min(v, b));
function attrDie(player, key) {
  const s = player.statuses || {};
  const a = player.attributes || {};
  const calc = (base, down, up) => clamp(base - down.filter((k) => s[k]).length * 2 + up.reduce((t, k) => t + boostSteps(s[k]), 0) * 2, 6, 12);
  if (key === "dexterity") return calc(a.dexterity, ["slow", "enraged"], ["dexUp"]);
  if (key === "insight") return calc(a.insight, ["dazed", "enraged"], ["insUp"]);
  if (key === "might") return calc(a.might, ["weak", "poisoned"], ["migUp"]);
  return calc(a.willpower, ["shaken", "poisoned"], ["wlpUp"]);
}
/** Total e desfecho do teste a partir dos dados, do bônus e do Laço evocado. */
function judge(r) {
  const total = r.d1 + r.d2 + r.bonus + (r.bond?.value || 0);
  const crit = r.d1 === r.d2 && r.d1 >= 6;
  const fumble = r.d1 === 1 && r.d2 === 1;
  return { ...r, total, crit, fumble, ok: !fumble && (crit || total >= r.nd) };
}
const short = (k) => attributes[k]?.shortcaps || attributes[k === "will" ? "willpower" : k]?.shortcaps || "?";

export function OptionGrid({ items, value, onChange, render }) {
  return (
    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          onClick={() => onChange(it.id)}
          className={cn(
            "flex flex-col rounded-lg border px-2.5 py-2 text-left transition-colors",
            value === it.id ? "border-primary bg-primary/10" : "hover:bg-muted"
          )}
          title={it.ex}
        >
          {render(it, value === it.id)}
        </button>
      ))}
    </div>
  );
}

/** Desfecho do teste, dentro da ilha. */
function RitualOutcome({ roll }) {
  return (
    <span className="flex flex-wrap items-baseline gap-x-2">
      <b className="text-xl font-black leading-none tabular-nums">{roll.total}</b>
      <span className={roll.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}>{roll.crit ? "Sucesso crítico!" : roll.fumble ? "Falha crítica!" : roll.ok ? "Sucesso" : "Falha"}</span>
      <span className="text-xs font-normal text-muted-foreground">contra ND {roll.nd}. Traço e Laço ficam no cartão.</span>
    </span>
  );
}

/** Rituais: disciplinas disponíveis, calculadora de custo/ND/relógio, teste e relógio de ritual. */
export default function PlayerRituals({ player, setPlayer, clockSections, setClockSections, clockState, setClockState, isEditMode }) {
  const { t } = useTranslate();
  const list = useMemo(() => ritualDisciplines(player, t), [player.classes, t]); // eslint-disable-line
  const [disc, setDisc] = useState(null);
  const [power, setPower] = useState("minor");
  const [area, setArea] = useState("individual");
  const [ingredient, setIngredient] = useState(false);
  const [item, setItem] = useState(false);
  const [itemDl, setItemDl] = useState(2);
  const [fast, setFast] = useState(false);
  const [alt, setAlt] = useState(false);
  const [useMp, setUseMp] = useSpend(player?.id, "mp");
  const [roll, setRoll] = useState(null);
  const [preparing, setPreparing] = useState(false);
  const [picked, setPicked] = useState([]); // dados que o Traço vai rolar de novo
  const [details, setDetails] = useState(null); // disciplina com a explicação aberta
  // Domínios dos Arcanos vinculados: é o que o Arcanismo pode fazer.
  const arcana = useMemo(
    () => (player.classes || []).flatMap((c) => c.spells || []).filter((s) => /^arcanist/.test(s.spellType || "") && s.domain).map((s) => ({ name: s.name, domain: s.domain })),
    [player.classes]
  );

  if (!list.length) return null;
  const d = list.find((x) => x.key === disc) || list[0];
  const P = RITUAL_POWERS.find((p) => p.id === power);
  const A = RITUAL_AREAS.find((a) => a.id === area);
  const { pm, nd, clock } = ritualNumbers({ power, area, ingredient, itemDl: item ? itemDl : 0, fast });
  const attrs = d.key === "chimerism" && alt ? DISCIPLINES.chimerism.alt : d.attrs;
  const mpNow = player.stats?.mp?.current ?? 0;
  const can = isEditMode && !!setPlayer;

  /** Manda ao Discord do grupo, como as outras rolagens da ficha. */
  const share = (r, note = "") => {
    if (!can) return;
    shareRoll(player, {
      title: `Ritual: ${r.name}${note}`,
      dice: [{ attr: r.attrs[0], size: r.s1, value: r.d1 }, { attr: r.attrs[1], size: r.s2, value: r.d2 }],
      ...(r.bond && { text: `Laço: **${r.bond.name}** (+${r.bond.value})` }),
      total: r.total,
      totalLabel: `Resultado (ND ${r.nd})`,
      critSuccess: r.crit,
      critFail: r.fumble,
    });
  };
  const doRoll = () => {
    const s1 = attrDie(player, attrs[0]);
    const s2 = attrDie(player, attrs[1]);
    const d1 = 1 + Math.floor(Math.random() * s1);
    const d2 = 1 + Math.floor(Math.random() * s2);
    const bonus = player.modifiers?.magicPrec || 0;
    setPicked([]);
    const r = judge({ at: Date.now(), d1, d2, s1, s2, bonus, nd, pm: can && useMp ? pm : 0, attrs: attrs.map(short), name: `${d.label}, potência ${P.label.toLowerCase()}, área ${A.label.toLowerCase()}` });
    setRoll(r);
    share(r);
  };
  const canInvoke = can && !!roll && !roll.fumble && fabulaPoints(player) > 0;
  const invokeTrait = (trait) => askFabula(() => {
    if (!canInvoke || !picked.length) return;
    const die = (i, size, old) => (picked.includes(i) ? 1 + Math.floor(Math.random() * size) : old);
    setPlayer((p) => spendFabula(p));
    const r = judge({ ...roll, at: Date.now(), d1: die(0, roll.s1, roll.d1), d2: die(1, roll.s2, roll.d2), trait });
    setRoll(r);
    share(r, " (evocou um Traço)");
    setPicked([]);
  }, "Para evocar um Traço e re-rolar.");
  const invokeBond = (bond) => askFabula(() => {
    if (!canInvoke || roll.bond) return;
    setPlayer((p) => spendFabula(p));
    const r = judge({ ...roll, bond });
    setRoll(r);
    share(r, " (evocou um Laço)");
  }, "Para evocar um Laço.");
  const newClock = () => {
    setClockSections && setClockSections(clock);
    setClockState && setClockState(new Array(clock).fill(false));
  };
  const filled = (clockState || []).filter(Boolean).length;

  return (
    <div className="tw mt-3">
      {can && preparing && (
        <PrepIsland
          player={player}
          setPlayer={setPlayer}
          color={d.tone}
          title={`Ritual: ${d.label}`}
          preview={`ND ${nd} · relógio de ${clock}`}
          costs={[{ stat: "mp", n: pm }]}
          pay={useMp}
          ok="Rolar"
          icon={<Dices className="size-4" />}
          done="Teste feito"
          onUse={doRoll}
          onClose={() => setPreparing(false)}
          live={roll && <RitualOutcome roll={roll} />}
        >
          {list.length > 1 && <IslandChips label="Disciplina" value={d.key} onChange={setDisc} items={list.map((x) => ({ v: x.key, label: x.label, color: x.tone }))} />}
          <IslandChips label="Potência" value={power} onChange={setPower} items={RITUAL_POWERS.map((p) => ({ v: p.id, label: `${p.label} · ${p.pm} PM` }))} />
          <IslandChips label="Área" value={area} onChange={setArea} items={RITUAL_AREAS.map((a) => ({ v: a.id, label: `${a.label} ×${a.mult}` }))} />
          <IslandChips label="Ajustes" value={[ingredient && "ingredient", fast && "fast"].filter(Boolean)} onChange={(k) => (k === "fast" ? setFast(!fast) : setIngredient(!ingredient))} items={[{ v: "ingredient", label: "Ingrediente raro (metade do PM)", icon: <FlaskConical /> }, { v: "fast", label: "Ritual rápido", icon: <Timer /> }]} />
        </PrepIsland>
      )}
      <SectionCard icon={Wand2} title="Rituais" subtitle={list.map((x) => x.label).join(" · ")} action={can && <SpendToggle checked={useMp} onChange={setUseMp} amount={pm} have={mpNow} />}>
        <div className="flex flex-col gap-4">
          {/* Disciplinas */}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((x) => {
              const on = x.key === d.key;
              const at = x.key === "chimerism" && alt ? DISCIPLINES.chimerism.alt : x.attrs;
              return (
                <div key={x.key} className={cn("flex flex-col rounded-xl border transition-colors", on ? "border-2" : "hover:bg-muted/60")} style={on ? { borderColor: x.tone, background: x.tone + "14" } : undefined}>
                <button type="button" aria-pressed={on} onClick={() => setDisc(x.key)} className="flex flex-1 flex-col gap-1 rounded-xl p-3 pb-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="flex items-center gap-2">
                    <Sparkles className="size-4" style={{ color: x.tone }} />
                    <span className="font-bold">{x.label}</span>
                    <span className="ml-auto rounded-md bg-muted px-1.5 py-0.5 text-[0.6875rem] font-semibold">【{short(at[0])} + {short(at[1])}】</span>
                  </span>
                  <span className="text-[0.6875rem] leading-snug text-muted-foreground">
                    {x.sources.map((s, i) => (
                      <span key={i}>
                        {i > 0 && " · "}
                        {s.label}
                        {s.limited && <span className="text-amber-700 dark:text-amber-400"> (com restrições)</span>}
                      </span>
                    ))}
                  </span>
                </button>
                <button type="button" onClick={() => setDetails(x.key)} className="flex min-h-9 items-center gap-1.5 self-start rounded-lg px-3 pb-1 text-xs font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
                  <BookOpen className="size-3.5" /> Detalhes e exemplos
                </button>
                </div>
              );
            })}
          </div>
          <RitualDetailsDialog
            disc={list.find((x) => x.key === details)}
            attrs={details ? DISCIPLINES[details].attrs.map(short).join(" + ") + (details === "chimerism" ? "】 ou 【VIG + VON" : "") : ""}
            arcana={arcana}
            powers={RITUAL_POWERS}
            areas={RITUAL_AREAS}
            onClose={() => setDetails(null)}
            onUse={(e) => {
              setDisc(details);
              setPower(e.power);
              if (e.area) setArea(e.area);
              setDetails(null);
            }}
          />
          {d.key === "chimerism" && (
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={alt} onChange={(e) => setAlt(e.target.checked)} /> Quimerismo com 【VIG + VON】 (escolha feita ao adquirir o poder)
            </label>
          )}

          {/* Potência e área */}
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Potência</span>
            <OptionGrid
              items={RITUAL_POWERS}
              value={power}
              onChange={setPower}
              render={(p) => (
                <>
                  <span className="text-sm font-bold">{p.label}</span>
                  <span className="text-[0.6875rem] text-muted-foreground">{p.pm} PM · ND {p.nd} · {p.clock} seções</span>
                </>
              )}
            />
            <p className="m-0 text-xs text-muted-foreground">Ex.: {POWER_EXAMPLES[power].join(", ")}.</p>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Área</span>
            <OptionGrid
              items={RITUAL_AREAS}
              value={area}
              onChange={setArea}
              render={(a) => (
                <>
                  <span className="text-sm font-bold">{a.label}</span>
                  <span className="text-[0.6875rem] text-muted-foreground">PM ×{a.mult}</span>
                </>
              )}
            />
            <p className="m-0 text-xs text-muted-foreground">Ex.: {AREA_EXAMPLES[area].join(", ")}.</p>
          </div>

          {/* Redutores */}
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={ingredient} onChange={(e) => setIngredient(e.target.checked)} />
              <FlaskConical className="size-4 text-emerald-500" /> Ingrediente raro (PM pela metade)
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={item} onChange={(e) => setItem(e.target.checked)} /> Item relevante: ND −
              <input
                type="number"
                min={0}
                max={10}
                value={itemDl}
                onChange={(e) => setItemDl(e.target.value)}
                disabled={!item}
                className="h-7 w-12 rounded-md border bg-background px-1.5 text-sm disabled:opacity-50"
              />
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={fast} onChange={(e) => setFast(e.target.checked)} />
              <Timer className="size-4 text-sky-500" /> Ritual rápido (relógio −2, mín. 4)
            </label>
          </div>

          {/* Resultado */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ["Custo", `${pm} PM`, "text-sky-700 dark:text-sky-300"],
              ["ND", nd, ""],
              ["Relógio", `${clock} seções`, ""],
              ["Teste", `【${short(attrs[0])} + ${short(attrs[1])}】`, ""],
            ].map(([l, v, c]) => (
              <div key={l} className="flex flex-col items-center rounded-xl border bg-muted/30 p-2.5">
                <span className="text-[0.625rem] font-bold uppercase text-muted-foreground">{l}</span>
                <span className={cn("text-xl font-black tabular-nums", c)}>{v}</span>
              </div>
            ))}
          </div>

          {/* Ações */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="ml-auto flex flex-wrap justify-end gap-1.5">
              {setClockSections && (
                <Button size="sm" variant="outline" onClick={newClock}>
                  <ClockIcon className="size-4" /> Relógio de {clock}
                </Button>
              )}
              {can ? (
                <Button size="sm" className="aq-spell aq-spell-rune" variant={preparing ? "secondary" : "default"} onClick={() => setPreparing(!preparing)}>
                  <Wand2 className="size-4" /> {preparing ? "Fechar o preparo" : "Preparar ritual"}
                </Button>
              ) : (
                <Button size="sm" onClick={doRoll}><Dices className="size-4" /> Rolar teste (ND {nd})</Button>
              )}
            </div>
          </div>

          {roll && (
            <div className={cn("flex flex-wrap items-center gap-4 rounded-xl border-2 p-3", roll.ok ? "border-emerald-500 bg-emerald-500/10" : "border-red-500 bg-red-500/10")}>
              <div className="flex items-center gap-2">
                {[roll.d1, roll.d2].map((v, i) => (
                  <React.Fragment key={i}>
                    {i > 0 && <span className="text-muted-foreground">+</span>}
                    <button type="button" disabled={!canInvoke} aria-pressed={picked.includes(i)} aria-label={`Dado ${i + 1}: ${v}. Escolher para rolar de novo`} onClick={() => setPicked((l) => (l.includes(i) ? l.filter((x) => x !== i) : [...l, i]))} className={cn("grid size-11 place-items-center rounded-xl border-2 text-lg font-bold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring", picked.includes(i) ? "border-amber-500 bg-amber-500/15" : canInvoke && "hover:border-amber-400/70")}>
                      <span key={roll.at} className="aq-pop">{v}</span>
                    </button>
                  </React.Fragment>
                ))}
                {roll.bonus ? <span className="text-sm text-muted-foreground">{roll.bonus > 0 ? `+${roll.bonus}` : roll.bonus}</span> : null}
                {roll.bond && <span className="text-sm font-semibold text-primary">+{roll.bond.value}</span>}
              </div>
              <div className="flex flex-col">
                <span className="text-[0.625rem] font-bold uppercase text-muted-foreground">Resultado</span>
                <span className="text-3xl font-black tabular-nums">{roll.total}</span>
              </div>
              <div className="min-w-44 flex-1 text-sm">
                <b className={roll.ok ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"}>
                  {roll.crit ? "Sucesso crítico!" : roll.fumble ? "Falha crítica!" : roll.ok ? "Sucesso" : "Falha"}
                </b>{" "}
                {roll.ok ? "O ritual tem o efeito desejado." : "O mestre descreve como o efeito se distorce de forma catastrófica."}
                {roll.pm ? <span className="ml-1 text-xs text-sky-700 dark:text-sky-400">(−{roll.pm} PM)</span> : null}
                {roll.trait && <span className="block text-xs text-muted-foreground">Evocou {roll.trait}</span>}
              </div>
              <button type="button" onClick={() => setRoll(null)} className="rounded p-1 text-muted-foreground hover:bg-muted" aria-label="Fechar">
                <RotateCcw className="size-4" />
              </button>
              <RollVerdict key={`${roll.d1}-${roll.d2}-${roll.at}`} crit={roll.crit} fumble={roll.fumble} className="w-full"><OpportunityButton fail={roll.fumble} /></RollVerdict>
              {can && <RitualInvoke player={player} roll={roll} picked={picked} onTrait={invokeTrait} onBond={invokeBond} />}
            </div>
          )}

          {/* Relógio de ritual (conflitos) */}
          {clockState && setClockState && (() => {
            const n = clockSections || clockState.length || 4;
            const setFilled = (k) => setClockState(Array.from({ length: n }, (_, i) => i < Math.max(0, Math.min(n, k))));
            const done = filled >= n;
            // No celular o relógio fica em cima e o texto ocupa a largura do card (antes, centralizado, ele vazava).
            return (
              <div className={cn("flex flex-col items-center gap-4 rounded-xl border p-4 sm:flex-row", done ? "border-emerald-500 bg-emerald-500/10" : "bg-muted/20")}>
                <RitualClock sections={n} filled={filled} onSet={setFilled} />
                <div className="flex w-full min-w-0 flex-1 flex-col gap-2 sm:w-auto">
                  <span className="text-sm font-bold">{done ? "Relógio completo! Faça o teste de Magia." : `Relógio de ritual: ${filled} de ${n} seções`}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => setFilled(filled - 1)} disabled={filled <= 0} aria-label="Voltar uma seção">
                      <Minus className="size-4" /> Voltar
                    </Button>
                    <Button data-ripple size="sm" onClick={() => setFilled(filled + 1)} disabled={done} aria-label="Avançar uma seção">
                      <Plus className="size-4" /> Avançar
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setFilled(0)} disabled={!filled}>
                      <RotateCcw className="size-3.5" /> Limpar
                    </Button>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Em conflitos, inicie com a ação Objetivo; qualquer um pode preencher seções com Objetivo. Também dá para clicar nos setores.
                  </span>
                </div>
              </div>
            );
          })()}
          <p className="flex items-start gap-1.5 text-[0.6875rem] text-muted-foreground">
            <Info className="mt-px size-3.5 shrink-0" /> O mestre define potência e área do ritual. Outros personagens podem apoiar, tornando o teste um teste em grupo (Livro Básico, p. 120).
          </p>
        </div>
      </SectionCard>
    </div>
  );
}
