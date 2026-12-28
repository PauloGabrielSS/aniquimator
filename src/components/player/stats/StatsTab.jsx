import VitalIcon from "@/components/shell/VitalIcon";
import React, { useEffect, useState } from "react";
import { ChevronDown, Dices, Info, Lock, LockOpen, Droplet, Heart, ShieldAlert, ShieldCheck, SlidersHorizontal, Sparkles, Boxes } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { SumResult, useSumField } from "@/lib/sumField";
import { SectionCard } from "../informations/EditPlayerBasics";
import SpinButtons from "../../shell/SpinButtons";
import NumberField from "../playerSheet/NumberField";
import AnimatedStatBar from "../playerSheet/AnimatedStatBar";
import ResourceCard from "../playerSheet/ResourceCard";
import CondIcon from "../playerSheet/CondIcon";
import { AFFINITY, CONDITION_ICON } from "../playerSheet/CharacterOverview";
import { ATTRS, CONDITIONS, derivePlayer } from "../../../libs/playerDerived";
import { playerAttributeBalance } from "../../../libs/levelUp";
import { Button } from "@/components/ui/button";
import { TypeIcon, TypeName, typeList } from "./types";

const DICE = [6, 8, 10, 12];

/** Distribuições iniciais do livro básico. */
const PROFILES = [
  { name: "Pau pra toda obra", dice: [8, 8, 8, 8] },
  { name: "Padrão", dice: [10, 8, 8, 6] },
  { name: "Especializado", dice: [10, 10, 6, 6] },
];

