import React, { useState } from "react";
import { ArrowDown, ArrowUp, BookOpen, Check, ChevronDown, Copy, Crosshair, Search, SlidersHorizontal, Sparkles, Sword, Swords, Target, Trash2, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../../types";
import { useTranslate } from "../../../translation/translate";
import { calcDamage, calcPrecision } from "../../../libs/npcs";
import { baseWeapons } from "../../../libs/equip";
import CompendiumHandler from "../CompendiumHandler";
import { CostChip, useNpcSkillData } from "../NpcSkillMeter";
import { Field, Stepper } from "./NpcBasicsForm";
import { useList } from "./NpcListForms";

const ATTRS = [["dexterity", "DES", "Destreza"], ["insight", "AST", "Astúcia"], ["might", "VIG", "Vigor"], ["will", "VON", "Vontade"]];
const DAMAGE = ["physical", "wind", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];
const EFFECTS = ["O alvo fica lento.", "O alvo fica atordoado.", "O alvo fica fraco.", "O alvo fica abalado.", "O alvo fica furioso.", "O alvo fica envenenado.", "Atinge até dois alvos: multi (2).", "Ignora resistências."];
const short = (k) => ATTRS.find(([a]) => a === k)?.[1] || "?";
const safe = (fn) => {
  try {
    return fn();
  } catch {
    return "?";
  }
};
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-ring/50";
const signed = (v) => (Number(v) ? ` ${v > 0 ? "+" : "−"} ${Math.abs(v)}` : "");
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Fileira de opções de escolha única. */
function Segmented({ label, options, value, onChange }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full rounded-lg bg-muted p-0.5">
      {options.map(([v, text, title, sub]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} title={title} onClick={() => onChange(v)} className={cn("flex min-h-9 items-center gap-1 rounded-md px-2.5 text-xs font-semibold transition-[background-color,color]", focus, value === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
          {text}
          {sub && <span className="text-[0.625rem] font-medium text-muted-foreground">{sub}</span>}
        </button>
      ))}
    </div>
  );
}

/** Tipo de dano pelos ícones; o nome do escolhido aparece ao lado. */
function DamagePicker({ value, onChange, t }) {
  return (
    <div role="radiogroup" aria-label="Tipo de dano" className="flex flex-wrap items-center gap-1">
      {[...DAMAGE, "nodmg"].map((d) => {
        const on = value === d;
        const name = d === "nodmg" ? "Sem dano" : t(d);
        return (
          <button key={d} type="button" role="radio" aria-checked={on} aria-label={name} title={name} onClick={() => onChange(d)} className={cn("flex h-9 min-w-9 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold transition-[background-color,border-color,transform] duration-150 active:scale-95", focus, on ? "border-primary bg-primary/12" : "bg-background hover:bg-accent")}>
            {d === "nodmg" ? <X className="size-3.5 text-muted-foreground" /> : <TypeIcon type={d} />}
            {on && <span>{name}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Arma do livro: busca, categorias e os números de cada uma. */
function WeaponPicker({ weapon, onChange, t }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const all = baseWeapons.some((x) => x.name === weapon.name) ? baseWeapons : [weapon, ...baseWeapons];
  const found = all.filter((x) => norm(`${x.name} ${t(x.category || "")}`).includes(norm(q)));
  const nums = (w) => `${short(w.att1)} + ${short(w.att2)}${signed(w.prec)} · RA + ${w.damage}`;
  const Icon = weapon.range === "distance" ? Crosshair : Swords;
  return (
    <Popover open={open} onOpenChange={(o) => (setOpen(o), setQ(""))}>
      <PopoverTrigger asChild>
        <button type="button" className={cn("flex min-h-10 w-full items-center gap-2 rounded-md border bg-background px-2.5 py-1 text-left hover:bg-accent", focus)}>
          <Icon className="size-4 shrink-0 text-primary" />
          <span className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-sm font-medium">{weapon.name}</span>
            <span className="truncate text-[0.6875rem] tabular-nums text-muted-foreground">{nums(weapon)}</span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="tw w-[min(24rem,calc(100vw-2rem))] p-2">
        <div className="relative mb-1.5">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar arma ou categoria" aria-label="Buscar arma" className="h-9 pl-8" />
        </div>
        <div className="max-h-72 overflow-y-auto">
          {[...new Set(found.map((x) => x.category))].map((c) => (
            <div key={c || "outra"} role="group" aria-label={t(c || "")} className="mb-1">
              <p className="m-0 px-2 py-1 text-[0.6875rem] font-semibold text-muted-foreground">{t(c || "")}</p>
              {found.filter((x) => x.category === c).map((x) => {
                const on = x.name === weapon.name;
                const I = x.range === "distance" ? Crosshair : Swords;
                return (
                  <button key={x.name} type="button" aria-pressed={on} onClick={() => (onChange(x), setOpen(false))} className={cn("flex min-h-10 w-full items-center gap-2 rounded-md px-2 text-left text-sm hover:bg-accent focus-visible:bg-accent", focus, on && "bg-primary/10")}>
                    <I className={cn("size-4 shrink-0", on ? "text-primary" : "text-muted-foreground")} aria-label={x.range === "distance" ? "À distância" : "Corpo a corpo"} />
                    <span className="min-w-0 flex-1 truncate">{x.name}{x.martial && <span className="ml-1.5 text-[0.625rem] font-semibold text-amber-700 dark:text-amber-400">marcial</span>}</span>
                    <span className="shrink-0 text-[0.6875rem] tabular-nums text-muted-foreground">{nums(x)}</span>
                    {on && <Check className="size-3.5 shrink-0 text-primary" />}
                  </button>
                );
              })}
            </div>
          ))}
          {!found.length && <p className="m-0 py-4 text-center text-xs text-muted-foreground">Nenhuma arma com esse nome.</p>}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Um ataque: a linha com o resultado pronto e, aberta, a edição. */
function AttackCard({ a, npc, t, left, open, onOpen, onChange, onRemove, onCopy, onUp, onDown }) {
  const w = a.weapon;
  const src = w ? { attr1: w.att1, attr2: w.att2, range: w.range } : a;
  const type = a.type || w?.type || "physical";
  const effect = (Array.isArray(a.special) ? a.special[0] : a.special) || "";
  const [effectOpen, setEffectOpen] = useState(false);
  const [tune, setTune] = useState(false);
  const tuned = !!(Number(a.flathit) || Number(a.flatdmg));
  const far = src.range === "distance";
  const cost = (a.special?.length || 0) + (a.extraDamage ? 1 : 0);
  // Só o primeiro efeito é editado aqui; outros que já existam ficam como estão.
  const setEffect = (text) => onChange({ special: [...(text ? [text] : []), ...(Array.isArray(a.special) ? a.special.slice(1) : [])] });
  const die = (k) => `d${npc.attributes?.[k] || 8}`;
  const name = a.name || w?.name;
  const attrOptions = ATTRS.map(([k, s, full]) => [k, s, full, die(k)]);
  return (
    <div className={cn("rounded-xl border bg-background/60 transition-colors", open && "border-primary/50")}>
      <button type="button" aria-expanded={open} onClick={onOpen} className={cn("flex w-full items-center gap-3 rounded-xl p-2.5 text-left hover:bg-accent/50", focus)}>
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted">{type === "nodmg" ? <Target className="size-4 text-muted-foreground" /> : <TypeIcon type={type} />}</span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 leading-tight">
          <span className="flex min-w-0 items-center gap-1.5">
            <b className={cn("truncate text-sm font-semibold", !name && "font-medium text-muted-foreground")}>{name || "Ataque sem nome"}</b>
            {far ? <Crosshair className="size-3.5 shrink-0 text-muted-foreground" aria-label="À distância" /> : <Sword className="size-3.5 shrink-0 text-muted-foreground" aria-label="Corpo a corpo" />}
          </span>
          <span className="text-xs tabular-nums text-muted-foreground">
            {short(src.attr1)} {die(src.attr1)} + {short(src.attr2)} {die(src.attr2)}{signed(safe(() => calcPrecision(a, npc)))}
            {type !== "nodmg" && <> · <b className="font-semibold text-foreground">RA + {safe(() => calcDamage(a, npc))}</b> {t(type)}</>}
          </span>
          {effect && !open && <span className="truncate text-xs text-muted-foreground">{effect}</span>}
        </span>
        {cost > 0 && <CostChip cost={cost} on />}
        <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-3.5 border-t p-3">
          <div className={cn("grid gap-3", w ? "sm:grid-cols-2" : "sm:grid-cols-[1fr_auto]")}>
            <Field label="Nome">
              <Input value={a.name || ""} onChange={(e) => onChange({ name: e.target.value })} placeholder={w?.name || "Ex.: Garras afiadas"} className="h-10" />
            </Field>
            {w ? (
              <Field label="Arma">
                <WeaponPicker weapon={w} t={t} onChange={(weapon) => onChange({ weapon, ...(type === w.type && { type: weapon.type }) })} />
              </Field>
            ) : (
              <Field label="Alcance">
                <Segmented label="Alcance" value={a.range === "distance" ? "distance" : "melee"} onChange={(range) => onChange({ range })} options={[["melee", <><Sword key="i" className="size-3.5" /> Corpo a corpo</>], ["distance", <><Crosshair key="i" className="size-3.5" /> À distância</>]]} />
              </Field>
            )}
          </div>
          {!w && (
            <Field label="Acerta com">
              <div className="flex flex-wrap items-center gap-1.5">
                <Segmented label="Primeiro atributo" value={a.attr1} onChange={(attr1) => onChange({ attr1 })} options={attrOptions} />
                <span className="text-muted-foreground">+</span>
                <Segmented label="Segundo atributo" value={a.attr2} onChange={(attr2) => onChange({ attr2 })} options={attrOptions} />
              </div>
            </Field>
          )}
          <Field label="Causa dano de">
            <DamagePicker value={type} t={t} onChange={(v) => onChange({ type: v })} />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" aria-pressed={!!a.extraDamage} onClick={() => onChange({ extraDamage: !a.extraDamage })} className={cn("flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-[background-color,border-color,transform] duration-150 active:scale-[0.98]", focus, a.extraDamage ? "border-primary/60 bg-primary/10" : "bg-background hover:bg-accent")}>
              <Zap className={cn("size-4", a.extraDamage ? "text-primary" : "text-muted-foreground")} /> +5 de dano <CostChip cost={1} on={!!a.extraDamage} left={left} />
            </button>
            {!effect && !effectOpen && (
              <button type="button" onClick={() => setEffectOpen(true)} className={cn("flex min-h-10 items-center gap-2 rounded-lg border bg-background px-3 text-sm font-medium transition-transform duration-150 hover:bg-accent active:scale-[0.98]", focus)}>
                <Sparkles className="size-4 text-muted-foreground" /> Efeito especial <CostChip cost={1} left={left} />
              </button>
            )}
            {!tuned && !tune && (
              <button type="button" onClick={() => setTune(true)} className={cn("flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm text-muted-foreground hover:bg-accent hover:text-foreground", focus)}>
                <SlidersHorizontal className="size-4" /> Ajustar números
              </button>
            )}
          </div>
          {(effect || effectOpen) && (
            <Field label="Efeito especial" icon={Sparkles} aside={<CostChip cost={1} on={!!effect} left={left} />}>
              <div className="relative">
                <Textarea autoFocus={effectOpen && !effect} rows={2} value={effect} onChange={(e) => (setEffectOpen(true), setEffect(e.target.value))} placeholder="O que acontece quando acerta?" aria-label="Efeito especial" className="pr-10" />
                <button type="button" aria-label="Tirar o efeito" title="Tirar o efeito" onClick={() => (setEffect(""), setEffectOpen(false))} className={cn("absolute right-1 top-1 grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground", focus)}><X className="size-4" /></button>
              </div>
              {!effect && (
                <div className="flex flex-wrap gap-1">
                  {EFFECTS.map((x) => <button key={x} type="button" onClick={() => setEffect(x)} className={cn("min-h-8 rounded-full border border-dashed px-2.5 text-xs text-muted-foreground transition-transform hover:border-solid hover:bg-accent hover:text-foreground active:scale-95", focus)}>{x.replace(/\.$/, "")}</button>)}
                </div>
              )}
            </Field>
          )}
          {(tuned || tune) && (
            <div className="grid max-w-md grid-cols-2 gap-3">
              <Field label="Precisão, a mais"><Stepper label="precisão" value={Number(a.flathit) || 0} min={-10} max={20} onChange={(v) => onChange({ flathit: v })} /></Field>
              <Field label="Dano, a mais"><Stepper label="dano" value={Number(a.flatdmg) || 0} min={-20} max={40} onChange={(v) => onChange({ flatdmg: v })} /></Field>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1 border-t pt-2">
            {onUp && <Button type="button" size="sm" variant="ghost" onClick={onUp} aria-label="Subir" title="Subir"><ArrowUp /></Button>}
            {onDown && <Button type="button" size="sm" variant="ghost" onClick={onDown} aria-label="Descer" title="Descer"><ArrowDown /></Button>}
            <Button type="button" size="sm" variant="ghost" onClick={onCopy}><Copy /> Duplicar</Button>
            <Button type="button" size="sm" variant="ghost" className="text-muted-foreground hover:text-destructive" onClick={onRemove}><Trash2 /> Excluir</Button>
            <Button type="button" size="sm" variant="outline" className="ml-auto" onClick={onOpen}>Pronto</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Ataques do NPC numa lista só: os próprios (`attacks`) e os com arma do livro (`weaponattacks`). Um aberto por vez. */
export default function NpcAttacksForm({ npc, setNpc }) {
  const { t } = useTranslate();
  const own = useList(setNpc, "attacks");
  const armed = useList(setNpc, "weaponattacks");
  const [open, setOpen] = useState(null); // "attacks:0"
  const [compendium, setCompendium] = useState(false);
  const skill = useNpcSkillData(npc);
  const left = skill.avail - skill.used;
  const size = (key) => (npc[key] || []).length;
  const addOwn = () => (own.add({ itemType: "basic", name: "", range: "melee", attr1: "dexterity", attr2: "might", type: "physical", special: [] }), setOpen(`attacks:${size("attacks")}`));
  const addArmed = () => (armed.add({ name: "", weapon: baseWeapons[0], type: baseWeapons[0].type, special: [] }), setOpen(`weaponattacks:${size("weaponattacks")}`));
  const rows = [["attacks", own], ["weaponattacks", armed]].flatMap(([key, api]) =>
    (npc[key] || []).map((raw, i, list) => {
      const id = `${key}:${i}`;
      const a = key === "weaponattacks" && !raw.weapon ? { ...raw, weapon: baseWeapons[0] } : raw;
      const go = (dir) => (api.move(i, dir), setOpen(`${key}:${i + dir}`));
      return (
        <AttackCard
          key={id}
          a={a}
          npc={npc}
          t={t}
          left={left}
          open={open === id}
          onOpen={() => setOpen(open === id ? null : id)}
          onChange={(patch) => api.update(i, patch)}
          onRemove={() => (setOpen(null), api.remove(i, a.name || a.weapon?.name || "ataque"))}
          onCopy={() => (api.add({ ...JSON.parse(JSON.stringify(a)), name: `${a.name || a.weapon?.name || "Ataque"} (cópia)` }), setOpen(`${key}:${list.length}`))}
          onUp={i > 0 ? () => go(-1) : null}
          onDown={i < list.length - 1 ? () => go(1) : null}
        />
      );
    })
  );
  const make = cn("flex min-h-14 flex-1 basis-56 items-center gap-3 rounded-xl border border-dashed px-3 py-2 text-left transition-[background-color,border-color,transform] duration-150 hover:border-primary/60 hover:bg-accent active:scale-[0.99]", focus);
  return (
    <div className="tw space-y-2">
      {rows}
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={addOwn} className={make}>
          <Sword className="size-5 shrink-0 text-primary" />
          <span className="flex flex-col leading-tight"><span className="text-sm font-semibold">Ataque próprio</span><span className="text-xs text-muted-foreground">Garras, mordida, sopro: você monta</span></span>
        </button>
        <button type="button" onClick={addArmed} className={make}>
          <Swords className="size-5 shrink-0 text-primary" />
          <span className="flex flex-col leading-tight"><span className="text-sm font-semibold">Ataque com arma</span><span className="text-xs text-muted-foreground">Os números vêm da arma do livro</span></span>
        </button>
        <button type="button" onClick={() => setCompendium(true)} className={make}>
          <BookOpen className="size-5 shrink-0 text-primary" />
          <span className="flex flex-col leading-tight"><span className="text-sm font-semibold">Do compêndio</span><span className="text-xs text-muted-foreground">Copiar um ataque pronto</span></span>
        </button>
      </div>
      <CompendiumHandler npc={npc} setNpc={setNpc} typeName="basic" open={compendium} onClose={() => setCompendium(false)} />
    </div>
  );
}
