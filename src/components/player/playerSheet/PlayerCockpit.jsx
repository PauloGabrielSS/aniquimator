import React, { useState } from "react";
import { Car, LogIn, LogOut, Swords, TriangleAlert, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import { useTranslate } from "../../../translation/translate";
import { attrShort } from "../../../libs/playerEquipment";
import { availableFrames } from "../../../libs/pilotVehicleData";
import { damageType } from "../../../libs/damageTypes";
import { ModuleBadge, VehicleBadge } from "../spells/VehicleBadge";
import SpellPilotVehiclesModal from "../spells/SpellPilotVehiclesModal";
import { Md } from "../spells/TinkererParts";
import { useAttackRoll } from "./EquipmentPanel";

const CUSTOM = ["pilot_custom_armor", "pilot_custom_weapon", "pilot_custom_support"];
const PASSENGERS = { 1: "1 passageiro", 2: "2 passageiros", 3: "3 passageiros" };
const LEDS = ["#34d399", "#34d399", "#fbbf24", "#38bdf8", "#38bdf8", "#f87171", "#34d399", "#fbbf24"];
// Os bônus de maestria e de equipamento nunca entraram no ataque do veículo: só o módulo conta.
const NO_MODS = { mods: { precMelee: 0, precRanged: 0, dmgMelee: 0, dmgRanged: 0, meleeMastery: 0, rangedMastery: 0 } };
const signed = (n) => (n ? ` ${n < 0 ? "−" : "+"} ${Math.abs(n)}` : "");

/** Painel do veículo: as luzes acendem em sequência ao entrar e se apagam ao sair. */
function Dashboard({ on, children }) {
  return (
    <div className="aq-dash" data-on={on ? "" : undefined}>
      <span aria-hidden="true" className="aq-dash-grid" />
      <svg aria-hidden="true" viewBox="0 0 100 100" className="aq-dash-radar">
        <circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="30" /><circle cx="50" cy="50" r="14" />
        <path d="M50 4V96M4 50H96" />
        <path d="M50 50 50 4A46 46 0 0 1 90 27Z" className="aq-dash-sweep" />
      </svg>
      {children}
      <span aria-hidden="true" className="aq-dash-leds">{LEDS.map((c, i) => <i key={i} style={{ "--led": c, "--i": i }} />)}</span>
    </div>
  );
}

/** Veículo do Piloto na ficha de combate: entrar, sair, módulos equipados e ataques. */
export default function PlayerCockpit({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const [editing, setEditing] = useState(null);
  const attack = useAttackRoll(player, setPlayer, isEditMode, NO_MODS);
  const can = isEditMode && !!setPlayer;
  const spells = [];
  (player.classes || []).forEach((c, ci) => (c.spells || []).forEach((s, si) => s?.spellType === "pilot-vehicle" && s.showInPlayerSheet !== false && (s.vehicles || []).length && spells.push({ s, ci, si })));
  const vehicles = spells.flatMap(({ s, ci, si }) => s.vehicles.map((v, vi) => ({ v, vi, ci, si })));
  const active = vehicles.find((x) => x.v.enabled);
  const shown = can ? vehicles : vehicles.filter((x) => x.v.enabled);
  if (!shown.length) return null;

  const patchSpell = (ci, si, fn) => setPlayer((p) => ({ ...p, classes: p.classes.map((c, i) => (i === ci ? { ...c, spells: c.spells.map((s, j) => (j === si ? fn(s) : s)) } : c)) }));
  // Só um veículo por vez, mesmo que haja mais de uma lista.
  const drive = (target) =>
    setPlayer((p) => ({
      ...p,
      classes: p.classes.map((c, ci) => ({
        ...c,
        spells: (c.spells || []).map((s, si) => (s?.spellType === "pilot-vehicle" ? { ...s, vehicles: (s.vehicles || []).map((v, vi) => ({ ...v, enabled: !!target && target.ci === ci && target.si === si && target.vi === vi })) } : s)),
      })),
    }));
  const nameOf = (m) => (CUSTOM.includes(m.name) ? m.customName || t(m.name) : t(m.name));
  const textOf = (m) => (CUSTOM.includes(m.name) ? m.description : m.description ? t(m.description) : "") || "";
  const title = (v) => v.customName || t("pilot_vehicle");

  return (
    <div className="tw mt-3">
      <SectionCard
        icon={Car}
        title="Veículo pessoal"
        subtitle={active ? `Pilotando: ${title(active.v)}` : "Fora do veículo"}
        action={can && <Button size="sm" variant="ghost" onClick={() => setEditing((active || shown[0]))}><Wrench /> Módulos</Button>}
      >
        <div className="flex flex-col gap-3">
          {shown.map((x) => {
            const { v } = x;
            const on = !!v.enabled;
            const frame = availableFrames.find((f) => f.name === (v.frame || "pilot_frame_exoskeleton"));
            const modules = (v.modules || []).filter((m) => m.equipped);
            return (
              <article key={`${x.ci}-${x.si}-${x.vi}`} aria-label={title(v)} className="overflow-hidden rounded-2xl border bg-card">
                <Dashboard on={on}>
                  <VehicleBadge vehicle={v} />
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="m-0 text-[0.6875rem] font-semibold text-slate-300">{on ? "Sistemas ligados" : "Desligado"}</p>
                    <h4 className="m-0 break-words text-lg font-bold leading-tight text-white">{title(v)}</h4>
                    <p className="m-0 text-xs text-slate-300">{t(frame?.name || "pilot_frame_exoskeleton")} · {PASSENGERS[frame?.passengers] || "sem passageiros"}{frame?.distance > 1 ? ` · distância ×${frame.distance}` : ""}</p>
                  </div>
                  {can && (on ? (
                    <Button size="sm" variant="secondary" onClick={() => drive(null)}><LogOut /> Sair</Button>
                  ) : (
                    <Button data-ripple size="sm" onClick={() => drive(x)}><LogIn className="size-4" /> Entrar</Button>
                  ))}
                </Dashboard>
                {on && (
                  <ul className="m-0 divide-y p-0">
                    {!modules.length && <li className="list-none p-3 text-center text-sm text-muted-foreground">Nenhum módulo equipado.</li>}
                    {modules.map((m, i) => {
                      const type = String(m.damageType || "physical").toLowerCase();
                      const weapon = m.type === "pilot_module_weapon" && !m.isShield;
                      const def = (n, die) => (m.martial ? `${n || 0}` : `${die}${signed(Number(n) || 0)}`);
                      const facts = weapon
                        ? [`${attrShort(m.att1 || "might")} + ${attrShort(m.att2 || "dexterity")}${signed(Number(m.prec) || 0)}`, `RA + ${Number(m.damage) || 0} ${damageType(type)?.label.toLowerCase() || ""}`, m.cumbersome || m.equippedSlot === "both" ? "duas mãos" : m.equippedSlot === "off" ? "mão secundária" : "mão principal", m.range === "Ranged" ? "à distância" : "corpo a corpo"]
                        : m.type === "pilot_module_armor" ? [`DEF ${def(m.def, "DES")}`, `DEF M ${def(m.mdef, "AST")}`] : m.isShield ? [m.def && `DEF + ${m.def}`, m.mdef && `DEF M + ${m.mdef}`].filter(Boolean) : [];
                      return (
                        <li key={i} className="flex list-none flex-wrap items-start gap-x-3 gap-y-2 px-3 py-2.5">
                          <ModuleBadge module={m} />
                          <div className="min-w-40 flex-1">
                            <p className="m-0 flex flex-wrap items-center gap-x-1.5 text-sm font-semibold">{nameOf(m)}{m.cumbersome && <span className="inline-flex items-center gap-0.5 text-[0.6875rem] font-medium text-amber-700 dark:text-amber-300"><TriangleAlert className="size-3" /> Volumoso</span>}</p>
                            {facts.length > 0 && <p className="m-0 text-xs text-muted-foreground">{facts.join(" · ")}</p>}
                            {textOf(m).trim() && <Md className="mt-0.5 text-foreground/85">{textOf(m)}</Md>}
                          </div>
                          {weapon && can && (
                            <Button data-ripple size="sm" variant="outline" className="ml-auto" aria-label={`Atacar com ${nameOf(m)}`} onClick={() => attack.doRoll({ key: `v-${i}`, name: nameOf(m), melee: m.range !== "Ranged", att1: m.att1 || "might", att2: m.att2 || "dexterity", prec: Number(m.prec) || 0, damage: Number(m.damage) || 0, type, quality: textOf(m) })}>
                              <Swords /> Preparar
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </article>
            );
          })}
        </div>
      </SectionCard>
      {attack.dialog}
      {editing && (
        <SpellPilotVehiclesModal
          open
          onClose={() => setEditing(null)}
          pilot={player.classes[editing.ci].spells[editing.si]}
          onSave={(_index, next) => {
            patchSpell(editing.ci, editing.si, (s) => ({ ...s, vehicles: next.vehicles, showInPlayerSheet: next.showInPlayerSheet }));
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}
