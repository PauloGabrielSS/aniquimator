import React, { useState } from "react";
import { BookOpen, Check, ChevronDown, CopyPlus, Crosshair, Search, SlidersHorizontal, Sparkles, Sword, Swords, Target, X, Zap } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../../types";
import { useTranslate } from "../../../translation/translate";
import { calcDamage, calcPrecision } from "../../../libs/npcs";
import { baseWeapons } from "../../../libs/equip";
import CompendiumHandler from "../CompendiumHandler";
import CopyFromNpc from "../CopyFromNpc";
import { rowKey } from "@/lib/rowKey";
import { CostChip, useNpcSkillData } from "../NpcSkillMeter";
import { BeastNote } from "./NpcExtraForm";
import { Field, Stepper } from "./NpcBasicsForm";
import { AttrPicker, DamagePicker, EditRow, Ideas, MakeButton, Segmented, SortList, dieOf, focus, norm, safe, short, signed, useList } from "./editRow";
import { typeLabel } from "@/libs/damageTypes";

const LISTS = ["attacks", "weaponattacks"];
// Modelos para começar: já entram preenchidos, sem gastar pontos, e abrem para ajustar.
const READY = [
  ["Garras", "melee", "dexterity", "might", "physical"],
  ["Mordida", "melee", "might", "might", "physical"],
  ["Pancada", "melee", "might", "will", "physical"],
  ["Espinhos", "distance", "dexterity", "insight", "physical"],
  ["Sopro de fogo", "distance", "might", "will", "fire"],
  ["Cuspe venenoso", "distance", "dexterity", "might", "poison"],
  ["Raio sombrio", "distance", "insight", "will", "dark"],
];
const EFFECTS = ["O alvo fica lento.", "O alvo fica atordoado.", "O alvo fica fraco.", "O alvo fica abalado.", "O alvo fica furioso.", "O alvo fica envenenado.", "Atinge até dois alvos: multi (2).", "Ignora resistências."];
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
function AttackCard({ a, npc, t, left, open, onChange, ...row }) {
  const w = a.weapon;
  const src = w ? { attr1: w.att1, attr2: w.att2, range: w.range } : a;
  const type = a.type || w?.type || "physical";
  const effect = (Array.isArray(a.special) ? a.special[0] : a.special) || "";
  const [effectOpen, setEffectOpen] = useState(false);
  const [tune, setTune] = useState(false);
  const tuned = !!(Number(a.flathit) || Number(a.flatdmg));
  const far = src.range === "distance";
  // Só o primeiro efeito é editado aqui; outros que já existam ficam como estão.
  const setEffect = (text) => onChange({ special: [...(text ? [text] : []), ...(Array.isArray(a.special) ? a.special.slice(1) : [])] });
  return (
    <EditRow
      tile={type === "nodmg" ? <Target className="size-4 text-muted-foreground" /> : <TypeIcon type={type} />}
      name={a.name || w?.name}
      placeholder="Ataque sem nome"
      badge={far ? <Crosshair className="size-3.5 shrink-0 text-muted-foreground" aria-label="À distância" /> : <Sword className="size-3.5 shrink-0 text-muted-foreground" aria-label="Corpo a corpo" />}
      line={<>{short(src.attr1)} {dieOf(npc, src.attr1)} + {short(src.attr2)} {dieOf(npc, src.attr2)}{signed(safe(() => calcPrecision(a, npc)))}{type !== "nodmg" && <> · <b className="font-semibold text-foreground">RA + {safe(() => calcDamage(a, npc))}</b> {typeLabel(t, type)}</>}</>}
      note={effect}
      cost={(a.special?.length || 0) + (a.extraDamage ? 1 : 0)}
      open={open}
      {...row}
    >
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
              <AttrPicker npc={npc} a1={a.attr1} a2={a.attr2} onChange={onChange} />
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
              {!effect && <Ideas list={EFFECTS} onPick={setEffect} />}
            </Field>
          )}
          {(tuned || tune) && (
            <div className="grid max-w-md grid-cols-2 gap-3">
              <Field label="Precisão, a mais"><Stepper label="precisão" value={Number(a.flathit) || 0} min={-10} max={20} onChange={(v) => onChange({ flathit: v })} /></Field>
              <Field label="Dano, a mais"><Stepper label="dano" value={Number(a.flatdmg) || 0} min={-20} max={40} onChange={(v) => onChange({ flatdmg: v })} /></Field>
            </div>
          )}
    </EditRow>
  );
}

