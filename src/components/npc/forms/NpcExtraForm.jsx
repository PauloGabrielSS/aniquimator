import React from "react";
import { cn } from "@/lib/utils";
import { NPC_STATUS, npcDefenses } from "../../../libs/combat";
import { baseArmors, baseShields } from "../../../libs/equip";
import { CONDITION_ICON } from "../../player/playerSheet/CharacterOverview";
import { Field, Stepper, SubCard } from "./NpcBasicsForm";
import GearPicker from "../pickers/GearPicker";
import { CostChip, useNpcSkillData } from "../NpcSkillMeter";
import AccessoryField from "../pickers/AccessoryField";
import { Input } from "@/components/ui/input";
import { ArrowRight, ShieldCheck, TriangleAlert } from "lucide-react";
import { motion } from "motion/react";
import { calcHP, calcInit, calcMP, calcMagic, calcUsedSkillsFromEquip, calcUsedSkillsFromExtraDefs, FREE_STATUS, paidStatusImmunities } from "../../../libs/npcs";

const COND_ATTRS = { slow: "DES", dazed: "AST", weak: "VIG", shaken: "VON", enraged: "DES · AST", poisoned: "VIG · VON" };

const DEFENSES = [[0, 0], [1, 2], [2, 1], [3, 3], [2, 4], [4, 2]];

/** Bestas não podem ter o poder de usar equipamento (Livro Básico, p. 304). */
export const BeastNote = () => (
  <p className="m-0 flex items-start gap-2 rounded-lg border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-xs">
    <TriangleAlert className="mt-px size-4 shrink-0 text-amber-700 dark:text-amber-300" />
    <span><b>Pelas regras, bestas não usam equipamento</b> (p. 304). Prefira ataques próprios e os bônus de defesa, ou siga assim se a mesa preferir.</span>
  </p>
);

