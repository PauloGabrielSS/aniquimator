import React, { useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { skillCost } from "../../../libs/skillCost";
import { canTrack, isUsed, toggleUse } from "../../../libs/moments";
import { LIMITS } from "../../../libs/skillLimits";
import { useOf } from "../../../libs/skillUse";
import { classColor } from "../../../libs/classIcons";
import PrepIsland, { IslandChips } from "./PrepIsland";
import { AttrPick } from "./BoostChoice";
import { effectBoosts, withAttr } from "../../../libs/effectBoosts";
import { hasHeroic } from "../../../libs/passives";
import { derivePlayer } from "../../../libs/playerDerived";
import { applyHeal } from "../../../libs/healing";
import { withstandHeal } from "../../../libs/triggers";
import { statusName } from "../../../libs/combat";
import { shareRoll } from "@local-db/groups";
import { rollDice } from "./AttributeRoller";

const UNIT = { mp: "PM", ip: "PI", hp: "PV" };
const DURATIONS = ["Até o fim da cena", "Até o seu próximo turno", "Instantâneo", "Até ser usado"];
// Têm painel próprio, com o preparo delas.
const OWN = new Set(["Dance", "Follow My Lead", "Magichant", "Invocation", "LinkedInvocation", "Magic Cards", "Symbolism", "Magic Symbols", "Gadgets", "Bind and Summon", "Quick Summoning", "Theriomorphosis", "Cooking", "MadeWithLove", "Potion Rain", "Chloromancy", "Faithful Companion", "Magitransformation"]);

/** Batalha Incessante corta pela metade os PM destas. */
const ENDLESS = new Set(["Bishop's Edict", "Charging Cavalry", "King's Castle"]);
/** Testes opostos com condição: atributos, condições (uma só, ou à escolha) e PM tirados por NH. */
const OPPOSED = {
  Provoke: { attrs: ["VIG", "VON"], conds: ["enraged"] },
  Condemn: { attrs: ["AST", "VON"], conds: ["dazed", "shaken"], mp: 10 },
};

/** Vale preparar? Só o que se usa de propósito e não tem painel próprio. */
export const canPrepare = (skill, desc) => !OWN.has(skill?.skillName) && ["action", "with", "reaction"].includes(useOf(skill, desc));

/** Habilidade em preparo: custo lido do texto (ajustável), quem recebe, duração e o limite de uso. */
export default function SkillPrep({ skill, info, cls, player, setPlayer, onClose }) {
  const { name, desc, targets, limit } = info;
  const full = skillCost(desc, skill.currentLvl);
  const half = ENDLESS.has(skill.skillName) && hasHeroic(player, "Batalha Incessante");
  const cost = full && half ? { ...full, n: Math.ceil(full.n / 2) } : full;
  // Provocar e Condenar: o teste oposto sai aqui, e a condição vai junto no pedido ao mestre.
  const opposed = OPPOSED[skill.skillName];
  const lvl = Number(skill.currentLvl) || 0;
  const [cond, setCond] = useState(opposed?.conds.length === 1 ? opposed.conds[0] : "");
  const roll = useRef(null);
  const back = skill.skillName === "Withstand" ? withstandHeal(player) : 0;
  const step = cost?.stat === "ip" ? 1 : 5;
  const [spend, setSpend] = useState(cost?.n || 0);
  const [pay, setPay] = useState(true);
  const [duration, setDuration] = useState("");
  const label = skill.heroic || !skill.currentLvl ? name : `${name} (NH ${skill.currentLvl})`;
  const attrPick = targets.self || targets.ally ? effectBoosts({ title: "", text: desc })?.choose : null;
  const [attr, setAttr] = useState("");
  // Uma rolagem por preparo: o pedido ao mestre, a mesa e a ilha mostram a mesma.
  const rolled = () => {
    const d = derivePlayer(player).attrs;
    return (roll.current ||= rollDice(opposed.attrs.map((a) => ({ attr: a, size: d[a].current })), lvl));
  };
  const used = canTrack(limit) && isUsed(player, skill);
  return (
    <PrepIsland
      player={player}
      setPlayer={setPlayer}
      color={skill.heroic ? "#d97706" : classColor(cls)}
      title={name}
      text={desc}
      costs={cost ? [{ stat: cost.stat, n: spend }] : []}
      pay={pay}
      allies={targets.self || targets.ally ? { self: targets.self, max: targets.ally ? undefined : 1, label: "Efeito em", kind: "skill", effect: { title: attrPick && attr ? withAttr(label, attr) : label, text: desc, duration, sl: Number(skill.currentLvl) || 0 } } : undefined}
      foes={opposed ? 1 : targets.enemy ? 30 : 0}
      foeNote={opposed ? () => `${name}: teste oposto ${rolled().total}. Aceite se ${player.name || "o personagem"} venceu` : `${name}: ${desc || ""}`}
      foeExtra={opposed && { conds: cond ? [cond] : [], mploss: (opposed.mp || 0) * lvl || undefined }}
      disabled={!!opposed && !cond}
      hint={opposed && !cond ? "Escolha a condição" : used ? "Já usada" : limit?.key ? LIMITS[limit.key] : ""}
      ok={opposed ? "Rolar" : "Usar"}
      done={opposed ? () => { const r = rolled(); return `**${r.total}** no teste oposto (${r.dice.map((d) => d.value).join(" + ")} + ${lvl})${r.critSuccess ? " · Crítico!" : r.critFail ? " · Falha crítica" : ""}`; } : back > 0 ? `Usada: +${back} PV` : "Usada"}
      onUse={() => {
        if (canTrack(limit) && !used) toggleUse(setPlayer, skill, limit);
        if (back > 0) setPlayer((p) => applyHeal(p, { hp: back }).player);
        if (opposed) {
          const r = rolled();
          shareRoll(player, { title: `${name} (teste oposto)`, dice: r.dice, total: r.total, totalLabel: "Resultado", critSuccess: r.critSuccess, critFail: r.critFail });
        }
      }}
      onClose={onClose}
    >
      {cost && (
        <div className="flex items-center gap-1.5 text-xs">
          <IslandChips label="Custo" value={pay ? "pay" : ""} onChange={() => setPay(!pay)} items={[{ v: "pay", label: `Gastar ${UNIT[cost.stat]}` }]} />
          {cost.upTo && pay && (
            <>
              <Button size="icon" variant="outline" className="size-8 rounded-full" aria-label="Gastar menos" disabled={spend <= 0} onClick={() => setSpend(Math.max(0, spend - step))}><Minus /></Button>
              <b className="min-w-8 text-center tabular-nums">{spend}</b>
              <Button size="icon" variant="outline" className="size-8 rounded-full" aria-label="Gastar mais" disabled={spend >= cost.n} onClick={() => setSpend(Math.min(cost.n, spend + step))}><Plus /></Button>
              <span className="text-muted-foreground">até {cost.n}</span>
            </>
          )}
        </div>
      )}
      {opposed?.conds.length > 1 && <IslandChips label="Condição se vencer" value={cond} onChange={setCond} items={opposed.conds.map((v) => ({ v, label: statusName(v) }))} />}
      {back > 0 && <span className="text-xs text-muted-foreground">Na Guarda, sem cobrir ninguém: +{back} PV.</span>}
      {attrPick && <AttrPick keys={attrPick} value={attr} onChange={setAttr} />}
      {(targets.self || targets.ally) && <IslandChips label="Duração do efeito" value={duration} onChange={(v) => setDuration(duration === v ? "" : v)} items={DURATIONS.map((d) => ({ v: d, label: d }))} />}
    </PrepIsland>
  );
}