/** Ataques do NPC numa lista só: os próprios (`attacks`) e os com arma do livro (`weaponattacks`). Um aberto por vez. */
export default function NpcAttacksForm({ npc, setNpc }) {
  const { t } = useTranslate();
  const own = useList(setNpc, "attacks");
  const armed = useList(setNpc, "weaponattacks");
  const [open, setOpen] = useState(null); // rowKey do aberto
  const [compendium, setCompendium] = useState(false);
  const [copying, setCopying] = useState(false);
  const skill = useNpcSkillData(npc);
  const left = skill.avail - skill.used;
  const addTo = (api, item) => (api.add(item), setOpen(rowKey(item)));
  const addOwn = ([name, range, attr1, attr2, type] = ["", "melee", "dexterity", "might", "physical"]) => addTo(own, { itemType: "basic", name, range, attr1, attr2, type, special: [] });
  const addArmed = () => addTo(armed, { name: "", weapon: baseWeapons[0], type: baseWeapons[0].type, special: [] });
  const rows = [["attacks", own], ["weaponattacks", armed]].map(([key, api]) => (
    <SortList key={key} items={npc[key]} onReorder={api.reorder} openKey={open}>
      {(raw, i, handle) => {
        const id = rowKey(raw);
        const a = key === "weaponattacks" && !raw.weapon ? { ...raw, weapon: baseWeapons[0] } : raw;
        return (
          <AttackCard
            a={a}
            npc={npc}
            t={t}
            left={left}
            handle={handle}
            open={open === id}
            onOpen={() => setOpen(open === id ? null : id)}
            onChange={(patch) => api.update(i, patch)}
            onRemove={() => (setOpen(null), api.remove(i, a.name || a.weapon?.name || "ataque"))}
            onCopy={() => addTo(api, { ...JSON.parse(JSON.stringify(a)), name: `${a.name || a.weapon?.name || "Ataque"} (cópia)` })}
            onUp={i > 0 ? () => api.move(i, -1) : null}
            onDown={i < npc[key].length - 1 ? () => api.move(i, 1) : null}
          />
        );
      }}
    </SortList>
  ));
  return (
    <div className="tw space-y-2">
      {npc.species === "Beast" && npc.weaponattacks?.length > 0 && <BeastNote />}
      {rows}
      <div className="flex flex-wrap gap-2">
        <MakeButton icon={Sword} title="Ataque próprio" hint="Garras, mordida, sopro: você monta" onClick={() => addOwn()} />
        <MakeButton icon={Swords} title="Ataque com arma" hint="Os números vêm da arma do livro" onClick={addArmed} />
        <MakeButton icon={BookOpen} title="Do compêndio" hint="Copiar um ataque pronto" onClick={() => setCompendium(true)} />
        <MakeButton icon={CopyPlus} title="De outro NPC" hint="Copiar de um dos seus" onClick={() => setCopying(true)} />
      </div>
      <div role="group" aria-label="Modelos prontos de ataque" className="flex flex-wrap items-center gap-1.5">
        <span className="mr-0.5 text-xs text-muted-foreground">Prontos:</span>
        {READY.map((m) => (
          <button key={m[0]} type="button" onClick={() => addOwn(m)} className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-full border bg-background px-3 text-xs font-medium transition-[background-color,transform] duration-150 hover:bg-accent active:scale-95", focus)}>
            <TypeIcon type={m[4]} /> {m[0]}
          </button>
        ))}
      </div>
      <CompendiumHandler npc={npc} setNpc={setNpc} typeName="basic" open={compendium} onClose={() => setCompendium(false)} />
      <CopyFromNpc open={copying} onClose={() => setCopying(false)} lists={LISTS} npcId={npc.id} onPick={(list, item) => (list === "attacks" ? own : armed).add(item)} />
    </div>
  );
}