/** Defesas, equipamento, bônus e imunidades a condições do NPC. */
export default function NpcExtraForm({ npc, setNpc }) {
  const extra = npc.extra || {};
  const setExtra = (patch) => setNpc((p) => ({ ...p, extra: { ...p.extra, ...patch } }));
  const fixed = !!(extra.defOverride || extra.mDefOverride);
  const bothFixed = !!(extra.defOverride && extra.mDefOverride);
  const free = FREE_STATUS[npc.species] || [];
  const paid = paidStatusImmunities(npc).length;
  const immCost = Math.ceil(paid / 2);
  const gear = (key, label, list) => (
    <Field label={label}>
      <GearPicker kind={key} list={list} value={npc[key]} disabled={bothFixed} onChange={(item) => setNpc((p) => ({ ...p, [key]: item, extra: p.extra || {} }))} />
    </Field>
  );
  // Prévia: o número agora e o que ele vira com o bônus ligado.
  const after = (patch) => ({ ...npc, extra: { ...extra, ...patch } });
  const num = (f, n) => {
    try {
      return f(n);
    } catch {
      return 0;
    }
  };
  const skill = useNpcSkillData(npc);
  const left = skill.avail - skill.used;
  const defCost = num(calcUsedSkillsFromExtraDefs, npc);
  const equipCost = num(calcUsedSkillsFromEquip, npc);
  const total = npcDefenses(npc);
  const bonuses = [
    { key: "init", label: "+4 em Iniciativa", stat: "Iniciativa", calc: calcInit, cost: 1 },
    { key: "precision", label: "+3 em testes de precisão", stat: "Precisão dos ataques", plain: "+3 em todos os ataques", cost: 1 },
    { key: "magic", label: "+3 em testes de magia", stat: "Magia", calc: calcMagic, cost: 1 },
  ];
  return (
    <div className="tw grid gap-3 lg:grid-cols-2">
      <SubCard title="Defesas" className="flex flex-col" action={<span className="text-xs tabular-nums text-muted-foreground">DEF <b className="text-foreground">{total.def}</b> · DEF M. <b className="text-foreground">{total.mdef}</b></span>}>
        <div className="flex flex-1 flex-col gap-3">
          <div role="radiogroup" aria-label="Bônus de defesa" className="grid flex-1 auto-rows-fr grid-cols-2 gap-1.5 sm:grid-cols-3">
            {DEFENSES.map(([d, m]) => {
              const on = (Number(extra.def) || 0) === d && (Number(extra.mDef) || 0) === m;
              return (
                <button key={`${d}${m}`} type="button" role="radio" aria-checked={on} disabled={fixed} onClick={() => setExtra({ def: d, mDef: m })} className={cn("flex min-h-14 flex-col items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-semibold tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50", on ? "border-primary bg-primary/10" : "text-muted-foreground hover:bg-muted")}>
                  {d || m ? `DEF +${d} · DEF M +${m}` : "Sem bônus"}
                  {d || m ? <CostChip cost={(d + m) / 3} on={on} extra={(d + m) / 3 - defCost} left={left} /> : null}
                </button>
              );
            })}
          </div>
          {fixed && <p className="m-0 text-xs text-muted-foreground">{bothFixed ? "As defesas estão fixadas em Básico, então bônus e equipamento não contam." : `A ${extra.defOverride ? "DEF" : "DEF M."} está fixada em Básico: nela, bônus e equipamento não contam.`}</p>}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {gear("armor", "Armadura", baseArmors)}
            {gear("shield", "Escudo", baseShields)}
            <Field label="Acessório" className="sm:col-span-2">
              <AccessoryField value={npc.accessory} onChange={(accessory) => setNpc((p) => ({ ...p, accessory }))} />
            </Field>
          </div>
          <p className="m-0 flex items-center gap-1.5 text-[0.6875rem] text-muted-foreground">
            {/humanoid/i.test(npc.species || "") ? "Humanoides usam equipamento sem gastar pontos." : <><CostChip cost={1} on={equipCost > 0} left={left} /> uma vez só por usar equipamento (armadura, escudo, acessório e armas).</>}
          </p>
          {npc.species === "Beast" && equipCost > 0 && <BeastNote />}
        </div>
      </SubCard>
      <SubCard title="Bônus">
        <div className="flex flex-col gap-1.5">
          {bonuses.map((b) => {
            const on = !!extra[b.key];
            const now = b.calc && num(b.calc, after({ [b.key]: false }));
            const next = b.calc && num(b.calc, after({ [b.key]: true }));
            return (
              <button key={b.key} type="button" aria-pressed={on} onClick={() => setExtra({ [b.key]: !on })} className={cn("flex min-h-11 items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-left text-sm transition-[background-color,border-color,transform] duration-150 active:scale-[0.98]", on ? "border-primary/60 bg-primary/10" : "bg-background hover:bg-accent")}>
                <span aria-hidden="true" className={cn("flex h-[1.125rem] w-8 shrink-0 items-center rounded-full p-0.5 transition-colors", on ? "bg-primary" : "bg-input")}><span className={cn("size-3.5 rounded-full bg-background transition-transform", on && "translate-x-3.5")} /></span>
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="font-medium">{b.label}</span>
                  <span className="text-[0.6875rem] text-muted-foreground">{b.stat}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-xs font-semibold tabular-nums">
                  {b.calc ? (
                    <>
                      <span className={cn(on && "text-muted-foreground line-through decoration-1")}>{now}</span>
                      <ArrowRight className="size-3 text-muted-foreground" />
                      <span className={cn(on ? "text-primary" : "text-muted-foreground")}>{next}</span>
                    </>
                  ) : (
                    <span className={cn(on ? "text-primary" : "text-muted-foreground")}>{b.plain}</span>
                  )}
                </span>
                <CostChip cost={b.cost} on={on} left={left} />
              </button>
            );
          })}
          <button type="button" aria-pressed={!!extra.opposed} onClick={() => setExtra({ opposed: !extra.opposed })} className={cn("flex min-h-11 items-center gap-2.5 rounded-lg border px-2.5 py-1.5 text-left text-sm outline-none transition-[background-color,border-color,transform] duration-150 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-ring/50", extra.opposed ? "border-primary/60 bg-primary/10" : "bg-background hover:bg-accent")}>
            <span aria-hidden="true" className={cn("flex h-[1.125rem] w-8 shrink-0 items-center rounded-full p-0.5 transition-colors", extra.opposed ? "bg-primary" : "bg-input")}><span className={cn("size-3.5 rounded-full bg-background transition-transform", extra.opposed && "translate-x-3.5")} /></span>
            <span className="flex min-w-0 flex-1 flex-col leading-tight">
              <span className="font-medium">+3 em testes opostos</span>
              <span className="text-[0.6875rem] text-muted-foreground">Numa situação que você escolhe</span>
            </span>
            <CostChip cost={1} on={!!extra.opposed} left={left} />
          </button>
          {extra.opposed && <Input value={extra.opposedWhen || ""} maxLength={80} onChange={(e) => setExtra({ opposedWhen: e.target.value })} placeholder="Quando? Ex.: para perseguir ou se esconder" aria-label="Situação dos testes opostos" className="h-9" />}
          <div className="mt-1.5 grid gap-2.5 sm:grid-cols-3">
            {[
              ["hp", "PV extras", 10, calcHP, "PV", (v) => v / 10],
              ["mp", "PM extras", 10, calcMP, "PM", (v) => v / 20],
              ["extrainit", "Iniciativa extra", 1, calcInit, "Inic", () => null],
            ].map(([k, label, step, f, short, cost]) => (
              <Field key={k} label={label} hint={<span className="tabular-nums">{short} {num(f, npc)}{Number(extra[k]) ? ` · ${num(f, after({ [k]: "0" }))} sem isto` : ""}</span>} aside={Number(extra[k]) && cost(Number(extra[k])) ? <CostChip cost={cost(Number(extra[k]))} on /> : k === "hp" ? "10 = 1 pt" : k === "mp" ? "20 = 1 pt" : "grátis"}>
                <Stepper label={label} step={step} value={Number(extra[k]) || 0} onChange={(v) => setExtra({ [k]: String(v) })} />
              </Field>
            ))}
          </div>
        </div>
      </SubCard>
      <SubCard title="Imunidade a condições" className="lg:col-span-2" action={immCost ? <CostChip cost={immCost} on /> : null}>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {NPC_STATUS.map(([key, name]) => {
            const k = key.toLowerCase();
            const on = !!npc.immunities?.[k];
            const Icon = CONDITION_ICON[k];
            return (
              <button key={k} type="button" aria-pressed={on} onClick={() => setNpc((p) => ({ ...p, immunities: { ...p.immunities, [k]: !p.immunities?.[k] } }))} className={cn("relative flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-[color,background-color,border-color,scale] active:scale-[0.97]", on ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
                <motion.span animate={on ? { scale: [1, 1.2, 1] } : { scale: 1 }} transition={{ duration: 0.24 }} className="flex">
                  {on ? <ShieldCheck className="size-4" /> : <Icon className="size-4 shrink-0" />}
                </motion.span>
                <span className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="break-words font-medium">{name}</span>
                  <span className={cn("text-[0.625rem] font-semibold tracking-wide", on ? "text-emerald-600/80 dark:text-emerald-300/80" : "text-muted-foreground/70")}>{COND_ATTRS[k]}</span>
                </span>
                {free.includes(k) && <span className="text-[0.625rem] font-semibold text-emerald-700 dark:text-emerald-300">grátis</span>}
                {on && <span className="text-[0.625rem] font-semibold uppercase">Imune</span>}
              </button>
            );
          })}
        </div>
        <p className="m-0 mt-2 text-[0.6875rem] text-muted-foreground">1 ponto dá duas imunidades.{paid % 2 ? <b className="text-foreground"> A próxima sai sem custo.</b> : ""}</p>
      </SubCard>
    </div>
  );
}
