import ResourceCard from "./ResourceCard";
import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, Backpack, Droplet, Eye, EyeOff, Heart, HeartCrack, Sparkles } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { CONDITIONS, activeBoosts } from "../../../libs/playerDerived";
import { CONDITION_ICON, affinityStatusItems } from "./CharacterOverview";
import StatusDialog from "./StatusDialog";
import { useTranslate } from "../../../translation/translate";
import { SELF_KIND, selfStatusList } from "../../../libs/selfEffects";

const KEY = "aniq.miniStatus";

function Mini({ icon: Icon, value, max, color }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const low = max > 0 && value / max <= 0.25;
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1 sm:flex-nowrap">
      <Icon className={cn("size-3 shrink-0", low && "animate-pulse")} style={{ color }} />
      <span className="order-last h-1 w-full overflow-hidden sm:order-none sm:h-1.5 sm:w-auto sm:min-w-8 sm:flex-1 rounded-full bg-muted">
        <span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: color }} />
      </span>
      <span className="shrink-0 text-[11px] font-semibold tabular-nums text-foreground/80">
        {value}
        <span className="font-normal text-muted-foreground">/{max}</span>
      </span>
    </div>
  );
}

/**
 * Resumo discreto do estado do personagem nas abas fora da ficha principal:
 * retrato, PV/PM/PI e ícones de status. Pode ser escondido (fica salvo).
 */
export default function CharacterMiniStatus({ player, setPlayer, effects = [], uid }) {
  const { t } = useTranslate();
  const [openKey, setOpenKey] = useState(null);
  const [shown, setShown] = useState(() => {
    try {
      return localStorage.getItem(KEY) !== "hidden";
    } catch {
      return true;
    }
  });
  const toggle = () => {
    setShown((v) => {
      try {
        localStorage.setItem(KEY, v ? "hidden" : "shown");
      } catch {
        /* opcional */
      }
      return !v;
    });
  };
  const hp = player.stats?.hp || { current: 0, max: 0 };
  const mp = player.stats?.mp || { current: 0, max: 0 };
  const ip = player.stats?.ip || { current: 0, max: 0 };
  const crisis = hp.max > 0 && hp.current <= Math.floor(hp.max / 2);
  const statuses = player.statuses || {};
  const icons = [
    ...(crisis ? [{ key: "crisis", icon: HeartCrack, label: "Em crise", cls: "text-red-500", raw: { type: "crisis" } }] : []),
    ...CONDITIONS.filter((c) => statuses[c.key]).map((c) => ({ key: c.key, icon: CONDITION_ICON[c.key], label: c.name, cls: "text-amber-500", raw: { type: "condition", data: c } })),
    ...activeBoosts(statuses).map((b) => ({ key: b.key, icon: b.up ? ArrowUp : ArrowDown, label: b.name, cls: b.up ? "text-emerald-500" : "text-rose-500", raw: { type: "boost", data: b } })),
    ...selfStatusList(player, t).map((e) => ({ key: e.key, raw: { type: "self", data: e }, icon: e.icon || (SELF_KIND[e.kind] || SELF_KIND.other).icon, label: e.title, cls: (SELF_KIND[e.kind] || SELF_KIND.other).cls.split(" ").filter((c) => c.startsWith("text-") || c.startsWith("dark:text-")).join(" "), style: e.color ? { color: e.color } : undefined })),
    ...effects.map((e) => ({ key: e.id, icon: Sparkles, label: e.title, cls: "text-violet-500", raw: { type: "group", data: e } })),
    ...affinityStatusItems(player).map((a) => ({ ...a, cls: a.cls.split(" ").filter((c) => c.startsWith("text-") || c.startsWith("dark:text-")).join(" ") })),
  ];

  if (!shown) {
    return (
      <div className="mt-1 flex justify-end">
        <button
          type="button"
          onClick={toggle}
          className="inline-flex items-center gap-1 rounded-full border bg-card/80 px-2 py-0.5 text-[10px] text-muted-foreground backdrop-blur hover:text-foreground"
          title="Mostrar o estado do personagem"
        >
          <Eye className="size-3" /> Estado
          {crisis && <HeartCrack className="size-3 text-red-500" />}
        </button>
      </div>
    );
  }

  return (
    <AnimatePresence initial={false}>
      <motion.div
        initial={{ opacity: 0, y: -4 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl sm:flex-nowrap border bg-card/80 px-2 py-1 opacity-90 shadow-sm backdrop-blur-md transition-opacity hover:opacity-100",
          crisis && "border-red-500/30"
        )}
      >
        <span data-hero={player.id} className="relative size-7 shrink-0 overflow-hidden rounded-lg bg-muted">
          {player.info?.imgurl ? (
            <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${player.info.imgurl}")` }} />
          ) : (
            <span className="grid size-full place-items-center text-[10px] font-bold">{(player.name || "?").slice(0, 2).toUpperCase()}</span>
          )}
        </span>
        <span className="hidden max-w-32 truncate text-xs font-semibold md:block">{player.name}</span>
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <ResourceCard kind="hp" side="bottom" player={player} setPlayer={setPlayer} can={!!setPlayer} className="flex min-h-7 min-w-0 flex-1 items-center"><Mini icon={Heart} value={hp.current} max={hp.max} color="#e11d48" /></ResourceCard>
          <ResourceCard kind="mp" side="bottom" player={player} setPlayer={setPlayer} can={!!setPlayer} className="flex min-h-7 min-w-0 flex-1 items-center"><Mini icon={Droplet} value={mp.current} max={mp.max} color="#0284c7" /></ResourceCard>
          <ResourceCard kind="ip" side="bottom" player={player} setPlayer={setPlayer} can={!!setPlayer} className="flex min-h-7 min-w-0 flex-1 items-center"><Mini icon={Backpack} value={ip.current} max={ip.max} color="#059669" /></ResourceCard>
        </div>
        {icons.length > 0 && (
          <div className="order-last flex w-full flex-wrap items-center gap-1.5 sm:order-none sm:w-auto sm:shrink-0 sm:flex-nowrap sm:gap-1">
            {icons.slice(0, 8).map((it) => {
              const Icon = it.icon || Sparkles;
              return (
                <Tooltip key={it.key}>
                  <TooltipTrigger asChild>
                    <button type="button" aria-haspopup="dialog" aria-label={it.label} onClick={() => setOpenKey(it.key)} className={cn("grid size-7 place-items-center rounded-full bg-muted/70 sm:size-5 outline-none transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring", it.cls)} style={it.style}>
                      {it.node ? <span className="scale-[0.8]">{it.node}</span> : <Icon className="size-3" />}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{it.label}</TooltipContent>
                </Tooltip>
              );
            })}
            {icons.length > 8 && <button type="button" aria-label="Ver os outros status" onClick={() => setOpenKey(icons[8].key)} className="text-[10px] text-muted-foreground hover:text-foreground">+{icons.length - 8}</button>}
          </div>
        )}
        <button
          type="button"
          onClick={toggle}
          className="grid size-7 shrink-0 place-items-center sm:size-6 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          title="Esconder o estado do personagem"
          aria-label="Esconder o estado do personagem"
        >
          <EyeOff className="size-3.5" />
        </button>
        <StatusDialog items={icons} openKey={openKey} onOpenKey={setOpenKey} player={player} setPlayer={setPlayer} uid={uid} />
      </motion.div>
    </AnimatePresence>
  );
}

