import * as React from "react";
import { motion } from "motion/react";
import { EyeOff, Lock } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { initials } from "./AccountMenu";

type Stat = { current?: number; max?: number } | undefined;

export interface CharacterLike {
  id: string;
  name?: string;
  lvl?: number;
  uid?: string;
  info?: { imgurl?: string; identity?: string; theme?: string };
  classes?: { name?: string; lvl?: number }[];
  stats?: { hp?: Stat; mp?: Stat; ip?: Stat };
}

function Meter({ label, stat, className }: { label: string; stat: Stat; className: string }) {
  const max = Number(stat?.max) || 0;
  const cur = Math.max(0, Math.min(Number(stat?.current) || 0, max || Infinity));
  const pct = max ? Math.round((cur / max) * 100) : 0;
  return (
    <div className="min-w-0 flex-1">
      <div className="mb-1 flex items-baseline justify-between text-[11px] text-muted-foreground">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums">
          {max ? `${cur}/${max}` : "—"}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <motion.div
          className={cn("h-full rounded-full", className)}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
      </div>
    </div>
  );
}

/** Cartão minimalista de personagem (usado nos grupos). */
export default function CharacterCard({
  character,
  ownerName,
  readOnly,
  onOpen,
  action,
  meta,
  index = 0,
  hideStats,
  hidden,
  locked,
  online,
}: {
  /** Mostra se o jogador dono do personagem está online (undefined = não mostra). */
  online?: boolean;
  /** Ficha fechada: só o dono e o mestre podem abrir. */
  locked?: boolean;
  /** Esconde PV/PM/PI (para quem não é o dono nem o mestre). */
  hideStats?: boolean;
  /** Ficha oculta no grupo (só dono e mestre veem). */
  hidden?: boolean;
  character: CharacterLike;
  ownerName?: string;
  readOnly?: boolean;
  onOpen?: () => void;
  action?: React.ReactNode;
  /** Texto curto extra ao lado do nível (ex.: a pasta). */
  meta?: React.ReactNode;
  index?: number;
}) {
  const c = character;
  const classes = (c.classes || [])
    .filter((k) => k?.name)
    .map((k) => `${k.name}${k.lvl ? ` ${k.lvl}` : ""}`)
    .join(" · ");

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.22, delay: Math.min(index, 8) * 0.03 }}
      data-slot="character-card"
      className="group relative flex flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground transition-shadow hover:shadow-[0_6px_24px_-12px_rgb(0_0_0/0.25)]"
    >
      <button
        type="button"
        onClick={onOpen}
        title={locked ? "Só o dono e o mestre podem abrir esta ficha" : undefined}
        className="absolute inset-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Abrir ${c.name || "personagem"}`}
      />
      <div className="pointer-events-none flex items-start gap-3">
        <span className="relative shrink-0">
          <Avatar className="size-12 rounded-xl">
            {c.info?.imgurl && <AvatarImage src={c.info.imgurl} alt="" className="object-cover" />}
            <AvatarFallback className="rounded-xl bg-[var(--brand-soft)] text-sm font-semibold text-[var(--brand)] dark:text-foreground">
              {initials(c.name)}
            </AvatarFallback>
          </Avatar>
          {online !== undefined && (
            <span
              className={cn(
                "absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full border-2 border-card",
                online ? "bg-emerald-500" : "bg-muted-foreground/40"
              )}
              title={online ? "Jogador online" : "Jogador offline"}
            />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-[15px] font-semibold leading-tight">{c.name || "Sem nome"}</h3>
            {readOnly && <Lock className="size-3.5 shrink-0 text-muted-foreground" aria-label="Somente leitura" />}
            {hidden && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-muted px-1.5 py-px text-[10px] font-semibold text-muted-foreground" title="Visível só para o dono e o mestre">
                <EyeOff className="size-3" /> Oculto
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {classes || c.info?.identity || "Sem classes ainda"}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary" className="rounded-md px-1.5 py-0 text-[11px] font-medium">
              Nível {c.lvl ?? 5}
            </Badge>
            {ownerName && (
              <span className="truncate text-[11px] text-muted-foreground">
                de {ownerName}
                {online !== undefined && (
                  <span className={online ? "text-emerald-600 dark:text-emerald-400" : ""}> · {online ? "online" : "offline"}</span>
                )}
              </span>
            )}
            {meta}
          </div>
        </div>
        {action && <div className="pointer-events-auto relative z-10">{action}</div>}
      </div>
      {hideStats ? (
        <p className="pointer-events-none flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <EyeOff className="size-3.5" /> PV, PM e PI visíveis só para o dono e o mestre
        </p>
      ) : (
        <div className="pointer-events-none flex gap-3">
          <Meter label="PV" stat={c.stats?.hp} className="bg-rose-500/80" />
          <Meter label="PM" stat={c.stats?.mp} className="bg-sky-500/80" />
          <Meter label="PI" stat={c.stats?.ip} className="bg-amber-500/80" />
        </div>
      )}
    </motion.article>
  );
}
