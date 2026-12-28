// Peças do editor de ataques e de magias do NPC: a linha que abre para editar e as escolhas por botões.
import React from "react";
import { ArrowDown, ArrowUp, ChevronDown, Copy, GripVertical, Trash2, X } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";
import { rowKey, sameRow } from "@/lib/rowKey";
import { Button } from "@/components/ui/button";
import { removeAt } from "@/lib/undoRemove";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../../types";
import { CostChip } from "../NpcSkillMeter";
import { typeLabel } from "@/libs/damageTypes";
import { CLOCK_SIZES, moveClock } from "../../../libs/npcClocks";
import { followRename, moveId } from "../../../libs/npcRoutine";
import { Field } from "./NpcBasicsForm";

export const ATTRS = [["dexterity", "DES", "Destreza"], ["insight", "AST", "Astúcia"], ["might", "VIG", "Vigor"], ["will", "VON", "Vontade"]];
const DAMAGE = ["physical", "wind", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];
export const short = (k) => ATTRS.find(([a]) => a === k)?.[1] || "?";
export const safe = (fn) => {
  try {
    return fn();
  } catch {
    return "?";
  }
};
export const focus = "outline-none focus-visible:ring-2 focus-visible:ring-ring/50";
export const signed = (v) => (Number(v) ? ` ${v > 0 ? "+" : "−"} ${Math.abs(v)}` : "");
export const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Mudar, criar, tirar (com desfazer) e mover itens de uma lista do NPC. */
export function useList(setNpc, key) {
  const update = (i, patch) =>
    setNpc((p) => {
      const list = [...(p[key] || [])];
      list[i] = sameRow(list[i], { ...list[i], ...patch });
      return followRename(p, { ...p, [key]: list }, moveId(key, i));
    });
  const add = (item) => setNpc((p) => ({ ...p, [key]: [...(p[key] || []), item] }));
  const remove = (i, name) => removeAt(setNpc, [key], i, name);
  const move = (i, dir) =>
    setNpc((p) => {
      const list = [...(p[key] || [])];
      const j = i + dir;
      if (j < 0 || j >= list.length) return p;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...p, [key]: list };
    });
  const reorder = (list) => setNpc((p) => ({ ...p, [key]: list }));
  return { update, add, remove, move, reorder };
}

function SortRow({ item, canDrag, children }) {
  const controls = useDragControls();
  const handle = canDrag ? (
    <span aria-hidden="true" title="Arraste para mudar a ordem" onPointerDown={(e) => (e.preventDefault(), controls.start(e))} className="grid w-7 shrink-0 cursor-grab touch-none place-items-center self-stretch rounded-l-xl text-muted-foreground/50 hover:text-foreground active:cursor-grabbing">
      <GripVertical className="size-4" />
    </span>
  ) : null;
  return (
    <Reorder.Item as="div" layout="position" value={item} dragListener={false} dragControls={controls} whileDrag={{ scale: 1.01, zIndex: 5, boxShadow: "0 10px 28px -14px rgb(0 0 0 / 0.5)" }} className="relative rounded-xl">
      {children(handle)}
    </Reorder.Item>
  );
}
/** Lista que se arrasta pela alça (as setas ficam dentro do item aberto). `children(item, i, alça)`. */
export function SortList({ items, onReorder, openKey, children }) {
  if (!items?.length) return null;
  return (
    <Reorder.Group as="div" axis="y" values={items} onReorder={onReorder} className="space-y-2">
      {items.map((x, i) => (
        <SortRow key={rowKey(x)} item={x} canDrag={items.length > 1 && openKey !== rowKey(x)}>
          {(handle) => children(x, i, handle)}
        </SortRow>
      ))}
    </Reorder.Group>
  );
}

