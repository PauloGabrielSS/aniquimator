import React, { useEffect, useState } from "react";
import { Backpack, Dices, Droplet, Heart, ShieldAlert, ShieldCheck, SlidersHorizontal, Sparkles } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import SpinButtons from "../../shell/SpinButtons";
import NumberField from "../playerSheet/NumberField";
import AnimatedStatBar from "../playerSheet/AnimatedStatBar";
import { AFFINITY, CONDITION_ICON } from "../playerSheet/CharacterOverview";
import { ATTRS, CONDITIONS, derivePlayer } from "../../../libs/playerDerived";
import { TypeIcon, TypeName, typeList } from "./types";

const DICE = [6, 8, 10, 12];

/* ------------------------------------------------------------------ */
/* Atributos                                                           */
/* ------------------------------------------------------------------ */

function AttributesCard({ player, setPlayer, isEditMode, updateMaxStats, d }) {
  const setAttr = (key, value) => {
    setPlayer((p) => ({ ...p, attributes: { ...p.attributes, [key]: value } }));
    updateMaxStats?.();
  };
  return (
    <SectionCard icon={Dices} title="Atributos" subtitle="Dado base de cada atributo. Condições podem reduzir o dado atual.">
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
                  <span className="text-[11px] font-bold tracking-wider text-muted-foreground">{a.short}</span>
                </span>
                {changed && (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span
                        tabIndex={0}
                        className={cn(
                          "cursor-help rounded-md px-1.5 py-0.5 text-[11px] font-semibold",
                          cur < base ? "bg-rose-500/15 text-rose-700 dark:text-rose-300" : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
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
                        !active && isEditMode && "hover:bg-background/70 hover:text-foreground"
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
    </SectionCard>
  );
}

/* ------------------------------------------------------------------ */
/* PV / PM / PI                                                        */
/* ------------------------------------------------------------------ */

const RESOURCES = [
  { key: "hp", label: "Pontos de Vida", short: "PV", icon: Heart, color: "#e11d48", trail: "rgba(244,63,94,0.35)" },
  { key: "mp", label: "Pontos de Mente", short: "PM", icon: Droplet, color: "#0284c7", trail: "rgba(14,165,233,0.35)" },
  { key: "ip", label: "Pontos de Inventário", short: "PI", icon: Backpack, color: "#059669", trail: "rgba(16,185,129,0.35)" },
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
                  <r.icon className="size-4" style={{ color: r.color }} />
                  {r.label}
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={0} className="cursor-help rounded-md border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-muted-foreground">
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
              <AnimatedStatBar label={r.short} icon={r.icon} value={s.current} max={s.max} color={r.color} trail={r.trail} />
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

function AffinitiesCard({ player, setPlayer, isEditMode }) {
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
    >
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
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
                            "rounded-md py-1 text-[11px] font-bold transition-colors",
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

function ConditionsCard({ player, setPlayer, isEditMode }) {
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
    <SectionCard icon={ShieldAlert} title="Condições e imunidades" subtitle="Ative as condições sofridas. Imune impede a condição.">
      <div className="grid gap-2 md:grid-cols-2">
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
                  on ? "bg-rose-500/20 text-rose-600 dark:text-rose-300" : "bg-muted text-muted-foreground"
                )}
              >
                {Icon && <Icon className="size-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{c.name}</p>
                <p className="truncate text-xs text-muted-foreground">{c.effect}</p>
              </div>
              <label className={cn("flex flex-col items-center gap-1 text-[10px] font-medium text-muted-foreground", (immune || !isEditMode) && "opacity-50")}>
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
                      "flex flex-col items-center gap-0.5 rounded-lg border px-2 py-1 text-[10px] font-semibold transition-colors disabled:cursor-default",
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
  const [draft, setDraft] = useState(String(value));
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    if (!editing) setDraft(String(value));
  }, [value, editing]);
  const clamp = (n) => Math.max(-99, Math.min(99, n));
  const commit = (raw) => {
    setEditing(false);
    const n = parseInt(raw, 10);
    const next = Number.isNaN(n) ? 0 : clamp(n);
    setDraft(String(next));
    if (next !== value) onChange(next);
  };
  return (
    <div
      className={cn(
        "flex h-9 w-24 shrink-0 overflow-hidden rounded-lg border bg-background transition-shadow focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/25",
        value > 0 && "border-emerald-500/50",
        value < 0 && "border-rose-500/50"
      )}
    >
      <input
        value={editing ? draft : value > 0 ? `+${value}` : String(value)}
        readOnly={readOnly}
        inputMode="numeric"
        aria-label={label}
        onFocus={(e) => {
          if (readOnly) return;
          setEditing(true);
          setDraft(String(value));
          requestAnimationFrame(() => e.target.select());
        }}
        onChange={(e) => setDraft(e.target.value.replace(/[^\d-]/g, "").slice(0, 3))}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className={cn(
          "min-w-0 flex-1 bg-transparent px-2 text-center text-sm font-semibold tabular-nums outline-none",
          value > 0 && "text-emerald-700 dark:text-emerald-300",
          value < 0 && "text-rose-700 dark:text-rose-300"
        )}
      />
      {!readOnly && <SpinButtons label={label} onStep={(n) => onChange(clamp(value + n))} />}
    </div>
  );
}

function ModifiersCard({ player, setPlayer, isEditMode, updateMaxStats }) {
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
    >
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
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
