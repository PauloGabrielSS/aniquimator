import { useSpend } from "@/lib/spend";
import React, { useState } from "react";
import { Switch } from "@/components/ui/switch";
import SpendToggle from "../../shell/SpendToggle";
import { AlertTriangle, Droplet, Footprints, Music, Square, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SectionCard } from "../informations/EditPlayerBasics";
import { useTranslate } from "../../../translation/translate";
import CastFlash from "../spells/CastFlash";
import DamageAura from "../equipment/DamageAura";
import { DanceBadge, DanceCard, danceColor, danceName, isLasting, danceEffect } from "../spells/danceParts";
import { useGroupAllies } from "./AllyPicker";
import PrepIsland, { IslandChips } from "./PrepIsland";
import { danceChoice } from "../../../libs/resistSources";
import { hasHeroic } from "../../../libs/passives";
import { inCrisis } from "../../../libs/spellCost";

function skillLevel(player, name) {
  let lvl = 0;
  (player.classes || []).forEach((c) => (c.skills || []).forEach((s) => s.skillName === name && (lvl = Math.max(lvl, Number(s.currentLvl) || 0))));
  return lvl;
}

/**
 * Danças na ficha de combate: apresentar (10 PM, ou 5 se for diferente da dança do
 * turno anterior), dança em efeito até o início do próximo turno, Me Acompanhe e
 * Dançarino de Guerra. Atlas: Alta Fantasia, Dançarino.
 */
