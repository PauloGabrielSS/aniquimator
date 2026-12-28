import React, { useMemo } from "react";
import { motion } from "motion/react";
import { Eye, Folder, Globe, Skull } from "lucide-react";
import VillainAura from "./VillainAura";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../types";
import { useTranslate } from "../../translation/translate";
import { calcAvailableSkills, calcHP, calcMP, calcUsedSkills } from "../../libs/npcs";
import { npcDefenses } from "../../libs/combat";
import { speciesView } from "@/libs/npcSpecies";
import { levelColor, rankLook } from "@/libs/npcLook";
import { villainTone } from "./pickers/VillainPicker";
import { typeLabel } from "@/libs/damageTypes";

export const RANK_LABEL = {
  soldier: "Soldier",
  elite: "Elite",
  champion1: "Champion(1)",
  champion2: "Champion(2)",
  champion3: "Champion(3)",
  champion4: "Champion(4)",
  champion5: "Champion(5)",
  champion6: "Champion(6)",
  champion7: "Champion(7)",
  champion8: "Champion(8)",
  champion9: "Champion(9)",
  champion10: "Champion(10)",
  companion: "Companion",
  groupvehicle: "Group Vehicle",
};

// As mesmas cores do editor e da ficha.
const AFF = { vu: ["Vulnerável", "text-rose-600 dark:text-rose-400"], rs: ["Resiste", "text-sky-700 dark:text-sky-400"], im: ["Imune", "text-violet-600 dark:text-violet-400"], ab: ["Absorve", "text-emerald-700 dark:text-emerald-400"] };

const safe = (fn, npc) => {
  try {
    const v = fn(npc);
    return Number.isFinite(v) ? v : "—";
  } catch {
    return "—";
  }
};

