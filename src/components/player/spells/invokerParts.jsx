import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import SpendToggle from "../../shell/SpendToggle";
import { Activity, CloudLightning, Cloudy, Droplets, Feather, Flame, Hourglass, Lock, Mountain, RefreshCw, Skull, Snowflake, Sparkle, Sparkles, Sprout, ThermometerSnowflake, Tornado, Wind, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../stats/types";
import { SPELL_TILE } from "../../../libs/spellIcons";
import ClassTile from "./ClassTile";
import CastFlash from "./CastFlash";
import { damageType } from "../../../libs/damageTypes";
import PrepIsland, { IslandChips } from "../playerSheet/PrepIsland";
import MpCost from "../MpCost";
import SpringIcon, { SpringDebris, SpringFusion, useSpringCalm } from "./SpringIcon";
import { SPRING_KIND } from "../../../libs/springFx";
import { useReducedMotion } from "@/lib/motionPref";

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
  blast: { label: "Explosão", np: 1 },
  hex: { label: "Praga", np: 2 },
  utility: { label: "Utilitária", np: 3 },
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
    <span className="inline-flex items-center gap-1 rounded-full border align-middle px-1.5 py-px text-[0.6875rem] font-semibold [&_svg]:size-3" style={{ color: d.color, borderColor: d.color + "70", background: d.color + "14" }}>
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
      <span className="leading-relaxed">
        Até o início do seu próximo turno, o alvo sofre <b>+{5 + (expand || 0)}</b> de dano de <TypeChip k={f.hex[0]} /> e <TypeChip k={f.hex[1]} />.
      </span>
    );
  }
  if (f.heal) return <span>O alvo recupera <b>{f.heal + lvPts} PV</b>.</span>;
  if (f.mp) return <span>O alvo perde <b>{f.mp + lvPts} PM</b> e fica <b>{f.status}</b>.</span>;
  const dmg = f.dmg + lvDmg + (inv.type === "blast" ? expand || 0 : 0);
  return (
    <span className="leading-relaxed">
      Causa <b>{dmg}</b> de dano de <TypeChip k={f.el} />{f.status ? <> e o alvo fica <b>{f.status}</b></> : null}
    </span>
  );
}

/** Tinta escura da própria cor do manancial, para texto em cima dela. */
const inkOn = (color) => `color-mix(in oklab, ${color} 22%, black)`;

/** Uma invocação dentro do portal: a linha toda prepara. */
function InvocationRow({ inv, effect, onPrepare, have, active, flash }) {
  const body = (
    <>
      {flash > 0 && <CastFlash key={flash} kind={inv.fx.heal ? "heal" : inv.fx.hex ? "arcane" : auraOf(inv.ws)} color={WELLSPRINGS[inv.ws].color} />}
      <InvocationBadge inv={inv} className="size-11 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold leading-tight">{inv.name}</span>
        <span className="mt-1 block text-sm text-foreground/85">{effect}</span>
      </span>
      <MpCost cost={5} have={have} />
    </>
  );
  const cls = "relative isolate flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-base";
  return onPrepare ? (
    <button type="button" data-ripple aria-pressed={active} aria-label={`Preparar ${inv.name}, 5 PM`} onClick={onPrepare} className={cn(cls, "outline-none transition-[background-color,scale] active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", active ? "bg-foreground/12" : "hover:bg-foreground/8")}>{body}</button>
  ) : <div className={cls}>{body}</div>;
}