export default function PlayerDance({ player, setPlayer, isEditMode }) {
  const { t } = useTranslate();
  const [useMp, setUseMp] = useSpend(player?.id, "mp");
  const [flash, setFlash] = useState(null); // clarão no card da dança apresentada
  const [follow, setFollow] = useState(false);
  const [ally, setAlly] = useState("");
  const [cheaper, setCheaper] = useState(null); // null = automático
  const allies = useGroupAllies(player.id);
  const [prep, setPrep] = useState(null); // dança em preparo

  const entries = [];
  (player.classes || []).forEach((c) =>
    (c.spells || []).forEach((s, idx) => {
      if (s && s.spellType === "dance" && s.showInPlayerSheet !== false) entries.push({ spell: s, cls: c.name, idx });
    })
  );
  if (!entries.length) return null;

  const can = isEditMode && !!setPlayer;
  const mp = player.stats?.mp?.current ?? 0;
  const martial = (player.armor || []).some((a) => a.isEquipped && a.martial);
  const warLvl = skillLevel(player, "Wardancer");
  const followLvl = skillLevel(player, "Follow My Lead");
  const followCost = hasHeroic(player, "Paso Doble") && inCrisis(player) ? 0 : 10; // Paso Doble: de graça em crise
  const tapLvl = skillLevel(player, "Frenetic Footwork");

  const update = (cls, idx, patch) =>
    setPlayer((p) => ({
      ...p,
      classes: p.classes.map((c) => (c.name === cls ? { ...c, spells: c.spells.map((s, i) => (i === idx ? { ...s, ...patch } : s)) } : c)),
    }));

  return (
    <div className="tw mt-3">
      <SectionCard
        icon={Music}
        title="Danças"
        action={can && <SpendToggle checked={useMp} onChange={setUseMp} have={mp} />}
        subtitle={entries.some((e) => e.spell.activeDance) ? `Dançando: ${entries.map((e) => e.spell.activeDance && danceName(e.spell.activeDance, t)).filter(Boolean).join(", ")}` : "Apresente uma dança antes ou depois da sua ação"}
      >
        <div className="flex flex-col gap-4">
          {martial && (
            <p className="flex items-center gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="size-4" /> Você está com uma armadura marcial equipada: não pode apresentar danças.
            </p>
          )}
          {entries.map(({ spell, cls, idx }) => {
            const active = spell.activeDance;
            const last = spell.lastDance;
            return (
              <div key={`${cls}-${idx}`} className="flex flex-col gap-3">
                {/* Dança em efeito */}
                {active && (
                  <div key={`${active.name}-${active.customName || ""}`} className={cn("aq-merged relative isolate flex flex-wrap items-center gap-3 overflow-hidden rounded-2xl border-2 p-3", flash && "aq-merged-in")} style={{ "--aura": danceColor(active) }}>
                    <DamageAura type="dance" color={danceColor(active)} />
                    <DanceBadge name={active.name} />
                    <div className="min-w-52 flex-1">
                      <span className="text-[0.625rem] font-bold uppercase tracking-[0.2em] text-foreground/75">Em efeito · até o início do seu próximo turno</span>
                      <div className="text-lg font-black leading-tight">{danceName(active, t)}</div>
                      <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                        {active.ally && <span className="flex items-center gap-1"><Users className="size-3" /> Também em {active.ally}</span>}
                        {warLvl > 0 && <span>Dançarino de Guerra: +{warLvl} de dano (adaga, arremesso, luta, malho)</span>}
                        {tapLvl > 0 && <span>Sapateado Frenético: +{tapLvl * 2} em testes opostos de acrobacia</span>}
                      </div>
                    </div>
                    {can && (
                      <Button size="sm" variant="outline" className="ml-auto" onClick={() => update(cls, idx, { activeDance: null })}>
                        <Square className="size-3.5" /> Encerrar
                      </Button>
                    )}
                  </div>
                )}

                {can && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                    {last && <span className="text-muted-foreground">Última dança: <b>{danceName(last, t)}</b> — outra dança custa 5 PM</span>}
                    {last && (
                      <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => update(cls, idx, { lastDance: null, activeDance: null })}>
                        Fim da cena
                      </Button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] items-start gap-2">
                  {(spell.dances || []).map((d, i) => {
                    const isActive = active && active.name === d.name && (active.customName || "") === (d.customName || "");
                    const different = last && !(last.name === d.name && (last.customName || "") === (d.customName || ""));
                    const auto = cheaper ?? different;
                    const lasting = isLasting(d);
                    const cost = (auto ? 5 : 10) + (follow && followLvl > 0 && lasting ? followCost : 0);
                    const at = `${cls}-${idx}-${i}`;
                    const pick = danceChoice(d.name);
                    const perform = ({ picked }) => {
                      const name = follow && lasting ? picked[0]?.name || ally || null : null;
                      setFlash({ id: crypto.randomUUID(), at: `${cls}-${idx}-${i}` });
                      setPlayer((p) => {
                        return {
                          ...p,
                          classes: p.classes.map((c) =>
                            c.name === cls
                              ? {
                                  ...c,
                                  spells: c.spells.map((s, j) =>
                                    j === idx
                                      ? { ...s, lastDance: { name: d.name, customName: d.customName || "" }, activeDance: lasting ? { ...d, ally: name } : null }
                                      : s
                                  ),
                                }
                              : c
                          ),
                        };
                      });
                      setCheaper(null);
                    };
                    return (
                      <DanceCard
                        key={i}
                        dan={d}
                        active={isActive}
                        action={
                          can && (
                            <Button size="sm" variant={prep === at ? "secondary" : "default"} onClick={() => (setFollow(false), setPrep(prep === at ? null : at))} disabled={martial} className={cn("shrink-0", prep !== at && "bg-fuchsia-600 text-white hover:bg-fuchsia-700")}>
                              <Footprints className="size-3.5" /> {prep === at ? "Fechar" : `Preparar · ${auto ? 5 : 10} PM`}
                            </Button>
                          )
                        }
                      >
                        {can && prep === at && (
                          <PrepIsland
                            player={player}
                            setPlayer={setPlayer}
                            color={danceColor(d)}
                            title={danceName(d, t)}
                            text={danceEffect(d, t)}
                            costs={[{ stat: "mp", n: cost }]}
                            pay={useMp}
                            allies={follow && lasting ? { max: 1, label: "Aliado (Laço de afeto)", kind: "dance", effect: { title: `${danceName(d, t)} (Me Acompanhe)`, text: danceEffect(d, t), duration: "Até o início do próximo turno de quem dançou", fromName: player.name || "Dançarino" } } : undefined}
                            hint={pick && !player.passiveChoice?.[pick.id] ? "Escolha o efeito" : ""}
                            ok="Dançar"
                            icon={<Footprints className="size-4" />}
                            done={lasting ? "Em efeito até o início do seu próximo turno" : danceEffect(d, t)}
                            onUse={perform}
                            onClose={() => setPrep(null)}
                          >
                            {pick && <IslandChips label="Efeito da dança" value={player.passiveChoice?.[pick.id]} onChange={(v) => setPlayer((p) => ({ ...p, passiveChoice: { ...(p.passiveChoice || {}), [pick.id]: v } }))} items={pick.options} />}
                            <IslandChips label="Ajustes" value={[follow && "follow", auto && "cheap"].filter(Boolean)} onChange={(k) => (k === "follow" ? setFollow(!follow) : setCheaper(!auto))} items={[{ v: "cheap", label: "Diferente da última (5 PM)" }, ...(followLvl > 0 && lasting ? [{ v: "follow", label: followCost ? "Me Acompanhe +10 PM" : "Me Acompanhe (Paso Doble: sem custo)", icon: <Users /> }] : [])]} />
                            {follow && lasting && !allies.length && <input value={ally} onChange={(e) => setAlly(e.target.value)} placeholder="Aliado (Laço de afeto)" aria-label="Aliado (Laço de afeto)" className="h-8 rounded-lg border bg-background px-2 text-sm" />}
                          </PrepIsland>
                        )}
                        {flash?.at === `${cls}-${idx}-${i}` && <CastFlash key={flash.id} kind="dance" color={danceColor(d)} />}
                      </DanceCard>
                    );
                  })}
                  {(spell.dances || []).length === 0 && <p className="text-sm text-muted-foreground">Nenhuma dança aprendida.</p>}
                </div>
              </div>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}