/** Cartão compacto de NPC (lista da aba NPC's). */
export default function NpcCard({ npc, label, index = 0, onOpen, onPeek, menu, folder }) {
  const { t } = useTranslate();
  const stats = useMemo(() => {
    const n = { attacks: [], affinities: {}, extra: {}, ...npc, attributes: npc.attributes || { dexterity: 8, insight: 8, might: 8, will: 8 } };
    return {
      hp: safe(calcHP, n),
      mp: safe(calcMP, n),
      // Defesa de verdade: o dado de DES/AST mais os bônus (a mesma conta do combate).
      def: safe((x) => npcDefenses(x).def, n),
      mdef: safe((x) => npcDefenses(x).mdef, n),
      used: safe(calcUsedSkills, n),
      avail: safe(calcAvailableSkills, n),
    };
  }, [npc]);
  const affs = Object.entries(npc.affinities || {}).filter(([, v]) => AFF[v]);
  const look = speciesView(npc, t);
  const rank = rankLook(npc.rank);
  const villain = npc.villain ? villainTone(npc.villain) : null;
  const lvlTone = levelColor(npc.lvl ?? 5);
  const over = typeof stats.used === "number" && typeof stats.avail === "number" && stats.used > stats.avail;

  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.14, delay: Math.min(index, 10) * 0.014 }}
      className="group relative isolate flex h-full flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground transition-shadow hover:shadow-[0_8px_30px_-16px_rgb(0_0_0/0.35)]"
    >
      {villain && <VillainAura npc={npc} still />}
      <button type="button" onClick={onOpen} className="absolute inset-0 z-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={label || `Editar ${npc.name}`} />

      <div className="pointer-events-none flex gap-3 p-3">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
          {npc.imgurl ? (
            <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${npc.imgurl}")` }} />
          ) : (
            <span className="grid size-full place-items-center text-muted-foreground/50">
              <Skull className="size-8" />
            </span>
          )}
          <span className="absolute bottom-1 left-1 rounded-md border bg-background/85 px-1.5 text-[0.6875rem] font-bold tabular-nums backdrop-blur" style={{ borderColor: lvlTone, backgroundImage: `linear-gradient(color-mix(in srgb, ${lvlTone} 22%, transparent) 0 100%)` }}>
            Nv {npc.lvl ?? 5}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1.5">
            <h3 className="min-w-0 flex-1 truncate text-[0.9375rem] font-semibold leading-tight">{npc.name || "Sem nome"}</h3>
            {npc.published && <Globe className="size-3.5 shrink-0 text-muted-foreground" aria-label="Publicado" />}
          </div>
          <p className="m-0 mt-0.5 flex min-w-0 items-center gap-2.5 text-xs text-muted-foreground">
            <span className="inline-flex min-w-0 items-center gap-1"><look.icon className="size-3.5 shrink-0 text-primary" /> <span className="truncate">{look.name}</span></span>
            <span className="inline-flex shrink-0 items-center gap-1"><rank.icon className={cn("size-3.5", rank.tone)} /> {t(RANK_LABEL[npc.rank || "soldier"] || "Soldier")}</span>
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            {folder && (
              <span className="inline-flex max-w-full items-center gap-1 truncate rounded-md border px-1.5 py-px text-[0.625rem] font-medium text-muted-foreground">
                <Folder className="size-3 shrink-0" /> {folder}
              </span>
            )}
            {villain && (
              <span className={cn("inline-flex items-center gap-1 rounded-md border px-1.5 py-px text-[0.625rem] font-semibold", villain.ring, villain.tone)}>
                <villain.icon className="size-3" /> {t(`${npc.villain}_villain`)}
              </span>
            )}
            {(npc.tags || [])
              .filter((tg) => tg?.name)
              .slice(0, 3)
              .map((tg) => (
                <span key={tg.name} className="rounded-md bg-muted px-1.5 py-px text-[0.625rem] font-medium uppercase text-muted-foreground">
                  {tg.name}
                </span>
              ))}
          </div>
        </div>
        <div className="pointer-events-auto relative z-10 -mr-1 -mt-1 flex flex-col items-center">
          {menu}
          {onPeek && (
            <button type="button" onClick={onPeek} aria-label={`Ver a ficha de ${npc.name || "NPC"}`} title="Ver a ficha" className="grid size-8 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              <Eye className="size-4" />
            </button>
          )}
        </div>
      </div>

      <div className="pointer-events-none mt-auto grid grid-cols-4 gap-px border-t bg-border text-center">
        {[
          ["PV", stats.hp, "text-rose-700 dark:text-rose-400"],
          ["PM", stats.mp, "text-sky-700 dark:text-sky-400"],
          ["DEF", stats.def, ""],
          ["DEF M", stats.mdef, ""],
        ].map(([k, v, c]) => (
          <div key={k} className="bg-card px-1 py-1.5">
            <div className="text-[0.5625rem] font-semibold tracking-wide text-muted-foreground">{k}</div>
            <div className={cn("text-sm font-bold tabular-nums", c)}>{v}</div>
          </div>
        ))}
      </div>
      <div className="pointer-events-none flex items-center justify-between gap-2 border-t px-3 py-1.5">
        <span className="flex min-w-0 flex-wrap items-center gap-1.5">
          {affs.length ? (
            affs.slice(0, 7).map(([type, v]) => (
              <span key={type} className={cn("inline-flex items-center gap-0.5 text-[0.625rem] font-semibold", AFF[v][1])} title={`${AFF[v][0]}: ${typeLabel(t, type)}`}>
                <TypeIcon type={type} />
                {v.toUpperCase()}
              </span>
            ))
          ) : (
            <span className="text-[0.6875rem] text-muted-foreground">Sem afinidades</span>
          )}
        </span>
        <span
          className={cn("shrink-0 text-[0.6875rem] tabular-nums", over ? "font-semibold text-rose-700 dark:text-rose-400" : "text-muted-foreground")}
          title="Pontos de habilidade usados / disponíveis"
        >
          ★ {stats.used}/{stats.avail}
        </span>
      </div>
    </motion.article>
  );
}

