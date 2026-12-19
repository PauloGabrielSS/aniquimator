import React, { useState } from "react";
import { Dices, Minus, Orbit, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LiquidButton } from "@/components/ui/liquid-button";
import { SectionCard } from "../informations/EditPlayerBasics";
import SpendToggle from "../../shell/SpendToggle";
import { currentDice } from "../../../libs/playerEquipment";
import { clampCounter, skillLevel } from "../../../libs/classResources";
import CastFlash from "../spells/CastFlash";
import StarMap from "./StarMap";
import AllyPicker, { applyToTargets, useGroupAllies } from "./AllyPicker";
import { cn } from "@/lib/utils";

const CHARGES = {
  chargeSolar: { name: "Solar", many: "solares", color: "#f79010" },
  chargeStellar: { name: "Estelar", many: "estelares", color: "#5b8def" },
  chargeMeteor: { name: "Meteórica", many: "meteóricas", color: "#c2553a" },
  chargeCelestial: { name: "Celeste", many: "celestes", color: "#2ba6a0" },
};
// Cada constelação gera um tipo de carga e consome outro. Codex Extra, p. 41.
const STARS = [
  { skill: "Boitata Constellation", name: "Boitatá", mp: 5, gives: "chargeSolar", eats: "chargeCelestial", roll: true, text: (np) => `Teste de AST + VON contra a DEF M de um inimigo: se atingir, ${np * 10} de dano de fogo.`, extra: "Uma criatura fica Resistente a fogo até o fim da cena.", effect: (np, c) => c && { text: "Resistente a fogo.", duration: "Cena" } },
  { skill: "Boto Constellation", name: "Boto", mp: 5, gives: "chargeStellar", eats: "chargeSolar", text: () => "Até o fim da cena, um aliado pode trocar um atributo de cada teste por AST ou VON.", extra: "O alvo também recebe +1 no teste.", effect: (np, c) => ({ text: `Pode trocar um atributo de um teste por AST ou VON.${c ? " +1 no teste." : ""}`, duration: "Cena" }) },
  { skill: "Golden Dog Constellation", name: "Cão Dourado", mp: 10, gives: "chargeMeteor", eats: "chargeStellar", text: (np) => `Até o seu próximo turno, um inimigo sofre +${np} de todo dano de luz.`, extra: "Esse dano de luz ignora Imunidades e Resistências." },
  { skill: "Saci Constellation", name: "Saci", mp: 10, gives: "chargeCelestial", eats: "chargeMeteor", text: () => "No próximo turno, um aliado faz Equipamento, Guarda, Estudo ou Objetivo sem usar uma ação.", extra: "Ele também pode fazer um ataque livre, com RA 0 no dano.", effect: (np, c) => ({ text: `No próximo turno: Equipamento, Guarda, Estudo ou Objetivo sem usar ação.${c ? " E um ataque livre com RA 0 no dano." : ""}`, duration: "Próximo turno" }) },
];
const die = (n) => Math.floor(Math.random() * n) + 1;

