import React from "react";
import { Droplet, Heart, Shield, ShieldCheck, Sparkles, Star, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { calcAvailableSkills, calcHP, calcInit, calcMP, calcUsedSkills } from "../../libs/npcs";
import { npcDefenses } from "../../libs/combat";
import { speciesView } from "../../libs/npcSpecies";
import { NPC_STATUS } from "../../libs/combat";
import { TypeIcon } from "../types";
import { fmtSP } from "./NpcSkillMeter";
import { useTranslate } from "../../translation/translate";

const safe = (f, d = 0) => {
  try {
    return f();
  } catch {
    return d;
  }
};
const AFF = { vu: "VU", rs: "RS", im: "IM", ab: "AB" };
const AFF_CLS = { vu: "text-rose-500", rs: "text-sky-500", im: "text-violet-500", ab: "text-emerald-500" };

/** Barra do NPC que fica no alto ao rolar o editor: números principais, afinidades, imunidades e pontos. */
export default function NpcMiniStatus({ npc }) {
  const { t } = useTranslate();
  const sp = speciesView(npc, t);
  const SpIcon = sp.icon;
  const { def, mdef } = safe(() => npcDefenses(npc), { def: 0, mdef: 0 });
  const used = safe(() => calcUsedSkills(npc));
  const avail = safe(() => calcAvailableSkills(npc));
  const over = used > avail;
  const affs = Object.entries(npc.affinities || {}).filter(([, v]) => AFF[v]);
  const imm = NPC_STATUS.filter(([k]) => npc.immunities?.[k.toLowerCase()]);
  const stat = (Icon, label, value, cls) => (
    <span className="inline-flex shrink-0 items-center gap-1 tabular-nums" title={label}>
      <Icon className={cn("size-3.5", cls)} aria-hidden="true" />
      <span className="sr-only">{label}</span>
      <b className="font-semibold">{value}</b>
    </span>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border bg-card/90 px-2 py-1 text-xs shadow-sm backdrop-blur-md">
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="relative block size-7 shrink-0 overflow-hidden rounded-lg bg-muted">
          {npc.imgurl ? <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${npc.imgurl}")` }} /> : <span className="grid size-full place-items-center text-[0.625rem] font-bold">{(npc.name || "?").slice(0, 2).toUpperCase()}</span>}
        </span>
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="max-w-40 truncate font-semibold">{npc.name || "Sem nome"}</span>
          <span className="flex items-center gap-1 text-[0.625rem] text-muted-foreground"><SpIcon className="size-3" />{sp.name} · Nv {npc.lvl ?? 5}</span>
        </span>
      </span>
      <span className="h-5 w-px bg-border" aria-hidden="true" />
      {stat(Heart, "PV", safe(() => calcHP(npc)), "text-rose-500")}
      {stat(Droplet, "PM", safe(() => calcMP(npc)), "text-sky-500")}
      {stat(Zap, "Iniciativa", safe(() => calcInit(npc)), "text-amber-500")}
      {stat(Shield, "DEF", def, "text-sky-400")}
      {stat(Sparkles, "DEF M.", mdef, "text-violet-400")}
      {affs.length > 0 && (
        <span className="flex shrink-0 items-center gap-1.5" aria-label="Afinidades">
          {affs.map(([type, v]) => (
            <span key={type} className="inline-flex items-center gap-0.5" title={`${t(type)}: ${AFF[v]}`}>
              <TypeIcon type={type} />
              <span className={cn("text-[0.625rem] font-bold", AFF_CLS[v])}>{AFF[v]}</span>
            </span>
          ))}
        </span>
      )}
      {imm.length > 0 && (
        <span className="inline-flex shrink-0 items-center gap-1 text-emerald-600 dark:text-emerald-400" title={`Imune: ${imm.map(([, n]) => n).join(", ")}`}>
          <ShieldCheck className="size-3.5" />
          <span className="font-semibold">{imm.length}</span>
        </span>
      )}
      <span className={cn("ml-auto inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 font-semibold tabular-nums", over ? "bg-destructive/15 text-destructive" : "bg-muted text-foreground")} title={`Pontos de habilidade: ${fmtSP(used)} de ${fmtSP(avail)} usados`}>
        <Star className="size-3.5" />
        {over ? `${fmtSP(used - avail)} acima` : avail - used ? `${fmtSP(avail - used)} livre${avail - used > 1 ? "s" : ""}` : "tudo gasto"}
      </span>
    </div>
  );
}
