import React, { useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Crown, HeartHandshake, Minus, Plus, Shield, ShieldHalf, Truck, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { rankSummary } from "../../../libs/combat";
import { CUSTOM_ICONS, SPECIES_INFO, addCustomSpecies, removeCustomSpecies, speciesView, useCustomSpecies } from "../../../libs/npcSpecies";

const tile = (on) =>
  cn(
    "flex min-h-11 items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-sm transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
    on ? "border-primary bg-primary/12 text-foreground" : "bg-background hover:bg-accent"
  );

/** Espécie: grade com ícones, as espécies criadas pelo mestre e a criação de uma nova. */
export function SpeciesPicker({ npc, t, onPick, onlyIds }) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(null);
  const [form, setForm] = useState(null); // { name, icon, base }
  const custom = useCustomSpecies();
  const cur = speciesView(npc, t);
  const Icon = cur.icon;
  const list = onlyIds ? SPECIES_INFO.filter((s) => onlyIds.includes(s.id)) : SPECIES_INFO;
  const shown = hover || SPECIES_INFO.find((s) => s.id === cur.base);
  const pick = (v) => (onPick(v), setOpen(false), setForm(null));
  const create = () => {
    const s = { name: form.name.trim().slice(0, 40), icon: form.icon, base: form.base };
    if (!s.name) return;
    addCustomSpecies(s);
    pick({ base: s.base, name: s.name, icon: s.icon });
  };
  return (
    <Popover open={open} onOpenChange={(o) => (setOpen(o), !o && (setForm(null), setHover(null)))}>
      <PopoverTrigger asChild>
        <button type="button" className="flex h-10 w-full items-center gap-2 rounded-md border bg-background px-2.5 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/40" aria-label={`Espécie: ${cur.name}`}>
          <span className="grid size-6 shrink-0 place-items-center rounded-md bg-primary/15 text-primary"><Icon className="size-3.5" /></span>
          <span className="min-w-0 flex-1 truncate">{cur.name}</span>
          {cur.custom && <span className="shrink-0 text-[0.6875rem] text-muted-foreground">regras de {t(cur.base)}</span>}
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="tw w-[min(28rem,calc(100vw-2rem))] p-3">
        {!form ? (
          <div className="flex flex-col gap-2.5">
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3" onMouseLeave={() => setHover(null)}>
              {list.map((s) => {
                const on = !cur.custom && cur.base === s.id;
                return (
                  <button key={s.id} type="button" className={tile(on)} onMouseEnter={() => setHover(s)} onFocus={() => setHover(s)} onClick={() => pick({ base: s.id })}>
                    <s.icon className={cn("size-4 shrink-0", on ? "text-primary" : "text-muted-foreground")} />
                    <span className="min-w-0 flex-1 truncate">{t(s.id)}</span>
                    {on && <Check className="size-3.5 shrink-0 text-primary" />}
                  </button>
                );
              })}
            </div>
            <p className="m-0 min-h-8 rounded-md bg-muted/60 px-2.5 py-1.5 text-xs text-muted-foreground">{shown ? <><b className="text-foreground">{t(shown.id)}:</b> {shown.note}</> : null}</p>
            {custom.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <p className="m-0 text-xs font-semibold text-muted-foreground">Criadas por você</p>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {custom.map((s) => {
                    const CI = CUSTOM_ICONS[s.icon];
                    const on = cur.custom && cur.name === s.name;
                    return (
                      <div key={s.name} className="group relative">
                        <button type="button" className={cn(tile(on), "w-full pr-7")} title={`Regras de ${t(s.base)}`} onClick={() => pick({ base: s.base, name: s.name, icon: s.icon })}>
                          <CI className={cn("size-4 shrink-0", on ? "text-primary" : "text-muted-foreground")} />
                          <span className="min-w-0 flex-1 truncate">{s.name}</span>
                        </button>
                        <button type="button" aria-label={`Tirar ${s.name} da lista`} title="Tirar da lista (os NPCs não mudam)" onClick={() => removeCustomSpecies(s.name)} className="absolute right-1 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-muted-foreground opacity-60 hover:bg-accent hover:text-foreground hover:opacity-100">
                          <X className="size-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            <Button variant="outline" size="sm" className="self-start" onClick={() => setForm({ name: "", icon: "Ghost", base: cur.base })}>
              <Plus /> Criar espécie
            </Button>
          </div>
        ) : (
          <form className="flex flex-col gap-3" onSubmit={(e) => (e.preventDefault(), create())}>
            <p className="m-0 text-sm font-semibold">Nova espécie</p>
            <Input autoFocus value={form.name} maxLength={40} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nome (ex.: Fada, Dragão, Autômato)" aria-label="Nome da espécie" />
            <div>
              <p className="m-0 mb-1.5 text-xs font-semibold text-muted-foreground">Ícone</p>
              <div className="grid grid-cols-8 gap-1" role="radiogroup" aria-label="Ícone da espécie">
                {Object.entries(CUSTOM_ICONS).map(([k, CI]) => (
                  <button key={k} type="button" role="radio" aria-checked={form.icon === k} aria-label={k} onClick={() => setForm({ ...form, icon: k })} className={cn("grid aspect-square place-items-center rounded-md border transition-transform active:scale-95", form.icon === k ? "border-primary bg-primary/15 text-primary" : "bg-background text-muted-foreground hover:bg-accent hover:text-foreground")}>
                    <CI className="size-4" />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="m-0 mb-1.5 text-xs font-semibold text-muted-foreground">Usa as regras de</p>
              <div className="grid grid-cols-3 gap-1">
                {list.map((s) => (
                  <button key={s.id} type="button" onClick={() => setForm({ ...form, base: s.id })} className={cn(tile(form.base === s.id), "min-h-8 text-xs")}>
                    <s.icon className="size-3.5 shrink-0" />
                    <span className="truncate">{t(s.id)}</span>
                  </button>
                ))}
              </div>
              <p className="m-0 mt-1.5 text-[0.6875rem] text-muted-foreground">{SPECIES_INFO.find((s) => s.id === form.base)?.note} As afinidades e as contas seguem essa espécie.</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setForm(null)}>Voltar</Button>
              <Button type="submit" size="sm" disabled={!form.name.trim()}>Criar e usar</Button>
            </div>
          </form>
        )}
      </PopoverContent>
    </Popover>
  );
}

const RANK_OPTS = [
  { id: "soldier", label: "Soldado", hint: "Inimigo comum", icon: Shield, ring: "border-slate-400/70 bg-slate-400/10", tone: "text-slate-300", glow: "rgb(148 163 184 / 0.4)" },
  { id: "elite", label: "Elite", hint: "Vale por dois", icon: ShieldHalf, ring: "border-sky-500/70 bg-sky-500/10", tone: "text-sky-400", glow: "rgb(14 165 233 / 0.45)" },
  { id: "champion", label: "Campeão", hint: "Chefe", icon: Crown, ring: "border-amber-500/70 bg-amber-500/10", tone: "text-amber-400", glow: "rgb(245 158 11 / 0.5)" },
  { id: "companion", label: "Companheiro", hint: "Do Andarilho", icon: HeartHandshake, ring: "border-emerald-500/70 bg-emerald-500/10", tone: "text-emerald-400", glow: "rgb(16 185 129 / 0.45)" },
  { id: "groupvehicle", label: "Veículo", hint: "Do grupo", icon: Truck, ring: "border-violet-500/70 bg-violet-500/10", tone: "text-violet-400", glow: "rgb(139 92 246 / 0.45)" },
];

/** Patente em cartões coloridos. O Campeão tem ‹ › para mudar quantos jogadores ele enfrenta (1 a 6). Embaixo, o que a patente muda. */
export function RankPicker({ value = "soldier", onChange }) {
  const champ = Number(/^champion(\d)$/.exec(value)?.[1] || 0);
  const sel = champ ? "champion" : value;
  const picked = React.useRef(false);
  const [bump, setBump] = useState(0); // refaz o efeito ao mudar o número do Campeão
  const choose = (v) => ((picked.current = true), onChange(v));
  const setChamp = (n, e) => {
    e.stopPropagation();
    setBump((b) => b + 1);
    choose(`champion${Math.max(1, Math.min(6, n))}`);
  };
  const cur = RANK_OPTS.find((r) => r.id === sel) || RANK_OPTS[0];
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5" role="radiogroup" aria-label="Patente">
        {RANK_OPTS.map((r) => {
          const on = sel === r.id;
          const isChamp = r.id === "champion";
          return (
            <div
              key={on && picked.current ? `${r.id}-on-${isChamp ? bump : ""}` : r.id}
              role="radio"
              tabIndex={0}
              aria-checked={on}
              aria-label={isChamp && champ ? `Campeão (${champ})` : r.label}
              onClick={() => !on && choose(isChamp ? "champion1" : r.id)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), !on && choose(isChamp ? "champion1" : r.id))}
              style={{ "--vg": r.glow }}
              className={cn(
                "relative flex min-h-14 cursor-pointer flex-col items-start justify-center gap-0.5 overflow-hidden rounded-lg border px-2.5 py-1.5 text-left text-sm outline-none transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring/50",
                on ? r.ring : "bg-background hover:bg-accent",
                on && picked.current && "aq-villain-on",
                on && !picked.current && "shadow-[0_0_10px_0_var(--vg)]"
              )}
            >
              {on && <span aria-hidden="true" className="aq-villain-shine pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent" style={{ translate: "-120% 0" }} />}
              <span className="flex w-full items-center gap-1.5 font-medium">
                <span className={cn("aq-villain-crown inline-flex", on ? r.tone : "text-muted-foreground")}><r.icon className="size-4" /></span>
                <span className="truncate">{r.label}</span>
                {isChamp && on && <span className={cn("rounded px-1 text-xs font-bold tabular-nums", r.tone)}>({champ})</span>}
              </span>
              {isChamp && on ? (
                <span className="flex items-center gap-1">
                  <button type="button" aria-label="Enfrenta menos jogadores" disabled={champ <= 1} onClick={(e) => setChamp(champ - 1, e)} className="grid size-6 place-items-center rounded-md border bg-background/70 text-foreground transition-transform active:scale-90 disabled:opacity-30">
                    <ChevronLeft className="size-3.5" />
                  </button>
                  <span className="flex gap-0.5" aria-hidden="true">
                    {[1, 2, 3, 4, 5, 6].map((n) => <span key={n} className={cn("size-1.5 rounded-full transition-colors", n <= champ ? "bg-amber-400" : "bg-muted-foreground/30")} />)}
                  </span>
                  <button type="button" aria-label="Enfrenta mais jogadores" disabled={champ >= 6} onClick={(e) => setChamp(champ + 1, e)} className="grid size-6 place-items-center rounded-md border bg-background/70 text-foreground transition-transform active:scale-90 disabled:opacity-30">
                    <ChevronRight className="size-3.5" />
                  </button>
                </span>
              ) : (
                <span className="text-[0.6875rem] leading-tight text-muted-foreground">{r.hint}</span>
              )}
            </div>
          );
        })}
      </div>
      <div className={cn("flex flex-wrap items-center gap-1 rounded-lg border px-2 py-1.5 transition-colors", cur.ring)} aria-live="polite">
        <cur.icon className={cn("mr-0.5 size-3.5 shrink-0", cur.tone)} />
        {rankSummary(value).split(" · ").map((part) => (
          <span key={part} className="rounded-md bg-background/70 px-1.5 py-0.5 text-[0.6875rem] font-medium">{part}</span>
        ))}
        {champ > 0 && <span className="text-[0.6875rem] text-muted-foreground">· use o número de jogadores que ele enfrenta</span>}
      </div>
    </div>
  );
}

// Cor do nível: esquenta conforme ele sobe.
const LEVEL_TONES = [[10, "#10b981"], [20, "#14b8a6"], [30, "#0ea5e9"], [40, "#8b5cf6"], [50, "#f97316"], [60, "#f43f5e"]];
const toneOf = (l) => (LEVEL_TONES.find(([max]) => l <= max) || LEVEL_TONES[5])[1];
const stepBtn = "grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground outline-none transition-[background-color,color,transform] duration-150 hover:bg-accent hover:text-foreground active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-30";

/** Nível de 5 em 5 (até 60) numa linha só: menos, trilho para arrastar, número e mais. */
export function LevelPicker({ value = 5, onChange }) {
  const v = Number(value) || 5;
  const color = toneOf(v);
  const pct = ((Math.max(5, Math.min(60, v)) - 5) / 55) * 100;
  return (
    <div className="flex h-10 items-center gap-1 rounded-md border bg-background px-1">
      <button type="button" aria-label="Diminuir o nível" disabled={v <= 5} onClick={() => onChange(Math.max(5, Math.ceil(v / 5) * 5 - 5))} className={stepBtn}><Minus className="size-3.5" /></button>
      <input
        type="range"
        min={5}
        max={60}
        step={5}
        value={v}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label="Nível"
        className="aq-level h-8 min-w-0 flex-1 cursor-pointer"
        style={{ "--lv": color, "--pct": `${pct}%` }}
      />
      <b className="w-8 shrink-0 text-center text-base font-bold tabular-nums">{v}</b>
      <button type="button" aria-label="Aumentar o nível" disabled={v >= 60} onClick={() => onChange(Math.min(60, Math.floor(v / 5) * 5 + 5))} className={stepBtn}><Plus className="size-3.5" /></button>
    </div>
  );
}