/** Constelações do Astrólogo: usar, gerar e consumir cargas. */
export default function PlayerConstellations({ player, setPlayer, isEditMode }) {
  const allies = useGroupAllies(player.id);
  const [useMp, setUseMp] = useState(true);
  const [eat, setEat] = useState({});
  const [ids, setIds] = useState([]);
  const [last, setLast] = useState(null);
  const known = STARS.map((s) => ({ ...s, np: skillLevel(player, "Astrologer", s.skill) })).filter((s) => s.np > 0);
  if (!known.length) return null;
  const can = isEditMode && !!setPlayer;
  const mp = player.stats?.mp?.current ?? 0;
  const charge = (k) => Number(player.counters?.[k]) || 0;
  const setCharges = (fn) => setPlayer((p) => ({ ...p, counters: { ...(p.counters || {}), ...fn((k) => Number(p.counters?.[k]) || 0) } }));

  const cast = (s) => {
    const spent = !!eat[s.skill] && charge(s.eats) > 0;
    setPlayer((p) => {
      const c = { ...(p.counters || {}) };
      if (spent) c[s.eats] = clampCounter((Number(c[s.eats]) || 0) - 1, null);
      c[s.gives] = clampCounter((Number(c[s.gives]) || 0) + s.np, null);
      return { ...p, counters: c, stats: useMp ? { ...p.stats, mp: { ...p.stats.mp, current: Math.max(0, p.stats.mp.current - s.mp) } } : p.stats };
    });
    let roll = null;
    if (s.roll) {
      const d = currentDice(player);
      const a = die(d.insight);
      const b = die(d.will);
      roll = { text: `AST ${a} + VON ${b}`, total: a + b, crit: a === b && a >= 6, fail: a === 1 && b === 1 };
    }
    setLast({ id: crypto.randomUUID(), skill: s.skill, name: s.name, text: s.text(s.np), extra: spent ? s.extra : "", roll, gained: `+${s.np} carga${s.np > 1 ? "s" : ""} ${s.np > 1 ? CHARGES[s.gives].many : CHARGES[s.gives].name.toLowerCase()}` });
    const fx = s.effect?.(s.np, spent);
    if (fx && ids.length) applyToTargets({ allies, ids, setPlayer, kind: "skill", effect: { title: `Constelação do ${s.name}`, ...fx, fromName: player.name } });
    setEat((e) => ({ ...e, [s.skill]: false }));
  };

  return (
    <div className="tw mt-3">
      <SectionCard icon={Orbit} title="Constelações" subtitle="As cargas duram até o fim da cena" action={can && <SpendToggle checked={useMp} onChange={setUseMp} have={mp} />}>
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {Object.entries(CHARGES).map(([k, c]) => (
              <div key={k} className="flex flex-col items-center gap-1 rounded-xl border p-2" style={{ borderColor: c.color + "80", background: c.color + "14" }}>
                <span className="text-xs font-semibold">{c.name}</span>
                <span className="flex items-center gap-1">
                  {can && <Button variant="ghost" size="icon-sm" aria-label={`Tirar carga ${c.name}`} onClick={() => setCharges((g) => ({ [k]: Math.max(0, g(k) - 1) }))}><Minus /></Button>}
                  <span key={charge(k)} className="aq-pop min-w-6 text-center text-lg font-black tabular-nums">{charge(k)}</span>
                  {can && <Button variant="ghost" size="icon-sm" aria-label={`Somar carga ${c.name}`} onClick={() => setCharges((g) => ({ [k]: g(k) + 1 }))}><Plus /></Button>}
                </span>
              </div>
            ))}
          </div>
          {can && <AllyPicker allies={allies} selected={ids} onChange={setIds} label="Aplicar em" max={1} self={{ img: player.info?.imgurl }} />}
          {last && (
            <div className="rounded-xl border-2 border-primary/50 bg-primary/10 p-3 text-sm" role="status">
              <p className="font-semibold">Constelação do {last.name} · {last.gained}</p>
              {last.roll && <p className="flex items-center gap-1.5"><Dices className="size-4" /> {last.roll.text} = <b className="text-lg">{last.roll.total}</b>{last.roll.crit && " · sucesso crítico"}{last.roll.fail && " · falha crítica"}</p>}
              <p>{last.text} {last.extra}</p>
            </div>
          )}
          {known.map((s) => {
            const has = charge(s.eats) > 0;
            return (
              <div key={s.skill} className="relative isolate flex flex-wrap items-start gap-3 rounded-xl border p-3">
                {last?.skill === s.skill && <CastFlash key={last.id} kind="arcane" color={CHARGES[s.gives].color} strong={last.roll?.crit} />}
                <StarMap skill={s.skill} color={CHARGES[s.gives].color} lit={last?.skill === s.skill} className="h-24 w-full shrink-0 sm:h-20 sm:w-28" />
                <div className="min-w-56 flex-1 text-sm">
                  <p className="font-semibold">Constelação do {s.name} <span className="text-xs font-normal text-muted-foreground">NP {s.np} · {s.mp} PM · gera {s.np} {CHARGES[s.gives].name.toLowerCase()}</span></p>
                  <p>{s.text(s.np)}</p>
                  <label className={cn("mt-1 flex items-start gap-2 text-xs", !has && "text-muted-foreground")}>
                    <input type="checkbox" className="mt-0.5" disabled={!can || !has} checked={!!eat[s.skill] && has} onChange={(e) => setEat((x) => ({ ...x, [s.skill]: e.target.checked }))} />
                    <span>Consumir 1 carga {CHARGES[s.eats].name.toLowerCase()}: {s.extra}</span>
                  </label>
                </div>
                {can && <LiquidButton size="sm" aria-label={`Usar ${s.name}`} disabled={useMp && mp < s.mp} onClick={() => cast(s)}>Usar</LiquidButton>}
              </div>
            );
          })}
          {can && (
            <Button variant="ghost" size="sm" className="self-start" onClick={() => { setCharges(() => Object.fromEntries(Object.keys(CHARGES).map((k) => [k, 0]))); setLast(null); }}>
              <RotateCcw /> Fim da cena (zerar cargas)
            </Button>
          )}
        </div>
      </SectionCard>
    </div>
  );
}
