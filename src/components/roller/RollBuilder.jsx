import React, { useMemo, useState } from "react";
import { BookmarkPlus, Dices, EyeOff, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LiquidButton } from "@/components/ui/liquid-button";
import { cn } from "@/lib/utils";
import { diceList } from "../../libs/rolls";
import { derivePlayer } from "../../libs/playerDerived";
import { Labeled } from "../player/playerSheet/PlayerMagicForms";
import { Stepper } from "../npc/forms/NpcBasicsForm";
import { Toggle } from "../player/equipment/GearEditor";
import { selectCls } from "../gm/MaterialGenerator";
import { diceOf } from "../../libs/charLook";

const DICE = [4, 6, 8, 10, 12, 20];
const SHAPE = {
  4: "50,6 96,90 4,90",
  6: "12,12 88,12 88,88 12,88",
  8: "50,3 95,50 50,97 5,50",
  10: "50,3 96,40 80,92 20,92 4,40",
  12: "50,3 90,22 97,62 72,95 28,95 3,62 10,22",
  20: "50,3 92,26 92,74 50,97 8,74 8,26",
};
const MAX = 20;

/** Dado desenhado: a forma muda com o número de lados. */
export function Die({ size, value, className, tone, skin }) {
  // skin: estilo dos dados do personagem (libs/charLook.js); crítico e falha continuam com as cores de sempre.
  const dice = !tone || tone === "high" ? diceOf(skin) : null;
  const fillOf = (p) => `color-mix(in oklab, ${dice.color} ${p}%, transparent)`;
  const skinStyle = dice
    ? dice.look === "outline"
      ? { fill: "transparent", stroke: dice.color }
      : dice.look === "gem"
        ? { fill: `url(#gem-${dice.color.slice(1)})`, stroke: dice.color }
        : { fill: fillOf(tone === "high" ? 45 : 28), stroke: dice.color }
    : undefined;
  return (
    <span className={cn("relative grid size-12 shrink-0 place-items-center", className)}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full" aria-hidden="true">
        {dice?.look === "gem" && (
          <defs>
            <linearGradient id={`gem-${dice.color.slice(1)}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
              <stop offset="0.45" stopColor={dice.color} stopOpacity="0.55" />
              <stop offset="1" stopColor={dice.color} stopOpacity="0.95" />
            </linearGradient>
          </defs>
        )}
        <polygon
          points={SHAPE[size] || SHAPE[20]}
          strokeLinejoin="round"
          strokeWidth={dice?.look === "outline" ? 8 : 6}
          style={skinStyle}
          className={cn(!dice && (tone === "crit" ? "fill-emerald-500/20 stroke-emerald-500" : tone === "fumble" ? "fill-rose-500/20 stroke-rose-500" : tone === "high" ? "fill-primary/20 stroke-primary" : "fill-primary/5 stroke-primary/45"))}
        />
      </svg>
      <span className={cn("relative font-bold leading-none tabular-nums", size === 4 && "translate-y-[15%]")}>{value}</span>
    </span>
  );
}

const EMPTY = { dice: [], modifier: 0, label: "", dl: 0 };

/** Monta a rolagem: dados soltos ou atributos de um personagem seu. */
export default function RollBuilder({ characters = [], charId, onChar, onRoll, onSave, prepared = [], onDelete, secret, onSecret }) {
  const [r, setR] = useState(EMPTY);
  const pc = characters.find((c) => c.id === charId);
  const attrs = useMemo(() => {
    if (!pc) return null;
    try {
      return derivePlayer(pc).attrs;
    } catch {
      return null;
    }
  }, [pc]);
  const add = (size, attr) => setR((s) => (s.dice.length >= MAX ? s : { ...s, dice: [...s.dice, { size, attr: attr || null }] }));
  const remove = (i) => setR((s) => ({ ...s, dice: s.dice.filter((_, k) => k !== i) }));
  const ready = r.dice.length > 0;
  const build = (x) => ({ dice: x.dice.map((d) => `d${d.size}`), attrs: x.dice.map((d) => d.attr), modifier: Number(x.modifier) || 0, label: x.label.trim(), dl: Number(x.dl) || 0 });
  const roll = (e) => {
    e?.preventDefault();
    if (ready) onRoll(build(r));
  };
  return (
    <form onSubmit={roll} className="space-y-4">
      {characters.length > 0 && (
        <Labeled label="Rolar com a ficha">
          <select aria-label="Personagem" className={cn(selectCls, "w-full")} value={pc ? charId : ""} onChange={(e) => onChar(e.target.value)}>
            <option value="">Sem personagem</option>
            {characters.map((c) => <option key={c.id} value={c.id}>{c.name || "Sem nome"}</option>)}
          </select>
          {attrs && (
            <div className="grid grid-cols-4 gap-1.5">
              {["DES", "AST", "VIG", "VON"].map((k) => (
                <button key={k} type="button" onClick={() => add(attrs[k].current, k)} aria-label={`Juntar ${k}, d${attrs[k].current}`} className="rounded-xl border bg-background/60 py-1.5 text-center outline-none transition-colors hover:border-primary hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="block text-[0.6875rem] font-semibold text-muted-foreground">{k}</span>
                  <span className="block text-lg font-bold leading-tight">d{attrs[k].current}</span>
                </button>
              ))}
            </div>
          )}
        </Labeled>
      )}
      <Labeled label="Dados" hint="toque para juntar">
        <div className="grid grid-cols-6 gap-1.5">
          {DICE.map((n) => (
            <button key={n} type="button" onClick={() => add(n)} aria-label={`Juntar d${n}`} className="grid place-items-center rounded-xl border bg-background/60 py-1.5 text-sm outline-none transition-[border-color,background-color,transform] hover:border-primary hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring active:scale-95">
              <Die size={n} value={n} className="size-10" />
            </button>
          ))}
        </div>
      </Labeled>
      <div className={cn("flex min-h-[4.25rem] flex-wrap items-center gap-1.5 rounded-xl border border-dashed p-2", ready && "border-solid bg-primary/5")} role="group" aria-label="Sua rolagem">
        {!ready && <p className="m-0 w-full text-center text-sm text-muted-foreground">Junte dois dados para um teste, ou quantos quiser.</p>}
        {r.dice.map((d, i) => (
          <button key={i} type="button" onClick={() => remove(i)} title="Tirar este dado" aria-label={`Tirar d${d.size}${d.attr ? ` de ${d.attr}` : ""}`} className="group relative rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <Die size={d.size} value={`d${d.size}`} className="text-xs" />
            {d.attr && <span className="block text-center text-[0.625rem] font-semibold text-muted-foreground">{d.attr}</span>}
          </button>
        ))}
        {ready && <Button type="button" size="icon-sm" variant="ghost" className="ml-auto" aria-label="Limpar a rolagem" onClick={() => setR(EMPTY)}><X /></Button>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Labeled label="Modificador"><Stepper value={r.modifier} min={-50} max={50} label="Modificador" onChange={(v) => setR((s) => ({ ...s, modifier: v }))} /></Labeled>
        <Labeled label="ND" hint="0 = sem"><Stepper value={r.dl} min={0} max={50} label="Dificuldade" onChange={(v) => setR((s) => ({ ...s, dl: v }))} /></Labeled>
      </div>
      <Input value={r.label} maxLength={120} onChange={(e) => setR((s) => ({ ...s, label: e.target.value }))} placeholder="Para que é? Ex.: escalar o muro" aria-label="Descrição da rolagem" />
      <Toggle checked={secret} onChange={onSecret} label={<span className="inline-flex items-center gap-1.5"><EyeOff className="size-3.5" /> Rolagem secreta</span>} hint="Só você vê, neste aparelho" />
      <div className="flex gap-2">
        <LiquidButton type="submit" disabled={!ready} className="h-11 flex-1 text-base"><Dices className="size-5" /> Rolar{ready && r.dice.length <= 3 ? ` ${diceList(r.dice.map((d) => `d${d.size}`), Number(r.modifier) || 0)}` : ""}</LiquidButton>
        <Button type="button" variant="outline" className="h-11" disabled={!ready} onClick={() => onSave(build(r))} title="Guardar para usar de novo"><BookmarkPlus /> Guardar</Button>
      </div>
      {prepared.length > 0 && (
        <Labeled label="Guardadas" hint="toque para rolar">
          <ul className="m-0 space-y-1.5">
            {prepared.map((p) => (
              <li key={p.id} className="flex items-center gap-1 rounded-xl border bg-background/60 pr-1">
                <button type="button" onClick={() => onRoll({ dice: p.dice, attrs: p.attrs || [], modifier: p.modifier || 0, label: p.label || "", dl: p.dl || 0 })} className="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-3 py-2 text-left text-sm outline-none hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring">
                  <Dices className="size-4 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 break-words font-medium">{p.label || "Rolagem"}</span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{diceList(p.dice, p.modifier)}{p.dl ? ` · ND ${p.dl}` : ""}</span>
                </button>
                <Button type="button" size="icon-sm" variant="ghost" aria-label={`Excluir ${p.label || "rolagem guardada"}`} onClick={() => onDelete(p.id)}><Trash2 /></Button>
              </li>
            ))}
          </ul>
        </Labeled>
      )}
    </form>
  );
}