/** Fileira de opções de escolha única. */
export function Segmented({ label, options, value, onChange }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex max-w-full flex-wrap rounded-lg bg-muted p-0.5">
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
export function DamagePicker({ value, onChange, t }) {
  return (
    <div role="radiogroup" aria-label="Tipo de dano" className="flex flex-wrap items-center gap-1">
      {[...DAMAGE, "nodmg"].map((d) => {
        const on = value === d;
        const name = d === "nodmg" ? "Sem dano" : typeLabel(t, d);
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

/** Dois atributos do teste, com o dado de cada um. */
export function AttrPicker({ npc, a1, a2, onChange }) {
  const options = ATTRS.map(([k, s, full]) => [k, s, full, dieOf(npc, k)]);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Segmented label="Primeiro atributo" value={a1} onChange={(attr1) => onChange({ attr1 })} options={options} />
      <span className="text-muted-foreground">+</span>
      <Segmented label="Segundo atributo" value={a2} onChange={(attr2) => onChange({ attr2 })} options={options} />
    </div>
  );
}
export const dieOf = (npc, k) => `d${npc.attributes?.[k] || 8}`;

/** Uma linha da lista (o resultado pronto) que abre para editar, com subir, descer, duplicar e excluir. */
export function EditRow({ tile, name, placeholder, badge, line, note, cost = 0, open, onOpen, onUp, onDown, onCopy, onRemove, handle, children }) {
  return (
    <div className={cn("rounded-xl border bg-background transition-colors", open && "border-primary/50")}>
      <div className="flex">
      {handle}
      <button type="button" aria-expanded={open} onClick={onOpen} className={cn("flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2.5 text-left hover:bg-accent/50", handle && "pl-0.5", focus)}>
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted">{tile}</span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 leading-tight">
          <span className="flex min-w-0 items-center gap-1.5">
            <b className={cn("truncate text-sm font-semibold", !name && "font-medium text-muted-foreground")}>{name || placeholder}</b>
            {badge}
          </span>
          <span className="text-xs tabular-nums text-muted-foreground">{line}</span>
          {note && !open && <span className="truncate text-xs text-muted-foreground">{note}</span>}
        </span>
        {cost > 0 && <CostChip cost={cost} on />}
        <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
      </button>
      </div>
      {open && (
        <div className="space-y-3.5 border-t p-3">
          {children}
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

/** Relógio que precisa encher antes de o NPC usar isto (`clock: { sections, round }`). */
export function ClockField({ it, onChange }) {
  const c = moveClock(it);
  const sizes = c && !CLOCK_SIZES.includes(c.sections) ? [...CLOCK_SIZES, c.sections].sort((a, b) => a - b) : CLOCK_SIZES;
  return (
    <Field label="Relógio para ativar" hint={c ? "No combate, só dá para usar com o relógio cheio. Usar esvazia o relógio." : undefined}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Segmented label="Seções do relógio" value={c?.sections || 0} onChange={(sections) => onChange({ clock: sections ? { sections, round: c ? c.round : 1 } : null })} options={[[0, "Sem relógio"], ...sizes.map((n) => [n, String(n), `${n} seções`])]} />
        {c && (
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            Enche por rodada
            <Segmented label="Seções que enchem por rodada" value={c.round} onChange={(round) => onChange({ clock: { sections: c.sections, round } })} options={[[0, "À mão"], [1, "+1"], [2, "+2"], [3, "+3"]]} />
          </span>
        )}
      </div>
    </Field>
  );
}

/** Botão de criar, com uma linha dizendo o que ele faz. */
export function MakeButton({ icon: Icon, title, hint, onClick }) {
  return (
    <button type="button" onClick={onClick} className={cn("flex min-h-14 flex-1 basis-56 items-center gap-3 rounded-xl border border-dashed px-3 py-2 text-left transition-[background-color,border-color,transform] duration-150 hover:border-primary/60 hover:bg-accent active:scale-[0.99]", focus)}>
      <Icon className="size-5 shrink-0 text-primary" />
      <span className="flex flex-col leading-tight">
        <span className="text-sm font-semibold">{title}</span>
        <span className="text-xs text-muted-foreground">{hint}</span>
      </span>
    </button>
  );
}

/** Frases prontas para começar um texto. */
export const Ideas = ({ list, onPick }) => (
  <div className="flex flex-wrap gap-1">
    {list.map((x) => <button key={x} type="button" onClick={() => onPick(x)} className={cn("min-h-8 rounded-full border border-dashed px-2.5 text-left text-xs text-muted-foreground transition-transform hover:border-solid hover:bg-accent hover:text-foreground active:scale-95", focus)}>{x.replace(/\.$/, "")}</button>)}
  </div>
);
