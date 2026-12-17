import React, { useState } from "react";
import { Clapperboard, Crosshair, Flag, Hourglass, PawPrint, RefreshCw, Swords, Tent, Timer, CalendarDays, User, Users } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { LIMITS } from "../../libs/skillLimits";

const KINDS = [
  { key: "self", label: "Pessoal", hint: "Age em você", icon: User, cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  { key: "ally", label: "Aliados", hint: "Pode ser aplicada em aliados", icon: Users, cls: "bg-violet-500/15 text-violet-700 dark:text-violet-300" },
  { key: "enemy", label: "Inimigos", hint: "Age em inimigos", icon: Swords, cls: "bg-red-500/15 text-red-700 dark:text-red-300" },
  { key: "npc", label: "NPC", hint: "Age em um NPC que o mestre controla", icon: PawPrint, cls: "bg-muted text-muted-foreground" },
];
const LIMIT_ICONS = { session: CalendarDays, rest: Tent, scene: Clapperboard, conflict: Flag, round: RefreshCw, turn: Timer, target: Crosshair };
const LIMIT_CLS = "bg-amber-500/20 text-amber-800 dark:text-amber-300";

/** Ícone com dica: aparece ao passar o mouse e também ao tocar. */
function IconTip({ icon: Icon, label, hint, cls, labeled }) {
  const [open, setOpen] = useState(false);
  if (labeled)
    return (
      <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", cls)}>
        <Icon className="size-3.5 shrink-0" aria-hidden /> {label}
      </span>
    );
  return (
    <Tooltip open={open} onOpenChange={setOpen}>
      <TooltipTrigger asChild>
        <span
          role="img"
          aria-label={label}
          className={cn("grid size-5 shrink-0 cursor-help place-items-center rounded-full", cls)}
          onPointerDown={(e) => e.preventDefault()}
          onClick={(e) => {
            // Mostra a dica sem abrir a linha em que o ícone está.
            e.preventDefault();
            e.stopPropagation();
            setOpen(true);
          }}
        >
          <Icon className="size-3" aria-hidden />
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-64">
        <b>{label}</b>
        {hint ? `: ${hint}` : ""}
      </TooltipContent>
    </Tooltip>
  );
}

/** Em quem a habilidade ou o feitiço age e com que frequência pode ser usado. `labeled` escreve os nomes. */
export default function TargetBadges({ targets, limit, labeled, className }) {
  const list = KINDS.filter((k) => targets?.[k.key]);
  if (!list.length && !limit) return null;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1", labeled && "flex-wrap", className)}>
      {list.map(({ key, ...k }) => (
        <IconTip key={key} {...k} labeled={labeled} />
      ))}
      {limit && <IconTip icon={LIMIT_ICONS[limit.key] || Hourglass} label={LIMITS[limit.key]} hint={limit.note} cls={LIMIT_CLS} labeled={labeled} />}
    </span>
  );
}

/** Marcas pequenas para o quadradinho da habilidade (a dica fica no próprio quadradinho). */
export function MiniMarks({ targets, limit }) {
  const L = limit && LIMIT_ICONS[limit.key];
  return (
    <>
      <span className="absolute inset-x-0 bottom-1 flex justify-center gap-1" aria-hidden>
        {KINDS.filter((k) => targets?.[k.key]).map(({ key, icon: Icon, cls }) => (
          <Icon key={key} className={cn("size-3 !bg-transparent", cls)} />
        ))}
      </span>
      {L && (
        <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-amber-500 text-amber-950 shadow-sm ring-2 ring-card" aria-hidden>
          <L className="size-3" />
        </span>
      )}
    </>
  );
}

/** Explica os ícones de limite que aparecem na lista. */
export function LimitLegend({ keys }) {
  const shown = Object.keys(LIMITS).filter((k) => keys.has(k));
  if (!shown.length) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
      {shown.map((k) => {
        const I = LIMIT_ICONS[k];
        return (
          <span key={k} className="inline-flex items-center gap-1">
            <span className={cn("grid size-4 place-items-center rounded-full", LIMIT_CLS)}>
              <I className="size-2.5" aria-hidden />
            </span>
            {LIMITS[k]}
          </span>
        );
      })}
    </p>
  );
}
