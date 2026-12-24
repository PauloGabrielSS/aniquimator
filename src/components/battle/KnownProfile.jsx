import React from "react";
import { Crosshair, Sparkles, Sword, Zap } from "lucide-react";
import { Markdown } from "@/components/shell/MarkdownField";
import { cn } from "@/lib/utils";
import { NPC_ATTRS, attrShort } from "../../libs/combat";
import { damageType } from "../../libs/damageTypes";
import { useTranslate } from "../../translation/translate";
import { RANK_LABEL } from "../npc/NpcCard";
import { AFFINITY } from "../player/playerSheet/CharacterOverview";
import { TypeIcon } from "../player/stats/types";

const plus = (n) => (n ? ` ${n > 0 ? "+" : "−"} ${Math.abs(n)}` : "");
const Cell = ({ label, children }) => (
  <div className="rounded-lg bg-muted/60 px-2 py-1 text-center">
    <div className="text-[0.625rem] font-semibold text-muted-foreground">{label}</div>
    <div className="text-sm font-bold tabular-nums">{children}</div>
  </div>
);

/** O que a mesa descobriu sobre um adversário com a ação Estudo. */
export default function KnownProfile({ p }) {
  const { t } = useTranslate();
  return (
    <div className="flex flex-col gap-2.5 border-t pt-2.5 text-sm">
      <p className="m-0 text-xs text-muted-foreground">{t(p.species)} · {t(RANK_LABEL[p.rank] || "Soldier")} · <b className="text-foreground">{p.maxHp}</b> PV e <b className="text-foreground">{p.maxMp}</b> PM no máximo</p>
      {p.level >= 2 && (
        <>
          {p.traits && <p className="m-0 break-words text-xs">{p.traits}</p>}
          <div className="grid grid-cols-3 gap-1 sm:grid-cols-6">
            {NPC_ATTRS.map(([k, short]) => <Cell key={k} label={short}>d{p.attrs[k]}</Cell>)}
            <Cell label="DEF">{p.def}</Cell>
            <Cell label="DEF M">{p.mdef}</Cell>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(p.affinities).map(([type, a]) => (
              <span key={type} className={cn("inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium", AFFINITY[a].tone)}><TypeIcon type={type} /> {AFFINITY[a].name} a {damageType(type)?.label.toLowerCase()}</span>
            ))}
            {!Object.keys(p.affinities).length && <span className="text-xs text-muted-foreground">Sem afinidades de dano.</span>}
          </div>
        </>
      )}
      {p.level >= 3 && (
        <ul className="m-0 flex flex-col gap-2 p-0">
          {p.attacks.map((a, i) => (
            <li key={`a${i}`} className="list-none">
              <p className="m-0 flex flex-wrap items-center gap-x-1.5 text-xs">
                {a.far ? <Crosshair className="size-3.5" /> : <Sword className="size-3.5" />} <b className="text-sm">{a.name}</b>
                <span>【{attrShort(a.a1)} + {attrShort(a.a2)}】{plus(a.bonus)}</span>
                {a.damage != null && <span className="inline-flex items-center gap-1">RA + {a.damage} <TypeIcon type={a.type} /></span>}
              </p>
              {a.text && <Markdown className="text-xs text-muted-foreground">{a.text}</Markdown>}
            </li>
          ))}
          {p.spells.map((s, i) => (
            <li key={`s${i}`} className="list-none">
              <p className="m-0 flex flex-wrap items-center gap-x-1.5 text-xs">
                {s.off ? <Zap className="size-3.5 text-rose-700 dark:text-rose-400" /> : <Sparkles className="size-3.5" />} <b className="text-sm">{s.name}</b>
                <span>{[`${s.mp} PM`, s.off && `【${attrShort(s.a1)} + ${attrShort(s.a2)}】${plus(s.bonus)}`, s.target, s.duration].filter(Boolean).join(" · ")}</span>
              </p>
              {s.text && <Markdown className="text-xs text-muted-foreground">{s.text}</Markdown>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
