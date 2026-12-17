import React from "react";
import { PawPrint, Swords, User, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const KINDS = [
  { key: "self", label: "Pessoal", hint: "Age em você", icon: User, cls: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  { key: "ally", label: "Aliados", hint: "Pode ser aplicada em aliados", icon: Users, cls: "bg-violet-500/15 text-violet-700 dark:text-violet-300" },
  { key: "enemy", label: "Inimigos", hint: "Age em inimigos", icon: Swords, cls: "bg-red-500/15 text-red-700 dark:text-red-300" },
  { key: "npc", label: "NPC", hint: "Age em um NPC que o mestre controla", icon: PawPrint, cls: "bg-muted text-muted-foreground" },
];

/** Em quem a habilidade ou o feitiço age. Com mais de um alvo, mostra só os ícones. */
export default function TargetBadges({ targets, className }) {
  const list = KINDS.filter((k) => targets?.[k.key]);
  if (!list.length) return null;
  const short = list.length > 1;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1", className)}>
      {list.map(({ key, label, hint, icon: Icon, cls }) => (
        <span key={key} title={`${label}: ${hint.toLowerCase()}`} aria-label={label} className={cn("inline-flex items-center gap-0.5 rounded-full px-1.5 py-px text-[10px] font-bold", cls)}>
          <Icon className="size-3" aria-hidden /> {!short && label}
        </span>
      ))}
    </span>
  );
}