/** O portal de um manancial: a cor dele e o elemento vivo no alto e, dentro, o que dá para invocar. O que falta aprender diz em que NP abre. */
function Portal({ ws, inner, sl, effectOf, onPrepare, have, prep, last, opening }) {
  const w = WELLSPRINGS[ws];
  const mine = INVOCATIONS.filter((i) => i.ws === ws);
  const open = mine.filter((i) => TYPES[i.type].np <= sl);
  const locked = Object.entries(TYPES).filter(([, v]) => v.np > sl);
  return (
    <motion.section aria-label={`Manancial de ${w.label}`} initial={opening ? { scaleX: 0.55 } : false} animate={{ scaleX: opening ? [0.55, 1.04, 0.99, 1] : 1 }} transition={{ duration: 0.34, times: [0, 0.4, 0.7, 1], ease: "easeOut" }} className="flex min-w-0 flex-col rounded-xl" style={{ transformOrigin: opening, background: `color-mix(in oklab, ${w.color} 18%, var(--card))` }}>
      <header className="relative z-10 flex h-16 items-center gap-2 rounded-t-xl pl-2 pr-4" style={{ background: w.color, color: inkOn(w.color) }}>
        <SpringIcon kind={SPRING_KIND[ws]} mode="fill" slow born={!!opening} beat={mine.some((i) => i.key === last?.key) ? last.at : 0} className="size-[4.25rem] shrink-0" />
        <h4 className="m-0 text-xl font-bold leading-none">{w.label}</h4>
        {inner && <span className="text-sm font-semibold">Manancial Interior</span>}
      </header>
      <div className="flex flex-1 flex-col gap-0.5 p-1.5">
        {open.map((inv) => (
          <InvocationRow key={inv.key} inv={inv} effect={effectOf(inv)} have={have} active={prep?.key === inv.key} flash={last?.key === inv.key ? last.at : 0} onPrepare={onPrepare && (() => onPrepare(inv))} />
        ))}
        {locked.length > 0 && (
          <ul className="m-0 mt-auto list-none space-y-1 p-3 text-sm text-muted-foreground">
            {locked.map(([type, v]) => (
              <li key={type} className="flex items-center gap-2">
                <Lock aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="min-w-0 flex-1">{mine.filter((i) => i.type === type).map((i) => i.name).join(" e ")}</span>
                <span className="shrink-0 text-xs">abre no NP {v.np}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </motion.section>
  );
}

const SPOT = WS_KEYS.map((_, i) => {
  const a = ((-90 + i * 72) * Math.PI) / 180;
  return { left: `${50 + 36 * Math.cos(a)}%`, top: `${50 + 36 * Math.sin(a)}%` };
});

/** Roda dos mananciais: marque os dois da cena; eles correm para o centro, batem e os portais se abrem. */
function Wheel({ now, inner, onDone, onCancel }) {
  const calm = useSpringCalm();
  const [picked, setPicked] = useState([]);
  const [fusing, setFusing] = useState(false);
  const box = useRef(null);
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => { if (onCancel) box.current?.querySelector("button:not(:disabled)")?.focus({ preventScroll: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Um instante com os dois acesos (o golpe do segundo precisa ser visto) antes da fusão.
  useEffect(() => {
    if (picked.length < 2) return undefined;
    const id = setTimeout(() => (calm ? done.current(picked) : setFusing(true)), calm ? 320 : 480);
    return () => clearTimeout(id);
  }, [picked, calm]);
  const pick = (k) => !fusing && setPicked((l) => (l.includes(k) ? l.filter((x) => x !== k) : l.length < 2 ? [...l, k] : l));
  const at = (k) => [SPOT[WS_KEYS.indexOf(k)].left, SPOT[WS_KEYS.indexOf(k)].top].map((v) => parseFloat(v) * 3.2);
  return (
    <div className="flex flex-col items-center gap-3 py-2">
      <div ref={box} role="group" aria-label="Mananciais da cena" className="relative mb-4 size-80 max-w-full">
        <span aria-hidden="true" className={cn("absolute inset-[14%] rounded-full border-2 border-border transition-opacity duration-150", fusing && "opacity-0")} />
        <p aria-live="polite" className={cn("absolute inset-[32%] m-0 flex flex-col items-center justify-center text-center transition-opacity duration-150", fusing && "opacity-0")}>
          <span className="text-2xl font-bold tabular-nums leading-tight">{picked.length} de 2</span>
          <span className="text-xs text-muted-foreground">na cena</span>
        </p>
        {fusing && <SpringFusion kinds={picked.map((k) => SPRING_KIND[k])} from={picked.map(at)} onEnd={() => done.current(picked, true)} />}
        {WS_KEYS.map((k, i) => {
          const w = WELLSPRINGS[k];
          const fixed = k === inner;
          const on = fixed || picked.includes(k);
          return (
            <motion.span key={k} className={cn("absolute size-20 -translate-x-1/2 -translate-y-1/2", on && "z-10", fusing && (picked.includes(k) ? "invisible" : "pointer-events-none"))} style={SPOT[i]} initial={calm ? { opacity: 0 } : { opacity: 0, scale: 0.85 }} animate={{ opacity: fusing ? 0 : 1, scale: 1 }} transition={{ duration: fusing ? 0.12 : 0.2, delay: calm || fusing ? 0 : i * 0.03, ease: [0.23, 1, 0.32, 1] }}>
              <button type="button" aria-pressed={on} disabled={fixed} onClick={() => pick(k)} title={fixed ? "Manancial Interior: sempre disponível" : now.includes(k) ? "É um dos mananciais de agora" : undefined}
                className="group/ws relative grid size-20 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card">
                <SpringIcon kind={SPRING_KIND[k]} on={on} className="absolute -inset-3.5 size-[6.75rem] max-w-none transition-transform duration-200 group-hover/ws:scale-105 group-active/ws:scale-95" />
                <span className={cn("absolute top-full mt-1 whitespace-nowrap rounded bg-card px-1.5 text-sm font-semibold", on ? "text-foreground" : "text-muted-foreground group-hover/ws:text-foreground")}>{w.label}</span>
              </button>
            </motion.span>
          );
        })}
      </div>
      <p className="m-0 text-center text-sm text-muted-foreground">Marque os dois mananciais que o mestre disser que estão na cena.{inner ? ` ${WELLSPRINGS[inner].label} é o seu Manancial Interior e vale sempre.` : ""}</p>
      <div className="flex min-h-8 gap-2">
        {picked.length === 1 && <Button size="sm" variant="outline" onClick={() => onDone(picked)}>Usar só {WELLSPRINGS[picked[0]].label}</Button>}
        {onCancel && !fusing && <Button size="sm" variant="ghost" onClick={onCancel}>Manter os de agora</Button>}
      </div>
    </div>
  );
}

/**
 * Painel do Invocador: um portal por manancial da cena (o mestre define 2), com as invocações que o NP em
 * Invocação já abriu. "Trocar" mostra a roda dos cinco mananciais. Invocar custa 5 PM, mais 10 PM por alvo
 * extra com Invocações Conectadas; os alvos ficam na ilha de preparo.
 */
export function InvokerPanel({ invoker = {}, player, onUpdate, onSpendMp, editable, spend, setPlayer }) {
  const sl = skillLevel(player, "Invocation") || invoker.skillLevel || 0;
  const linked = skillLevel(player, "LinkedInvocation");
  const expandLvl = skillLevel(player, "WellspringExpansion");
  const level = player?.lvl || 0;
  const active = (invoker.activeWellsprings || []).filter((k) => WELLSPRINGS[k]);
  const inner = invoker.innerWellspring && WELLSPRINGS[invoker.chosenWellspring] ? invoker.chosenWellspring : null;
  const portals = [...new Set([...active, ...(inner ? [inner] : [])])];
  const reduce = useReducedMotion();
  const [swap, setSwap] = useState(false);
  const [opened, setOpened] = useState(0); // a fusão acabou de abrir os portais
  const [extra, setExtra] = useState(0);
  const [ownUseMp, setOwnUseMp] = useState(true);
  const useMp = spend ? spend.useMp : ownUseMp;
  const setUseMp = spend ? spend.setUseMp : setOwnUseMp;
  const [last, setLast] = useState(null); // { key, at }: clarão na invocação usada
  const mp = player?.stats?.mp?.current;
  const [prep, setPrep] = useState(null); // invocação em preparo
  const choosing = !!onUpdate && sl > 0 && (swap || !active.length);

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
  const prepare = (inv) => {
    setExtra(0);
    setPrep(prep?.key === inv.key ? null : inv);
  };

  if (!sl) return <p className="m-0 rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">Aprenda o poder Invocação (aba Habilidades) para usar invocações.</p>;
  return (
    <div className="flex flex-col gap-3">
      {((onUpdate && !choosing) || (editable && !spend)) && (
        <div className="flex flex-wrap items-center justify-end gap-3">
          {editable && !spend && <SpendToggle checked={useMp} onChange={setUseMp} have={mp} />}
          {onUpdate && !choosing && <Button size="sm" variant="outline" onClick={() => (setPrep(null), setSwap(true))}><RefreshCw /> Trocar mananciais</Button>}
        </div>
      )}
        {choosing ? (
          <div key="wheel">
            <Wheel now={active} inner={inner} onCancel={active.length ? () => setSwap(false) : undefined} onDone={(l, fused) => (onUpdate({ activeWellsprings: l }), setSwap(false), setOpened(fused ? Date.now() : 0))} />
          </div>
        ) : (
          <motion.div key="portals" initial={opened ? false : { opacity: 0, y: reduce ? 0 : 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }} className="relative grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-3">
            {opened > 0 && active.length > 0 && <SpringDebris key={opened} kinds={active.map((k) => SPRING_KIND[k])} />}
            {portals.map((k, i) => (
              <Portal key={k} ws={k} opening={opened ? (i ? "left" : "right") : undefined} inner={k === inner} sl={sl} prep={prep} last={last} have={useMp && editable ? mp ?? 0 : Infinity} onPrepare={editable ? prepare : undefined} effectOf={(inv) => <Effect inv={inv} level={level} expand={expandLvl} />} />
            ))}
            {!portals.length && <p className="m-0 py-4 text-center text-sm text-muted-foreground">Nenhum manancial marcado na cena.</p>}
          </motion.div>
        )}

      {editable && prep && (
        <PrepIsland
          key={prep.key}
          player={player}
          setPlayer={setPlayer}
          color={WELLSPRINGS[prep.ws].color}
          fx={prep.fx.heal ? "heal" : WELLSPRINGS[prep.ws].dmg}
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
          ok="Invocar"
          icon={<Sparkles className="size-4" />}
          onUse={() => setLast({ key: prep.key, at: Date.now() })}
          onClose={() => setPrep(null)}
        >
          {linked > 0 && (
            <div className="flex items-center gap-2 text-xs">
              <span className="shrink-0 font-semibold">Alvos</span>
              <IslandChips label="Quantos alvos" value={extra} onChange={setExtra} items={Array.from({ length: linked + 1 }, (_, n) => ({ v: n, label: n ? `${n + 1} (+${n * 10} PM)` : "1" }))} />
            </div>
          )}
        </PrepIsland>
      )}
      {!choosing && portals.length > 0 && (
        <p className="m-0 text-xs text-muted-foreground">Invocar usa uma ação e atinge uma criatura que você possa ver.{expandLvl > 0 ? ` O +${expandLvl} de Expandir Manancial já está somado: ele pede a arma adequada.` : ""}</p>
      )}
    </div>
  );
}
