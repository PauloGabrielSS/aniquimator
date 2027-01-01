import { useSpend } from "@/lib/spend";
import { passives } from "../../../libs/passives";
import React, { useState } from "react";
import { Switch } from "@/components/ui/switch";
import SpendToggle from "../../shell/SpendToggle";
import { Droplet, Hammer, Heart, Infinity as InfinityIcon, LogOut, Minus, Plus, Sparkles, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import { Markdown } from "../../shell/MarkdownField";
import DamageAura from "../equipment/DamageAura";
import CastFlash from "../spells/CastFlash";
import { arcanaLook } from "../../../libs/arcanaLook";
import SpellArcanist from "../spells/SpellArcanist";
import { ArcanaBadge } from "../spells/ArcanaBadge";
import PrepIsland, { IslandChips } from "./PrepIsland";
import { detectDamageTypes } from "../../../libs/damageTypes";
import ForgeDialog from "./ForgeDialog";
import { FORGE_ARCANUM } from "../../../libs/forge";

const REWORK = "arcanist-rework";
const REWORK_CLASS = "Arcanist-Rework";
/** Invocar custa 40 PM no livro e 30 no Arcanista revisado (material de teste). */
const costOf = (a) => (a?.spellType === REWORK ? 30 : 40);

/** Arcanos do Codex Extra que acumulam pontos enquanto estão fundidos. */
const ARCANA_POINTS = {
  airmid: { name: "Pontos de Remédio", start: 3 },
  marchosias: { name: "Pontos de Glifo", start: 0 },
  rangda: { name: "Pontos de Feitiçaria", start: 0 },
  kuzunoha: { name: "Pontos de Orbe", start: 0 },
};
const pointsOf = (a) => ARCANA_POINTS[String(a?.name || "").trim().toLowerCase()];

/** NH da habilidade na classe revisada (rework) ou nas outras: as duas têm Regeneração Arcana, com regras diferentes. */
function skillLevel(player, name, rework) {
  let lvl = 0;
  (player.classes || []).filter((c) => (c.name === REWORK_CLASS) === rework).forEach((c) =>
    (c.skills || []).forEach((s) => {
      if (s.skillName === name) lvl = Math.max(lvl, Number(s.currentLvl) || 0);
    })
  );
  return lvl;
}

/** Dispensar pela ilha: por vontade própria (com o efeito e os alvos) ou sem efeito. Guarda o Arcano, que some da ficha ao dispensar. */
function DismissIsland({ arcana, reach, bonus, locked, noEffect, onDismiss, onClose, ...rest }) {
  const [a] = useState(arcana);
  const [r] = useState(reach);
  const text = noEffect ? "O efeito de dispensar não vale nesta invocação." : a.dismissDesc;
  return (
    <PrepIsland
      {...rest}
      title={`Dispensar ${a.name}`}
      text={text}
      foes={r.foes}
      foeNote={`${a.name} ao dispensar${bonus ? ` (+${bonus} de dano)` : ""}: ${a.dismissDesc || ""}`}
      allies={r.allies && { ...r.allies, kind: "arcanum", effect: { title: `${a.name} (dispensar)`, text: a.dismissDesc, duration: "" } }}
      dmgType={r.type}
      disabled={locked}
      ok="Dispensar"
      icon={<Zap className="size-4" />}
      done={noEffect ? "Dispensado, sem efeito" : a.dismissDesc || "Dispensado"}
      onUse={() => onDismiss(true)}
      onClose={onClose}
    >
      <Button size="sm" variant="outline" className="h-8 self-start rounded-full" title="Fim da cena, ficou inconsciente, morreu ou saiu de cena" onClick={() => (onDismiss(false), onClose())}><LogOut /> Dispensar sem efeito</Button>
    </PrepIsland>
  );
}

/**
 * Arcanos na ficha de combate: invocar (fundir) e dispensar —
 * voluntariamente (ativa o efeito de dispensar) ou sem efeito (fim de cena,
 * inconsciente, saiu de cena). Livro Básico, Arcanista; e o revisado, com
 * pulso e Invocação Rápida (material de teste).
 */
export default function PlayerArcana({ player, setPlayer, isEditMode }) {
  const [useMp, setUseMp] = useSpend(player?.id, "mp");
  const [dismissing, setDismissing] = useState(false);
  const [lastDismiss, setLastDismiss] = useState(null);
  const [flash, setFlash] = useState(null); // clarão ao fundir ou dispensar nesta tela
  const [quick, setQuick] = useState(null); // { a, cheap, pulse }: Arcano em preparo e opções de Invocação Rápida
  const [pulsing, setPulsing] = useState(false);
  const [forging, setForging] = useState(false);

  const arcana = [];
  (player.classes || []).forEach((c) =>
    (c.spells || []).forEach((s, i) => {
      if (s && (s.spellType === "arcanist" || s.spellType === REWORK) && s.showInPlayerSheet !== false)
        arcana.push({ ...s, _key: `${c.name}|${i}` });
    })
  );
  if (!arcana.length) return null;
  arcana.sort((a, b) => String(a.name).localeCompare(String(b.name)));

  const can = isEditMode && !!setPlayer;
  const merged = player.arcanum ? arcana.find((a) => a._key === player.arcanum.key) : null;
  const look = merged && arcanaLook(merged);
  const pts = pointsOf(merged);
  const points = Number(player.arcanum?.points ?? pts?.start) || 0;
  const setPoints = (n) => setPlayer((p) => (p.arcanum ? { ...p, arcanum: { ...p.arcanum, points: Math.max(0, n) } } : p));
  const mp = player.stats?.mp?.current ?? 0;
  const hpNow = player.stats?.hp?.current ?? 0;
  const crisis = !!player.stats?.hp?.max && hpNow <= Math.floor(player.stats.hp.max / 2);
  const regen = skillLevel(player, "Arcane Regeneration", false) * 5; // ao invocar
  const regenOut = skillLevel(player, "Arcane Regeneration", true) * 5; // revisado: ao dispensar em crise
  const quickLvl = skillLevel(player, "Quick Summoning", true);
  const phantom = skillLevel(player, "Phantom Strength", true);
  const tier = player.lvl >= 40 ? 10 : player.lvl >= 20 ? 5 : 0;
  const revelation = (player.classes || []).some((c) => c.heroic?.name === "Revelação (Arcanista revisado)");
  const isRework = merged?.spellType === REWORK;
  const locked = isRework && !!player.arcanum.locked;
  const noDismiss = isRework && !!player.arcanum.noDismiss;
  const discount = passives(player).arcanumDiscount?.value || 0;
  const priceOf = (a, cheap) => Math.max(0, costOf(a) - discount - (cheap ? quickLvl * 5 : 0));
  const lacks = (a, cheap) => useMp && mp < priceOf(a, cheap);
  const costs = [...new Set(arcana.map((a) => priceOf(a)))].sort();

  const ask = (a) => {
    setDismissing(false);
    setQuick({ a, cheap: false, pulse: false });
  };
  const canQuick = quick?.a.spellType === REWORK && quickLvl > 0;
  const quickHint = !quick || (!quick.cheap && !quick.pulse) ? "" : quick.cheap && quick.pulse && !(revelation && crisis) ? "Sem dispensar até seu próximo turno, e sem o efeito de dispensar" : "Sem dispensar até seu próximo turno";
  // Alvos do pulso e do dispensar: pelo que o texto diz.
  const reach = (text) => ({
    foes: /inimig|criatura|alvo/i.test(text || "") ? 30 : 0,
    allies: /aliad/i.test(text || "") ? { self: true, label: "Aliados" } : undefined,
    type: detectDamageTypes(String(text || "").replace(/\*\*/g, ""))[0],
  });
  const outReach = reach(noDismiss ? "" : merged?.dismissDesc);
  const pulseReach = reach(merged?.pulseDesc);
  const summon = (a, { cheap = false, pulse = false } = {}) => {
    if (merged || lacks(a, cheap)) return;
    const price = priceOf(a, cheap);
    const heal = a.spellType === REWORK ? 0 : regen;
    setLastDismiss(null);
    setFlash({ id: crypto.randomUUID(), kind: "merge", color: arcanaLook(a).color });
    setPlayer((p) => {
      const st = { ...p.stats };
      if (useMp) st.mp = { ...st.mp, current: Math.max(0, st.mp.current - price) };
      if (heal) st.hp = { ...st.hp, current: Math.min(st.hp.max, (st.hp.current || 0) + heal) };
      return { ...p, stats: st, arcanum: { key: a._key, name: a.name, ...(pointsOf(a) ? { points: pointsOf(a).start } : {}), ...((cheap || pulse) && { locked: true }), ...(pulse && { pulseNow: true }), ...(cheap && pulse && !(revelation && crisis) && { noDismiss: true }) } };
    });
  };
  const dismiss = (voluntary) => {
    const heal = voluntary && isRework && crisis ? regenOut : 0;
    if (voluntary && merged) setLastDismiss({ ...merged, _points: points, _none: noDismiss, _heal: heal });
    // A Forja já abre a criação do item (quem prefere o Inferno só fecha).
    if (voluntary && !noDismiss && merged?.name === FORGE_ARCANUM) setForging(true);
    // O clarão forte é do efeito de dispensar; sem efeito, só uma luz que se apaga.
    if (merged) setFlash({ id: crypto.randomUUID(), kind: "dismiss", color: look.color, strong: voluntary && !noDismiss });
    setPlayer((p) => {
      const { arcanum, ...rest } = p;
      if (heal && rest.stats?.hp) rest.stats = { ...rest.stats, hp: { ...rest.stats.hp, current: Math.min(rest.stats.hp.max, rest.stats.hp.current + heal) } };
      return rest;
    });
  };

  return (
    <div className="tw mt-3">
      {can && quick && (
        <PrepIsland
          key={quick.a._key}
          player={player}
          setPlayer={setPlayer}
          color={arcanaLook(quick.a).color}
          title={`Invocar ${quick.a.name}`}
          text={quick.a.mergeDesc}
          costs={[{ stat: "mp", n: priceOf(quick.a, quick.cheap) }]}
          pay={useMp}
          onPay={() => {}}
          hint={quickHint || (regen > 0 && quick.a.spellType !== REWORK ? `Recupera ${regen} PV` : "")}
          ok="Invocar"
          icon={<Droplet className="size-4" />}
          done={quick.pulse ? "Fundido. O pulso vale agora, de graça." : "Fundido"}
          onUse={() => summon(quick.a, quick)}
          onClose={() => setQuick(null)}
        >
          {canQuick && !merged && (
            <IslandChips
              label="Invocação Rápida"
              value={["cheap", "pulse"].filter((k) => quick[k])}
              onChange={(k) => setQuick({ ...quick, [k]: !quick[k] })}
              items={[{ v: "cheap", label: `−${quickLvl * 5} PM` }, { v: "pulse", label: "Pulsar ao invocar" }]}
            />
          )}
        </PrepIsland>
      )}
      {can && pulsing && merged && (
        <PrepIsland
          player={player}
          setPlayer={setPlayer}
          color={look.color}
          title={`Pulsar: ${merged.name}`}
          text={merged.pulseDesc}
          foes={pulseReach.foes}
          foeNote={`Pulso de ${merged.name}${tier + phantom > 0 ? ` (+${tier + phantom})` : ""}: ${merged.pulseDesc || ""}`}
          allies={pulseReach.allies && { ...pulseReach.allies, kind: "arcanum", effect: { title: `Pulso de ${merged.name}`, text: merged.pulseDesc, duration: "" } }}
          dmgType={pulseReach.type}
          hint={player.arcanum.pulseNow ? "De graça nesta invocação" : ""}
          ok="Pulsar"
          icon={<Zap className="size-4" />}
          done={merged.pulse || "Pulso usado"}
          onUse={() => setPlayer((p) => (p.arcanum ? { ...p, arcanum: { ...p.arcanum, pulseNow: false } } : p))}
          onClose={() => setPulsing(false)}
        />
      )}
      {can && dismissing && (
        <DismissIsland
          player={player}
          setPlayer={setPlayer}
          arcana={merged}
          color={look?.color}
          reach={outReach}
          bonus={isRework ? tier : 0}
          locked={locked}
          hint={locked ? "Só a partir do seu próximo turno" : noDismiss ? "Sem efeito nesta invocação" : isRework && regenOut > 0 && crisis ? `Recupera ${regenOut} PV` : ""}
          silent={merged?.name === FORGE_ARCANUM && !noDismiss}
          noEffect={noDismiss}
          onDismiss={dismiss}
          onClose={() => setDismissing(false)}
        />
      )}
      {can && <ForgeDialog open={forging} onOpenChange={setForging} player={player} setPlayer={setPlayer} />}
      <SectionCard
        icon={InfinityIcon}
        title="Arcanos"
        subtitle={merged ? `Fundido a ${merged.name}` : "Nenhum Arcano fundido"}
        action={
          can && !merged && (
            <SpendToggle checked={useMp} onChange={setUseMp} amount={costs.length === 1 ? costs[0] : undefined} have={mp} />
          )
        }
      >
        <div className="relative isolate flex flex-col gap-3">
          {flash?.kind === "dismiss" && <CastFlash key={flash.id} {...flash} />}
          {/* Arcano fundido */}
          {merged && (
            <div
              className={cn("aq-merged aq-merged-flat relative isolate overflow-hidden rounded-2xl border-2 p-4", flash?.kind === "merge" && "aq-merged-in")}
              style={{ "--aura": look.color }}
            >
              <DamageAura type={look.type} color={look.color} />
              {flash?.kind === "merge" && <CastFlash key={flash.id} {...flash} strong />}
              <div className="relative flex flex-wrap items-center gap-3">
                <ArcanaBadge arcana={merged} />
                <div className="min-w-0 flex-1">
                  <span className="text-[0.625rem] font-bold uppercase tracking-[0.2em] text-primary">Fundido</span>
                  <h4 className="text-xl font-black leading-tight">{merged.name}</h4>
                </div>
                {can && (
                  <div className="flex gap-2">
                    {isRework && merged.pulseDesc && <Button variant="outline" onClick={() => (setDismissing(false), setQuick(null), setPulsing(true))}>Pulsar</Button>}
                    <Button onClick={() => (setPulsing(false), setQuick(null), setDismissing(true))} className="bg-amber-500 text-black hover:bg-amber-400">
                      <Zap className="size-4" /> Dispensar
                    </Button>
                  </div>
                )}
              </div>
              {locked && (
                <div className="relative mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs">
                  <span className="min-w-0 flex-1"><b>Invocação Rápida:</b> você só pode dispensar por vontade própria a partir do início do seu próximo turno.</span>
                  {can && <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setPlayer((p) => ({ ...p, arcanum: { ...p.arcanum, locked: false, pulseNow: false } }))}>Meu turno começou</Button>}
                </div>
              )}
              {isRework && (tier > 0 || phantom > 0) && (
                <div className="relative mt-3 flex flex-wrap gap-1.5 text-[0.6875rem] font-semibold">
                  {tier + phantom > 0 && <span className="rounded-full border border-sky-500/40 bg-background/70 px-2 py-0.5">Dano do pulso +{tier + phantom}</span>}
                  {tier > 0 && <span className="rounded-full border border-amber-500/40 bg-background/70 px-2 py-0.5">Dano ao dispensar +{tier}</span>}
                  {phantom > 0 && <span className="rounded-full border border-primary/40 bg-background/70 px-2 py-0.5">Ataques livres e feitiços +{phantom}</span>}
                </div>
              )}
              {pts && (
                <div className="relative mt-3 flex items-center justify-between gap-2 rounded-xl border border-primary/30 bg-background/70 px-3 py-2">
                  <span className="text-sm font-semibold">{pts.name}</span>
                  <span className="flex items-center gap-1.5">
                    {can && <Button variant="outline" size="icon-sm" aria-label={`Diminuir ${pts.name}`} onClick={() => setPoints(points - 1)}><Minus /></Button>}
                    <span className="min-w-7 text-center text-lg font-black tabular-nums">{points}</span>
                    {can && <Button variant="outline" size="icon-sm" aria-label={`Aumentar ${pts.name}`} onClick={() => setPoints(points + 1)}><Plus /></Button>}
                  </span>
                </div>
              )}
              <div className="relative mt-3 grid items-start gap-2 md:grid-cols-2">
                <div className="rounded-xl border border-primary/30 bg-background/70 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-primary">
                    <InfinityIcon className="size-3.5" /> Fundir · ativo{merged.merge && !/^(fundir|merge)$/i.test(merged.merge) ? ` — ${merged.merge}` : ""}
                  </div>
                  <div className="mt-1 text-sm"><Markdown>{merged.mergeDesc || "—"}</Markdown></div>
                </div>
                {isRework && merged.pulseDesc && (
                  <div className={cn("rounded-xl border bg-background/70 p-3", player.arcanum.pulseNow ? "border-sky-500 ring-2 ring-sky-500/30" : "border-sky-500/30")}>
                    <div className="text-xs font-bold uppercase text-sky-700 dark:text-sky-300">{player.arcanum.pulseNow ? "Pulsar agora, de graça" : "Pulsar · ação de Habilidade"}{merged.pulse && !/^(pulsar|pulse)$/i.test(merged.pulse) ? ` — ${merged.pulse}` : ""}</div>
                    <div className="mt-1 text-sm"><Markdown>{merged.pulseDesc}</Markdown></div>
                  </div>
                )}
                <div className={cn("rounded-xl border border-amber-500/30 bg-background/70 p-3", noDismiss && "opacity-60")}>
                  <div className="text-xs font-bold uppercase text-amber-700 dark:text-amber-300">{noDismiss ? "Dispensar indisponível nesta invocação" : "Ao dispensar"}{merged.dismiss && !/^(dispensar|dismiss)$/i.test(merged.dismiss) ? ` — ${merged.dismiss}` : ""}</div>
                  <div className="mt-1 text-sm"><Markdown>{merged.dismissDesc || "—"}</Markdown></div>
                </div>
              </div>

            </div>
          )}

          {/* Efeito de dispensar ativado */}
          {lastDismiss && (
            <div className="flex items-start gap-3 rounded-xl border-2 border-amber-500 bg-amber-500/10 p-3">
              <Zap className="mt-0.5 size-5 shrink-0 text-amber-500" />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold">
                  {lastDismiss.name} dispensado{lastDismiss.dismiss && !/^(dispensar|dismiss)$/i.test(lastDismiss.dismiss) ? `: ${lastDismiss.dismiss}` : ""}
                </div>
                {pointsOf(lastDismiss) && <p className="mt-1 text-xs font-semibold">{pointsOf(lastDismiss).name} ao dispensar: {lastDismiss._points}</p>}
                {lastDismiss._heal > 0 && <p className="mt-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">Regeneração Arcana: você recuperou {lastDismiss._heal} PV. Cada aliado na cena também recupera {lastDismiss._heal}.</p>}
                <div className="mt-1 text-sm">{lastDismiss._none ? "Sem efeito de dispensar nesta invocação." : <Markdown>{lastDismiss.dismissDesc || "—"}</Markdown>}</div>
                {can && !lastDismiss._none && lastDismiss.name === FORGE_ARCANUM && (
                  <Button size="sm" className="mt-2 bg-amber-500 text-black hover:bg-amber-400" onClick={() => setForging(true)}><Hammer /> Forjar item</Button>
                )}
              </div>
              <button type="button" onClick={() => setLastDismiss(null)} className="rounded p-1 text-muted-foreground hover:bg-muted" aria-label="Fechar">
                <X className="size-4" />
              </button>
            </div>
          )}

          {can && !merged && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><Sparkles className="size-3.5" /> Invocar usa uma ação e {costs.join(" ou ")} PM{costs.length > 1 ? " (30 nos Arcanos com pulso)" : ""}; só um Arcano fundido por vez.</span>
              {regen > 0 && arcana.some((a) => a.spellType !== REWORK) && <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400"><Heart className="size-3.5" /> Regeneração Arcana: +{regen} PV ao invocar</span>}
            </p>
          )}
          {arcana.every((a) => lacks(a, a.spellType === REWORK && quickLvl > 0)) && !merged && can && <span className="text-xs font-medium text-red-500">PM insuficientes para invocar.</span>}

          {/* Lista */}
          <div className="flex flex-col">
            {arcana.map((a) => {
              const isMerged = merged?._key === a._key;
              if (isMerged) return null;
              return (
                <SpellArcanist
                  key={a._key}
                  arcana={a}
                  rework={a.spellType === REWORK}
                  isEditMode={false}
                  defaultOpen={false}
                  className={cn(merged && "opacity-60")}
                  action={
                    can && (
                      <Button data-ripple
                        size="sm"
                        disabled={!!merged || lacks(a, a.spellType === REWORK && quickLvl > 0)}
                        title={merged ? "Dispense o Arcano atual antes" : undefined}
                        onClick={() => ask(a)}
                        className={cn("mr-1", !merged && "aq-spin-border")}
                      >
                        <Droplet className="size-3.5" /> Preparar
                      </Button>
                    )
                  }
                />
              );
            })}
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
