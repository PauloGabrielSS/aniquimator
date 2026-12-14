import React, { useMemo } from "react";
import { motion } from "motion/react";
import { Copy, Crown, FileJson, Globe, MoreHorizontal, Pencil, Share2, Skull, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../types";
import { useTranslate } from "../../translation/translate";
import { calcAvailableSkills, calcDef, calcHP, calcMDef, calcMP, calcUsedSkills } from "../../libs/npcs";

export const RANK_LABEL = {
  soldier: "Soldier",
  elite: "Elite",
  champion1: "Champion(1)",
  champion2: "Champion(2)",
  champion3: "Champion(3)",
  champion4: "Champion(4)",
  champion5: "Champion(5)",
  champion6: "Champion(6)",
  companion: "Companion",
  groupvehicle: "Group Vehicle",
};

const AFF = { vu: ["Vulnerável", "text-rose-500"], rs: ["Resiste", "text-sky-500"], im: ["Imune", "text-emerald-500"], ab: ["Absorve", "text-violet-500"] };

const safe = (fn, npc) => {
  try {
    const v = fn(npc);
    return Number.isFinite(v) ? v : "—";
  } catch {
    return "—";
  }
};

/** Cartão compacto de NPC (lista da aba NPC's). */
export default function NpcCard({ npc, index = 0, onOpen, onCopy, onDelete, onShare, onExport }) {
  const { t } = useTranslate();
  const stats = useMemo(() => {
    const n = { attacks: [], affinities: {}, extra: {}, ...npc, attributes: npc.attributes || { dexterity: 8, insight: 8, might: 8, will: 8 } };
    return {
      hp: safe(calcHP, n),
      mp: safe(calcMP, n),
      def: safe(calcDef, n),
      mdef: safe(calcMDef, n),
      used: safe(calcUsedSkills, n),
      avail: safe(calcAvailableSkills, n),
    };
  }, [npc]);
  const champion = String(npc.rank || "").startsWith("champion");
  const affs = Object.entries(npc.affinities || {}).filter(([, v]) => AFF[v]);
  const over = typeof stats.used === "number" && typeof stats.avail === "number" && stats.used > stats.avail;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: Math.min(index, 10) * 0.02 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground transition-shadow hover:shadow-[0_8px_30px_-16px_rgb(0_0_0/0.35)]"
    >
      <button type="button" onClick={onOpen} className="absolute inset-0 z-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Editar ${npc.name}`} />

      <div className="pointer-events-none flex gap-3 p-3">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
          {npc.imgurl ? (
            <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${npc.imgurl}")` }} />
          ) : (
            <span className="grid size-full place-items-center text-muted-foreground/50">
              <Skull className="size-8" />
            </span>
          )}
          <span className="absolute bottom-1 left-1 rounded-md bg-background/85 px-1.5 text-[11px] font-bold tabular-nums backdrop-blur">
            Nv {npc.lvl ?? 5}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1.5">
            <h3 className="min-w-0 flex-1 truncate text-[15px] font-semibold leading-tight">{npc.name || "Sem nome"}</h3>
            {npc.published && <Globe className="size-3.5 shrink-0 text-muted-foreground" aria-label="Publicado" />}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {t(npc.species || "Beast")} · {t(RANK_LABEL[npc.rank || "soldier"] || "Soldier")}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1">
            {champion && (
              <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-500/15 px-1.5 py-px text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                <Crown className="size-3" /> {npc.villain ? t(`${npc.villain}_villain`) : "Campeão"}
              </span>
            )}
            {(npc.tags || [])
              .filter((tg) => tg?.name)
              .slice(0, 3)
              .map((tg) => (
                <span key={tg.name} className="rounded-md bg-muted px-1.5 py-px text-[10px] font-medium uppercase text-muted-foreground">
                  {tg.name}
                </span>
              ))}
          </div>
        </div>
        <div className="pointer-events-auto relative z-10 -mr-1 -mt-1">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Mais ações">
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onSelect={onOpen}>
                <Pencil /> Editar
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onCopy}>
                <Copy /> Duplicar
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onShare}>
                <Share2 /> Copiar link
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={onExport}>
                <FileJson /> Exportar JSON
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                <Trash2 /> Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="pointer-events-none mt-auto grid grid-cols-4 gap-px border-t bg-border text-center">
        {[
          ["PV", stats.hp, "text-rose-600 dark:text-rose-400"],
          ["PM", stats.mp, "text-sky-600 dark:text-sky-400"],
          ["DEF", stats.def, ""],
          ["DEF M", stats.mdef, ""],
        ].map(([k, v, c]) => (
          <div key={k} className="bg-card px-1 py-1.5">
            <div className="text-[9px] font-semibold tracking-wide text-muted-foreground">{k}</div>
            <div className={cn("text-sm font-bold tabular-nums", c)}>{v}</div>
          </div>
        ))}
      </div>
      <div className="pointer-events-none flex items-center justify-between gap-2 border-t px-3 py-1.5">
        <span className="flex min-w-0 flex-wrap items-center gap-1.5">
          {affs.length ? (
            affs.slice(0, 7).map(([type, v]) => (
              <span key={type} className={cn("inline-flex items-center gap-0.5 text-[10px] font-semibold", AFF[v][1])} title={`${AFF[v][0]}: ${t(type)}`}>
                <TypeIcon type={type} />
                {v.toUpperCase()}
              </span>
            ))
          ) : (
            <span className="text-[11px] text-muted-foreground">Sem afinidades</span>
          )}
        </span>
        <span
          className={cn("shrink-0 text-[11px] tabular-nums", over ? "font-semibold text-rose-600 dark:text-rose-400" : "text-muted-foreground")}
          title="Pontos de habilidade usados / disponíveis"
        >
          ★ {stats.used}/{stats.avail}
        </span>
      </div>
    </motion.article>
  );
}

