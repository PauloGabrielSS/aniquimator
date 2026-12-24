import React from "react";
import { cn } from "@/lib/utils";
import { NPC_STATUS } from "../../../libs/combat";
import { baseArmors, baseShields } from "../../../libs/equip";
import { Toggle } from "../../player/equipment/GearEditor";
import { CONDITION_ICON } from "../../player/playerSheet/CharacterOverview";
import { Field, NativeSelect, Stepper, SubCard } from "./NpcBasicsForm";

const DEFENSES = [[0, 0], [1, 2], [2, 1], [3, 3], [2, 4], [4, 2]];
const FREE = { Construct: ["poisoned"], Elemental: ["poisoned"], Undead: ["poisoned"], Plant: ["dazed", "shaken", "enraged"] };

/** O que a armadura ou o escudo muda no NPC, em poucas palavras ("DEF +2 · DEF M +1"). */
function gearBonus(item) {
  if (!item) return "";
  const parts = [];
  if (Number(item.def) > 0) parts.push(`DEF ${item.def} fixa (no lugar do dado de DES)`);
  if (Number(item.defbonus)) parts.push(`DEF +${item.defbonus}`);
  if (Number(item.mdefbonus)) parts.push(`DEF M +${item.mdefbonus}`);
  if (Number(item.init)) parts.push(`Iniciativa ${item.init > 0 ? "+" : ""}${item.init}`);
  return parts.join(" · ");
}

/** Defesas, equipamento, bônus e imunidades a condições do NPC. */
export default function NpcExtraForm({ npc, setNpc }) {
  const extra = npc.extra || {};
  const setExtra = (patch) => setNpc((p) => ({ ...p, extra: { ...p.extra, ...patch } }));
  const fixed = !!(extra.defOverride || extra.mDefOverride);
  const free = FREE[npc.species] || [];
  const picked = NPC_STATUS.filter(([k]) => npc.immunities?.[k.toLowerCase()]).length;
  const allowed = (Number(extra.statusImmunity) || 0) * 2 + free.length;
  const gear = (key, label, list) => (
    <Field label={label}>
      <NativeSelect disabled={fixed} value={npc[key]?.name || list[0].name} onChange={(name) => setNpc((p) => ({ ...p, [key]: list.find((x) => x.name === name), extra: p.extra || {} }))}>
        {npc[key]?.name && !list.some((x) => x.name === npc[key].name) && <option value={npc[key].name}>{npc[key].name}</option>}
        {list.map((x) => <option key={x.name} value={x.name}>{x.name}{x.martial ? " (marcial)" : ""}</option>)}
      </NativeSelect>
      {!fixed && gearBonus(npc[key]) && <p className="m-0 text-[0.6875rem] leading-tight text-muted-foreground">{gearBonus(npc[key])}</p>}
    </Field>
  );
  return (
    <div className="tw grid items-start gap-3 lg:grid-cols-2">
      <SubCard title="Defesas">
        <div className="flex flex-col gap-3">
          <div role="radiogroup" aria-label="Bônus de defesa" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {DEFENSES.map(([d, m]) => {
              const on = (Number(extra.def) || 0) === d && (Number(extra.mDef) || 0) === m;
              return (
                <button key={`${d}${m}`} type="button" role="radio" aria-checked={on} disabled={fixed} onClick={() => setExtra({ def: d, mDef: m })} className={cn("min-h-10 rounded-lg border px-2 text-xs font-semibold tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50", on ? "border-primary bg-primary/10" : "text-muted-foreground hover:bg-muted")}>
                  {d || m ? `DEF +${d} · DEF M +${m}` : "Sem bônus"}
                </button>
              );
            })}
          </div>
          {fixed && <p className="m-0 text-xs text-muted-foreground">As defesas estão fixadas em Básico, então bônus e equipamento não contam.</p>}
          <div className="grid gap-2.5 sm:grid-cols-2">
            {gear("armor", "Armadura", baseArmors)}
            {gear("shield", "Escudo", baseShields)}
          </div>
        </div>
      </SubCard>
      <SubCard title="Bônus">
        <div className="flex flex-col gap-2">
          <Toggle checked={extra.init} onChange={(init) => setExtra({ init })} label="+4 em Iniciativa" />
          <Toggle checked={extra.precision} onChange={(precision) => setExtra({ precision })} label="+3 em testes de precisão" />
          <Toggle checked={extra.magic} onChange={(magic) => setExtra({ magic })} label="+3 em testes de magia" />
          <div className="mt-1 grid gap-2.5 sm:grid-cols-3">
            <Field label="PV extras"><Stepper label="PV extras" step={10} value={Number(extra.hp) || 0} onChange={(v) => setExtra({ hp: String(v) })} /></Field>
            <Field label="PM extras"><Stepper label="PM extras" step={10} value={Number(extra.mp) || 0} onChange={(v) => setExtra({ mp: String(v) })} /></Field>
            <Field label="Iniciativa extra"><Stepper label="iniciativa extra" value={Number(extra.extrainit) || 0} onChange={(v) => setExtra({ extrainit: String(v) })} /></Field>
          </div>
        </div>
      </SubCard>
      <SubCard title="Imunidade a condições" className="lg:col-span-2" action={<span className={cn("text-xs font-semibold tabular-nums", picked > allowed ? "text-destructive" : "text-muted-foreground")}>{picked} de {allowed}</span>}>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {NPC_STATUS.map(([key, name]) => {
            const k = key.toLowerCase();
            const on = !!npc.immunities?.[k];
            const Icon = CONDITION_ICON[k];
            return (
              <button key={k} type="button" aria-pressed={on} onClick={() => setNpc((p) => ({ ...p, immunities: { ...p.immunities, [k]: !p.immunities?.[k] } }))} className={cn("flex min-h-10 items-center gap-2 rounded-lg border px-2.5 text-left text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/10" : "text-muted-foreground hover:bg-muted")}>
                <Icon className="size-4 shrink-0" /> <span className="min-w-0 flex-1">{name}</span>
                {free.includes(k) && <span className="text-[0.625rem] font-semibold text-emerald-700 dark:text-emerald-300">grátis</span>}
              </button>
            );
          })}
        </div>
        <Field label="Habilidade Imunidade a Condições" hint="Cada ponto de habilidade dá 2 imunidades, até 3 vezes." className="mt-3 max-w-60">
          <Stepper label="imunidade a condições" min={0} max={3} value={Number(extra.statusImmunity) || 0} onChange={(v) => setExtra({ statusImmunity: v })} />
        </Field>
      </SubCard>
    </div>
  );
}
