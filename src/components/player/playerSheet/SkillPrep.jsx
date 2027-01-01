import React, { useState } from "react";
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

const UNIT = { mp: "PM", ip: "PI", hp: "PV" };
const DURATIONS = ["Até o fim da cena", "Até o seu próximo turno", "Instantâneo", "Até ser usado"];
// Têm painel próprio, com o preparo delas.
const OWN = new Set(["Dance", "Follow My Lead", "Magichant", "Invocation", "LinkedInvocation", "Magic Cards", "Symbolism", "Magic Symbols", "Gadgets", "Bind and Summon", "Quick Summoning", "Theriomorphosis", "Cooking", "MadeWithLove", "Potion Rain", "Chloromancy", "Faithful Companion", "Magitransformation"]);

/** Vale preparar? Só o que se usa de propósito e não tem painel próprio. */
export const canPrepare = (skill, desc) => !OWN.has(skill?.skillName) && ["action", "with", "reaction"].includes(useOf(skill, desc));

/** Habilidade em preparo: custo lido do texto (ajustável), quem recebe, duração e o limite de uso. */
export default function SkillPrep({ skill, info, cls, player, setPlayer, onClose }) {
  const { name, desc, targets, limit } = info;
  const cost = skillCost(desc, skill.currentLvl);
  const step = cost?.stat === "ip" ? 1 : 5;
  const [spend, setSpend] = useState(cost?.n || 0);
  const [pay, setPay] = useState(true);
  const [duration, setDuration] = useState("");
  const label = skill.heroic || !skill.currentLvl ? name : `${name} (NH ${skill.currentLvl})`;
  const attrPick = targets.self || targets.ally ? effectBoosts({ title: "", text: desc })?.choose : null;
  const [attr, setAttr] = useState("");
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
      foes={targets.enemy ? 30 : 0}
      foeNote={`${name}: ${desc || ""}`}
      hint={used ? "Já usada" : limit?.key ? LIMITS[limit.key] : ""}
      ok="Usar"
      done="Usada"
      onUse={() => canTrack(limit) && !used && toggleUse(setPlayer, skill, limit)}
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
      {attrPick && <AttrPick keys={attrPick} value={attr} onChange={setAttr} />}
      {(targets.self || targets.ally) && <IslandChips label="Duração do efeito" value={duration} onChange={(v) => setDuration(duration === v ? "" : v)} items={DURATIONS.map((d) => ({ v: d, label: d }))} />}
    </PrepIsland>
  );
}
