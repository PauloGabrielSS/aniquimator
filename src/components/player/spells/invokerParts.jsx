import React, { useState } from "react";
import { Switch } from "@/components/ui/switch";
import SpendToggle from "../../shell/SpendToggle";
import { Activity, CloudLightning, Cloudy, Droplets, Feather, Flame, Hourglass, Info, Mountain, Skull, Snowflake, Sparkle, Sparkles, Sprout, ThermometerSnowflake, Tornado, Users, Wind, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../stats/types";
import { SPELL_TILE } from "../../../libs/spellIcons";
import ClassTile from "./ClassTile";
import DamageAura from "../equipment/DamageAura";
import CastFlash from "./CastFlash";
import { damageType } from "../../../libs/damageTypes";
import PrepIsland from "../playerSheet/PrepIsland";

// Invocador (Natural Fantasy, p. 155–157): 5 mananciais × 4 invocações.
export const WELLSPRINGS = {
  Air: { label: "Ar", icon: Wind, color: "#7cc7e8", dmg: "wind" },
  Earth: { label: "Terra", icon: Mountain, color: "#c08a3e", dmg: "earth" },
  Fire: { label: "Fogo", icon: Flame, color: "#f26b2a", dmg: "fire" },
  Lightning: { label: "Raio", icon: Zap, color: "#e6c200", dmg: "bolt" },
  Water: { label: "Água", icon: Droplets, color: "#3f8fd2", dmg: "ice", aura: "water" },
};
const auraOf = (k) => WELLSPRINGS[k].aura || WELLSPRINGS[k].dmg;
const WS_KEYS = Object.keys(WELLSPRINGS);

// type: blast (Explosão, NP 1), hex (Praga, NP 2), utility (NP 3)
export const INVOCATIONS = [
  { key: "invoker_aero_blast", ws: "Air", type: "blast", name: "Aero Explosão", fx: { dmg: 20, el: "wind" } },
  { key: "invoker_aero_hex", ws: "Air", type: "hex", name: "Aero Praga", fx: { hex: ["bolt", "fire"] } },
  { key: "invoker_breeze", ws: "Air", type: "utility", name: "Brisa", fx: { heal: 30 } },
  { key: "invoker_twister", ws: "Air", type: "utility", name: "Tornado", fx: { dmg: 10, el: "wind", status: "atordoado" } },
  { key: "invoker_geo_blast", ws: "Earth", type: "blast", name: "Geo Explosão", fx: { dmg: 20, el: "earth" } },
  { key: "invoker_geo_hex", ws: "Earth", type: "hex", name: "Geo Praga", fx: { hex: ["wind", "ice"] } },
  { key: "invoker_growth", ws: "Earth", type: "utility", name: "Germinar", fx: { heal: 30 } },
  { key: "invoker_quicksand", ws: "Earth", type: "utility", name: "Areia Movediça", fx: { dmg: 10, el: "earth", status: "lento" } },
  { key: "invoker_pyro_blast", ws: "Fire", type: "blast", name: "Pyro Explosão", fx: { dmg: 20, el: "fire" } },
  { key: "invoker_pyro_hex", ws: "Fire", type: "hex", name: "Pyro Praga", fx: { hex: ["earth", "ice"] } },
  { key: "invoker_burst", ws: "Fire", type: "utility", name: "Centelha", fx: { dmg: 10, el: "fire", status: "abalado" } },
  { key: "invoker_smoke", ws: "Fire", type: "utility", name: "Fumaça", fx: { mp: 20, status: "fraco" } },
  { key: "invoker_electro_blast", ws: "Lightning", type: "blast", name: "Electro Explosão", fx: { dmg: 20, el: "bolt" } },
  { key: "invoker_electro_hex", ws: "Lightning", type: "hex", name: "Electro Praga", fx: { hex: ["earth", "fire"] } },
  { key: "invoker_static", ws: "Lightning", type: "utility", name: "Estática", fx: { dmg: 10, el: "bolt", status: "lento" } },
  { key: "invoker_thunder", ws: "Lightning", type: "utility", name: "Trovão", fx: { mp: 20, status: "atordoado" } },
  { key: "invoker_hydro_blast", ws: "Water", type: "blast", name: "Hidro Explosão", fx: { dmg: 20, el: "ice" } },
  { key: "invoker_hydro_hex", ws: "Water", type: "hex", name: "Hidro Praga", fx: { hex: ["wind", "bolt"] } },
  { key: "invoker_chill", ws: "Water", type: "utility", name: "Calafrio", fx: { mp: 20, status: "abalado" } },
  { key: "invoker_frostbite", ws: "Water", type: "utility", name: "Congelamento", fx: { dmg: 10, el: "ice", status: "fraco" } },
];
// Ícone de cada utilitária; explosão usa o do manancial e praga, a caveira.
const OWN_ICON = {
  invoker_breeze: Feather, invoker_twister: Tornado, invoker_growth: Sprout, invoker_quicksand: Hourglass, invoker_burst: Sparkle,
  invoker_smoke: Cloudy, invoker_static: Activity, invoker_thunder: CloudLightning, invoker_chill: ThermometerSnowflake, invoker_frostbite: Snowflake,
};
/** Invocação saindo do manancial, na cor dele. */
export function InvocationBadge({ inv, className }) {
  const w = WELLSPRINGS[inv.ws];
  const Icon = inv.type === "hex" ? Skull : OWN_ICON[inv.key] || w.icon;
  return <ClassTile shape="spring" color={SPELL_TILE[w.dmg]} icon={<Icon />} className={className} />;
}

const TYPES = {
  blast: { label: "Explosão", np: 1, cls: "bg-red-500/12 text-red-700 dark:text-red-300" },
  hex: { label: "Praga", np: 2, cls: "bg-violet-500/12 text-violet-700 dark:text-violet-300" },
  utility: { label: "Utilitária", np: 3, cls: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" },
};

function skillLevel(player, name) {
  let lvl = 0;
  (player?.classes || []).forEach((c) => (c.skills || []).forEach((s) => s.skillName === name && (lvl = Math.max(lvl, Number(s.currentLvl) || 0))));
  return lvl;
}

function TypeChip({ k }) {
  const d = damageType(k);
  if (!d) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[0.6875rem] font-semibold [&_svg]:size-3" style={{ color: d.color, borderColor: d.color + "70", background: d.color + "14" }}>
      <TypeIcon type={k} /> {d.label}
    </span>
  );
}

/** Texto do efeito com os bônus de nível (20º/40º) e de Expandir Manancial. */
function Effect({ inv, level, expand }) {
  const f = inv.fx;
  const lvDmg = level >= 40 ? 10 : level >= 20 ? 5 : 0;
  const lvPts = level >= 40 ? 20 : level >= 20 ? 10 : 0;
  if (f.hex) {
    return (
      <span className="flex flex-wrap items-center gap-1">
        Até o início do seu próximo turno, o alvo sofre <b>+{5 + (expand || 0)}</b> de dano de <TypeChip k={f.hex[0]} /> e <TypeChip k={f.hex[1]} />.
      </span>
    );
  }
  if (f.heal) return <span>O alvo recupera <b>{f.heal + lvPts} PV</b>.</span>;
  if (f.mp) return <span>O alvo perde <b>{f.mp + lvPts} PM</b> e fica <b>{f.status}</b>.</span>;
  const dmg = f.dmg + lvDmg + (inv.type === "blast" ? expand || 0 : 0);
  return (
    <span className="flex flex-wrap items-center gap-1">
      Causa <b>{dmg}</b> de dano de <TypeChip k={f.el} />{f.status ? <> e o alvo fica <b>{f.status}</b></> : null}.
    </span>
  );
}

/**
 * Painel do Invocador: mananciais da cena (o mestre define 2), invocações disponíveis
 * pelo NP em Invocação, e lançar (5 PM + 10 PM por alvo extra com Invocações Conectadas).
 */
export function InvokerPanel({ invoker = {}, player, onUpdate, onSpendMp, editable, compact, spend, setPlayer }) {
  const sl = skillLevel(player, "Invocation") || invoker.skillLevel || 0;
  const linked = skillLevel(player, "LinkedInvocation");
  const expandLvl = skillLevel(player, "WellspringExpansion");
  const level = player?.lvl || 0;
  const active = invoker.activeWellsprings || [];
  const inner = invoker.innerWellspring && invoker.chosenWellspring ? invoker.chosenWellspring : null;
  const available = new Set([...active, ...(inner ? [inner] : [])]);
  const [extra, setExtra] = useState(0);
  const [ownUseMp, setOwnUseMp] = useState(true);
  const useMp = spend ? spend.useMp : ownUseMp;
  const setUseMp = spend ? spend.setUseMp : setOwnUseMp;
  const [last, setLast] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const mp = player?.stats?.mp?.current;
  const [prep, setPrep] = useState(null); // invocação em preparo

  const toggleWs = (k) => {
    if (!onUpdate || k === inner) return;
    const has = active.includes(k);
    const next = has ? active.filter((x) => x !== k) : [...active, k].slice(-2);
    onUpdate({ activeWellsprings: next });
  };
  const types = Object.entries(TYPES).filter(([, v]) => v.np <= sl).map(([k]) => k);
  const list = INVOCATIONS.filter((i) => (showAll ? true : available.has(i.ws)) && (showAll || types.includes(i.type)));
  const cost = 5 + extra * 10;

  // Texto do efeito com os números prontos, para o aviso ao mestre e para o aliado.
  const lvDmg = level >= 40 ? 10 : level >= 20 ? 5 : 0;
  const lvPts = level >= 40 ? 20 : level >= 20 ? 10 : 0;
  const brief = (inv) => {
    const f = inv.fx;
    const type = (k) => damageType(k)?.label.toLowerCase();
    if (f.hex) return `sofre +${5 + expandLvl} de dano de ${type(f.hex[0])} e ${type(f.hex[1])} até o seu próximo turno`;
    if (f.heal) return `recupera ${f.heal + lvPts} PV`;
    if (f.mp) return `perde ${f.mp + lvPts} PM e fica ${f.status}`;
    return `${f.dmg + lvDmg + (inv.type === "blast" ? expandLvl : 0)} de dano de ${type(f.el)}${f.status ? ` e fica ${f.status}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Mananciais */}
      <div className="relative isolate flex flex-col gap-1.5 overflow-hidden rounded-2xl border p-3">
        {/* A paisagem da cena: cada manancial presente ocupa uma faixa do fundo. */}
        <span aria-hidden="true" className="aq-scene">
          {WS_KEYS.filter((k) => available.has(k)).map((k) => (
            <span key={k} style={{ "--scene": WELLSPRINGS[k].color }}><DamageAura type={auraOf(k)} color={WELLSPRINGS[k].color} /></span>
          ))}
        </span>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold uppercase tracking-wide text-muted-foreground">Mananciais da cena</span>
          <span className={cn("rounded-full px-2 py-0.5 font-bold", active.length === 2 ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300" : "bg-amber-500/15 text-amber-800 dark:text-amber-300")}>
            {active.length}/2
          </span>
          {inner && <span className="text-muted-foreground">+ Manancial Interior: {WELLSPRINGS[inner]?.label}</span>}
          {active.length > 0 && onUpdate && (
            <button type="button" onClick={() => onUpdate({ activeWellsprings: [] })} className="ml-auto min-h-7 rounded-md px-2 text-muted-foreground hover:bg-muted hover:text-foreground">
              Nova cena
            </button>
          )}
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {WS_KEYS.map((k) => {
            const w = WELLSPRINGS[k];
            const on = available.has(k);
            const Icon = w.icon;
            return (
              <button
                key={k}
                type="button"
                onClick={() => toggleWs(k)}
                disabled={!onUpdate}
                className={cn("flex flex-col items-center gap-1 rounded-xl border-2 px-1 py-2 text-xs font-semibold transition-all", on ? "aq-pop text-white shadow-md" : "bg-card/80 opacity-60 hover:opacity-100", k === inner && "ring-2 ring-emerald-400 ring-offset-1 ring-offset-background")}
                style={on ? { background: w.color, borderColor: w.color } : { borderColor: w.color + "80", color: w.color }}
                title={k === inner ? "Manancial Interior (sempre disponível)" : on ? "Clique para remover" : "Clique para marcar como presente na cena"}
              >
                <Icon className="size-5" />
                {w.label}
              </button>
            );
          })}
        </div>
        {active.length < 2 && onUpdate && <span className="text-[0.6875rem] text-muted-foreground">Marque os 2 mananciais que o mestre disser que estão na cena.</span>}
      </div>

      {/* Nível e ajustes */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
        <span className="flex items-center gap-1.5">
          <Sparkles className="size-3.5 text-primary" /> Invocação NP {sl || "—"}:
          {Object.entries(TYPES).map(([k, v]) => (
            <span key={k} className={cn("rounded px-1.5 py-px font-semibold", v.np <= sl ? v.cls : "bg-muted text-muted-foreground line-through")}>{v.label}</span>
          ))}
        </span>
        {expandLvl > 0 && <span className="text-muted-foreground">Expandir Manancial: +{expandLvl} (com arma adequada)</span>}
        <label className="ml-auto flex items-center gap-1.5">
          <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} /> Ver todas
        </label>
      </div>

      {editable && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg bg-muted/40 px-3 py-2 text-xs">
          {!spend && <SpendToggle checked={useMp} onChange={setUseMp} have={mp} />}
          {linked > 0 && (
            <span className="flex items-center gap-1.5">
              <Users className="size-3.5" /> Invocações Conectadas — alvos extras:
              <Button size="icon" variant="outline" className="size-6" onClick={() => setExtra((v) => Math.max(0, v - 1))}>−</Button>
              <b className="w-4 text-center tabular-nums">{extra}</b>
              <Button size="icon" variant="outline" className="size-6" onClick={() => setExtra((v) => Math.min(linked, v + 1))}>+</Button>
              <span className="text-muted-foreground">(+10 PM cada, até {linked})</span>
            </span>
          )}
        </div>
      )}

      {editable && prep && (
        <PrepIsland
          key={prep.key}
          player={player}
          setPlayer={setPlayer}
          color={WELLSPRINGS[prep.ws].color}
          title={prep.name}
          preview={brief(prep)}
          costs={(n) => [{ stat: "mp", n: 5 + (n - 1) * 10 }]}
          pay={!!(useMp && onSpendMp)}
          onPay={(bill) => onSpendMp(bill[0].n)}
          minCount={1 + extra}
          allies={prep.fx.heal ? { max: 1 + linked, self: !!setPlayer, effect: { title: prep.name, text: `${brief(prep)} (invocação de ${player?.name || "Invocador"}).`, duration: "Instantânea", fromName: player?.name || "Invocador" } } : undefined}
          foes={prep.fx.heal ? 0 : 1 + linked}
          foeNote={`${prep.name}: ${brief(prep)}`}
          dmgType={prep.fx.el}
          hint={linked > 0 && extra > 0 ? `${1 + extra} alvos` : ""}
          ok="Invocar"
          icon={<Sparkles className="size-4" />}
          onUse={({ count }) => {
            setLast({ inv: prep, targets: count, cost: useMp ? 5 + (count - 1) * 10 : 0, at: Date.now() });
            setExtra(0);
          }}
          onClose={() => setPrep(null)}
        />
      )}

      {/* Última invocação */}
      {last && (
        <div className="flex items-center gap-3 rounded-xl border-2 p-3" style={{ borderColor: WELLSPRINGS[last.inv.ws].color, background: WELLSPRINGS[last.inv.ws].color + "14" }}>
          <InvocationBadge inv={last.inv} className="size-10" />
          <div className="min-w-0 flex-1 text-sm">
            <b>{last.inv.name}</b> em {last.targets} alvo{last.targets > 1 ? "s" : ""}{last.cost ? <span className="text-xs text-sky-700 dark:text-sky-400"> (−{last.cost} PM)</span> : null}
            <div className="text-muted-foreground"><Effect inv={last.inv} level={level} expand={expandLvl} /></div>
          </div>
          <button type="button" onClick={() => setLast(null)} className="text-xs text-muted-foreground hover:text-foreground">ok</button>
        </div>
      )}

      {/* Invocações */}
      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
          {sl ? "Marque os mananciais da cena para ver as invocações." : "Aprenda o poder Invocação (aba Classes) para usar invocações."}
        </p>
      ) : (
        <div className={cn("grid items-start gap-2", compact ? "grid-cols-[repeat(auto-fill,minmax(240px,1fr))]" : "grid-cols-[repeat(auto-fill,minmax(260px,1fr))]")}>
          {list.map((inv) => {
            const w = WELLSPRINGS[inv.ws];
            const T = TYPES[inv.type];
            const usable = available.has(inv.ws) && types.includes(inv.type);
            return (
              <article key={inv.key} className={cn("relative isolate flex flex-col gap-2 rounded-xl border bg-background/40 p-3", !usable && "opacity-50")}>
                {last?.inv.key === inv.key && <CastFlash key={last.at} kind={inv.fx.heal ? "heal" : inv.fx.hex ? "arcane" : auraOf(inv.ws)} color={w.color} />}
                <div className="flex flex-wrap items-start gap-3">
                  <InvocationBadge inv={inv} />
                  <div className="min-w-28 flex-1">
                    <h4 className="font-bold leading-tight">{inv.name}</h4>
                    <div className="mt-1 flex flex-wrap gap-1 text-[0.6875rem]">
                      <span className={cn("rounded px-1.5 py-px font-semibold", T.cls)}>{T.label}</span>
                      <span className="rounded bg-muted px-1.5 py-px">Manancial de {w.label}</span>
                    </div>
                  </div>
                  {editable && usable && (
                    <Button data-ripple size="sm" variant={prep?.key === inv.key ? "secondary" : "default"} onClick={() => setPrep(prep?.key === inv.key ? null : inv)} className="ml-auto shrink-0">
                      <Sparkles className="size-3.5" /> {prep?.key === inv.key ? "Fechar" : `Preparar · ${cost} PM`}
                    </Button>
                  )}
                </div>
                <div className="text-sm text-foreground/85">
                  <Effect inv={inv} level={level} expand={expandLvl} />
                </div>
              </article>
            );
          })}
        </div>
      )}
      <p className="flex items-start gap-1.5 text-[0.6875rem] text-muted-foreground">
        <Info className="mt-px size-3.5 shrink-0" /> Invocar usa uma ação e 5 PM; o efeito vai para uma criatura que você possa ver. Números já incluem o bônus do 20º/40º nível.
      </p>
    </div>
  );
}