/** Dica discreta (recolhida) sobre como distribuir os dados. */
function DistributionHint({ player }) {
  const base = ATTRS.map((a) => player.attributes?.[a.key] ?? 8);
  const key = (arr) => [...arr].sort((x, y) => y - x).join(",");
  const lvl = player.lvl || 5;
  const bonusSteps = (lvl >= 40 ? 2 : lvl >= 20 ? 1 : 0);
  const match = PROFILES.find((p) => key(p.dice) === key(base));
  return (
    <details className="group mt-3 rounded-xl border border-dashed text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-xs text-muted-foreground transition-colors hover:text-foreground [&::-webkit-details-marker]:hidden">
        <Info className="size-3.5 shrink-0" />
        <span className="flex-1">
          Como distribuir os atributos
          {match ? (
            <span className="ml-1.5 rounded-md bg-primary/15 px-1.5 py-px font-semibold text-primary">atual: {match.name}</span>
          ) : bonusSteps ? (
            <span className="ml-1.5">· inclui aumentos de nível</span>
          ) : null}
        </span>
        <ChevronDown className="size-3.5 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-2.5 border-t border-dashed px-3 py-3">
        <p className="text-xs text-muted-foreground">Na criação, escolha uma destas distribuições e atribua os dados como quiser:</p>
        <ul className="grid gap-1.5 sm:grid-cols-3">
          {PROFILES.map((p) => {
            const on = match?.name === p.name;
            return (
              <li
                key={p.name}
                className={cn("flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5", on && "border-primary/50 bg-primary/10")}
              >
                <span className="text-xs font-semibold">{p.name}</span>
                <span className="flex gap-0.5">
                  {p.dice.map((d, i) => (
                    <span key={i} className="rounded bg-muted px-1 text-[0.6875rem] font-bold tabular-nums">
                      d{d}
                    </span>
                  ))}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="text-xs text-muted-foreground">
          Nos níveis <b className="text-foreground">20</b> e <b className="text-foreground">40</b>, aumente um atributo em um passo (máximo d12).
          {bonusSteps > 0 && ` Pelo nível atual (${lvl}), você já tem ${bonusSteps} aumento${bonusSteps > 1 ? "s" : ""}.`}
        </p>
      </div>
    </details>
  );
}

/* ------------------------------------------------------------------ */
/* Cadeado: trava a edição de um card (fica salvo na ficha)            */
/* ------------------------------------------------------------------ */

function useLock(player, setPlayer, key) {
  const locked = !!player.locks?.[key];
  const toggle = () => setPlayer((p) => ({ ...p, locks: { ...(p.locks || {}), [key]: !p.locks?.[key] } }));
  return [locked, toggle];
}

function LockToggle({ locked, onToggle, isEditMode }) {
  if (!isEditMode) return null;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-pressed={locked}
          onClick={onToggle}
          className={cn(
            "flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
            locked
              ? "border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300"
              : "bg-background/60 text-muted-foreground hover:text-foreground"
          )}
        >
          {locked ? <Lock className="size-3.5" /> : <LockOpen className="size-3.5" />}
          <span className="hidden sm:inline">{locked ? "Travado" : "Destravado"}</span>
        </button>
      </TooltipTrigger>
      <TooltipContent>{locked ? "Clique para destravar e permitir alterações." : "Clique para travar e evitar alterações sem querer."}</TooltipContent>
    </Tooltip>
  );
}

/* ------------------------------------------------------------------ */
/* Atributos                                                           */
/* ------------------------------------------------------------------ */

function AttributesCard({ player, setPlayer, isEditMode: canEdit, updateMaxStats, d }) {
  const [locked, toggleLock] = useLock(player, setPlayer, "attributes");
  const isEditMode = canEdit && !locked;
  const setAttr = (key, value) => {
    setPlayer((p) => ({ ...p, attributes: { ...p.attributes, [key]: value } }));
    updateMaxStats?.();
  };
  const { due, missing } = playerAttributeBalance(player);
  const n = Math.abs(missing);
  const setFree = (freeAttrs) => setPlayer((p) => ({ ...p, freeAttrs }));
  return (
    <SectionCard
      icon={Dices}
      title="Atributos"
      subtitle="Dado base de cada atributo. Condições podem reduzir o dado atual."
      action={<LockToggle locked={locked} onToggle={toggleLock} isEditMode={canEdit} />}
    >
      {missing !== 0 && (
        <div role="status" className={cn("mb-3 flex flex-wrap items-center gap-2 rounded-xl border px-3 py-2 text-sm", missing > 0 ? "border-amber-500/50 bg-amber-500/10" : "bg-muted/40")}>
          <span className="min-w-0 flex-1 basis-56">
            <b>{missing > 0 ? (n === 1 ? "Falta 1 aumento" : `Faltam ${n} aumentos`) : n === 1 ? "1 aumento a mais" : `${n} aumentos a mais`}</b>
            <span className="block text-xs text-muted-foreground">
              {missing > 0 ? (isEditMode ? "Suba um atributo em um passo: os dados que servem estão marcados." : "Um atributo pode subir um passo.") : `No nível ${player.lvl || 5}, ${due === 0 ? "ainda não há aumento de atributo" : due === 1 ? "é 1 aumento" : "são 2 aumentos"}.`}
            </span>
          </span>
          {isEditMode && <Button type="button" size="sm" variant="ghost" onClick={() => setFree(true)}>Deixar livre</Button>}
        </div>
      )}
      {player.freeAttrs && (
        <p className="m-0 mb-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          Atributos livres: a ficha não confere a quantidade.
          {isEditMode && <button type="button" onClick={() => setFree(false)} className="min-h-8 rounded font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">Voltar a conferir</button>}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {ATTRS.map((a) => {
          const base = player.attributes?.[a.key] ?? 8;
          const cur = d.attrs[a.short]?.current ?? base;
          const changed = cur !== base;
          return (
            <div key={a.key} className="flex flex-col gap-2.5 rounded-xl border bg-background/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-baseline gap-2">
                  <span className="text-sm font-semibold">{a.name}</span>
                  <span className="text-[0.6875rem] font-bold tracking-wider text-muted-foreground">{a.short}</span>
                </span>
                {changed && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span
                        tabIndex={0}
                        className={cn(
                          "cursor-help rounded-md px-1.5 py-0.5 text-[0.6875rem] font-semibold",
                          cur < base ? "bg-rose-500/15 text-rose-700 dark:text-rose-300" : "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                        )}
                      >
                        agora d{cur}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent>{(d.attrs[a.short]?.parts || []).join(" · ") || "Alterado por condições ou bônus."}</TooltipContent>
                  </Tooltip>
                )}
              </div>
              <div role="radiogroup" aria-label={`Dado de ${a.name}`} className="grid grid-cols-4 gap-1 rounded-xl bg-muted/60 p-1">
                {DICE.map((die) => {
                  const active = base === die;
                  return (
                    <button
                      key={die}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      disabled={!isEditMode}
                      onClick={() => setAttr(a.key, die)}
                      className={cn(
                        "rounded-lg py-1.5 text-sm font-bold tabular-nums transition-colors disabled:cursor-default",
                        active ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground",
                        !active && isEditMode && "hover:bg-background/70 hover:text-foreground",
                        isEditMode && missing > 0 && die === base + 2 && "bg-amber-500/15 text-amber-800 ring-1 ring-inset ring-amber-500/60 dark:text-amber-300"
                      )}
                    >
                      d{die}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <DistributionHint player={player} />
    </SectionCard>
  );
}

/* ------------------------------------------------------------------ */
/* PV / PM / PI                                                        */
/* ------------------------------------------------------------------ */

const RESOURCES = [
  { key: "hp", label: "Pontos de Vida", short: "PV", icon: Heart, color: "var(--aq-hp, #e11d48)", trail: "color-mix(in oklab, var(--aq-hp, #e11d48) 35%, transparent)" },
  { key: "mp", label: "Pontos de Mente", short: "PM", icon: Droplet, color: "var(--aq-mp, #0284c7)", trail: "color-mix(in oklab, var(--aq-mp, #0284c7) 35%, transparent)" },
  { key: "ip", label: "Pontos de Inventário", short: "PI", icon: Boxes, color: "var(--aq-ip, #059669)", trail: "color-mix(in oklab, var(--aq-ip, #059669) 35%, transparent)" },
];

function ResourcesCard({ player, setPlayer, isEditMode, d }) {
  const setCurrent = (key, value) =>
    setPlayer((p) => ({
      ...p,
      stats: { ...p.stats, [key]: { ...p.stats[key], current: Math.max(0, Math.min(p.stats[key].max, value)) } },
    }));
  return (
    <SectionCard icon={Heart} title="Pontos de Vida, Mente e Inventário" subtitle="O máximo é calculado sozinho. Passe o mouse para ver a conta.">
      <div className="grid gap-3 md:grid-cols-3">
        {RESOURCES.map((r) => {
          const s = player.stats?.[r.key] || { current: 0, max: 0 };
          return (
            <div key={r.key} className="flex flex-col gap-3 rounded-xl border bg-background/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  <VitalIcon kind={r.key} value={s.current} max={s.max} color={r.color} className="size-4" />
                  {r.label}
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={0} className="cursor-help rounded-md border px-1.5 py-0.5 text-[0.6875rem] font-semibold tabular-nums text-muted-foreground">
                      máx. {s.max}
                    </span>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-72 text-left">
                    {(d.maxes[r.key] || []).map((l, i) => (
                      <p key={i}>{l}</p>
                    ))}
                  </TooltipContent>
                </Tooltip>
              </div>
              <ResourceCard kind={r.key} player={player} setPlayer={setPlayer} can={isEditMode} className="w-full hover:bg-muted/50">
                <AnimatedStatBar kind={r.key} label={r.short} icon={r.icon} value={s.current} max={s.max} color={r.color} trail={r.trail} />
              </ResourceCard>
              {isEditMode && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Atual</span>
                  <NumberField value={s.current} max={s.max} onCommit={(v) => setCurrent(r.key, v)} ariaLabel={`${r.short} atual`} className="h-8 w-16 text-sm" />
                  <span className="text-xs text-muted-foreground">/ {s.max}</span>
                  <button
                    type="button"
                    onClick={() => setCurrent(r.key, s.max)}
                    disabled={s.current >= s.max}
                    className="ml-auto rounded-md border px-2 py-1 text-xs font-medium transition-colors hover:bg-muted disabled:opacity-40"
                  >
                    Encher
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}

/* ------------------------------------------------------------------ */
/* Afinidades                                                          */
/* ------------------------------------------------------------------ */

const AFF_OPTIONS = [{ key: "", label: "—", name: "Normal" }, ...Object.entries(AFFINITY).map(([key, a]) => ({ key, ...a }))];

function AffinitiesCard({ player, setPlayer, isEditMode: canEdit }) {
  const [locked, toggleLock] = useLock(player, setPlayer, "affinities");
  const isEditMode = canEdit && !locked;
  const setAff = (type, value) =>
    setPlayer((p) => {
      const affinities = { ...(p.affinities || {}) };
      if (value) affinities[type] = value;
      else delete affinities[type];
      return { ...p, affinities };
    });
  return (
    <SectionCard
      icon={ShieldCheck}
      title="Afinidades"
      subtitle="VU sofre o dobro · RS metade · IM nada · AB recupera PV"
      action={<LockToggle locked={locked} onToggle={toggleLock} isEditMode={canEdit} />}
    >
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {typeList.map((type) => {
          const current = player.affinities?.[type] || "";
          return (
            <div key={type} className="flex items-center gap-2 rounded-xl border bg-background/40 py-1.5 pl-2.5 pr-1.5">
              <span className="flex w-[7.25rem] shrink-0 items-center gap-1.5 text-sm font-medium">
                <span className="flex scale-90">
                  <TypeIcon type={type} disabled={!current} />
                </span>
                <span className="truncate">
                  <TypeName type={type} />
                </span>
              </span>
              <div role="radiogroup" className="grid flex-1 grid-cols-5 gap-0.5 rounded-lg bg-muted/60 p-0.5">
                {AFF_OPTIONS.map((o) => {
                  const active = current === o.key;
                  return (
                    <Tooltip key={o.key}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={active}
                          aria-label={o.name}
                          aria-disabled={!isEditMode}
                          onClick={() => isEditMode && setAff(type, o.key)}
                          className={cn(
                            "rounded-md py-1 text-[0.6875rem] font-bold transition-colors",
                            active ? (o.key ? o.tone : "bg-background text-foreground shadow-sm") : "text-muted-foreground/70",
                            !active && isEditMode && "hover:bg-background/70 hover:text-foreground",
                            !isEditMode && "cursor-default"
                          )}
                        >
                          {o.label}
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>{o.key ? `${o.name}: ${o.effect}` : "Normal: sofre o dano inteiro"}</TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}

/* ------------------------------------------------------------------ */
/* Condições e imunidades                                              */
/* ------------------------------------------------------------------ */

function ConditionsCard({ player, setPlayer, isEditMode: canEdit }) {
  const [locked, toggleLock] = useLock(player, setPlayer, "conditions");
  const isEditMode = canEdit && !locked;
  const statuses = player.statuses || {};
  const immunities = player.immunities || {};
  const setActive = (key, on) =>
    setPlayer((p) => (p.immunities?.[key] ? p : { ...p, statuses: { ...(p.statuses || {}), [key]: on } }));
  const setImmune = (key, on) =>
    setPlayer((p) => ({
      ...p,
      immunities: { ...(p.immunities || {}), [key]: on },
      statuses: on ? { ...(p.statuses || {}), [key]: false } : p.statuses,
    }));
  return (
    <SectionCard
      icon={ShieldAlert}
      title="Condições e imunidades"
      subtitle="Ative as condições sofridas. Imune impede a condição."
      action={<LockToggle locked={locked} onToggle={toggleLock} isEditMode={canEdit} />}
    >
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {CONDITIONS.map((c) => {
          const Icon = CONDITION_ICON[c.key];
          const on = !!statuses[c.key];
          const immune = !!immunities[c.key];
          return (
            <div
              key={c.key}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors",
                on ? "border-rose-500/40 bg-rose-500/10" : immune ? "border-sky-500/30 bg-sky-500/5" : "bg-background/40"
              )}
            >
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-lg",
                  on ? "bg-rose-500/20 text-rose-700 dark:text-rose-300" : "bg-muted text-muted-foreground"
                )}
              >
                <CondIcon icon={Icon} cond={c.key} on={on} className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{c.name}</p>
                <p className="text-xs leading-snug text-muted-foreground">{c.effect}</p>
              </div>
              <label className={cn("flex flex-col items-center gap-1 text-[0.625rem] font-medium text-muted-foreground", (immune || !isEditMode) && "opacity-50")}>
                <Switch checked={on} disabled={immune || !isEditMode} onCheckedChange={(v) => setActive(c.key, v)} aria-label={`${c.name} ativo`} />
                Ativa
              </label>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-pressed={immune}
                    disabled={!isEditMode}
                    onClick={() => setImmune(c.key, !immune)}
                    className={cn(
                      "flex flex-col items-center gap-0.5 rounded-lg border px-2 py-1 text-[0.625rem] font-semibold transition-colors disabled:cursor-default",
                      immune ? "border-sky-500/50 bg-sky-500/15 text-sky-700 dark:text-sky-300" : "text-muted-foreground hover:bg-muted"
                    )}
                  >
                    <ShieldCheck className="size-3.5" />
                    Imune
                  </button>
                </TooltipTrigger>
                <TooltipContent>{immune ? `Imune a ${c.name}. Clique para remover.` : `Marcar imunidade a ${c.name}.`}</TooltipContent>
              </Tooltip>
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}

/* ------------------------------------------------------------------ */
/* Modificadores manuais                                               */
/* ------------------------------------------------------------------ */

const MODIFIERS = [
  { key: "hp", label: "PV máximos" },
  { key: "mp", label: "PM máximos" },
  { key: "ip", label: "PI máximos" },
  { key: "def", label: "Defesa" },
  { key: "mdef", label: "Defesa Mágica" },
  { key: "init", label: "Iniciativa" },
  { key: "meleePrec", label: "Precisão corpo a corpo" },
  { key: "rangedPrec", label: "Precisão à distância" },
  { key: "magicPrec", label: "Precisão mágica" },
];

function SignedBox({ value, onChange, readOnly, label }) {
  const clamp = (n) => Math.max(-99, Math.min(99, n));
  const { input, result } = useSumField({ value, onChange, min: -99, max: 99, live: false, format: (n) => (n > 0 ? `+${n}` : String(n)) });
  return (
    <div
      className={cn(
        "relative flex h-9 w-32 shrink-0 sm:w-24 rounded-lg border bg-background transition-shadow focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/25",
        value > 0 && "border-emerald-500/50",
        value < 0 && "border-rose-500/50"
      )}
    >
      <input
        {...(readOnly ? { value: value > 0 ? `+${value}` : String(value), readOnly: true } : input)}
        aria-label={label}
        className={cn(
          "min-w-0 flex-1 bg-transparent px-2 text-center text-sm font-semibold tabular-nums outline-none",
          value > 0 && "text-emerald-700 dark:text-emerald-300",
          value < 0 && "text-rose-700 dark:text-rose-300"
        )}
      />
      {!readOnly && <SpinButtons label={label} className="rounded-r-[7px]" onStep={(n) => onChange(clamp(value + n))} />}
      <SumResult value={result} above />
    </div>
  );
}

function ModifiersCard({ player, setPlayer, isEditMode: canEdit, updateMaxStats }) {
  const [locked, toggleLock] = useLock(player, setPlayer, "modifiers");
  const isEditMode = canEdit && !locked;
  const mods = player.modifiers || {};
  const active = MODIFIERS.filter((m) => (mods[m.key] || 0) !== 0).length;
  const setMod = (key, value) => {
    setPlayer((p) => ({ ...p, modifiers: { ...(p.modifiers || {}), [key]: value } }));
    updateMaxStats?.();
  };
  return (
    <SectionCard
      icon={SlidersHorizontal}
      title="Ajustes manuais"
      subtitle={active ? `${active} ajuste(s) ativo(s) · somados aos valores calculados` : "Bônus ou penalidades extras (itens, regras da mesa…)"}
      action={<LockToggle locked={locked} onToggle={toggleLock} isEditMode={canEdit} />}
    >
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {MODIFIERS.map((m) => (
          <div key={m.key} className="flex items-center justify-between gap-3 rounded-xl border bg-background/40 py-1.5 pl-3 pr-1.5">
            <span className="text-sm">{m.label}</span>
            <SignedBox value={mods[m.key] || 0} readOnly={!isEditMode} label={`Ajuste de ${m.label}`} onChange={(v) => setMod(m.key, v)} />
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/* ------------------------------------------------------------------ */

export default function StatsTab({ player, setPlayer, isEditMode, updateMaxStats }) {
  const d = derivePlayer(player);
  const props = { player, setPlayer, isEditMode, updateMaxStats, d };
  return (
    <div className="tw flex flex-col gap-3">
      <AttributesCard {...props} />
      <ResourcesCard {...props} />
      <AffinitiesCard {...props} />
      <ConditionsCard {...props} />
      <ModifiersCard {...props} />
      <p className="flex items-center justify-center gap-1.5 pt-1 text-xs text-muted-foreground">
        <Sparkles className="size-3.5" /> Defesa, Defesa Mágica e Iniciativa aparecem calculadas no topo da ficha.
      </p>
    </div>
  );
}
